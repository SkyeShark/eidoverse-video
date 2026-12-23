"""System Python: where every tree of the far woods stands. The places and sizes are the present woods' (the hill's data/far.npz); what is new: stands of one kind and age, ragged edges with
young trees and thorns before them, the fields' lone trees, bushes standing out of the hedges, and for each tree its turn, its build, its snow, how closely it is hemmed in.  -> data/places.npz"""
import os, sys, math, json, numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); DATA = os.path.join(ROOT, 'data'); HILL = os.path.join(os.path.dirname(ROOT), 'hill')
F = np.load(os.path.join(HILL, 'data', 'far.npz')); T = F['trees']; R = np.random.RandomState(21); rows, ang, Z = F['rows'], F['ang'], F['Z']
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def ground(x, y):
    """the land's own skin at a place"""
    r = np.hypot(x, y); a = np.arctan2(x, -y); i = np.clip(np.interp(r, rows, np.arange(len(rows))), 0, len(rows) - 1.001); A = np.r_[ang, ang[0] + 2 * math.pi]; j = np.interp(np.where(a < A[0], a + 2 * math.pi, a), A, np.arange(len(A))); i0, j0 = i.astype(int), np.minimum(j.astype(int), len(A) - 2); fi, fj = i - i0, j - j0; j1 = (j0 + 1) % len(ang); return (Z[i0, j0] * (1 - fj) + Z[i0, j1] * fj) * (1 - fi) + (Z[i0 + 1, j0] * (1 - fj) + Z[i0 + 1, j1] * fj) * fi
_p = R.permutation(4096); _a = R.rand(4096) * 6.2832
def noise(x, y, s=0):
    x, y = np.asarray(x, float), np.asarray(y, float); xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - xi, y - yi; h = lambda i, j: _p[(_p[(i + 71 * s) & 4095] + j) & 4095]; g = lambda i, j, dx, dy: np.cos(_a[h(i, j)]) * dx + np.sin(_a[h(i, j)]) * dy; u = fx ** 3 * (fx * (fx * 6 - 15) + 10); v = fy ** 3 * (fy * (fy * 6 - 15) + 10); a = g(xi, yi, fx, fy); b = g(xi + 1, yi, fx - 1, fy); c = g(xi, yi + 1, fx, fy - 1); d = g(xi + 1, yi + 1, fx - 1, fy - 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v
KR, KL, KH = cKDTree(F['river'][:, :2]), cKDTree(F['lanes']), cKDTree(np.vstack([F['houses'][:, :2], F['church'][:2][None]])); V = np.array([205.0, -1240.0])
def free(x, y, river=15.0, lane=4.0, house=11.0): P = np.column_stack([x, y]); return (KR.query(P)[0] > river) & (KL.query(P)[0] > lane) & (KH.query(P)[0] > house) & (np.hypot(x, y) > 500)
OUT = []                                                                                        # name, x, y, z, height, snow
def put(names, p, x, y, h, z=None, snow=None):
    n = len(x); k = R.choice(len(names), n, p=np.array(p, float) / sum(p)); z = ground(x, y) if z is None else z; OUT.append((np.array(names)[k], x, y, z, h, np.full(n, 1.0) if snow is None else snow))
near = T[:, 3] < 4; C = T[~near]; T = T[near]; P = T[:, :2]; K = cKDTree(P); n = len(T); nb = K.query_ball_point(P, 30.0); cnt = np.array([len(q) for q in nb]); off = np.array([(P[q].mean(0) - P[i]) if len(q) > 1 else (0, 0) for i, q in enumerate(nb)]); em = np.hypot(*off.T) / 30.0; wood = cnt >= 9; edge = np.where(wood, ss(0.20, 0.42, em), 0.0); outw = -off / (np.hypot(*off.T)[:, None] + 1e-6); x, y, h, kind = T[:, 0], T[:, 1], T[:, 2], T[:, 3].astype(int); river = KR.query(P)[0]; fir = kind == 2
# --- stands: firs that touch are one plantation, planted in one year with one or two kinds
idx = np.nonzero(fir)[0]; Kf = cKDTree(P[idx]); pr = np.array(list(Kf.query_pairs(13.0))); g = coo_matrix((np.ones(len(pr)), (pr[:, 0], pr[:, 1])), shape=(len(idx),) * 2); ns, lab = connected_components(g, False); print('stands', ns, 'largest', np.bincount(lab).max())
STAND = [(['spruce_a', 'spruce_b', 'spruce_c', 'near_c'], [4, 4, 4, 1.2]), (['spruce_c', 'near_a', 'near_c', 'spruce_b'], [4, 2, 2.4, 2]), (['spruce_b', 'spruce_a', 'pine_a'], [5, 3, 1.4]), (['spruce_c', 'spruce_d', 'spruce_b', 'near_a'], [4, 3, 2, 1])]
size = np.bincount(lab, minlength=ns); stype = R.choice(4, ns, p=[.40, .24, .20, .16]); age = R.uniform(0.86, 1.12, ns); cen = np.column_stack([np.bincount(lab, P[idx][:, i], ns) / size for i in (0, 1)])
for (px, py), k in (((-265, -800), 0), ((440, -960), 0), ((480, -1450), 3)):                       # the two woods that stand nearest in the main picture, and the one behind the village
    j = np.argmin(np.hypot(cen[:, 0] - px, cen[:, 1] - py) + 1e4 * (size < 120)); stype[j] = k; age[j] = 1.05; print('  stand at', cen[j].round(), size[j], 'kind', k)
# --- the edge: bays eaten into it, the outermost lower
rim = np.where(wood, ss(0.13, 0.36, em), 0.0); cut = rim * ss(-0.12, 0.26, noise(x / 46, y / 46, 1) + 0.30 * noise(x / 13, y / 13, 2)); gone = R.rand(n) < 0.80 * cut; hh = h * (1 - 0.30 * edge * R.rand(n)) * R.uniform(0.90, 1.12, n); keep = ~gone; print('wood trees', wood.sum(), 'edge', (edge > .5).sum(), 'taken out', gone.sum())
for s in range(4): m = np.zeros(n, bool); m[idx] = stype[lab] == s; m &= keep; a = np.ones(n); a[idx] = age[lab]; put(*STAND[s], x[m], y[m], (hh * a)[m]); print('  stand kind', s, m.sum())
i = np.nonzero(fir & keep & wood & (R.rand(n) < 0.95))[0]; a = R.rand(len(i)) * 6.283; d = R.uniform(2.6, 4.9, len(i)); ix, iy = x[i] + np.cos(a) * d, y[i] + np.sin(a) * d; ok = free(ix, iy); put(['spruce_c', 'spruce_b', 'spruce_d', 'near_c'], [4, 3, 2.4, 1.4], ix[ok], iy[ok], (hh[i] * R.uniform(0.45, 0.98, len(i)))[ok]); print('  between them', ok.sum())
wet = river < 27
for k, names, p in ((0, ['oak_b', 'oak', 'ash', 'beech'], [5, 2.4, 1.6, 1]), (1, ['beech', 'ash', 'birch_a', 'birch_b', 'alder'], [4, 3, 2.2, 1.2, .8]), (3, ['ash', 'oak_b', 'alder', 'birch_b', 'oak'], [3.4, 2.4, 2, 1.2, 1])):
    m = (kind == k) & keep & ~wet; put(names, p, x[m], y[m], hh[m]); m = (kind == k) & wet; put(['alder', 'birch_b', 'ash', 'thorn_c'], [6, 1.6, 1.5, .8], x[m], y[m], hh[m])
e = np.nonzero(edge > 0.35)[0]; q = e[R.rand(len(e)) < 0.55]; d = np.minimum(R.exponential(8.0, len(q)) + 2.0, 38.0); a = np.arctan2(outw[q, 1], outw[q, 0]) + R.normal(size=len(q)) * 0.55; ex, ey = x[q] + np.cos(a) * d, y[q] + np.sin(a) * d; ok = free(ex, ey); con = np.array([fir[nb[i]].mean() for i in q]) > 0.4; young = hh[q] * R.uniform(0.28, 0.72, len(q)) * (1 - d / 90)
m = ok & con; put(['spruce_d', 'spruce_c', 'birch_b', 'birch_a'], [5, 2.2, 1.6, 1], ex[m], ey[m], young[m]); m = ok & ~con; put(['birch_b', 'birch_a', 'thorn_c', 'alder', 'oak_b', 'spruce_d'], [3, 2, 2, 1, 1.4, .8], ex[m], ey[m], young[m]); print('  before the edge', ok.sum())
q = np.repeat(e, 2)[R.rand(2 * len(e)) < 0.62]; d = R.uniform(1.0, 8.0, len(q)); a = np.arctan2(outw[q, 1], outw[q, 0]) + R.normal(size=len(q)) * 0.7; ex, ey = x[q] + np.cos(a) * d, y[q] + np.sin(a) * d; ok = free(ex, ey); put(['thorn_a', 'thorn_b', 'thorn_c'], [4, 4, 1.5], ex[ok], ey[ok], R.uniform(1.6, 4.2, ok.sum())); print('  thorns at the edge', ok.sum())
# --- lone trees out in the fields, some in twos and threes
lone = 0; Kall = K; L = []
while lone < 270:
    r = math.sqrt(R.uniform(560 ** 2, 2500 ** 2)); a = R.uniform(-1.25, 1.25); px, py = r * math.sin(a), -r * math.cos(a)
    if Kall.query([px, py])[0] < 42 or math.hypot(px - V[0], (py - V[1]) * 1.3) < 190 or (L and np.min(np.hypot(*(np.array(L) - (px, py)).T)) < 55): continue
    if not free(np.array([px]), np.array([py]), 24, 9, 30)[0]: continue
    for _ in range(R.choice([1, 1, 1, 1, 2, 3])): L.append((px + R.normal() * 6, py + R.normal() * 6)); lone += 1
L = np.array(L); put(['oak_b', 'oak', 'ash', 'beech', 'thorn_c', 'pine_a'], [5, 4, 2.4, 1.4, 1.2, .7], L[:, 0], L[:, 1], R.uniform(8.5, 15.5, len(L))); print('lone', len(L))
# --- the far woods: every clump its own trees again
nc = 8; cx, cy = np.repeat(C[:, 0], nc), np.repeat(C[:, 1], nc); hump = np.maximum(ground(C[:, 0], C[:, 1]) - C[:, 4], 0); fx, fy = cx + R.uniform(-19, 19, len(cx)), cy + R.uniform(-19, 19, len(cx)); fz = ground(fx, fy) - 0.72 * np.repeat(hump, nc); fh = np.repeat(C[:, 2], nc) * R.uniform(0.72, 1.14, len(cx)); con = np.repeat(C[:, 3] == 5, nc) ^ (R.rand(len(cx)) < 0.07); ok = free(fx, fy, 15, 3)
m = ok & con; put(['spruce_a', 'spruce_b', 'spruce_c', 'near_a', 'near_c'], [4, 4, 3, 1, 1], fx[m], fy[m], fh[m], fz[m]); m = ok & ~con; put(['oak_b', 'beech', 'ash', 'birch_a', 'alder', 'oak'], [3, 3, 3, 1.6, 1, 1], fx[m], fy[m], fh[m], fz[m]); print('far woods', ok.sum())
# --- bushes that stand out of the hedges
B = F['bush']; r = np.hypot(B[:, 0], B[:, 1]); p = np.select([r < 1100, r < 1700, r < 2500, r < 3300], [0.42, 0.26, 0.14, 0.07], 0.0) * (0.35 + 1.3 * ss(-0.25, 0.3, noise(B[:, 0] / 38, B[:, 1] / 38, 5))); m = R.rand(len(B)) < p; b = B[m]; put(['thorn_a', 'thorn_b', 'thorn_c'], [5, 4, 1], b[:, 0] + R.normal(size=len(b)) * 0.5, b[:, 1] + R.normal(size=len(b)) * 0.5, b[:, 2] * R.uniform(1.05, 1.75, len(b))); print('bushes', len(b))
nm, X, Y, Zz, H, S = [np.concatenate([o[i] for o in OUT]) for i in range(6)]; ok = np.hypot(X, Y) > 480
for hx, hy, a, ln, w in np.vstack([F['houses'][:, :5], [[*F['church'][:2], 0.35, 34.0, 8.5]]]):                            # nobody's wall has a trunk in it
    dx, dy = X - hx, Y - hy; u, v = np.abs(dx * math.cos(a) + dy * math.sin(a)), np.abs(dy * math.cos(a) - dx * math.sin(a)); ok &= ~((u < ln / 2 + 1.2 + 0.10 * H) & (v < w / 2 + 1.2 + 0.10 * H))
print('out of the houses', (~ok).sum()); nm, X, Y, Zz, H, S = [v[ok] for v in (nm, X, Y, Zz, H, S)]; n = len(X); info = {k: json.load(open(os.path.join(DATA, 'imp_%s.json' % k))) for k in set(nm) if os.path.exists(os.path.join(DATA, 'imp_%s.json' % k))}
# --- how closely each stands among others: light comes only from above in a dense wood
Kt = cKDTree(np.column_stack([X, Y])); crowd = np.zeros(n); dd, ii = Kt.query(np.column_stack([X, Y]), k=9, distance_upper_bound=13.0, workers=2)
for c in range(1, 9): g_ = ii[:, c] < n; j = np.where(g_, ii[:, c], 0); crowd += g_ * np.clip(H[j] / H - 0.35, 0, 1) * ss(13.0, 4.0, np.where(g_, dd[:, c], 99))
crowd = np.clip(crowd / 3.6, 0, 1); bush = np.char.startswith(nm.astype(str), 'thorn'); snow = np.clip(1.0 + 0.16 * R.normal(size=n) - 0.45 * (R.rand(n) < 0.10) * R.rand(n), 0.45, 1.25); conifer = np.isin(np.array([q[:4] for q in nm.astype(str)]), ['spru', 'near', 'pine']); snow = snow * np.where(conifer | bush, 1.0, 0.84); tone = R.uniform(0.75, 1.3, n)
np.savez(os.path.join(DATA, 'places.npz'), name=nm.astype('U12'), x=X, y=Y, z=Zz - 0.02 * H * np.where(bush, 11.0, 1.0), h=H * np.where(bush, 1.18, 1.0), yaw=R.rand(n) * 2 * math.pi, build=np.where(bush, R.uniform(0.9, 1.3, n), R.uniform(0.86, 1.16, n)), seed=R.rand(n), snow=snow, crowd=crowd, tone=tone)
u, c = np.unique(nm, return_counts=True); print('all', n, dict(zip(u.tolist(), c.tolist())), 'crowd', np.percentile(crowd, [5, 25, 50, 75, 95]).round(2)); print('PLACES OK')
