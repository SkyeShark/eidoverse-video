"""System Python: the clouds, as air: kilometres of it over a round earth, marched in every direction of a window from the hilltop.
Kept for each direction: how much comes through (T) and how much light the cloud adds: from a sky of radiance 1 (A), from the key light, moon or sun, for an
irradiance of 1 (K1), from the glow along the dawn horizon, radiance 1 (K2). A cloud is a function of place and film time, the same for every shot."""
import os, math, numpy as np, numba as nb
from fog import gn, ss, hg
nj = nb.njit(cache=True, fastmath=True); pj = nb.njit(cache=True, fastmath=True, parallel=True); RE = 6360.0
@nj
def fb(x, y, z, s, n, g, l):
    a, f, t = 1.0, 1.0, 0.0
    for o in range(n): t += a * gn(x * f + 17.3 * o, y * f - 9.1 * o, z * f + 3.7 * o, s + o); a *= g; f *= l
    return t
@nj
def bil3(x, y, z, s, n, g, l):
    """heaped noise, 0..1: round heads, sharp creases"""
    a, f, t, m = 1.0, 1.0, 0.0, 0.0
    for o in range(n): t += a * (1 - min(1.0, abs(gn(x * f + 11.9 * o, y * f + 5.3 * o, z * f - 7.7 * o, s + o)) * 1.9)); m += a; a *= g; f *= l
    return t / m
# ------------------------------------------------------------------------------------------------ four kinds of cloud (kilometres; x left of the picture, y behind us)
@nj
def dens(x, y, h, t, k, Q, det):
    """density 0..1. Q: base, thickness, cover, size, wind x, wind y, torn, seed, + four of each kind's own. det: how many small octaves"""
    h0, th, cov, size, wx, wy, torn, sd = Q[0], Q[1], Q[2], Q[3], Q[4], Q[5], Q[6], int(Q[7]); e = (h - h0) / th
    if e < -.08 or e > 1.15: return 0.0
    X = x - wx * t; Y = y - wy * t; gap = 0.0
    if k >= 2 and Q[11] > 0: r = math.sqrt(x * x + y * y); a = (math.atan2(x, -y) + .35) / .19; b = (h / r - r / 12720 - .012) / Q[11]; gap = math.exp(-a * a - b * b)                 # the sun's own clear place
    if k == 0:                                                                                              # snow cloud breaking up: cells in loose rolls, flat below, heaped above
        c = .75 * gn(X / (6.2 * size), Y / (6.2 * size), .5, sd) + .55 * gn(X / (2.7 * size), Y / (2.1 * size), 1.5, sd + 1) + .30 * gn(X / (1.05 * size), Y / (.85 * size), 2.5, sd + 2) + cov
        if c < -.12: return 0.0
        top = .25 + .75 * ss(.0, .55, c); p = ss(-.05, .16, e) * (1 - ss(top * .55, top * 1.10, e)); d = c * 1.5 * p
        if d <= 0: return 0.0
        b = bil3(X / .62, Y / .62, h / .50, sd + 5, 3 + det, .56, 2.17); w = fb(X / .33 + t * .0006, Y / .33, h / .33, sd + 8, 2 + det, .55, 2.2); d -= torn * (.62 * (1 - b) + .22 * w) * (.55 + .75 * e); return min(1.0, max(0.0, d * 2.4))
    if k == 1:                                                                                              # a far bank along the horizon
        r = math.sqrt(x * x + y * y); q = gn(X / 22, Y / 22, .3, sd) + .5 * gn(X / 9, Y / 9, 1.3, sd + 1); c = cov + .55 * q + .22 * gn(X / 3.6, Y / 3.6, 2.2, sd + 2)
        c *= ss(Q[8], Q[8] + 7, r + 4 * q) * (1 - ss(Q[9], Q[9] + 16, r))
        if c <= 0: return 0.0
        top = .22 + .85 * ss(0, .9, c); p = ss(-.04, .12, e) * (1 - ss(top * .6, top * 1.05, e)); b = bil3(X / 1.7, Y / 1.7, h / 1.2, sd + 5, 3 + det, .55, 2.2); d = c * 1.5 * p - torn * .75 * (1 - b) * (.4 + e); return min(1.0, max(0.0, d * 2.2))
    if k == 2:                                                                                              # high thin bands, rippled, combed out by the wind
        ca, sa = math.cos(Q[8]), math.sin(Q[8]); u = X * ca + Y * sa; v = -X * sa + Y * ca; q = fb(u / 60, v / 34, .2, sd, 3, .5, 2.1); v2 = v + 13 * q; band = .5 + .62 * gn(u / 120, v2 / (13 * size), .7, sd + 3) + .34 * gn(u / 46, v2 / (5.2 * size), 1.7, sd + 4) - .5 + cov - 1.5 * gap
        if band <= 0: return 0.0
        rip = .5 + .5 * math.sin(2 * math.pi * (v2 + .35 * u + 1.4 * gn(u / 9, v2 / 5, .4, sd + 6)) / 1.55); m = ss(.0, .5, gn(u / 38, v2 / 16, 3.1, sd + 7) + .28); w = fb(u / 2.6, v2 / .62, h / .42, sd + 9, 3 + det, .60, 2.13); f = .5 + .5 * fb(u / 7.5, v2 / 1.25, h / .9, sd + 12, 2 + det, .58, 2.2)
        p = math.exp(-((e - .42 - .18 * q) / .27) ** 2); d = band * 1.35 * p * (1 - .55 * m * (1 - rip)) - torn * (.44 * (1 - f) - .20 * w * .6); return min(1.0, max(0.0, d * 1.9))
    ca, sa = math.cos(Q[8]), math.sin(Q[8]); u = X * ca + Y * sa; v = -X * sa + Y * ca; q = gn(u / 40, v / 20, .2, sd); v2 = v + 5.0 * q + 1.6 * gn(u / 13, v / 8, .9, sd + 1); c = .80 * gn(u / (46 * size), v2 / (7.5 * size), .7, sd + 3) + .42 * gn(u / (17 * size), v2 / (3.4 * size), 1.7, sd + 4) + .16 * gn(u / 5, v2 / 1.7, 2.7, sd + 5) + cov - 1.8 * gap        # 3: long banks lying across the morning
    if c <= -.05: return 0.0
    cell = bil3(u / 2.6, v2 / 1.15, .4 + h / 3.0, sd + 17, 2, .55, 2.1); e2 = e + .20 * (cell - .55)                             # its underside hangs in rolls and cells
    top = .30 + .75 * ss(0, .6, c); p = ss(-.06, .20, e2) * (1 - ss(top * .45, top * 1.10, e)); b = bil3(u / 1.15, v2 / .62, h / .42, sd + 6, 3 + det, .60, 2.17); w = fb(u / .80, v2 / .26, h / .26, sd + 9, 3 + det, .60, 2.15); thin = .55 + .45 * gn(u / 9.0, v2 / 3.0, 5.1, sd + 21)
    d = c * 1.55 * p * (.62 + .55 * cell) - torn * (.56 * (1 - b) + .30 * w) * (.75 + .5 * thin); return min(1.0, max(0.0, d * 2.0))
@nj
def _air(h, d0, d1, z):
    """how much of the light survives the clear air between two distances on a ray (haze near the ground, blue air above)"""
    m = max(0.0, (h + z) * .5); return (d1 - d0) * (.012 * math.exp(-m / 8) + .021 * math.exp(-m / 1.3))
@pj
def _march(out, az, el, KK, QQ, SG, t, S, S2, gA, gB, det, fine, dmax, low):
    """one picture of the sky: rows el, columns az"""
    ne, na, _ = out.shape; nl = len(KK)
    for j in nb.prange(na):
        sx, sy = math.sin(az[j]), -math.cos(az[j])
        for i in range(ne):
            ce, se = math.cos(el[i]), math.sin(el[i]); dx, dy = sx * ce, sy * ce; lost = 0.0; T = 1.0; A = 0.0; K1 = 0.0; K2 = 0.0; seg = np.empty((nl, 2)); od = np.argsort(np.array([(math.sqrt((RE + QQ[q, 0]) ** 2 - (RE * ce) ** 2) - RE * se) for q in range(nl)]))
            c1 = dx * S[0] + dy * S[1] + se * S[2]; a0, a1, a2 = hg(c1, gA), hg(c1, gA * .55), hg(c1, gA * .25); bk = 1.0 * hg(c1, gB); c2 = dx * S2[0] + dy * S2[1] + se * S2[2]; b0, b1 = hg(c2, .55), hg(c2, .2)
            for qq in range(nl):
                q = od[qq]; Q = QQ[q]; sig = SG[q]; lo, hi = Q[0] - .05 * Q[1], Q[0] + 1.12 * Q[1]; d0 = math.sqrt((RE + lo) ** 2 - (RE * ce) ** 2) - RE * se; d1 = min(dmax, math.sqrt((RE + hi) ** 2 - (RE * ce) ** 2) - RE * se)
                if d0 >= d1 or T < .004: continue
                d = d0; big = max(.05, min(.45, (d1 - d0) / 60)) * fine; small = max(.018, .0011 * d0) * fine; st = big; zero = 0
                while d < d1 and T > .004:
                    x, y = dx * d, dy * d; h = math.sqrt((RE + d * se) ** 2 + (d * ce) ** 2) - RE; r = dens(x, y, h, t, KK[q], Q, 0)
                    if r <= 0:
                        zero += 1
                        if zero > 6: st = big
                        d += st; continue
                    if st > small * 1.5: d -= st; st = small; zero = 0; d += st; continue
                    zero = 0; r = dens(x, y, h, t, KK[q], Q, det)
                    if r > 0:
                        # light: toward the key, toward the dawn glow, straight up and straight down
                        tk = 0.0; s = .05 * (1 + d0 * .010); p = 0.0
                        for n in range(8): m = p + s * .5; hh = math.sqrt((RE + d * se + S[2] * m) ** 2 + (d * ce) ** 2 + 2 * d * ce * m * (sx * S[0] + sy * S[1]) + (S[0] ** 2 + S[1] ** 2) * m * m) - RE; tk += dens(x + S[0] * m, y + S[1] * m, hh, t, KK[q], Q, 1 if n < 3 else 0) * s * sig; p += s; s *= 1.62
                        tg = 0.0; s = .09 * (1 + d0 * .010); p = 0.0
                        for n in range(5): m = p + s * .5; tg += dens(x + S2[0] * m, y + S2[1] * m, h + S2[2] * m, t, KK[q], Q, 0) * s * sig; p += s; s *= 1.8
                        e = (h - Q[0]) / Q[1]; tu = max(0.0, 1 - e) * Q[1] * sig * .35 * r; td = max(0.0, e) * Q[1] * sig * .30 * r
                        v0 = math.exp(-tk); v1 = math.exp(-tk * .42); v2 = math.exp(-tk * .15); w0 = math.exp(-tg * .8); w1 = math.exp(-tg * .22); a = 1 - math.exp(-r * sig * st); f = T * a; ta = math.exp(-_air(h, 0.0, d, 0.0)); pw = 1 - .55 * math.exp(-r * sig * .10)
                        if KK[q] == 0: cr = bil3((x - Q[4] * t) / .62, (y - Q[5] * t) / .62, h / .50, int(Q[7]) + 5, 4, .60, 2.17); pw *= .18 + 1.36 * ss(.28, .92, cr)                 # the heads of the heaps catch the light, the creases between them stay dark
                        K1 += f * ta * pw * (a0 * v0 + bk * v1 + .55 * a1 * v1 + .36 * a2 * v2 + .030 * math.sqrt(v2)); K2 += f * ta * (b0 * w0 * .55 + b1 * w1 * .45) * 2.2; A += f * (ta * (.62 * math.exp(-tu * .55) + .30 * math.exp(-td * .55)) + (0.0 if low else 1 - ta)); lost += f * (1 - ta); T *= 1 - a
                    d += st
            out[i, j, 0] = T + (.45 * lost if low else 0.0); out[i, j, 1] = A; out[i, j, 2] = K1; out[i, j, 3] = K2
    return out
def march(win, nn, layers, t, key, glow, gA=.80, gB=-.25, det=3, fine=1.0, dmax=150.0, low=False):
    """win = (az0, az1, el0, el1) degrees; low: by day the clear air in front of a far cloud lets the sky's own light stand (kept in T), by night it hides the stars all the same (kept in A); nn = (columns, rows); layers = [(kind, [...], extinction per km), ...]"""
    az = np.radians(win[0] + (win[1] - win[0]) * (np.arange(nn[0]) + .5) / nn[0]); el = np.radians(win[2] + (win[3] - win[2]) * (np.arange(nn[1]) + .5) / nn[1]); el = np.maximum(el, 2e-3); out = np.zeros((nn[1], nn[0], 4), np.float32); u = lambda v: np.array(v, float) / np.linalg.norm(v)
    QQ = np.array([list(q) + [0.0] * (12 - len(q)) for _, q, _ in layers], float); return _march(out, az, el, np.array([k for k, _, _ in layers]), QQ, np.array([s for _, _, s in layers], float), float(t), u(key), u(glow), gA, gB, det, fine, dmax, low)
@pj
def _shade(M, x0, y0, cell, KK, QQ, SG, t, S):
    ny, nx = M.shape
    for i in nb.prange(ny):
        for j in range(nx):
            x, y = x0 + cell * j, y0 + cell * i; tau = 0.0
            for q in range(len(KK)):
                Q = QQ[q]; h0, h1 = Q[0] - .05 * Q[1], Q[0] + 1.12 * Q[1]; n = 14; dh = (h1 - h0) / n
                for k in range(n): h = h0 + (k + .5) * dh; m = h / S[2]; tau += dens(x + S[0] * m, y + S[1] * m, h, t, KK[q], Q, 0) * SG[q] * dh / S[2]
            M[i, j] = math.exp(-tau * .55)
    return M
SMAP = (-7.2, -14.4, .06, 240, 248)                                                                          # km: corner, cell, columns, rows
def shade(layers, t, key):
    """how much of the moon's light the clouds let down on the valley, place by place"""
    from scipy.ndimage import gaussian_filter
    QQ = np.array([list(q) + [0.0] * (12 - len(q)) for _, q, _ in layers], float); k = np.array(key, float); M = _shade(np.ones((SMAP[4], SMAP[3]), np.float32), *SMAP[:3], np.array([a for a, _, _ in layers]), QQ, np.array([c for _, _, c in layers], float), float(t), k / np.linalg.norm(k)); return gaussian_filter(M, 1.2)
