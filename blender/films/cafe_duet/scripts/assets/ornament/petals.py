"""petals.py <out>: drawn petals for the flower clock (rose and jade) and a cherry petal: colour + alpha, normal, thickness; 1024 x 1024 each, foot at the bottom middle. Veins branch and fade, the rim is torn like Turing's painted ones"""
import sys, os
import numpy as np
from scipy import ndimage as nd
from PIL import Image
O = sys.argv[1]; os.makedirs(O, exist_ok=True); N = 1024; r = np.random.default_rng(22); x, y = np.meshgrid((np.arange(N) + .5) / N * 2 - 1, 1 - (np.arange(N) + .5) / N)      # x -1..1, y 0 foot .. 1 tip
lin = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def f(l, m=None, s=0): q = np.random.default_rng(s).standard_normal((N, N)); a = nd.gaussian_filter(q, (m or l, l), mode='wrap'); return a / a.std()
def petal(name, W, torn, c0, c1, c2, notch, seed, veins=17):
    t = np.clip(y, 0, 1); w = W * np.sin(np.pi * np.clip(t, 0, 1) ** .72) ** .62 * (1 - .10 * t); edge = np.interp(np.arctan2(x, y - .45), np.linspace(-np.pi, np.pi, 720), nd.gaussian_filter1d(np.random.default_rng(seed).standard_normal(720), 1.4, mode='wrap') * 1.0 + 2.5 * nd.gaussian_filter1d(np.random.default_rng(seed + 1).standard_normal(720), 9, mode='wrap')); w = w * (1 - torn * .05 * edge * sm(.35, .8, t)) - 0
    d = (w - np.abs(x)) ; top = .985 - notch * np.exp(-(x / .10) ** 2) - torn * .012 * edge; d = np.minimum(d, (top - y) * .9); d = np.minimum(d, y * 1.2 + .02); a = sm(0, .010, d); u = x / np.maximum(w, .02); v = np.zeros((N, N)); 
    for k in np.linspace(-1, 1, veins): c = k * (1 - .16 * (1 - t) ** 2) + .025 * np.sin(6 * t + 9 * k); v += np.exp(-((u - c) * np.maximum(w, .05) / (.0032 + .003 * (1 - t))) ** 2) * (1 - .55 * t) * (1 if abs(k) > .02 else 1.5)
    fine = np.clip(f(2, 26, seed + 2), -1, 2) * .5; h = .55 * v + .10 * fine - .35 * np.exp(-(u / .16) ** 2) * (1 - t) + .25 * f(46, 60, seed + 3); gy, gx = np.gradient(h); n = np.stack([-gx * 5, gy * 5, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    m = sm(.02, .75, t + .06 * f(60, 60, seed + 4)); c = lin(c0) * (1 - m[..., None]) + lin(c1) * m[..., None]; rim = np.exp(-np.clip(d, 0, 1) / .035); c = c * (1 - .55 * rim[..., None]) + lin(c2) * .55 * rim[..., None]; c = c * (1 - .28 * np.clip(v, 0, 1) + .06 * fine + .05 * f(18, 18, seed + 5))[..., None]
    # colour runs a little past the rim so that no dark fringe shows
    i = nd.distance_transform_edt(a < .5, return_distances=False, return_indices=True); c = np.where((a < .5)[..., None], c[i[0], i[1]], c); e = lambda q: (np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(np.dstack([e(np.clip(c, 0, 1) ** (1 / 2.2)), e(a)])).save(f'{O}/{name}_colour.png'); Image.fromarray(e(n * .5 + .5)).save(f'{O}/{name}_normal.png')
petal('rose', .56, 1.0, '4a1220', 'b4505a', 'e0a48c', .03, 3); petal('jade', .60, 1.2, '0c3a3a', '3f9288', '9fd0bd', .02, 13); petal('cherry', .52, .25, 'd98a9a', 'f3d3d8', 'fbeef0', .10, 23, 11); print('petals ok')
