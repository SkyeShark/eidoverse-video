"""land.py <out.npz> [film|game]: the mountains round the lake. Granite that broke along joints: tall columns of different height, gullies between them, ledges, rubble at the foot, then rain. A polar grid round the island,
fine near, coarse far. Also the places where trees can stand. Metres."""
import sys, time
import numpy as np
from scipy import ndimage as nd
T0 = time.time(); film = (sys.argv[2:] or ['film'])[0] == 'film'; NA, NR = (3000, 1150) if film else (1100, 420); R0, R1 = 30., 1500.
def h2(i, j, s):
    q = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + s * 1274126177) & 0xffffffff; q = ((q ^ (q >> 13)) * 1274126177) & 0xffffffff; q = ((q ^ (q >> 16)) * 2246822519) & 0xffffffff; return ((q ^ (q >> 13)) & 0xffffff) / 0xffffff
def vn(x, y, s):      # smooth noise 0..1
    i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u, v = u * u * u * (u * (u * 6 - 15) + 10), v * v * v * (v * (v * 6 - 15) + 10); return (h2(i, j, s) * (1 - u) + h2(i + 1, j, s) * u) * (1 - v) + (h2(i, j + 1, s) * (1 - u) + h2(i + 1, j + 1, s) * u) * v
def fb(x, y, l, s, o=5, g=.5): return sum(g ** k * (vn(x / l * 2 ** k + 17.3 * k, y / l * 2 ** k + 9.1 * k, s + k) - .5) for k in range(o)) * 2
def cells(x, y, l, s):
    """nearest two joints cells: distance to the crack between them, and the cell's own random numbers"""
    x, y = x / l, y / l; i, j = np.floor(x), np.floor(y); a = np.full(x.shape, 9.); b = a.copy(); ra = np.zeros(x.shape); rb = ra.copy(); gx = ra.copy(); gy = ra.copy()
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            ii, jj = i + di, j + dj; px, py = ii + .12 + .76 * h2(ii, jj, s), jj + .12 + .76 * h2(ii, jj, s + 1); d = np.hypot(px - x, py - y); r = h2(ii, jj, s + 2); n = d < a; b = np.where(n, a, np.minimum(b, d)); ra = np.where(n, r, ra); gx = np.where(n, x - px, gx); gy = np.where(n, y - py, gy); a = np.where(n, d, a)
    return (b - a) * l, ra, gx * l, gy * l
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
th = np.arange(NA) / NA * 2 * np.pi; rr = R0 * (R1 / R0) ** (np.arange(NR) / (NR - 1)); TH, RR = np.meshgrid(th, rr); X, Y = RR * np.cos(TH), RR * np.sin(TH); G = np.arctan2(X, Y)      # G = 0 straight behind the hall, + to the right
w1 = 14; wx, wy = X + w1 * fb(X, Y, 60, 11, 3), Y + w1 * fb(X, Y, 60, 21, 3); wx2, wy2 = X + 2.2 * fb(X, Y, 9, 31, 3), Y + 2.2 * fb(X, Y, 9, 41, 3)
back = sm(-.25, .85, np.cos(G + .18)); gap = np.exp(-((G - .62) / .17) ** 2)      # cliffs stand behind and beside; one gap to the right where the sky comes down to the water
shore = 205 - 158 * back + 60 * gap + 16 * fb(X, Y, 55, 51, 4) + 5 * fb(X, Y, 14, 61, 3); q = RR - shore
env = (20 + 34 * back) * sm(0, 26, q) * (.55 + .9 * vn(wx / 95, wy / 95, 71)) * (1 - .72 * gap) + 62 * sm(70, 230, q) * (.35 + 1.1 * vn(wx / 170, wy / 170, 81)) * (1 - .55 * gap * sm(420, 200, RR)) + 120 * sm(330, 900, q) * (.3 + 1.1 * vn(wx / 330, wy / 330, 91))
c1, r1_, _, _ = cells(wx, wy, 27, 101); c2, r2_, g2x, g2y = cells(wx2, wy2, 9.5, 111); c3, r3_, g3x, g3y = cells(X + .8 * fb(X, Y, 3, 131, 2), Y + .8 * fb(X, Y, 3, 141, 2), 3.1, 121)
steep = sm(4, 22, env); H = env * (.62 + .62 * r1_ ** 1.2) * (.72 + .28 * sm(0, 7, c1)); H = H + steep * ((r2_ - .5) * 15 + (r3_ - .5) * 2.6) * sm(0, .5, c1)      # every column has its own height
H -= steep * (5.5 * np.exp(-(c2 / 1.1) ** 2) * (.4 + r1_) + 1.0 * np.exp(-(c3 / .35) ** 2)); H += steep * (g2x * (r2_ - .5) + g2y * (r1_ - .5)) * .55      # gullies, tilted tops
tilt = .10 * X + .06 * Y; st = 6.5 + 3 * r1_; z = H + tilt; k = z / st; f_ = k - np.floor(k); H = H + steep * .42 * st * (sm(.25, .95, f_) - f_)      # ledges along the bedding
dr = np.gradient(rr)[:, None]; da = RR * 2 * np.pi / NA
def slope(h): gy = np.gradient(h, axis=0) / dr; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * da); return gx, gy
for it in range(26 if film else 12):      # rubble slides off what is too steep AND low; rock faces stand
    s = nd.gaussian_filter(H, 1.0, mode=('nearest', 'wrap')); low = sm(12, 2, H) * sm(-2, 6, q); H = H * (1 - .5 * low) + s * .5 * low
wet = np.maximum(0, nd.gaussian_filter(H, 3, mode=('nearest', 'wrap')) - H); H += .32 * fb(X, Y, 2.6, 151, 4) * steep + .9 * fb(X, Y, 7, 161, 5) * sm(0, 5, q) * (1 - steep * .5)
H = np.where(q > 0, H + .25 + .6 * sm(0, 8, q), -3.2 * sm(0, -14, q) + .25)      # the shore, the lake's floor
gx, gy = slope(H); sl = np.hypot(gx, gy); nz = 1 / np.sqrt(1 + sl ** 2); curv = nd.gaussian_filter(H, 5, mode=('nearest', 'wrap')) - H
green = sm(.50, .80, nz + .16 * fb(X, Y, 11, 171, 4) + .05 * np.clip(curv, -1, 2)) * sm(.6, 2.5, H); rng = np.random.default_rng(22); P = []
flat = sm(1.9, .7, sl)
for n, lo, hi, kind, dens in ((26000, 5, 999, 0, .5), (15000, .8, 14, 1, .6), (30000, 1.0, 999, 2, .55)):      # 0 cliff pine, 1 broadleaf low down, 2 shrub
    i = (NR * rng.random(n) ** .8).astype(int) % NR; j = rng.integers(0, NA, n); ok = (H[i, j] > lo) & (H[i, j] < hi) & (rng.random(n) < flat[i, j] * (green[i, j] * .9 + .1) * dens * np.clip(q[i, j] / 6, 0, 1)); i, j = i[ok], j[ok]; P.append(np.c_[np.full(len(i), kind), X[i, j], Y[i, j], H[i, j] - .12 - .25 * np.minimum(sl[i, j], 1.5), rng.random(len(i)), rng.random(len(i)), sl[i, j], RR[i, j]])
P = np.concatenate(P); np.savez_compressed(sys.argv[1], X=X.astype('f4'), Y=Y.astype('f4'), H=H.astype('f4'), green=green.astype('f4'), wet=np.clip(np.exp(-(c2 / 1.6) ** 2) + wet, 0, 1).astype('f4'), P=P.astype('f4')); print('land', H.shape, 'highest', H.max().round(), 'places', [int((P[:, 0] == k).sum()) for k in range(3)], round(time.time() - T0), 's')
