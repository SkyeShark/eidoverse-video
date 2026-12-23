"""trim.py (system Python): the small things sewn to the sleeve, as real geometry seated on its cloth: the topstitching (every stitch a thread that dives into the wool at both ends), the strap, its horn button on a wound
shank, a little snow. All in the cloth's own coordinates: a place on the flat pattern (cm) and a height above the cloth's middle surface (metres)"""
import numpy as np, pattern as PT, hands as H, mesh2d as M2, detail as DT
FACE = .0014; STRAP_TOP = FACE + .0034
ss = lambda x: (lambda v: v * v * (3 - 2 * v))(np.clip(x, 0, 1))
def tube(C, T, r, sides=4, up=None):
    """rings round a line in (x cm, y cm, h m): C (n, 3); T: its direction on the flat; r (n,) metres. -> place on the flat (n * sides, 2), offsets (x, y, out), faces"""
    a = (np.arange(sides) + .5) / sides * 2 * np.pi; g = T / (np.linalg.norm(T, axis=1, keepdims=True) + 1e-12); lat = np.stack([-g[:, 1], g[:, 0]], 1); P, O = [], []
    for i in range(len(C)): o = np.stack([lat[i, 0] * np.cos(a), lat[i, 1] * np.cos(a), np.sin(a)], 1) * r[i]; o[:, 2] += C[i, 2]; P.append(np.repeat(C[i, None, :2], sides, 0)); O.append(o)
    F = []
    for i in range(len(C) - 1):
        for j in range(sides): p, q, k = i * sides + j, i * sides + (j + 1) % sides, sides; F += [(p, p + k, q), (q, p + k, q + k)]
    return np.concatenate(P), np.concatenate(O), np.array(F)
def stitches(ymin=14.0, sides=4, seed=2):
    """-> {piece: (flat places, offsets, faces, uv along the thread)}; the strap's own are given on the strap (u, v)"""
    rng = np.random.default_rng(seed); out = {}; S = DT.STITCH; t = np.array([0, .10, .30, .70, .90, 1.]); lift = np.array([-.60, -.24, -.07, -.07, -.24, -.60]) * 1e-3; w, l = H.SW * 2, H.SL + 2.35
    lines = [(p, c, FACE) for p, c, nm in DT.rows()]
    for d in (.20, .80):                                                                       # round the strap
        r_ = H.SW; a = np.linspace(-np.pi / 2, np.pi / 2, 60); arc = np.stack([r_ + np.sin(a) * (r_ - d), l - r_ + np.cos(a) * (r_ - d)], 1); lines.append(('strap', np.concatenate([PT.ln((d, .15), arc[0], 40)[:-1], arc, PT.ln(arc[-1], (w - d, .15), 40)[1:]]), STRAP_TOP))
    for p, c, h0 in lines:
        L = PT.length(c); n = int(L / S); q = PT.resample(c, n * 8); 
        for i in range(n):
            a, b = q[i * 8], q[i * 8 + 8]
            if p != 'strap' and .5 * (a[1] + b[1]) < ymin: continue
            m = rng.normal(0, .012, 2); C = np.zeros((len(t), 3)); C[:, :2] = a + (b - a) * (.03 + .94 * t[:, None]) + m; C[:, 2] = h0 + lift + rng.normal(0, .00003); T = np.repeat((b - a)[None], len(t), 0); sl = rng.normal(.05, .03); T = T @ np.array([[np.cos(sl), np.sin(sl)], [-np.sin(sl), np.cos(sl)]]); sides = 4 if p == 'strap' or a[1] > 44 else 3; r = np.full(len(t), .00021) * rng.uniform(.94, 1.06); P, O, F = tube(C, T, r, sides); o = out.setdefault(p, [[], [], [], [], 0]); o[0].append(P); o[1].append(O); o[2].append(F + o[4]); o[3].append(np.stack([np.repeat(t * S * 10 + rng.random() * 9, sides), np.tile((np.arange(sides) + .5) / sides, len(t))], 1)); o[4] += len(P)
    return {k: tuple(np.concatenate(v[i]) for i in range(4)) for k, v in out.items()}
def strap(h=.26):
    """the strap in its own coordinates (u across 0..w, v from the seam to the tip, cm) -> places (u, v), heights, faces, uv (= its place)"""
    w, l, r = H.SW * 2, H.SL + 2.35, H.SW; prof = [(-.005, -.0006), (.0, .0010), (.018, .0021), (.060, .0029), (.13, .0033), (.24, .0034)]
    def ring(d): a = np.linspace(-np.pi / 2, np.pi / 2, 25); arc = np.stack([r + np.sin(a) * (r - d), l - r + np.cos(a) * (r - d)], 1); n = int(round((l - r) / h)); return np.concatenate([PT.ln((d, 0), arc[0], n + 1)[:-1], arc, PT.ln(arc[-1], (w - d, 0), n + 1)[1:]])
    R = [ring(d) for d, _ in prof]; k = len(R[0]); V = np.concatenate(R); Z = np.concatenate([np.full(k, z) for _, z in prof]); F = []
    for i in range(len(R) - 1):
        for j in range(k - 1): p = i * k + j; F += [(p, p + 1, p + k), (p + 1, p + k + 1, p + k)]
    E = R[-1]; nb = k; iv, it, ids = M2.mesh([('b', E), ('s', PT.ln(E[-1], E[0], 10))], dict(b=k - 1, s=int(round(w / h))), h); bnd = np.arange((len(R) - 1) * k, len(R) * k)
    # the inner mesh samples its rim evenly; use the ring's own points there
    d = np.linalg.norm(iv[ids['b']][:, None] - E[None], axis=2).argmin(1); mp = np.full(len(iv), -1); mp[ids['b']] = bnd[d]; new = np.where(mp < 0)[0]; mp[new] = len(V) + np.arange(len(new)); V = np.concatenate([V, iv[new]]); Z = np.concatenate([Z, np.full(len(new), prof[-1][1])]); g = mp[it]; ok = (g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2]); g = g[ok]; a = (V[g[:, 1]] - V[g[:, 0]]); b = (V[g[:, 2]] - V[g[:, 0]]); fl = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0] < 0; g[fl] = g[fl][:, ::-1]; f = np.array(F); a = (V[f[:, 1]] - V[f[:, 0]]); b = (V[f[:, 2]] - V[f[:, 0]]); fl = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0] < 0; f[fl] = f[fl][:, ::-1]
    Z = FACE + Z * ss((V[:, 1] + .12) / .5) - .0006 * (1 - ss(V[:, 1] / .5)); return V, Z, np.concatenate([f, g])
def on_sleeve(uv): u, v = uv[:, 0], uv[:, 1]; return np.stack([H.strap_at() - v, H.SY - H.SW + u], 1)
def button(R=.0115, seed=1, k=1.):
    """four holes, a turned rim, a dished middle; local metres, z out. -> V, F, part (0 horn, 1 thread)"""
    rng = np.random.default_rng(seed); q_ = R / .0115; hr, hd = .00115, .0021; holes = [(sx * hd, sy * hd) for sx in (1, -1) for sy in (1, -1)]; pts = [np.zeros((1, 2))]
    for i, r in enumerate(np.concatenate([np.linspace(.0004, .0046, int(13 / k ** .6)), np.linspace(.0050, .0102, int(12 / k)), [.0106, .0109, .0112, .01145, .0115]]) * np.array([1.])): r = r if r < .0047 else .0047 + (r - .0047) * (R - .0047) / .0068; n = max(8, int(2 * np.pi * r / ((.00036 * k ** .6) if r < .0047 else .00055 * k))); a = (np.arange(n) + .5 * (i % 2)) / n * 2 * np.pi; pts.append(np.stack([np.cos(a), np.sin(a)], 1) * r)
    P = np.concatenate(pts); from scipy.spatial import Delaunay; F = Delaunay(P).simplices; r = np.hypot(P[:, 0], P[:, 1]); prof = np.interp(r, np.array([0, .0030, .0052, .0072, .0085, .0095, .0104, .0110, .01135, .0115]) * q_, [.0024, .00245, .0027, .0033, .00365, .0038, .0037, .0032, .0025, .0017]); d = np.min([np.hypot(P[:, 0] - x, P[:, 1] - y) for x, y in holes], 0); z = prof - .0022 * ss((hr + .00022 - d) / .00044) - .00012 * np.exp(-((d - hr - .0004) / .0003) ** 2) + .00004 * np.sin(r * 9000); V = np.concatenate([P, z[:, None]], 1); a = V[F[:, 1]] - V[F[:, 0]]; b = V[F[:, 2]] - V[F[:, 0]]; fl = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0] < 0; F[fl] = F[fl][:, ::-1]
    rim = np.where(r > R - 1e-6)[0]; rim = rim[np.argsort(np.arctan2(P[rim, 1], P[rim, 0]))]; k = len(rim); lay = [rim]                                       # the edge and the back
    for s_, zz in ((.985, .0009), (.93, .00035), (.80, .0), (.30, -.0001)): lay.append(np.arange(len(V), len(V) + k)); V = np.concatenate([V, np.concatenate([P[rim] * s_, np.full((k, 1), zz)], 1)])
    q = []
    for A, B in zip(lay[:-1], lay[1:]):
        for j in range(k): p0, p1, r0, r1 = A[j], A[(j + 1) % k], B[j], B[(j + 1) % k]; q += [(p0, r0, p1), (p1, r0, r1)]
    F = np.concatenate([F, np.array(q)]); part = np.zeros(len(F), int)
    def rope(C, rr, sides=6):
        C = np.asarray(C, float); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); up = np.array([.13, .21, 1.]); X = np.cross(T, up); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(X, T); a = np.arange(sides) / sides * 2 * np.pi; W = (C[:, None] + (X[:, None] * np.cos(a)[None, :, None] + Y[:, None] * np.sin(a)[None, :, None]) * rr).reshape(-1, 3); f = []
        for i in range(len(C) - 1):
            for j in range(sides): p, s_ = i * sides + j, i * sides + (j + 1) % sides; f += [(p, s_, p + sides), (s_, s_ + sides, p + sides)]
        return W, np.array(f)
    def add(W, f): nonlocal V, F, part; F = np.concatenate([F, f + len(V)]); V = np.concatenate([V, W]); part = np.concatenate([part, np.ones(len(f), int)])
    for sy in (1, -1):                                                                          # two bars of four strands
        for s_ in range(5 if k < 2 else 3): o = (s_ - (2 if k < 2 else 1)) * (.00034 if k < 2 else .0005) + rng.normal(0, .00004); t = np.linspace(-1, 1, 9); C = np.stack([t * hd * (1 + .06 * rng.normal()), np.full(9, sy * hd + o * (1 - .25 * np.abs(t))), .0024 + .00052 * (1 - np.abs(t) ** 3.5) - .0012 * np.clip(np.abs(t) - .82, 0, 1) / .18 + (.00016 if s_ % 2 else 0)], 1); add(*rope(C, .00021))
    t = np.linspace(0, 6.5 * 2 * np.pi, 90 if k < 2 else 40); add(*rope(np.stack([np.cos(t) * .0017, np.sin(t) * .0017, -.0016 + .0018 * t / t[-1] * 1.0], 1), .00023, 5)); return V, F, part
def shards(n, rng, size=(.0003, .0009)):
    """little crystals of snow: a few flat splinters thrown together -> offsets (n grains), faces"""
    base = np.array([(1, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0), (0, -1, 0), (0, 0, -1)], float); fc = np.array([(0, 1, 2), (1, 3, 2), (3, 4, 2), (4, 0, 2), (1, 0, 5), (3, 1, 5), (4, 3, 5), (0, 4, 5)]); O, F, G_, k = [], [], [], 0
    for g in range(n):
        s = rng.lognormal(np.log(size[0] * 1.5), .35); s = min(s, size[1])
        for j in range(rng.integers(2, 5)): q = np.linalg.qr(rng.normal(size=(3, 3)))[0]; v = (base * rng.uniform((.5, .5, .15), (1, 1, .45)) * s * .62) @ q + rng.normal(0, s * .35, 3) * (1, 1, .5) + (0, 0, s * .30); O.append(v); F.append(fc + k); G_.append(np.full(6, g)); k += 6
    return np.concatenate(O), np.concatenate(F), np.concatenate(G_)
def drops(n, rng, seg=8):
    O, F, G_, k = [], [], [], 0; rows = [(1.0, -.05), (.96, .28), (.74, .62), (.36, .84)]
    for g in range(n):
        s = rng.uniform(.00025, .0007); a = np.arange(seg) / seg * 2 * np.pi; v = [np.stack([np.cos(a) * r * s, np.sin(a) * r * s, np.full(seg, z * s * .8)], 1) for r, z in rows] + [np.array([[0, 0, .9 * s * .8]])]; f = []
        for i in range(len(rows) - 1):
            for j in range(seg): p, q = i * seg + j, i * seg + (j + 1) % seg; f += [(p, q, p + seg), (q, q + seg, p + seg)]
        c = len(rows) * seg; f += [(c - seg + j, c - seg + (j + 1) % seg, c) for j in range(seg)]; v = np.concatenate(v); O.append(v); F.append(np.array(f) + k); G_.append(np.full(len(v), g)); k += len(v)
    return np.concatenate(O), np.concatenate(F), np.concatenate(G_)
