"""mesh makers in numpy: boards with worn round edges, stones, tubes, swept skins. All return (V, F quads, UV per vertex, extra dict)"""
import numpy as np, math
import hk
class Part:
    def __init__(s): s.V, s.F, s.U, s.A, s.n = [], [], [], {}, 0
    def add(s, V, F, U=None, **attr):
        V = np.asarray(V, float); k = len(V); s.V.append(V); s.F.append(np.asarray(F, int) + s.n); s.U.append(np.zeros((k, 2)) if U is None else np.asarray(U, float))
        for a in set(s.A) | set(attr):
            if a not in s.A: s.A[a] = [np.zeros(s.n)] if s.n else []
            v = attr.get(a, 0.0); s.A[a].append(np.full(k, float(v)) if np.isscalar(v) else np.asarray(v, float))
        s.n += k; return s
    def get(s): return np.vstack(s.V), np.vstack(s.F), np.vstack(s.U), {k: np.concatenate(v) for k, v in s.A.items()}
def rot(ax, a):
    c, s = math.cos(a), math.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def loft(rings, close=True, cap=True):
    """rings (n, m, 3) -> quads; caps as fans of quads folded on a centre point"""
    R = np.asarray(rings, float); n, m = R.shape[:2]; V = R.reshape(-1, 3); q = []; mm = m if close else m - 1
    i, j = np.meshgrid(np.arange(n - 1), np.arange(mm), indexing='ij'); j2 = (j + 1) % m; q.append(np.stack([i * m + j, i * m + j2, (i + 1) * m + j2, (i + 1) * m + j], -1).reshape(-1, 4))
    if cap and close:
        for k, base in ((0, 0), (n - 1, (n - 1) * m)):
            c = len(V); V = np.vstack([V, R[k].mean(0)]); a = np.arange(m); b = (a + 1) % m; f = np.stack([np.full(m, c), base + b, base + a, base + a], -1) if k == 0 else np.stack([np.full(m, c), base + a, base + b, base + b], -1); q.append(f)
    return V, np.vstack(q)
_seams = [i / 13.0 for i in range(13)]
def board(L, W, T, r=0.004, rng=None, warp=0.004, seams=None, tl=2.4, ends=0.006, step=0.35, strip=None):
    """a sawn board along +x (0..L), width y, thickness z, its arrises worn round; UV takes one plank of a plank texture, its grain along the board"""
    rng = rng or np.random; seams = seams or _seams; r = min(r, T * 0.45, W * 0.45); a = np.linspace(0, math.pi / 2, 4); prof = []
    for sx, sy, ph in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        c = np.array([sx * (W / 2 - r), sy * (T / 2 - r)]); arc = np.stack([np.cos(a + ph * math.pi / 2), np.sin(a + ph * math.pi / 2)], 1) * r + c; prof += list(arc)
    P = np.array(prof); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.vstack([P, P[:1]]), axis=0), axis=1))][:-1]; n = max(2, int(L / step)) + 1; xs = np.r_[0.0, 0.0015, ends, np.linspace(ends * 2, L - ends * 2, n), L - ends, L - 0.0015, L]; ins = np.r_[r * 1.0, r * 0.35, 0.0, np.zeros(n), 0.0, r * 0.35, r * 1.0]; s0 = rng.uniform(0, 99)
    by = warp * hk.noise(xs / 1.1 + s0, xs * 0 + 1.5); bz = warp * hk.noise(xs / 0.9 + s0, xs * 0 + 7.5); tw = 0.02 * hk.noise(xs / 1.3 + s0, xs * 0 + 3.5) * (warp / 0.004); wv = 1 + 0.02 * hk.noise(xs / 0.5 + s0, xs * 0 + 11.5); rings = []
    for x, i, y0, z0, t, w in zip(xs, ins, by, bz, tw, wv):
        q = P * np.array([(W / 2 - i) / (W / 2) * w, (T / 2 - i) / (T / 2)]); c, s = math.cos(t), math.sin(t); rings.append(np.stack([np.full(len(P), x), y0 + q[:, 0] * c - q[:, 1] * s, z0 + q[:, 0] * s + q[:, 1] * c], 1))
    V, F = loft(np.array(rings)); k = rng.randint(0, len(seams) - 1) if strip is None else strip; v0, v1 = seams[k], seams[(k + 1)]; pad = (v1 - v0) * 0.07; u0 = rng.uniform(0, 1); m = len(P); y = np.clip(P[:, 0] / W + 0.5, 0, 1); vv = v0 + pad + (v1 - v0 - 2 * pad) * (0.08 + 0.84 * y) + np.where(P[:, 1] > 0, 0, 0.0)
    U = np.array([[u0 + x / tl, v] for x in xs for v in vv] + [[u0, (v0 + v1) / 2], [u0 + L / tl, (v0 + v1) / 2]]); edge = np.tile((np.abs(P[:, 0]) > W / 2 - r * 1.2) & (np.abs(P[:, 1]) > T / 2 - r * 1.2), len(xs)).astype(float); return V, F, U, dict(edge=np.r_[edge, 1, 1], tone=np.full(len(V), rng.uniform(-1, 1)))
def place(V, M=None, t=(0, 0, 0)): return (V @ np.asarray(M).T if M is not None else V) + np.asarray(t)
def tube(P, rad, m=12, cap=True):
    P = np.asarray(P, float); rad = np.broadcast_to(rad, len(P)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; u = np.cross(T[0], [0.31, 0.95, 0.05]); u /= np.linalg.norm(u); R = []; a = np.arange(m) / m * 2 * math.pi
    for i in range(len(P)): u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u) + 1e-12; w = np.cross(T[i], u); R.append(P[i] + rad[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    return loft(np.array(R), True, cap)
_cube = None
def cube_sphere(n=7):
    global _cube
    if _cube is None or _cube[0] != n:
        g = np.linspace(-1, 1, n); V, F = [], []
        for ax in range(3):
            for s in (-1, 1):
                a, b = np.meshgrid(g, g, indexing='ij'); p = np.empty((n * n, 3)); p[:, ax] = s; p[:, (ax + 1) % 3] = a.ravel(); p[:, (ax + 2) % 3] = b.ravel(); k = sum(len(v) for v in V); i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing='ij'); q = k + i * n + j; f = np.stack([q, q + n, q + n + 1, q + 1], -1).reshape(-1, 4); V.append(p); F.append(f if s > 0 else f[:, ::-1])
        V, F = np.vstack(V), np.vstack(F); _, ui, inv = np.unique(np.round(V * 1e5).astype(int), axis=0, return_index=True, return_inverse=True); _cube = (n, V[ui], inv.ravel()[F])
    return _cube[1].copy(), _cube[2]
def stone(sz, rng, n=7, p=4.2, rough=0.10, facets=3):
    """a field stone: a worn block, a few split faces, its own lumps"""
    V, F = cube_sphere(n); d = V / np.linalg.norm(V, axis=1)[:, None]; r = 1 / np.power((np.abs(d) ** p).sum(1), 1 / p); X = d * r[:, None]
    for _ in range(facets): m = rng.normal(size=3); m /= np.linalg.norm(m); c = rng.uniform(0.80, 1.02); e = X @ m - c; X -= np.maximum(e, 0)[:, None] * m * 0.9
    s = rng.uniform(0, 500); X *= (1 + rough * (hk.noise(X[:, 0] * 1.4 + s, X[:, 1] * 1.4 + X[:, 2] * 0.9) + 0.5 * hk.noise(X[:, 1] * 3.1 + s, X[:, 2] * 3.1 - X[:, 0])))[:, None]; return X * np.asarray(sz) / 2, F
