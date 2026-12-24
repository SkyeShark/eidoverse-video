"""land_charts.py <near_LEVEL.npz> <out.npz> atlas=4096        the mountains' light mesh gets its own sheet: patches that look the same way are laid flat side by side, all at one scale. System Python."""
import sys, time, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
SRC, OUT = sys.argv[1:3]; ATLAS = int(dict(a.split('=') for a in sys.argv[3:]).get('atlas', 4096)); T0 = time.time(); d = np.load(SRC); P, N, Q = d['P'].astype('f8'), d['N'].astype('f8'), d['Q']; n = len(Q)
F = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); F = np.stack([F[:n], F[n:]], 1).reshape(-1, 3); quad = np.repeat(np.arange(n), 2)
c = N[Q].mean(1); e = np.sort(np.stack([Q[:, [0, 1, 2, 3]], Q[:, [1, 2, 3, 0]]], -1).reshape(-1, 2), 1); k = e[:, 0].astype('i8') * len(P) + e[:, 1]; o = np.argsort(k, kind='stable'); same = k[o][1:] == k[o][:-1]; a, b = o[:-1][same] // 4, o[1:][same] // 4      # quads that share an edge
A = coo_matrix((np.ones(2 * len(a), 'f4'), (np.r_[a, b], np.r_[b, a])), (n, n)).tocsr()
for _ in range(9): c = c + A @ c; c /= np.maximum(np.linalg.norm(c, axis=1, keepdims=True), 1e-9)      # the lie of the ground, small bumps ignored
lab = lambda v: np.abs(v).argmax(1) * 2 + (np.take_along_axis(v, np.abs(v).argmax(1)[:, None], 1)[:, 0] < 0); L = lab(c)
for _ in range(12):      # crumbs join what surrounds them
    V = np.stack([A @ (L == j).astype('f4') for j in range(6)], 1); V[np.arange(n), L] += .6; ok = np.stack([(N[Q].mean(1) * s).sum(1) > -.25 for s in np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]])], 1); L = np.where(ok, V, -1).argmax(1)
s = L[a] == L[b]; nc, C = connected_components(coo_matrix((np.ones(s.sum()), (a[s], b[s])), (n, n)), directed=False); ax = L // 2; e1, e2 = np.array([1, 0, 0]), np.array([2, 2, 1]); cf = C[quad]; corner = F.reshape(-1); vk, vi = np.unique(np.repeat(cf, 3).astype('i8') * len(P) + corner, return_inverse=True); vc, vv = vk // len(P), vk % len(P); cax = np.zeros(nc, int); cax[C] = ax; g = np.arange(len(vv)); xy = np.stack([P[vv][g, e1[cax[vc]]], P[vv][g, e2[cax[vc]]]], 1)
ctr = P[Q].mean(1); eye = np.array([0, -6., 4.]); far = np.linalg.norm(ctr - eye, axis=1); see = ((N[Q].mean(1)) * (eye - ctr)).sum(1) / np.maximum(far, 1); cnt = np.maximum(np.bincount(C, minlength=nc), 1); near = np.full(nc, 1e9); np.minimum.at(near, C, far); W = (52 / np.maximum(near, 52)) ** .85 * np.where(np.bincount(C, see, nc) / cnt < -.25, .35, 1.); xy = xy * W[vc][:, None]      # near walls get the finer grain, backs that nobody sees little
m0 = np.full((nc, 2), 1e9); np.minimum.at(m0, vc, xy); m1 = np.full((nc, 2), -1e9); np.maximum.at(m1, vc, xy); R = m1 - m0; xy = xy - m0[vc]; t = R[:, 1] > R[:, 0]; R[t] = R[t][:, ::-1]; xy = np.where(t[vc][:, None], xy[:, ::-1], xy); PAD = 3
def lay(q):
    s = np.ceil(R * q).astype(int) + 1 + 2 * PAD; o = np.lexsort((-s[:, 0], -s[:, 1])); at = np.zeros_like(s); x = y = h = 0
    if s[:, 0].max() > ATLAS: return None
    for i in o:
        if x + s[i, 0] > ATLAS: y += h; x = h = 0
        at[i] = x, y; x += s[i, 0]; h = max(h, s[i, 1])
        if y + h > ATLAS: return None
    return at
a0, a1 = .05, 60.
for _ in range(20): m = (a0 + a1) / 2; a0, a1 = (m, a1) if lay(m) is not None else (a0, m)
U = (lay(a0)[vc] + PAD + .5 + xy * a0) / ATLAS; np.savez(OUT, P=P[vv].astype('f4'), N=N[vv].astype('f4'), U=U.astype('f4'), I=vi.reshape(-1, 3).astype('i4'), **{q: d[q][vv] for q in ('sky', 'soil') if q in d.files}); print(f'CHARTS {OUT}: {len(F):,} triangles, {nc} patches, {a0:.1f} texels a metre on {ATLAS}, {time.time() - T0:.0f} s')
