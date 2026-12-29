"""The shape of the place, numpy only: sand, snow, sea floor. Everybody (mesh builder, wave simulation, scattering, shore.py) asks here.
x east, y north (the sea), z up; house at the origin, z 0. u = distance across the shore, however the coast bends. Low tide has left a long still pool behind a bar of sand (u 16.6 .. 23, its water stands at STILL); outside the bar (crest at u = 25) the sea runs up and back between u = 27 and 32."""
import numpy as np
SEA = -1.30; STILL = -1.140; LX = 96.0; X0 = -40.0                    # level of the sea, of the pool behind the bar; the beach repeats every LX metres (so the waves can), starting at X0
SIM = (22.0, 78.0); CREST = 25.0                                      # where the waves are worked out (u); the crest of the bar
HOUSE = (2.76, 2.16)                                                 # half size of the house outside
PATCH = (1.9, 12.0, 3.4, 1.3); WORD = (2.05, 12.35)                  # the writing place: corner, size; the foot of the first letter
LIGHT = (230.0, 190.0); LAMP_Z = 27.0                                # the lighthouse, height of its lamp
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def _hash(i, j, s):
    n = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + int(s) * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / float(0xffffff)
def noise(x, y, s=0):
    """gradient noise, about -1 .. 1"""
    x = np.asarray(x, float); y = np.asarray(y, float); i = np.floor(x); j = np.floor(y); a = x - i; b = y - j; u = a * a * a * (a * (a * 6 - 15) + 10); v = b * b * b * (b * (b * 6 - 15) + 10)
    def g(di, dj): t = _hash(i + di, j + dj, s) * 2 * np.pi; return np.cos(t) * (a - di) + np.sin(t) * (b - dj)
    return 1.5 * ((g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v)
def fbm(x, y, s=0, o=4, r=.5, l=2.03):
    t = 0; a = 1; n = 0
    for k in range(o): t = t + a * noise(x, y, s + 17 * k); n += a; a *= r; x = np.asarray(x) * l + 3.7; y = np.asarray(y) * l - 1.3
    return t / n
def ridge(x, y, s=0, o=5):
    t = 0; a = 1; n = 0; w = 1
    for k in range(o): v = (1 - np.abs(noise(x, y, s + 13 * k))) ** 2 * w; w = np.clip(v * 1.6, 0, 1); t = t + a * v; n += a; a *= .52; x = np.asarray(x) * 2.07 + 1.9; y = np.asarray(y) * 2.07 + 4.1
    return t / n
def coast(x):
    """how far the coast has bent out: u = y - coast(x). Straight before the house and to the west, then a bay round to the point with the light"""
    x = np.asarray(x, float); return 176 * ss(60, 236, x) ** 1.25
_PU = np.array([-60, 0, 3.0, 5.0, 7.5, 10, 13, 16, 18, 20.5, 22.3, 23.4, 25.0, 27.0, 29.5, 32, 36, 41, 46, 50, 56, 66, 78, 116, 206, 600, 14000.0]); _PZ = np.array([.0, .0, -.04, -.27, -.56, -.735, -.915, -1.10, -1.255, -1.375, -1.27, -1.08, -.945, -1.02, -1.19, -1.37, -1.64, -1.90, -1.95, -1.88, -2.33, -2.85, -3.3, -5.2, -9, -16, -30.0])
def profile(u):
    """the beach across: dune top, dune face, beach, the pool, the bar that holds it, the sea floor with a second bar at 50"""
    u = np.asarray(u, float); i = np.clip(np.searchsorted(_PU, u) - 1, 0, len(_PU) - 2); h = _PU[1:] - _PU[:-1]; d = (_PZ[1:] - _PZ[:-1]) / h; m = np.zeros(len(_PU)); m[1:-1] = np.where(d[1:] * d[:-1] > 0, 2 * d[1:] * d[:-1] / (d[1:] + d[:-1] - 1e-12), 0); m[-1] = d[-1]
    t = np.clip((u - _PU[i]) / h[i], 0, 1); return (1 + 2 * t) * (1 - t) ** 2 * _PZ[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * _PZ[i + 1] + t * t * (t - 1) * h[i] * m[i + 1]
def beach(x, u):
    """sand from the foot of the dune out into the sea; repeats along x every LX"""
    p = 2 * np.pi * (np.asarray(x, float) - X0) / LX; c = .55 * np.sin(p * 3 + .6) + .35 * np.sin(p * 5 + 2.1) + .5 * np.sin(p + 1.0); w = ss(9.5, 14, u) * (1 - .6 * ss(28, 46, u)); b = .5 * np.sin(p * 2 + .4) + .5 * np.sin(p * 3 + 4)
    return profile(u) + .030 * c * w + .13 * b * ss(36, 46, u) * (1 - ss(54, 72, u)) + .010 * np.sin(np.asarray(u) * 1.1 + 2 * np.sin(p * 4)) * ss(24, 30, u) + (.035 * np.sin(p * 7 + 1.3) + .022 * np.sin(p * 13 + .4)) * np.exp(-((np.asarray(u) - CREST) / 2.2) ** 2)
def inside(x, y, grow=0.0): return (np.abs(x) < HOUSE[0] + grow) & (np.abs(y) < HOUSE[1] + grow)
def dhouse(x, y): a = np.maximum(np.abs(x) - HOUSE[0], 0); b = np.maximum(np.abs(y) - HOUSE[1], 0); return np.hypot(a, b)
def dunes(x, y):
    """hummocks the wind has built behind the shore: crests that run and break off, hollows between"""
    a = x + 3.0 * noise(x / 13, y / 13, 15); b = y + 2.5 * noise(x / 11 + 4, y / 11, 16); r = 1 - np.abs(noise(a / 17, b / 9.5, 5)); r2 = 1 - np.abs(noise(a / 7.5, b / 5.0, 6)); w = ss(-.35, .5, fbm(x / 34, y / 26, 9, 2)); return (1.55 * np.clip(r - .52, 0, 1) ** 1.25 * 2.0 * (.45 + .55 * w) + .42 * np.clip(r2 - .5, 0, 1) * 1.6 - .16 + .10 * fbm(x / 3.0, y / 2.4, 7, 3)) * (.75 + .5 * w)
def land(x, y):
    """the sand without snow"""
    x = np.asarray(x, float); y = np.asarray(y, float); u = y - coast(x); z = beach(x, u); d = dhouse(x, y); far = ss(2.5, 11, d); du = 1 - ss(2.0, 8.0, u)
    hum = dunes(x, y); back = .9 * ss(8, 40, -y) * (.6 + fbm(x / 60, y / 50, 21, 2)) + 7.0 * ss(70, 420, -y) * (.55 + .7 * fbm(x / 170, y / 150, 31, 3))
    lip = .32 * np.exp(-((u - 2.2 - .9 * noise(x / 6, 0 * x, 77)) / 1.7) ** 2) * ss(4.5, 9, np.abs(x))                    # a low crest where the grass has caught the sand, open before the house
    z = z + du * (far * hum + lip) + back
    return z + .010 * fbm(x / .9, y / .7, 41, 3) * du * (1 - .7 * inside(x, y, .0))
def drift(x, y):
    """how thick the snow lies (m)"""
    x = np.asarray(x, float); y = np.asarray(y, float); u = y - coast(x); d = dhouse(x, y); a, b = x * .94 + y * .34, -x * .34 + y * .94     # wind from the west-north-west combs it
    n = fbm(a / 7.5, b / 2.6, 101, 4); m = fbm(a / 2.1, b / .62, 111, 3); base = .115 + .15 * n + .035 * m; e = .06; hs = land(x, y) - .25 * (land(x + 1.6, y) + land(x - 1.6, y) + land(x, y + 1.6) + land(x, y - 1.6)); base = base - 1.5 * np.clip(hs, -.12, .3) * ss(3, 8, d)
    wall = .050 * np.exp(-d / .45) + .055 * np.exp(-d / 1.6) * ss(-.3, 1.5, -y + .5 * x); base = base + wall; base = np.maximum(base, .075 * np.exp(-d / .9)); base = np.where(d < 2.2, np.minimum(base, .17 + .02 * n), base)
    top = 11.1 + .55 * noise(x / 2.3, 0 * x + 3.3, 55) + .25 * noise(x / .7, 0 * x + 9.1, 56); thin = 1 - ss(5.0, 8.8, u); lace = .016 + .020 * fbm(a / 1.7, b / .8, 121, 4) + .010 * m                                 # over the beach only a skin of it, in patches, up to the last high water
    st = ss(.95, .55, np.hypot((x - 3.05) / 1.0, (y + .30) / 1.0)); base = base * (1 - .80 * st)                                                            # swept before the front door
    s = base * thin + (1 - thin) * lace * (1 - ss(top - .7, top, u)); s = np.where(u > top, -.02, s)
    s = np.where(s > 0, s * ss(-.03, .24, d + .055 * noise(x / .21, y / .21, 71) + .05 * noise(x / .8, y / .8, 72)), s)                                   # melted back from the walls: a crumbled slope, not a step
    return np.where(inside(x, y), -.05, s)
def ground(x, y): return land(x, y) + np.maximum(drift(x, y), 0)
def cells(u, v, size, seed):
    """a broken plane: for every place a number of its piece (0..1) and how far it is from the crack to the next piece (m)"""
    p, q = u / size, v / size; i, j = np.floor(p), np.floor(q); f1 = np.full(p.shape, 9.0); f2 = np.full(p.shape, 9.0); idn = np.zeros(p.shape)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1): c, d = i + di, j + dj; w = np.hypot(c + .1 + .8 * _hash(c, d, seed) - p, (d + .1 + .8 * _hash(c, d, seed + 1) - q) * 1.35); n = w < f1; f2 = np.where(n, f1, np.minimum(f2, w)); idn = np.where(n, _hash(c, d, seed + 2), idn); f1 = np.where(n, w, f1)
    return idn, (f2 - f1) * size * .5
def point(x, y):
    """the rocky point under the light, added to land(): old hard rock in tilted beds, broken into ledges and blocks of every size; flat on top where the tower stands"""
    x = np.asarray(x, float); y = np.asarray(y, float); dx, dy = x - LIGHT[0], y - LIGHT[1]; r = np.hypot(dx, dy); a = np.arctan2(dy, dx); R = 46 + 9 * np.sin(a * 2 + 1.1) + 6 * np.sin(a * 5 + .3); d = 1 - r / R + .15 * fbm(x / 17, y / 17, 201, 3) + .05 * fbm(x / 4.5, y / 4.5, 205, 3); H = 7.8 * ss(.00, .70, d) ** .80
    u, v = dx * .87 + dy * .49, -dx * .49 + dy * .87; u, v = u + 1.6 * noise(u / 9, v / 9, 221), v + 1.6 * noise(u / 9 + 5, v / 9, 222); n1, e1 = cells(u, v, 13.0, 231); n2, e2 = cells(u, v * 1.25, 4.4, 241); tilt = .110 * dx + .045 * dy; bed = 1.9; q = (H + tilt) / bed + .95 * (n1 - .5) + .42 * (n2 - .5) + .30 * noise(x / 13, y / 13, 251); q = q + .13 * np.sin(q * 6.283 * .43 + 1.0); f = q - np.floor(q); st = (np.floor(q) + ss(.60, .96, f)) * bed - tilt
    joint = .75 * np.exp(-(e1 / .42) ** 2) + .38 * np.exp(-(e2 / .24) ** 2) * (n2 > .35); steep = ss(.02, .22, d) * ss(7.5, 13, r); h = H * (1 - steep) + steep * (.80 * st + .20 * H + .55 * (ridge(x / 5.5, y / 5.5, 211, 5) - .5) - joint * ss(.6, 2.5, H)); top = 7.05 + .25 * fbm(x / 5, y / 5, 261, 3); w = ss(12.0, 7.0, r); return np.maximum(h * (1 - w) + top * w, 0) * ss(-.02, .05, d)
def still(x, y):
    """how deep the water of the pool stands at a place (0 = dry)"""
    u = np.asarray(y, float) - coast(x); return np.where(u < CREST, np.maximum(STILL - land(x, y), 0), 0)
ROW = [-6 + 51 * k / 23 for k in range(24)] + [-6 - 2.2 * k for k in range(1, 8)]                    # x of the lamps that stand in the pool: 0 .. 23 from the house to the point, then seven more to the west
def row_y(x): return 18.0 + 4.25 * np.clip(1 - (np.asarray(x, float) + 22) / 68, 0, 1.1) ** 1.5          # a long slight bow
def path_line(n=60):
    """the trodden way from the front door round to the beach"""
    P = np.array([(3.15, -.30), (4.0, -.15), (4.9, 1.2), (4.9, 3.6), (4.1, 6.2), (3.5, 8.8), (3.4, 11.4)]); t = np.linspace(0, len(P) - 1.001, n); i = t.astype(int); f = (t - i)[:, None]; g = lambda k: P[np.clip(i + k, 0, len(P) - 1)]
    return .5 * (2 * g(0) + (g(1) - g(-1)) * f + (2 * g(-1) - 5 * g(0) + 4 * g(1) - g(2)) * f * f + (3 * g(0) - g(-1) - 3 * g(1) + g(2)) * f ** 3)
def tread(X, Y, s):
    """the path from the door: the snow pressed down, footprints in it"""
    P = path_line(140); d = np.full(X.shape, 9.0); m = (X > 2.5) & (X < 6.5) & (Y > -2.5) & (Y < 12.5); q = np.stack([X[m], Y[m]], 1); d[m] = np.sqrt(((q[:, None] - P[None]) ** 2).sum(-1)).min(1); w = ss(.62, .20, d + .10 * noise(X / .5, Y / .5, 301)); s = s * (1 - .62 * w) - .004 * w
    L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); T = np.arange(.15, L[-1] - .3, .36)
    for k, t in enumerate(T):
        i = min(np.searchsorted(L, t), len(P) - 1); c = P[i]; e = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; e = e / (np.hypot(*e) + 1e-9); sd = 1 if k % 2 else -1; c = c + np.array([-e[1], e[0]]) * .10 * sd + .03 * np.array([np.sin(k * 7.1), np.cos(k * 3.3)]); ax = (X[m] - c[0]) * e[0] + (Y[m] - c[1]) * e[1]; ay = -(X[m] - c[0]) * e[1] + (Y[m] - c[1]) * e[0]
        r = np.sqrt((ax / .145) ** 2 + (ay / .052) ** 2); k_ = 1 - ss(7.2, 8.6, c[1]); s[m] = s[m] - .040 * k_ * ss(1.25, .70, r) + .009 * k_ * np.exp(-((r - 1.35) / .25) ** 2)
    return s
def lines(a, b, step, gl, lo, gr, hi, extra=()):
    """grid lines: `step` apart between a and b, then growing by gl to lo and by gr to hi"""
    L = list(np.arange(a, b + 1e-6, step)); s = step; v = a; l = []
    while v > lo: s *= gl; v -= s; l.append(v)
    s = step; v = b; r = []
    while v < hi: s *= gr; v += s; r.append(v)
    L = np.array(l[::-1] + L + r)
    for e in extra: L = L[np.abs(L - e) > .030]; L = np.sort(np.append(L, [e - .004, e + .004, e - np.copysign(.017, e)]))
    return L
def land_grid():
    """the lines on which the land is drawn"""
    h = HOUSE; x = lines(-3.6, 7.6, .04, 1.038, -13000, 1.038, 13000, (-h[0], h[0])); y = np.arange(7.0, 13.78, .04); y0 = lines(-4.0, 6.92, .04, 1.038, -1600, 1.0, 6.92, (-h[1], h[1])); return x, np.concatenate([y0[y0 < 6.96], y])
ROUND = [(7.7, 10.4), (6.9, -3.9), (1.6, -6.3), (-4.6, -5.0), (-7.0, .6), (-4.4, 6.0), (-.6, 9.4)]; RR = 2.0        # where the tower stood in the night: once round the house and off to the sea
def round_at(x, y):
    """how far outside the nearest round place (< 0: in it)"""
    x = np.asarray(x, float); y = np.asarray(y, float); return np.min([np.hypot(x - a, y - b) for a, b in ROUND], 0) - RR
def snowed(x, y):
    """the ground as it lies there: sand, snow, footprints -> height, thickness of the snow"""
    s = tread(np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float)), drift(np.atleast_1d(np.asarray(x, float)), np.atleast_1d(np.asarray(y, float)))); return land(x, y) + np.logaddexp(0, s / .006) * .006 * (s > -.04), s
if __name__ == '__main__':
    for p in ((0, 0), (3, 12.5), (3, 13.3), (3, 16), (25, -45), (60, 16), (150, 90), (230, 190), (0, -30)): print('LOOK', p, round(float(land(*p)), 3), round(float(drift(*p)), 3))
