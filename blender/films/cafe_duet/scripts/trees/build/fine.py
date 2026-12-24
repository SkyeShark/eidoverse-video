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

# (colours measured against photographs in fog and in sun: the needles are nearly grey, mean .10 of an even sky)
# ---- the Huangshan pine: two needles to a sheath, 6 to 9 cm, stiff; brushes that stand up at the ends of flat, forking twigs; in spring pale candles
def needles(f, R, P, bare, dens=54, ln=0.098, wd=0.0016, young=0.0, dead=0.0):
    """a brush along the outer part of the shoot P: old needles stand out, the last ones point on"""
    L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = max(6, int(dens * (1 - bare) * L / 0.10)); t = bare + (1 - bare) * (np.arange(n) + R.rand(n)) / n; B, T = along(P, np.clip(t, 0, 1)); ph = np.arange(n) * 2.39996 + R.normal(size=n) * 0.35 + R.rand() * 6.28; a = np.where(np.abs(T[:, 2:3]) < 0.9, np.array([[0, 0, 1.0]]), np.array([[1.0, 0, 0]])); X = nrm(np.cross(a, T)); Y = np.cross(T, X); u = (t - bare) / (1 - bare); out = X * np.cos(ph)[:, None] + Y * np.sin(ph)[:, None]
    ang = np.radians(64 - 42 * u ** 1.3 + R.normal(size=n) * 9); Vs = []
    for k in (-1, 1):
        d = T * np.cos(ang)[:, None] + out * np.sin(ang)[:, None]; tw = np.cross(d, out) * k * R.uniform(0.03, 0.13, n)[:, None]; l = ln * R.uniform(0.78, 1.12, n) * (0.80 + 0.20 * np.sin(np.pi * np.clip(u * 0.9 + 0.1, 0, 1))); V, F, N, Pn = strands(B + out * 0.002, d + tw, l, np.full(n, wd) * R.uniform(0.85, 1.15, n), T * R.uniform(-0.05, 0.42, n)[:, None] + np.array([0, 0, -0.06]) + R.normal(size=(n, 3)) * 0.05)
        q = np.clip(0.18 + 0.62 * u ** 1.2 + 0.17 * R.normal(size=n) + young, 0, 1.15)[:, None]; c = np.array([0.027, 0.035, 0.023]) * (1 - q) + np.array([0.226, 0.262, 0.134]) * q; old = R.rand(n) < 0.012 + dead + 0.05 * (u < 0.08); c[old] = np.array([0.20, 0.095, 0.034]) * R.uniform(0.6, 1.2, (old.sum(), 1)); c = np.repeat(c, 9, 0); c[0::9] *= 0.45; c[1::9] *= 0.45; c[2::9] *= 0.45; c[6::9] *= 1.18; c[7::9] *= 1.18; c[8::9] *= 1.18; tip = Pn[:, -1]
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

# ---- leaves
def blade(shape=(0.45, 1.0, 1.0), width=0.4, nx=9, ny=5, fold=0.30, curl=0.18, wave=0.0, veins=0, stalk=0.06):
    """one leaf of length 1 along +x, face up: widest at shape[0], shape[1] and [2] how full it is toward foot and tip -> V, F, tone (n,): light midrib and veins, dark between"""
    t = np.linspace(0, 1, nx); a, p, q = shape; w = np.where(t < a, np.sin(np.pi / 2 * np.clip(t / a, 0, 1)) ** p, np.cos(np.pi / 2 * np.clip((t - a) / (1 - a), 0, 1)) ** q) ; w = np.maximum(w, 0.015); s = np.linspace(-1, 1, ny); X = np.repeat(t[:, None], ny, 1) * (1 - stalk) + stalk; Y = s[None] * w[:, None] * width / 2; Z = fold * np.abs(Y) - curl * X ** 2 + wave * np.sin(t * 17)[:, None] * np.abs(s)[None] * width * 0.25; tone = 1 + 0.42 * np.exp(-(s / 0.10) ** 2)[None] * np.ones((nx, 1)) - 0.10 * (np.abs(s)[None] > 0.85)
    if veins: tone = tone + 0.20 * (np.cos((X - np.abs(Y) * 0.9) * veins * 2 * np.pi) ** 8) * (np.abs(s)[None] > 0.12)
    i, j = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing='ij'); k = (i * ny + j).ravel(); F = np.concatenate([np.stack([k, k + ny, k + ny + 1], 1), np.stack([k, k + ny + 1, k + 1], 1)]); return np.stack([X, Y, Z], -1).reshape(-1, 3), F, tone.ravel()
def put_leaves(f, tpl, P, D, U, size, col, T=0.75, dome=None, k=0.35):
    """many leaves at once: foot P (n,3), heading D, face toward U, length size (n,), colour col (n,3). dome: a middle the normals lean away from (a cluster is lit as one)"""
    V, F, tone = tpl; D = nrm(np.asarray(D, float)); U = np.asarray(U, float); N = nrm(U - D * (U * D).sum(1, keepdims=True)); Y = np.cross(N, D); M = np.stack([D, Y, N], 1); n, m = len(P), len(V); W = np.einsum('vj,njk->nvk', V, M) * np.asarray(size)[:, None, None] + P[:, None]; e1, e2 = W[:, F[:, 1]] - W[:, F[:, 0]], W[:, F[:, 2]] - W[:, F[:, 0]]; fn = np.cross(e1, e2); vn = np.zeros_like(W)
    for c in range(3): np.add.at(vn, (slice(None), F[:, c]), fn)
    vn = nrm(vn); vn = np.where((vn * N[:, None]).sum(-1, keepdims=True) < 0, -vn, vn)
    if dome is not None: vn = nrm(vn * (1 - k) + nrm(W - np.asarray(dome)) * k)
    f.add(W.reshape(-1, 3), (F[None] + (np.arange(n) * m)[:, None, None]).reshape(-1, 3), vn.reshape(-1, 3), (np.asarray(col)[:, None] * tone[None, :, None]).reshape(-1, 3), T, 1)
def whorl(R, p, d, n, open_, spread=0.35, turn=None):
    """n headings round the shoot d, opening by open_ degrees (one number or a pair: inner, outer)"""
    d = nrm(np.asarray(d, float)); a = np.array([0, 0, 1.0]) if abs(d[2]) < 0.9 else np.array([1.0, 0, 0]); X = nrm(np.cross(a, d)); Y = np.cross(d, X); ph = np.arange(n) * 2.39996 + (R.rand() * 6.28 if turn is None else turn) + R.normal(size=n) * spread * 0.5; o0, o1 = open_ if hasattr(open_, '__len__') else (open_, open_); o = np.radians(np.linspace(o1, o0, n) + R.normal(size=n) * 9); out = X * np.cos(ph)[:, None] + Y * np.sin(ph)[:, None]; D = d * np.cos(o)[:, None] + out * np.sin(o)[:, None]; return D, nrm(d * np.sin(o)[:, None] - out * np.cos(o)[:, None])
mixc = lambda a, b, q: np.asarray(a) * (1 - np.asarray(q)[:, None]) + np.asarray(b) * np.asarray(q)[:, None]
def twigs(R, L, n, up=0.5, spread=48, lift=18, r=(0.0032, 0.0014), gen=2, flat=1.0):
    """a small forking shoot -> its pieces [(path, radii)] and its tips [(point, heading, length)]"""
    main = bent((0, 0, 0), (1, R.normal() * 0.1, 0.05), L, (0, 0, up * 0.5), R, 8, 0.35); W = [(main, np.linspace(r[0], r[1], 8))]; tips = [(main[-1], main[-1] - main[-2], L)]
    for i in range(n):
        t = 0.22 + 0.70 * (i + R.rand() * 0.7) / n; p, T = along(main, np.array([t])); s = 1 if i % 2 else -1; az = math.radians(spread + R.normal() * 12) * s; el = math.radians(lift + R.normal() * 16) * (1 if R.rand() < 0.8 else -0.6) / flat; T = T[0]; side = nrm(np.cross([0, 0, 1.0], T)); d = T * math.cos(az) + side * math.sin(az) + np.array([0, 0, math.sin(el)]); l = L * (0.62 - 0.30 * t) * R.uniform(0.8, 1.2); P = bent(p[0], d, l, (0, 0, up), R, 6, 0.4); W.append((P, np.linspace(r[1] * 1.4, r[1] * 0.7, 6))); tips.append((P[-1], P[-1] - P[-2], l))
        if gen > 1 and R.rand() < 0.75: q, Tq = along(P, np.array([R.uniform(0.35, 0.6)])); d2 = Tq[0] - side * s * R.uniform(0.4, 1.0) * (-1 if R.rand() < 0.3 else 1) + np.array([0, 0, 0.3]); P2 = bent(q[0], d2, l * R.uniform(0.45, 0.7), (0, 0, up), R, 5, 0.4); W.append((P2, np.linspace(r[1], r[1] * 0.6, 5))); tips.append((P2[-1], P2[-1] - P2[-2], l * 0.6))
    return W, tips
def wood_of(f, R, W, col, m=5):
    for P, r in W: V, F, N = sweep(P, r * (1 + 0.1 * R.normal(size=len(P))), m); f.add(V, F, N, np.asarray(col) * np.repeat(R.uniform(0.75, 1.2, len(P)), m)[:, None])

# ---- azalea (Rhododendron simsii): low, twiggy, small leaves crowded at the ends of fine shoots; a few plants in red flower
AZALEA = blade((0.55, 0.9, 0.9), 0.42, 7, 5, 0.35, 0.12)
def azalea(seed, bloom=0.0):
    R = np.random.RandomState(seed); f = Fine(); W, tips = twigs(R, 0.17, 6, 0.8, 50, 30, (0.0030, 0.0012)); wood_of(f, R, W, (0.095, 0.066, 0.046)); mid = np.array([0.12, 0, 0.0])
    for p, d, l in tips:
        n = R.randint(7, 11); D, U = whorl(R, p, nrm(d) + np.array([0, 0, 0.35]), n, (32, 78)); s = R.uniform(0.024, 0.038, n) * np.linspace(1.05, 0.72, n); q = np.clip(R.normal(0.35, 0.22) + np.linspace(-0.1, 0.45, n) + R.normal(size=n) * 0.10, 0, 1); put_leaves(f, AZALEA, p - nrm(d) * np.linspace(0.022, 0.0, n)[:, None], D, U, s, mixc((0.028, 0.043, 0.021), (0.140, 0.190, 0.068), q), 0.7, mid, 0.25)
    for P, r in W:                                                                         # older leaves down the shoots
        n = 7; B, T = along(P, R.uniform(0.35, 0.95, n)); D, U = whorl(R, B[0], T[0], n, 66); put_leaves(f, AZALEA, B, D + np.array([0, 0, 0.1]), U + np.array([0, 0, 0.6]), R.uniform(0.022, 0.034, n), mixc((0.026, 0.044, 0.017), (0.075, 0.105, 0.030), R.rand(n)), 0.7, mid, 0.25)
    if bloom:
        pet = blade((0.62, 0.7, 0.55), 0.62, 7, 5, 0.25, 0.45)
        for p, d, l in tips:
            if R.rand() > bloom: continue
            for _ in range(R.randint(2, 4)):
                h = nrm(nrm(d) + R.normal(size=3) * 0.55 + np.array([0.2, 0, 0.5])); b = p + h * R.uniform(0.010, 0.020); D, U = whorl(R, b, h, 5, 50, 0.1); c = np.array([0.50, 0.042, 0.072]) * R.uniform(0.75, 1.15) + np.array([0.05, 0.05, 0.06]) * R.rand(); put_leaves(f, pet, np.tile(b, (5, 1)), D, U, R.uniform(0.024, 0.030, 5), np.tile(c, (5, 1)), 0.9); V, F, N, _ = strands(np.tile(b, (6, 1)), h + R.normal(size=(6, 3)) * 0.25, np.full(6, 0.026), np.full(6, 0.0007), np.zeros((6, 3)), 2); f.add(V, F, N, (0.55, 0.12, 0.12), 0.3)
    return f.done()
# ---- a tall loose evergreen of the cliff tops (Rhododendron, Photinia): long leaves in whorls at the ends of upright stems
LONG = blade((0.52, 0.8, 0.9), 0.30, 11, 7, 0.28, 0.22, 0.10, 7)
def laurel(seed):
    R = np.random.RandomState(seed); f = Fine(); W, tips = twigs(R, 0.20, 3, 0.9, 42, 34, (0.0046, 0.0024), 1); wood_of(f, R, W, (0.115, 0.082, 0.058)); mid = np.array([0.15, 0, 0.02])
    for p, d, l in tips:
        n = R.randint(8, 12); D, U = whorl(R, p, nrm(d) + np.array([0, 0, 0.5]), n, (28, 88)); s = R.uniform(0.085, 0.120, n) * np.linspace(1.05, 0.70, n); q = np.clip(R.normal(0.30, 0.15) + np.linspace(-0.12, 0.55, n) + R.normal(size=n) * 0.10, 0, 1); put_leaves(f, LONG, p - nrm(d) * np.linspace(0.035, 0.0, n)[:, None], D, U, s, mixc((0.026, 0.041, 0.022), (0.145, 0.196, 0.074), q), 0.65, mid, 0.2)
        if R.rand() < 0.5: n = 3; B, T = along(W[R.randint(len(W))][0], R.uniform(0.4, 0.9, n)); D, U = whorl(R, B[0], T[0], n, 80); put_leaves(f, LONG, B, D + np.array([0, 0, -0.2]), U + np.array([0, 0, 0.7]), R.uniform(0.08, 0.11, n), mixc((0.040, 0.055, 0.020), (0.20, 0.17, 0.045), R.rand(n)), 0.65, mid, 0.2)
    return f.done()
# ---- grass and sedge of the ledges: long fine blades that arch over their own tuft
def tuft(seed, n=150, L=0.50, stiff=0.35, fan=0.75, dry=0.12, wide=0.0036, plume=0):
    """seen from the side (card 'face'): grows up along z from a foot of 6 cm"""
    R = np.random.RandomState(seed); f = Fine(); a = R.rand(n) * 6.28; rr = 0.045 * np.sqrt(R.rand(n)); B = np.stack([rr * np.cos(a), rr * np.sin(a), -0.01 + 0 * a], 1); o = (0.08 + 0.92 * R.rand(n) ** 0.75) * fan; D = np.stack([np.cos(a) * o, np.sin(a) * o, np.ones(n)], 1); l = L * R.uniform(0.45, 1.12, n) * (1 - 0.15 * o); droop = (1.9 - 1.7 * stiff) * R.uniform(0.5, 1.4, n) * (0.35 + o); S = 15; t = np.linspace(0, 1, S); H = nrm(nrm(D)[:, None] + np.array([0, 0, -1.0])[None, None] * (droop[:, None] * t[None] ** 1.6)[..., None] + np.stack([np.cos(a), np.sin(a), 0 * a], 1)[:, None] * (0.35 * o[:, None] * t[None])[..., None]); P = np.concatenate([B[:, None], B[:, None] + np.cumsum((H[:, 1:] + H[:, :-1]) * 0.5 * (l / (S - 1))[:, None, None], 1)], 1)
    side = nrm(np.cross(H, np.stack([np.cos(a), np.sin(a), 0.3 + 0 * a], 1)[:, None] + R.normal(size=(n, 1, 3)) * 0.5)); w = wide * R.uniform(0.7, 1.3, n)[:, None] * np.clip(1.15 - t, 0.12, 1)[None] ** 0.7 / 2; V = np.stack([P - side * w[..., None], P + side * w[..., None]], 2); N = nrm(np.cross(side, H)); N = np.where(N[..., 2:] < 0, -N, N); N = nrm(N * 0.6 + np.array([0, 0, 0.3]) + nrm(P - np.array([0, 0, 0.0])) * 0.4); N = np.stack([N, N], 2); i, s = np.meshgrid(np.arange(n), np.arange(S - 1), indexing='ij'); q = ((i * S + s) * 2).ravel(); F = np.concatenate([np.stack([q, q + 1, q + 3], 1), np.stack([q, q + 3, q + 2], 1)]); k = np.clip(R.normal(0.45, 0.25, n), 0, 1); c = mixc((0.050, 0.078, 0.022), (0.150, 0.190, 0.050), k); d = R.rand(n) < dry; c[d] = np.array([0.30, 0.225, 0.115]) * R.uniform(0.7, 1.2, (d.sum(), 1)); c = c[:, None] * (0.45 + 0.65 * t)[None, :, None]; c = np.repeat(c[:, :, None], 2, 2); f.add(V.reshape(-1, 3), F, N.reshape(-1, 3), c.reshape(-1, 3), 0.8, 1)
    for _ in range(plume):                                                                 # last year's silver plumes
        h = nrm(np.array([R.normal() * 0.22, R.normal() * 0.22, 1.0])); P_ = bent((0, 0, 0), h, L * 1.45, (h[0] * 0.8, h[1] * 0.8, -0.25), R, 9, 0.1); V, F, N = sweep(P_, np.linspace(0.0014, 0.0006, 9), 4); f.add(V, F, N, (0.34, 0.27, 0.15)); m = 120; B, T = along(P_, R.uniform(0.70, 1.0, m)); V, F, N, _ = strands(B, T + R.normal(size=(m, 3)) * 0.35, R.uniform(0.03, 0.07, m), np.full(m, 0.0010), np.tile([0, 0, -0.5], (m, 1)), 3); f.add(V, F, N, (0.46, 0.40, 0.31), 0.8)
    return f.done()

# ---- weeping willow in its fresh spring green: long narrow leaves along whips that hang straight down
WILLOW = blade((0.40, 0.75, 1.15), 0.125, 9, 5, 0.22, 0.16)
STRANDS, CUR_W, CUR_H = np.array([-0.238, -0.166, -0.080, 0.004, 0.082, 0.160, 0.236]), 0.56, 1.20
def _whip(f, R, P, r0, r1, first=0.0, tip=False, gap=0.027):
    """one whip along P with its leaves, each in the angle of the last"""
    V, F, N = sweep(P, np.linspace(r0, r1, len(P)), 4); f.add(V, F, N, np.array([0.150, 0.135, 0.050]) * R.uniform(0.8, 1.2), 0.2); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = int(L / gap); t = (np.arange(n) + R.rand(n) * 0.6) / n; B, T = along(P, t); s = np.where(np.arange(n) % 2 == 0, 1.0, -1.0); az = R.normal(size=n) * 0.55; out = np.stack([np.sin(az), np.cos(az) * s, 0 * az], 1); a = np.radians(R.normal(27, 9, n) + (12 * (t < 0.1))); D = T * np.cos(a)[:, None] + out * np.sin(a)[:, None]; size = R.uniform(0.070, 0.108, n) * (1 - 0.55 * ss_(0.80, 1.0, t) * tip); q = np.clip(R.normal(0.42, 0.24, n) + 0.35 * t * tip, 0, 1); c = mixc((0.044, 0.076, 0.023), (0.212, 0.318, 0.076), q); pale = R.rand(n) < 0.24; c[pale] = np.array([0.150, 0.215, 0.115]) * R.uniform(0.8, 1.1, (pale.sum(), 1)); U = nrm(np.cross(D, np.cross([0, 0, 1.0], D) + R.normal(size=(n, 3)) * 0.6)); put_leaves(f, WILLOW, B, D, U, size, c, 0.95)
    if tip: D, U = whorl(R, P[-1], P[-1] - P[-2], 5, (8, 40)); put_leaves(f, WILLOW, np.tile(P[-1], (5, 1)), D, U, R.uniform(0.030, 0.055, 5), mixc((0.150, 0.220, 0.050), (0.230, 0.320, 0.085), R.rand(5)), 1.0)
ss_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def curtain(seed, tip=False):
    """seven whips side by side in the plane y z, hanging from z = 0 to -1.2 m; they enter and leave at fixed places, so pieces join end to end. tip: they end, each at its own length"""
    R = np.random.RandomState(seed); f = Fine(); n = 13
    for k, y in enumerate(STRANDS): h = CUR_H * (R.uniform(0.42, 0.97) if tip else 1.0); t = np.linspace(0, 1, n); w = np.sin(np.pi * t) if not tip else t; P = np.stack([0.020 * np.sin(k * 2.1) + 0.030 * w * R.normal(), y + 0.026 * w * R.normal() + 0.006 * np.sin(t * 9 + k), -h * t], 1); _whip(f, R, P, 0.0014, 0.0007 if tip else 0.0014, tip=tip)
    return f.done()
def willow_top(seed):
    """the end of a bough before it hangs: a thin arching shoot with its first whips"""
    R = np.random.RandomState(seed); f = Fine(); main = bent((0, 0, 0), (1, 0, 0.25), 0.42, (0.1, 0, -1.0), R, 10, 0.3); _whip(f, R, main, 0.0030, 0.0012, gap=0.024)
    for i in range(7): t = 0.10 + 0.85 * (i + R.rand() * 0.6) / 7; p, T = along(main, np.array([t])); s = 1 if i % 2 else -1; _whip(f, R, bent(p[0], T[0] * 0.8 + np.array([0, s * R.uniform(0.4, 1.0), R.uniform(0.0, 0.5)]), R.uniform(0.16, 0.30), (0, 0, -1.7), R, 8, 0.3), 0.0016, 0.0007, tip=True, gap=0.022)
    return f.done()

# ---- broadleaf of the shore: hackberry (leaves in two rows along flat drooping twigs) and camphor (glossy, in loose bunches, the new ones pale)
OVATE = blade((0.40, 0.72, 1.10), 0.50, 11, 7, 0.20, 0.16, 0.05, 5)
def hackberry(seed):
    R = np.random.RandomState(seed); f = Fine(); W, tips = twigs(R, 0.30, 7, -0.25, 50, 4, (0.0036, 0.0013), 1, 1.6); wood_of(f, R, W, (0.120, 0.098, 0.078)); mid = np.array([0.18, 0, -0.10])
    for P, r in W:
        L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = max(5, int(L / 0.024)); t = 0.12 + 0.88 * (np.arange(n) + R.rand(n) * 0.4) / n; B, T = along(P, np.clip(t, 0, 1)); s = np.where(np.arange(n) % 2 == 0, 1.0, -1.0); side = nrm(np.cross([0, 0, 1.0], T)); a = np.radians(R.normal(56, 9, n) - 26 * (t > 0.93)); D = T * np.cos(a)[:, None] + side * (np.sin(a) * s)[:, None] + np.array([0, 0, -0.28]) + R.normal(size=(n, 3)) * 0.10; U = np.array([0, 0, 1.0]) + R.normal(size=(n, 3)) * 0.30 + T * 0.15; q = np.clip(R.normal(0.34, 0.18, n) + 0.40 * (t > 0.8), 0, 1); put_leaves(f, OVATE, B, D, U, R.uniform(0.045, 0.074, n) * (1 - 0.35 * (t > 0.9)), mixc((0.030, 0.056, 0.014), (0.196, 0.310, 0.052), q), 0.85, mid, 0.2)
    return f.done()
def camphor(seed):
    R = np.random.RandomState(seed); f = Fine(); W, tips = twigs(R, 0.26, 8, 0.45, 50, 20, (0.0034, 0.0013)); wood_of(f, R, W, (0.110, 0.105, 0.055)); mid = np.array([0.15, 0, -0.03])
    for P, r in W:                                                                         # leaves stand singly round the shoots, close toward the end; the last ones new
        L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); n = int(np.clip(L / 0.0105, 7, 22)); t = 0.22 + 0.78 * ((np.arange(n) + R.rand(n) * 0.5) / n) ** 0.8; B, T = along(P, np.clip(t, 0, 1)); ph = np.arange(n) * 2.39996 + R.rand() * 6.28 + R.normal(size=n) * 0.3; X = nrm(np.cross([0.1, 0.1, 1.0], T)); Y = np.cross(T, X); out = X * np.cos(ph)[:, None] + Y * np.sin(ph)[:, None]; a = np.radians(R.normal(64, 9, n) - 34 * (t > 0.88)); D = T * np.cos(a)[:, None] + out * np.sin(a)[:, None] + np.array([0, 0, -0.16]); U = T * np.sin(a)[:, None] - out * np.cos(a)[:, None] + np.array([0, 0, 0.75]); q = np.clip(R.normal(0.24, 0.16, n) + 0.55 * np.clip((t - 0.62) / 0.38, 0, 1), 0, 1); c = mixc((0.030, 0.049, 0.022), (0.195, 0.240, 0.092), q)
        if R.rand() < 0.14: c[-2:] = c[-2:] * 0.5 + np.array([0.16, 0.085, 0.040])
        put_leaves(f, OVATE, B, D, U, R.uniform(0.050, 0.078, n) * (1 - 0.35 * (t > 0.88)), c, 0.7, mid, 0.25)
    return f.done()
