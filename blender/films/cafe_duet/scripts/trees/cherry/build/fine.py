"""The fine parts, modelled leaf by leaf and needle by needle in metres: what the cards are baked from. Colours are linear albedo.
A part grows along +x from the origin (where it sits on its branch), z up. Every maker returns a Fine."""
import numpy as np, math
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
class Fine:
    """a soup under construction: points, triangles, normals, colour, light let through, and whose side counts (two = a leaf: its normal turns to the viewer)"""
    def __init__(s): s.p = [[], [], [], [], [], []]; s.n = 0
    def add(s, V, F, N, C, T=0.0, two=0):
        V = np.asarray(V, np.float32).reshape(-1, 3); n = len(V); full = lambda q, w: np.broadcast_to(np.asarray(q, np.float32), (n, w) if w > 1 else (n,))
        for a, b in zip(s.p, (V, np.asarray(F).reshape(-1, 3) + s.n, np.asarray(N, np.float32).reshape(-1, 3), full(C, 3), full(T, 1), np.full(len(np.asarray(F).reshape(-1, 3)), two, np.int8))): a.append(b)
        s.n += n; return s
    def done(s): s.V, s.F, s.N, s.C, s.T, s.two = [np.concatenate(q) for q in s.p]; return s
def sweep(P, r, m=6, close=True):
    """one tube along P (n,3) with radii r -> V, F, N"""
    P = np.asarray(P, float); n = len(P); r = np.broadcast_to(np.asarray(r, float), (n,)); T = nrm(np.gradient(P, axis=0)); a = np.array([0, 0, 1.0]) if abs(T[0, 2]) < 0.9 else np.array([1.0, 0, 0]); X = np.empty_like(P); X[0] = nrm(np.cross(a, T[0]))
    for i in range(1, n): X[i] = nrm(X[i - 1] - T[i] * (X[i - 1] @ T[i]))
    Y = np.cross(T, X); t = np.arange(m) / m * 2 * math.pi; N = X[:, None] * np.cos(t)[None, :, None] + Y[:, None] * np.sin(t)[None, :, None]; V = P[:, None] + N * r[:, None, None]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing='ij'); q = i * m + j; k = i * m + (j + 1) % m; F = np.stack([np.stack([q, k, k + m], -1), np.stack([q, k + m, q + m], -1)], 2).reshape(-1, 3); return V.reshape(-1, 3), F, N.reshape(-1, 3)
def strands(B, D, L, W, bend, S=3, m=3, taper=0.35):
    """many needles or blades at once: base B (k,3), heading D, length L, width W, bend (k,3) added to the heading along the way"""
    k = len(B); t = np.linspace(0, 1, S); D = nrm(D); H = nrm(D[:, None] + bend[:, None] * t[None, :, None]); step = (L / (S - 1))[:, None, None]; P = np.concatenate([B[:, None], B[:, None] + np.cumsum((H[:, 1:] + H[:, :-1]) * 0.5 * step, 1)], 1); a = np.where(np.abs(D[:, 2:3]) < 0.9, np.array([[0, 0, 1.0]]), np.array([[1.0, 0, 0]])); X = nrm(np.cross(a, D)); X = nrm(X[:, None] - H * (X[:, None] * H).sum(-1, keepdims=True)); Y = np.cross(H, X)
    an = np.arange(m) / m * 2 * math.pi; N = X[:, :, None] * np.cos(an)[None, None, :, None] + Y[:, :, None] * np.sin(an)[None, None, :, None]; w = (W[:, None] * 0.5 * (1 - (1 - taper) * np.clip((t - 0.72) / 0.28, 0, 1)[None]))[:, :, None, None]; V = P[:, :, None] + N * w; i, s, j = np.meshgrid(np.arange(k), np.arange(S - 1), np.arange(m), indexing='ij'); q = (i * S + s) * m; a_, b_ = q + j, q + (j + 1) % m; F = np.stack([np.stack([a_, b_, b_ + m], -1), np.stack([a_, b_ + m, a_ + m], -1)], 3).reshape(-1, 3); return V.reshape(-1, 3), F, N.reshape(-1, 3), P
def bent(p0, d0, L, up, R, n=7, wob=0.10, side=None):
    """a shoot: starts along d0, wobbles, is drawn to the heading `up` (vector with weight as its length) along the way"""
    P = [np.asarray(p0, float)]; d = nrm(np.asarray(d0, float))
    for i in range(n - 1): d = nrm(d + (np.asarray(up, float) + R.normal(size=3) * wob) / (n - 1)); P.append(P[-1] + d * L / (n - 1))
    return np.array(P)
def along(P, t):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; x = np.asarray(t) * d[-1]; q = np.stack([np.interp(x, d, P[:, i]) for i in range(3)], -1); i = np.clip(np.searchsorted(d, x) - 1, 0, len(P) - 2); return q, nrm(P[i + 1] - P[i])

# ---- the Huangshan pine: two needles to a sheath, 6 to 9 cm, stiff; brushes that stand up at the ends of flat, forking twigs; in spring pale candles
def needles(f, R, P, bare, dens=54, ln=0.098, wd=0.0016, young=0.0, dead=0.0):
    """a brush along the outer part of the shoot P: old needles stand out, the last ones point on"""
    L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = max(6, int(dens * (1 - bare) * L / 0.10)); t = bare + (1 - bare) * (np.arange(n) + R.rand(n)) / n; B, T = along(P, np.clip(t, 0, 1)); ph = np.arange(n) * 2.39996 + R.normal(size=n) * 0.35 + R.rand() * 6.28; a = np.where(np.abs(T[:, 2:3]) < 0.9, np.array([[0, 0, 1.0]]), np.array([[1.0, 0, 0]])); X = nrm(np.cross(a, T)); Y = np.cross(T, X); u = (t - bare) / (1 - bare); out = X * np.cos(ph)[:, None] + Y * np.sin(ph)[:, None]
    ang = np.radians(64 - 42 * u ** 1.3 + R.normal(size=n) * 9); Vs = []
    for k in (-1, 1):
        d = T * np.cos(ang)[:, None] + out * np.sin(ang)[:, None]; tw = np.cross(d, out) * k * R.uniform(0.03, 0.13, n)[:, None]; l = ln * R.uniform(0.78, 1.12, n) * (0.80 + 0.20 * np.sin(np.pi * np.clip(u * 0.9 + 0.1, 0, 1))); V, F, N, Pn = strands(B + out * 0.002, d + tw, l, np.full(n, wd) * R.uniform(0.85, 1.15, n), T * R.uniform(-0.05, 0.42, n)[:, None] + np.array([0, 0, -0.06]) + R.normal(size=(n, 3)) * 0.05)
        q = np.clip(0.18 + 0.62 * u ** 1.2 + 0.17 * R.normal(size=n) + young, 0, 1.15)[:, None]; c = np.array([0.033, 0.047, 0.026]) * (1 - q) + np.array([0.158, 0.200, 0.078]) * q; old = R.rand(n) < 0.012 + dead + 0.05 * (u < 0.08); c[old] = np.array([0.20, 0.095, 0.034]) * R.uniform(0.6, 1.2, (old.sum(), 1)); c = np.repeat(c, 9, 0); c[0::9] *= 0.45; c[1::9] *= 0.45; c[2::9] *= 0.45; c[6::9] *= 1.18; c[7::9] *= 1.18; c[8::9] *= 1.18; tip = Pn[:, -1]
        dome = nrm(np.repeat(Pn, 3, 1).reshape(-1, 3) - (P[-1] - T[-1] * 0.05)); f.add(V, F, nrm(N * 0.45 + dome * 0.68), c, 0.55)
def cone(f, R, p, d, L=0.042):
    """a woody cone: scales in spirals"""
    d = nrm(np.asarray(d, float)); X = nrm(np.cross(d, [0.3, 0.2, 1.0])); Y = np.cross(d, X); n = 90; t = (np.arange(n) + 0.5) / n; ph = np.arange(n) * 2.39996; r = L * 0.42 * np.sin(np.pi * np.clip(t * 0.92 + 0.06, 0, 1)) ** 0.8; B = p + d * (t * L)[:, None]; out = X * np.cos(ph)[:, None] + Y * np.sin(ph)[:, None]
    V, F, N, _ = strands(B + out * (r * 0.35)[:, None], out + d * 0.75, r * 0.95 + 0.002, np.full(n, 0.0075), np.zeros((n, 3)), 2, 4, 0.8); c = np.array([0.105, 0.066, 0.040]) * np.repeat(R.uniform(0.7, 1.35, n), 8)[:, None]; f.add(V, F, nrm(N + np.repeat(out, 8, 0)), c)
def candle(f, R, p, d, L):
    n = 5; P = bent(p, d, L, [0, 0, 0.5], R, n, 0.05); V, F, N = sweep(P, np.array([0.0030, 0.0036, 0.0034, 0.0026, 0.0008]) * (0.8 + L * 5), 6); f.add(V, F, N, np.array([0.235, 0.205, 0.095]) * R.uniform(0.75, 1.15), 0.2); k = int(L * 900); t = R.rand(k); B, T = along(P, t); o = nrm(R.normal(size=(k, 3))); o = nrm(o - T * (o * T).sum(1, keepdims=True)); V, F, N, _ = strands(B, T + o * 0.55, np.full(k, 0.006), np.full(k, 0.0014), np.zeros((k, 3)), 2); f.add(V, F, N, np.array([0.31, 0.27, 0.14]), 0.4)
BARKY = np.array([0.075, 0.052, 0.036])
def pine_spray(seed, flat=1.0, size=1.0, bare=False, cones=1, upright=0.0):
    """the end of a pine bough: a twig that forks at each year's node, the forks lie in one plane, their ends turn up into brushes"""
    R = np.random.RandomState(seed); f = Fine(); S = size; main = bent((0, 0, 0), (1, R.normal() * 0.10, 0.02 + 0.5 * upright), 0.27 * S, (0, 0, 0.10 + 0.5 * upright), R, 9, 0.30); shoots = []; fat = 1.7 if bare else 1.0; wood = [(main, 0.0050 * fat, 0.0030 * fat)]
    for t, k, l0 in ((0.30, 2, 0.170), (0.62, 3, 0.150), (0.84, 2, 0.120), (1.0, 3, 0.105)):
        p, T = along(main, np.array([min(t + R.normal() * 0.03, 1.0)])); p, T = p[0], T[0]; side = np.cross([0, 0, 1.0], T); a0 = R.choice([-1, 1])
        for i in range(k):
            s = a0 * (1 if i % 2 == 0 else -1); az = np.radians((62 - 34 * (t > 0.95) - 8 * i) * (1 if t < 0.95 or i < 2 else 0.1) + R.normal() * 9); el = np.radians(12 + 22 * R.rand() + 26 * (i == 2)) / flat; d = T * math.cos(az) + side * s * math.sin(az) + np.array([0, 0, math.sin(el)]); L = l0 * S * R.uniform(0.78, 1.16); P = bent(p, d, L, (0, 0, 1.05 + 0.5 * R.rand()), R, 8, 0.35); wood.append((P, 0.0034 * fat, 0.0020 * fat)); shoots.append((P, L))
            if L > 0.115 * S and R.rand() < 0.85: q, Tq = along(P, np.array([R.uniform(0.35, 0.55)])); d2 = Tq[0] * 0.75 - side * s * R.uniform(0.3, 0.8) * (1 if R.rand() < 0.35 else -1) + np.array([0, 0, 0.25]); P2 = bent(q[0], d2, L * R.uniform(0.52, 0.72), (0, 0, 1.1), R, 6, 0.3); wood.append((P2, 0.0027, 0.0018)); shoots.append((P2, L * 0.62))
    for P, r0, r1 in wood: r = np.linspace(r0, r1, len(P)) * (1 + 0.12 * R.normal(size=len(P))); V, F, N = sweep(P, r, 6); f.add(V, F, N, (np.array([0.115, 0.098, 0.082]) if bare else BARKY) * np.repeat(R.uniform(0.7, 1.25, len(P)), 6)[:, None])
    if not bare:
        for i, (P, L) in enumerate(shoots):
            needles(f, R, P, max(0.0, 1 - 0.105 * R.uniform(0.85, 1.15) / L), ln=0.096 * S ** 0.5, young=0.12 * R.normal())
            if R.rand() < 0.30: candle(f, R, P[-1], P[-1] - P[-2] + np.array([0, 0, 0.02]), R.uniform(0.022, 0.055))
        for _ in range(cones): i = R.randint(len(shoots)); p, T = along(shoots[i][0], np.array([0.25])); cone(f, R, p[0], T[0] * 0.3 + np.array([R.normal() * 0.6, R.normal() * 0.6, -0.5]))
    else:
        for P, r0, r1 in wood[1:]:
            for _ in range(5): p, T = along(P, np.array([R.uniform(0.2, 0.98)])); d = T[0] + R.normal(size=3) * 0.8; Q = bent(p[0], d, R.uniform(0.02, 0.06), (0, 0, 0.6), R, 4, 0.5); V, F, N = sweep(Q, np.linspace(0.0024, 0.0013, 4), 4); f.add(V, F, N, np.array([0.125, 0.108, 0.092]))
    return f.done()
