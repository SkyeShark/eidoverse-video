"""do two bars ever touch? Every quarter of a picture, all bars that are off their cushion, as rounded sticks: the bar itself and its block of type. Also: at which picture the blow falls, and where the type lies then.   Blender -P check.py"""
import os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import typer as ty
def seg(p1, q1, p2, q2):
    """smallest distance between two sticks"""
    d1, d2, r = q1 - p1, q2 - p2, p1 - p2; a, e, f = d1 @ d1, d2 @ d2, d2 @ r; c, b = d1 @ r, d1 @ d2; k = a * e - b * b; s = np.clip((b * f - c * e) / k, 0, 1) if k > 1e-9 else 0.0; t = np.clip((b * s + f) / e, 0, 1); s = np.clip((b * t - c) / a, 0, 1); return np.linalg.norm(p1 + d1 * s - p2 - d2 * t)
def sticks(i, phi):
    a = ty.theta(i); M = ty.bar_matrix(a, phi); w = lambda v: (M @ np.r_[v, 1])[:3]; ca, sa = np.cos(a), np.sin(a); u = np.array([sa, 0, ca]); m = np.array([0, 5.0 - 2.3, 66.0]); return (w((0, 0, 3)), w((0, 0, 60)), .6), (w(m - 3.6 * u), w(m + 9.0 * u), 1.65)
def run(name, ev, step=.25):
    T = np.arange(ev[0][0] - 3, ev[-1][0] + 6, step); hits = {}; [hits.setdefault(c, []).append(f) for f, k, c in ev if k in ('type', 'lift')]; worst = (99, 0, '')
    for t in T:
        up = [(ty.BARS.index(c), float(np.min([ty._swing(np.array([t - f]))[0] for f in fs]))) for c, fs in hits.items()]; up = [(i, p) for i, p in up if p < ty.REST - np.radians(6.5)]
        for x in range(len(up)):
            for y in range(x):
                for A in sticks(*up[x]):
                    for B in sticks(*up[y]):
                        d = seg(A[0], A[1], B[0], B[1]) - A[2] - B[2]
                        if d < worst[0]: worst = (round(float(d), 2), float(t), ty.BARS[up[x][0]] + ' and ' + ty.BARS[up[y][0]])
    print('NOTE', name, 'smallest gap between two moving bars, mm:', worst)
for cps in (6, 7.5, 9):
    for sd in (1, 2, 3):
        run(f'line 4, {cps} a second, seed {sd}:', ty.sentence(20, ty.TEXT[3], cps, .25, sd)); run(f'line 5, {cps} a second, seed {sd}:', ty.sentence(20, ty.TEXT[4], cps, .25, sd))
run('taking back:', ty.take_back(20, ty.TEXT[3]))
P = (ty.bar_matrix(ty.theta(14), 0.0) @ np.array([0, 5.0, 66.0, 1]))[:3]; print('NOTE the type of f at the blow lies at', P.round(3), 'the paper at', ty.P)
