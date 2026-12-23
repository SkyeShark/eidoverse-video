"""sleeve.py: the coat's sleeve, thick wool, one continuous skin: lining -> the fold at the opening -> the turned-back cuff -> its hem -> under it -> up the arm. Hand space (mm), the arm runs down -Y"""
import numpy as np
try: from scipy.ndimage import gaussian_filter
except ImportError: pass
def sleeve(seed=1, nt=168, y0=-40., cuff=62., length=660.):
    rng = np.random.default_rng(seed); arc = lambda c, r, a0, a1, n: [(c[0] + r * np.cos(a), c[1] + r * np.sin(a)) for a in np.linspace(a0, a1, n)]
    P = [(-4.0 - .06 * max(0, q - 20), y0 - q) for q in (56, 48, 40, 32, 25, 18, 12, 7)]                                         # (outward, y): the lining, coming down to the opening
    P += arc((.2, y0 - 4.2), 4.2, np.pi, 0, 11)                                                             # over the edge: a thick soft roll
    P += [(4.4 + 1.1 * np.sin(np.pi * t), y0 - 4.2 - (cuff - 7.6) * t) for t in np.linspace(.04, 1, 22)]    # the cuff's face
    P += arc((1.9, y0 - cuff + 3.2), 2.7, 0, -np.pi * .96, 9)                                              # its hem, turned in
    P += [(-1.3, y0 - cuff + 9), (-1.1, y0 - cuff + 4), (-.6, y0 - cuff - 3)]                               # up under it and out again
    P += [(-.2 + .4 * min(1, i / 4), y0 - cuff - 3 - 4.4 * i) for i in range(1, int((length - cuff) / 4.4))]
    P = np.array(P); m = len(P); th = np.linspace(0, 2 * np.pi, nt, endpoint=False); y = P[:, 1]; s = np.clip((y0 - y) / 430., 0, 1.3); a = 43.5 + 20 * s + 3 * np.sin(s * 5); b = 36.5 + 21 * s ** .9; cen = np.stack([0 * s, 0 * s - 2 * s], 1)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); body = np.clip((y0 - cuff - 2 - y) / 40, 0, 1) * (np.arange(m) > 40)
    # folds: soft diagonal ridges that ring the arm, more toward the elbow; the cuff only breathes a little
    q = rng.normal(size=(m, nt)); f = np.zeros((m, nt))
    for sy, st, amp, tw in ((5.0, 16, 1.0, .9), (3.0, 9, .5, -1.4), (9, 22, .8, .5)):
        g = gaussian_filter(rng.normal(size=(m, nt)), (sy, st), mode=('nearest', 'wrap')); g = np.stack([np.roll(g[i], int(tw * i)) for i in range(m)]); f += amp * g / g.std()
    f = np.where(f > 0, f ** 1.15 if False else np.sign(f) * np.abs(f) ** 1.1, f * .7); slow = gaussian_filter(rng.normal(size=(m, nt)), (8, 12), mode=('nearest', 'wrap')); slow /= slow.std(); disp = f * (2.5 + 2.4 * s)[:, None] * body[:, None] + slow * 1.0
    ct, st_ = np.cos(th), np.sin(th); V = np.zeros((m, nt, 3)); nx, nz = ct / a[:, None], st_ / b[:, None]; nl = np.sqrt(nx ** 2 + nz ** 2); nx, nz = nx / nl, nz / nl; o = P[:, 0][:, None] + disp
    V[..., 0] = a[:, None] * ct + nx * o; V[..., 2] = b[:, None] * st_ + nz * o + cen[:, 1:]; tilt = 3.0 * np.cos(th + .6) + 1.2 * np.sin(2 * th); V[..., 1] = y[:, None] + tilt * np.clip(1 - s * 2.5, 0, 1)[:, None]
    i = np.arange(m * nt).reshape(m, nt); j = np.roll(i, -1, 1); F = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); uv = np.stack([np.broadcast_to(th / (2 * np.pi) * 300, (m, nt)), np.broadcast_to(d[:, None], (m, nt))], -1)
    edge = np.exp(-((np.arange(m) - 13) / 4.0) ** 2) + .8 * np.exp(-((np.arange(m) - 45) / 3.0) ** 2); inside = np.clip((9 - np.arange(m)) / 5, 0, 1); hem = np.exp(-(((d - d[40]) + 7.5) / .55) ** 2)
    return V.reshape(-1, 3), F, dict(uvm=uv.reshape(-1, 2), edge=np.repeat(edge, nt), inside=np.repeat(inside, nt), seam=np.repeat(hem, nt), fold=np.clip(-disp / 6, 0, 1).reshape(-1))
def fuzz(V, F, n, rng, lmean=1.9, rad=.014, pts=5, lay=.7, mask=None):
    """short felted hairs on any mesh (mm): sizes, positions, radii"""
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; nn = np.cross(b - a, V[F[:, 3]] - a) if F.shape[1] == 4 else np.cross(b - a, c - a); ar = np.linalg.norm(nn, axis=1); nn /= ar[:, None] + 1e-12; p = ar * (1 if mask is None else mask); p = p / p.sum(); f = rng.choice(len(F), n, p=p); u, v = rng.random((2, n, 1))
    if F.shape[1] == 4: o = (V[F[f, 0]] * (1 - u) + V[F[f, 1]] * u) * (1 - v) + (V[F[f, 3]] * (1 - u) + V[F[f, 2]] * u) * v
    else: q = u + v > 1; u = np.where(q, 1 - u, u); v = np.where(q, 1 - v, v); o = V[F[f, 0]] * (1 - u - v) + V[F[f, 1]] * u + V[F[f, 2]] * v
    N = nn[f]; t = rng.normal(size=(n, 3)); t -= N * (t * N).sum(1, keepdims=True); t /= np.linalg.norm(t, axis=1, keepdims=True); el = np.where(rng.random(n) < lay, rng.normal(.20, .15, n), rng.normal(.8, .3, n)).clip(.03, 1.4)[:, None]; d = t * np.cos(el) + N * np.sin(el); L = rng.gamma(4, lmean / 4, n).clip(.4, lmean * 3.2)[:, None]; k = rng.normal(size=(n, 3)); k -= d * (k * d).sum(1, keepdims=True); P = np.zeros((n, pts, 3)); q = np.linspace(0, 1, pts)
    for i in range(pts): P[:, i] = o + d * L * q[i] + k * L * q[i] ** 2 * .34 - N * 0
    P -= 0; return np.full(n, pts), P.reshape(-1, 3), np.repeat(rad * rng.lognormal(0, .25, n), pts) * np.tile(np.linspace(1, .35, pts), n), f
if __name__ == '__main__':
    import os; G = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    for sd, seed in (('L', 3), ('R', 4)): V, F, at = sleeve(seed); np.savez(f'{G}/data/sleeve_{sd}.npz', V=V, F=F, **at); print(sd, len(V), 'points')
