"""what the pencil does on the sheet: five dots under `awful` in line 4, and `stet` in the margin behind it. Paths in millimetres on the sheet (x from its left edge, y from its top).
python pencil_strokes.py -> tex/pencil.png (R how thick the graphite lies, G when the point was there, 0..1 for the dots and again for the word, B how deep it pressed), pencil.json (the way of the point, for the hand)"""
import cv2, json, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); X0, Y0, W, L, K = 98.0, 42.0, 44.0, 12.0, 44      # the rectangle of the sheet that the picture covers; pixels a mm
def spline(P, step=.02):
    """a smooth line through points (x, y, pressure), evenly stepped"""
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; n = max(4, int(np.linalg.norm(c[:2] - b[:2]) / step)); t = np.linspace(0, 1, n, endpoint=False)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - 3 * c + d - a) * t ** 3))
    return np.vstack(out + [P[-1:]])
# the word, as a quick hand writes it: s, then the stem of the t runs into the e and into the last t; the two bars come last, in one go each. Units: mm, baseline y = 0, up is negative
S = [[(1.95, -2.35, .5), (1.55, -2.85, .8), (.85, -2.70, .9), (.62, -2.10, .9), (1.10, -1.62, 1.0), (1.62, -1.10, 1.1), (1.50, -.35, 1.0), (.85, .02, .9), (.10, -.18, .8), (-.25, -.60, .5)],
     [(3.35, -4.95, .6), (3.15, -3.6, 1.0), (2.95, -2.1, 1.1), (2.85, -.85, 1.1), (3.15, -.12, 1.0), (3.75, -.12, .8), (4.35, -.65, .7), (5.05, -1.45, .8), (5.45, -2.15, .8), (5.10, -2.60, .8), (4.55, -2.15, .9), (4.42, -1.10, 1.0), (4.85, -.22, 1.0), (5.60, -.10, .8), (6.35, -.75, .6), (7.0, -2.0, .5), (7.55, -3.7, .5), (7.75, -4.9, .6), (7.58, -3.6, 1.0), (7.35, -1.9, 1.1), (7.32, -.70, 1.1), (7.70, -.05, .9), (8.45, -.25, .6), (9.1, -.85, .3)],
     [(2.05, -3.30, .6), (3.1, -3.42, .9), (4.55, -3.62, .5)], [(6.45, -3.55, .5), (7.6, -3.70, .9), (9.55, -4.02, .4)]]
r = np.random.default_rng(3); OX, OY, SC, SLANT = 119.6, 49.05, 1.42, -.13; word = []
for s in S: p = spline([(x * SC + y * SC * SLANT, y * SC, q) for x, y, q in s]); w = np.cumsum(r.normal(0, 1, (len(p), 2)), 0); w = cv2.GaussianBlur(w, (1, 61), 0) * .004; w -= np.linspace(0, 1, len(p))[:, None] * w[-1]; p[:, 0] += OX + w[:, 0]; p[:, 1] += OY + w[:, 1]; word.append(p)
word = [np.c_[p[:, 0], p[:, 1] - .018 * (p[:, 0] - OX), p[:, 2]] for p in word]                      # the hand climbs a little
DOT = [((14 + 26 + k + .5) * 2.54 + r.normal(0, .10), 50.12 + r.normal(0, .07) - .02 * k, .37 + r.normal(0, .025)) for k in range(5)]
nx, ny = int(W * K), int(L * K); Xg, Yg = np.meshgrid((np.arange(nx) + .5) / K + X0, (np.arange(ny) + .5) / K + Y0); D, T, B = np.zeros((ny, nx)), np.zeros((ny, nx)), np.zeros((ny, nx)); nz = cv2.GaussianBlur(r.normal(size=(ny, nx)), (0, 0), 2.2); nz /= nz.std()
for k, (x, y, rad) in enumerate(DOT):                                                                # pressed and turned: densest in the middle, a rim where the lead crumbled
    q = np.hypot((Xg - x) * (1 + .08 * r.normal()), Yg - y) / rad + .05 * nz; a = np.clip((1.06 - q) / .20, 0, 1) * (.86 + .14 * np.clip(q, 0, 1)) * (.93 + .05 * nz); m = a > D; D[m] = a[m]; T[(q < 1.6)] = ((k + .36 + .30 * np.clip(q, 0, 1.2)) / 5)[q < 1.6]; B = np.maximum(B, np.clip(1.15 - q, 0, 1) ** .8)
walk = []; n = sum(len(p) for p in word); gap = .07; t = .02; per = (.96 - gap * (len(word) - 1)) / sum(np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1).sum() / .9 + 1.0 for p in word)
for i, p in enumerate(word):                                                                         # slow in the bends, quick on the straight
    d = np.r_[0, np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1)]; h = np.unwrap(np.arctan2(np.gradient(p[:, 1]), np.gradient(p[:, 0]))); bend = np.abs(np.gradient(h)) / np.maximum(d, 1e-3); bend = cv2.GaussianBlur(bend[:, None], (1, 41), 0)[:, 0]; c = np.cumsum(d * (.7 + np.clip(bend, 0, 3) * .55)); u = t + c / c[-1] * per * (d.sum() / .9 + 1.0); walk.append(np.c_[u, p]); t = u[-1] + gap
for w in walk:
    for u, x, y, q in w[::2]:
        i0, i1, j0, j1 = int((y - Y0 - .5) * K), int((y - Y0 + .5) * K) + 1, int((x - X0 - .5) * K), int((x - X0 + .5) * K) + 1; e = np.hypot(Xg[i0:i1, j0:j1] - x, Yg[i0:i1, j0:j1] - y); wd = .195 + .065 * q; a = np.clip((wd - e) / .095, 0, 1) * (.50 + .42 * q); m = a > D[i0:i1, j0:j1]; T[i0:i1, j0:j1] = np.where(m | (T[i0:i1, j0:j1] == 0) & (e < wd + .12), u, T[i0:i1, j0:j1]); D[i0:i1, j0:j1] = np.maximum(D[i0:i1, j0:j1], a); B[i0:i1, j0:j1] = np.maximum(B[i0:i1, j0:j1], np.clip(1 - (e / (wd * 1.25)) ** 2, 0, 1) * (.35 + .4 * q))
T[T == 0] = 1; D *= .94 + .06 * nz; cv2.imwrite(os.path.join(H, 'tex/pencil.png'), (np.clip(np.stack([B, T, D], -1), 0, 1) * 65535).astype(np.uint16))
json.dump(dict(box=[X0, Y0, W, L], dots=[[round(float(v), 3) for v in d] for d in DOT], word=[[[round(float(v), 4) for v in q] for q in w[::6]] for w in walk]), open(os.path.join(H, 'pencil.json'), 'w')); im = 255 - (np.clip(D, 0, 1) * 220).astype(np.uint8); cv2.imwrite(os.path.join(H, 'looks/pencil_strokes.png'), im); print('SAVED tex/pencil.png', D.shape, 'pencil.json, strokes', [len(w) for w in walk], 'end at', round(float(walk[-1][-1, 0]), 3))
