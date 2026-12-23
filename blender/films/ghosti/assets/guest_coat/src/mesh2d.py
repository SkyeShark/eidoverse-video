"""mesh2d.py: a flat pattern piece -> an even triangle mesh; seams get the same number of points on both sides, so sewing is point to point"""
import numpy as np
from scipy.spatial import Delaunay, cKDTree
from pattern import resample, length
from matplotlib.path import Path
def mesh(edges, n, h, its=24, seed=0, dens=None):
    """edges: [(name, curve)] a loop; n: {name: segments}; h: the triangles' side; dens(p) -> local side / h. -> V (n, 2), T, {name: the points of that edge in order}"""
    B, ids, k = [], {}, 0
    for nm, c in edges: q = resample(c, n[nm]); B.append(q[:-1]); ids[nm] = np.arange(k, k + n[nm] + 1); k += n[nm]
    B = np.concatenate(B); ids[edges[-1][0]] = np.append(ids[edges[-1][0]][:-1], 0); poly = Path(np.concatenate([B, B[:1]])); lo, hi = B.min(0) - h, B.max(0) + h; rng = np.random.default_rng(seed)
    r = np.arange(lo[1], hi[1], h * .866); P = np.concatenate([np.stack([np.arange(lo[0], hi[0], h) + (i % 2) * h * .5, np.full(len(np.arange(lo[0], hi[0], h)), y)], 1) for i, y in enumerate(r)]); P = P + rng.normal(0, h * .02, P.shape); P = P[poly.contains_points(P)]; bt = cKDTree(np.concatenate([resample(np.stack([B[i], B[(i + 1) % len(B)]]), 3)[:-1] for i in range(len(B))])); P = P[bt.query(P)[0] > h * .62]
    if dens is not None:                                                                       # finer where it is asked for: extra points, spread by the smoothing
        d = dens(P); X = [P]
        for q in range(2): m = rng.random(len(P)) < (1 / d ** 2 - 1) / 2; X.append(P[m] + rng.normal(0, h * .3, (m.sum(), 2)))
        P = np.concatenate(X); P = P[poly.contains_points(P)]; P = P[bt.query(P)[0] > h * .45]
    nb = len(B); V = np.concatenate([B, P])
    def tris(V): T = Delaunay(V).simplices; c = V[T].mean(1); T = T[poly.contains_points(c)]; a = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]) if False else (V[T[:, 1], 0] - V[T[:, 0], 0]) * (V[T[:, 2], 1] - V[T[:, 0], 1]) - (V[T[:, 1], 1] - V[T[:, 0], 1]) * (V[T[:, 2], 0] - V[T[:, 0], 0]); T = T[np.abs(a) > h * h * .02]; a = a[np.abs(a) > h * h * .02]; T[a < 0] = T[a < 0][:, ::-1]; return T
    for it in range(its):                                                                       # each point goes to the middle of its cell
        if it % 4 == 0: T = tris(V)
        a = V[T]; c = a.mean(1); A = np.abs((a[:, 1, 0] - a[:, 0, 0]) * (a[:, 2, 1] - a[:, 0, 1]) - (a[:, 1, 1] - a[:, 0, 1]) * (a[:, 2, 0] - a[:, 0, 0])); S = np.zeros_like(V); W = np.zeros(len(V))
        for j in range(3): np.add.at(S, T[:, j], c * A[:, None]); np.add.at(W, T[:, j], A)
        N = S / np.maximum(W, 1e-12)[:, None]; V[nb:] += (N[nb:] - V[nb:]) * .8
    return V, tris(V), ids
def quality(V, T): e = np.stack([np.linalg.norm(V[T[:, i]] - V[T[:, (i + 1) % 3]], axis=1) for i in range(3)], 1); return dict(verts=len(V), tris=len(T), edge=(round(float(np.percentile(e, 1)), 3), round(float(np.median(e)), 3), round(float(np.percentile(e, 99)), 3)))
