"""hat.py: the guest's hat, knitted in one with a band of stars, its turned-up ribbed brim, and a knitted cowl for the neck. Head space: millimetres, the origin between the ears at brim height, +Y behind them, Z up
-> data/hat.npz (cage corners + faces per part), and the graphs are rebuilt from here by the Blender script"""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import charts as K
from kgraph import Knitter
WS, HS, N, NB = 4.30, 3.70, 130, 128
HEAD = np.array([(0, 12, 62, 0, -14, 72, 91, 89.), (0, 20, 12, 0, 16, 40, 86, 90.), (0, -30, -30, 0, -14, 20, 62, 78.)])                # the head: round cones (mm)
def ring(n, w, z, k=1.12, d=-1, grow=0):
    """a head-shaped oval of perimeter n w, starting in the middle of the back; d = -1 runs to their left as the camera behind sees left to right"""
    L = n * w + grow; t = np.linspace(0, 2 * np.pi, 721); a = 1.; x, y = np.sin(t), k * np.cos(t); s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))]); r = L / s[-1]; q = np.interp(np.arange(n) / n * s[-1], s, t); return np.stack([d * r * np.sin(q), r * k * np.cos(q), np.full(n, float(z))], 1)
def crown():
    k = Knitter(); w, h = WS, HS; k.cast_on(ring(N, w, 0)); r = 0; und, band = 9, 25
    for r in range(und + band + 2):
        col = lambda c: 1 if r < und or r >= und + band else int(not K.hat_band(c, r - und)); k.row([(1, 0, dict(part=1, c=c, r=r, row=r, col=col(c))) for c in range(N)], ring(N, w, (r + 1) * h), w, h)
    n = N; r0 = r + 1; z = r0 * h; R = N * w / (2 * np.pi)
    j = 0
    while n > 12:                                                                                       # ten lines of decreases, every second round
        dec = j % 2 == 0; plan = []; per = n // 10
        for a in range(10):
            for q in range(per - 1 if dec else per): plan.append((2 if dec and q == 0 else 1, 1 if dec else 0, dict(part=2, c=a * per + q, r=r0 + j, row=r0 + j, col=int(not ((j % 6 == 3) and per > 3 and (q % 5 == 2))))))
        n = len(plan); f = n / N; z = r0 * h + 50 * np.sqrt(max(0, 1 - f * f)); k.row(plan, ring(n, w, z), w, h); j += 1
    k.close((0, 0, z + 2)); return k
def brim(rows=13, seed=3, X=None):
    """two knit, two purl, turned up over the hat: from its cast-on edge down to the fold, so its stitches hang the other way up. X: the crown's corners, whose outline it follows"""
    k = Knitter(); w, h = WS, 3.55; n = NB; cw = np.tile([1.14, 1.14, .62, .62], n // 4); cw *= n / cw.sum(); s = np.concatenate([[0], np.cumsum(cw)[:-1]]) / n; up = np.tile([.5, 1, .5, 0], n // 4); th = s * 2 * np.pi; dr = np.stack([np.sin(th), np.cos(th)], 1)                    # runs the other way round, seen from outside, since it is worked downward
    if X is None: rad = lambda z: np.full(n, 95.)
    else:
        q = X[X[:, 2] < 75]; an = np.arctan2(q[:, 0], q[:, 1]); rq = np.hypot(q[:, 0], q[:, 1]); g = np.linspace(-np.pi, np.pi, 73); tab = np.array([[max([0] + list(rq[(np.abs((an - a + np.pi) % (2 * np.pi) - np.pi) < .10) & (np.abs(q[:, 2] - z) < 9)])) for a in g] for z in (4, 14, 24, 34, 44, 54, 64)]); tab = (tab + np.roll(tab[:, :-1], 1, 1)[:, np.r_[0:72, 0]] + np.roll(tab[:, :-1], -1, 1)[:, np.r_[0:72, 0]]) / 3
        rad = lambda z: np.array([np.interp((t + np.pi) % (2 * np.pi) - np.pi, g, np.array([np.interp(np.clip(z, 4, 64), (4, 14, 24, 34, 44, 54, 64), tab[:, j]) for j in range(73)])) for t in th])
    zs = [rows * h - 1 - i * h for i in range(rows + 1)]; lift = [4.4 + 1.5 * np.sin(np.pi * i / rows) + (1.6 if i == 0 else 0) for i in range(rows + 1)]; z0 = zs[-1]; zs += [z0 - 2.6, z0 - 3.5, z0 - 2.0, z0 + 1.4]; lift += [2.7, -.6, -3.6, -4.8]
    def rg(i): z = zs[i]; r = rad(max(z, 6)) + lift[i] + up * 2.2; zz = z + 2.0 * np.sin(th + .8) + 1.1 * np.sin(3 * th); return np.stack([dr[:, 0] * r, dr[:, 1] * r, zz], 1)
    k.cast_on(rg(0))
    for r in range(1, len(zs)): k.row([(1, 0, dict(part=3, c=c, r=r, row=r, col=1 if r not in (3, 4) else 0, purl=c % 4 in (2, 3))) for c in range(n)], rg(r), w, h)
    return k
def cowl(n=132, rows=34, w=4.6, h=3.9, seed=5):
    """a loose tube of thick knitting round the neck, slumped into folds"""
    from numpy import sin, cos, pi
    k = Knitter(); rng = np.random.default_rng(seed); th = np.arange(n) / n * 2 * pi; ph = rng.random(8) * 2 * pi
    def rg(r):
        u = r / rows; z = -96 + 74 * u + 0 * th; roll = 5.5 * sin(u * 2 * pi * 1.6 + .8 * sin(th + ph[0]) + .5 * sin(2 * th + ph[1])); R = 84 - 14 * u + roll + 3.0 * sin(3 * th + ph[2] + u * 3) + 2.0 * sin(5 * th + ph[3] - u * 4); z = z + 7 * sin(th + ph[4]) * (1 - u) + 4 * sin(2 * th + ph[5]) + 3.0 * cos(u * 2 * pi * 1.6 + .8 * sin(th + ph[0])); return np.stack([-sin(th) * R, 8 + cos(th) * R * 1.02, z], 1)
    k.cast_on(rg(0))
    for r in range(rows): k.row([(1, 0, dict(part=4, c=c, r=r, row=r, col=1)) for c in range(n)], rg(r + 1), w, h)
    return k
if __name__ == '__main__':
    import ksolve as Q; from view import view, tri, sheet; from mitten import stiff
    k = crown(); A = k.arrays(); X = A['P'].copy(); V = np.zeros_like(X); w = np.ones(len(X)); w[:N] = 0; kst, kco = stiff(A['K'], (.6, .7, .12), (.25, .3, .06)); top = np.argmax(X[:, 2])
    Q.solve(X, V, w, A['E'].astype(np.int64), A['L'], kst, kco, A['B'].astype(np.int64), A['BL'], .2, HEAD.astype(float), 20.0, .9, 1.0, 200, 3.0, np.zeros((0, 8)), np.zeros(0, np.int64), 1., -1e9, 900, .90, -.004, .3, np.zeros((1, 1, 1), np.float32), np.eye(4)[:3], np.zeros(3), 1., np.zeros((0, 2), np.int64)); b, c = brim(X=X), cowl(); np.savez(G + '/data/hat.npz', crown=X, brim=np.array(b.P), cowl=np.array(c.P)); print('crown', len(k.S), 'brim', len(b.S), 'cowl', len(c.S), 'stitches; top', X.max(0).round(), X.min(0).round())
    ms = []; pal = np.array([(.80, .74, .62), (.10, .095, .10)])
    for g, P in ((k, X), (b, np.array(b.P)), (c, np.array(c.P))): T, I = tri(g.F); ms.append((P, T, pal[np.array([s['col'] for s in g.S] + [1] * 40)[I]] if g is not c else (.30, .33, .36)))
    sheet([view(ms, (0, 900, 160), (0, 0, 30), 60, (700, 700), light=(.4, .6, .7)), view(ms, (700, 500, 260), (0, 0, 30), 60, (700, 700), light=(.4, .6, .7)), view(ms, (100, 300, 800), (0, 0, 30), 60, (700, 700), light=(.4, .6, .7))], G + '/tmp/hat.jpg', 3)
