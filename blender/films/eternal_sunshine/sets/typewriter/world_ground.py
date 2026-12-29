"""THE PAPER AS A LANDSCAPE, step 1: lays the fibres one over the other as pulp settles on a sieve, finds out where the ink has gone, strews grains and threads.   python world_ground.py   (system python: numpy, scipy, opencv, pillow)
-> world_ground.npz (paths and heights; world.py makes the meshes from them in a few seconds), tex/w_fibre.png (the wrinkled skin of a fibre)
1 mm of paper = 1.6 m. x runs along the typed line, y up the page, z up; 0 = middle of the small letter a of `awful`, the ground lies near z = 0."""
import os, sys, time, cv2, numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates, maximum_filter1d
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_); import glyphs
S = 1.6; PX, LY = 2.54 * S, 6.35 * S; NP, NL = 48, 5; V5 = np.linspace(-1, 1, NL); t0 = time.time(); rng = np.random.default_rng(11)
TEXT = ['so the lemma holds when n is even.', 'step 4 needs the bound for every n,', 'and i have only checked it by hand.', 'formalizing that would be awful']; A0 = 26                      # the a is letter 26 of line 4
NEAR = (-15.0, 35.0, -16.0, 20.0); FAR = 64.0; MID = np.array([8.0, 0.0]); DENT, SHOULDER = .20, .52; FAT = .045      # FAT: how much wider the ink has run than the type is cut (m, each side)
def ss(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- the word: distance to the edge of the ink in metres, positive inside
glyphs.CH = ''.join(sorted(set(''.join(TEXT)) - {' '})); G = glyphs.letters(os.path.join(H_, 'fonts/CutiveMono-Regular.ttf'), .062); G = {c: g[::4, ::4] for c, g in G.items()}      # 100 pixels a mm
def field(box, step):
    x0, x1, y0, y1 = box; X, Y = np.meshgrid(np.arange(x0, x1, step), np.arange(y0, y1, step)); M = np.zeros(X.shape, np.uint8)
    for r, line in enumerate(TEXT):
        yl = (len(TEXT) - 1 - r) * LY
        for k, c in enumerate(line):
            xl = (k - A0) * PX
            if c == ' ' or xl + PX < x0 or xl - PX > x1 or yl + LY < y0 or yl - LY > y1: continue
            j0, j1 = np.searchsorted(X[0], (xl - PX / 2, xl + PX / 2)); i0, i1 = np.searchsorted(Y[:, 0], (yl - 3.0 * S, yl + 3.35 * S)); u = ((X[0, j0:j1] - xl) / S + 1.27) * 100 - .5; v = (3.35 - (Y[i0:i1, 0] - yl) / S) * 100 - .5
            if len(u) and len(v): M[i0:i1, j0:j1] |= (map_coordinates(G[c], np.meshgrid(v, u, indexing='ij'), order=1, mode='nearest') > -FAT / S).astype(np.uint8)
    d = lambda m: cv2.distanceTransform(m, cv2.DIST_L2, 5); return ((d(M) - d(1 - M)) * step).astype(np.float32)
class Map:
    """a picture over a piece of ground; m(x, y) reads it"""
    def __init__(s, box, step, a=None): s.box, s.step = box, step; s.nx, s.ny = int(round((box[1] - box[0]) / step)), int(round((box[3] - box[2]) / step)); s.a = np.zeros((s.ny, s.nx), np.float32) if a is None else a
    def ij(s, x, y): return np.clip(((y - s.box[2]) / s.step).astype(np.int32), 0, s.ny - 1), np.clip(((x - s.box[0]) / s.step).astype(np.int32), 0, s.nx - 1)
    def __call__(s, x, y, order=1): return map_coordinates(s.a, [(np.asarray(y) - s.box[2]) / s.step - .5, (np.asarray(x) - s.box[0]) / s.step - .5], order=order, mode='nearest')
    def xy(s): return np.meshgrid(s.box[0] + (np.arange(s.nx) + .5) * s.step, s.box[2] + (np.arange(s.ny) + .5) * s.step)
BIG = (MID[0] - 90, MID[0] + 90, -90.0, 90.0); Fn = Map(NEAR, .02, field(NEAR, .02)); Ff = Map(BIG, .08, field(BIG, .08)); print('NOTE word', round(time.time() - t0, 1), flush=True)
def F(x, y): x, y = np.asarray(x), np.asarray(y); q = (x > NEAR[0] + .1) & (x < NEAR[1] - .1) & (y > NEAR[2] + .1) & (y < NEAR[3] - .1); return np.where(q, Fn(x, y), Ff(x, y))

# ---------------------------------------------------------------- the lie of the land
def noise(sig, seed, n=360): a = gaussian_filter(np.random.default_rng(seed).normal(size=(n, n)), sig / .5, mode='wrap'); return Map(BIG, .5, (a / a.std()).astype(np.float32))
n1, n2, n3 = noise(1.1, 1), noise(2.6, 2), noise(9.0, 3)
_x = np.linspace(-95, 115, 4201); _z = np.cumsum(np.tan(np.radians(13)) * ss(_x, .8, 6.2) * (1 - ss(_x, 21, 35))) * (_x[1] - _x[0])
def hill(x): return np.interp(x, _x, _z)      # flat round the a, then thirteen degrees up under w f u l: so the word is turned toward whoever stands on the a
def off_word(x, y): return np.hypot(np.maximum(np.maximum(-3 - x, x - 20), 0), y)      # how far from the word awful
def land(x, y, dent=DENT):
    d = off_word(x, y); q = ss(d, 3, 9); f = F(x, y); return hill(x) + n1(x, y) * (.035 + .05 * q) + n2(x, y) * (.05 + .16 * q) + (n3(x, y) * (.03 + 1.5 * ss(d, 14, 60)) + 1.6 * ss(d, 24, 75)) * (1 - .93 * ss(-y, 1, 12)) - dent * ss(f, -SHOULDER, .05)

# ---------------------------------------------------------------- fibres
def paths(n, cx, cy, L, r):
    """bent ribbons: a slow turn, a wave, sometimes a kink"""
    s = np.linspace(-.5, .5, NP)[None]; th = np.where(r.random(n) < .22, r.normal(.25, .7, n) + np.pi * (r.random(n) < .5), r.uniform(0, 2 * np.pi, n))[:, None]; h = th + r.normal(0, .55, (n, 1)) * s * 2 + r.normal(0, .22, (n, 1)) * np.sin(2 * np.pi * (s * r.uniform(.8, 2.2, (n, 1)) + r.random((n, 1)))) + r.normal(0, .55, (n, 1)) * (r.random((n, 1)) < .35) * ss(s, *(lambda c: (c - .03, c + .03))(r.uniform(-.35, .35, (n, 1))))
    d = np.stack([np.cos(h), np.sin(h)], -1); P = np.cumsum(d, 1) * (L / (NP - 1))[:, None, None]; P += np.stack([cx, cy], -1)[:, None] - P.mean(1, keepdims=True); return P, np.stack([-d[..., 1], d[..., 0]], -1)
def widths(W, r):
    """a ribbon is not equally wide everywhere; its ends run out; where it turns over it is narrow"""
    n = len(W); s = np.linspace(0, 1, NP)[None]; a = 1 + .13 * np.sin(2 * np.pi * (s * r.uniform(1, 3, (n, 1)) + r.random((n, 1)))) + .07 * np.sin(2 * np.pi * (s * r.uniform(4, 8, (n, 1)) + r.random((n, 1)))); e = np.minimum(s, 1 - s); a = a * (.30 + .70 * ss(e, 0, .055)); tw = (r.random((n, 1)) < .30) * np.exp(-((s - r.uniform(.2, .8, (n, 1))) / .035) ** 2); return W[:, None] * a * (1 - .62 * tw), tw
def smooth_s(z, k):
    p = np.pad(z, ((0, 0), (len(k) // 2,) * 2, (0, 0)), 'edge'); return sum(w * p[:, i:i + NP] for i, w in enumerate(k))
K7 = np.exp(-np.arange(-3, 4) ** 2 / 6.0); K7 /= K7.sum(); K3 = np.array([.25, .5, .25])
def lay(M, P, Nr, Wd, T, tw, sink=.36, cling=.60):
    """one handful of ribbons sinks onto what lies there already: they bridge the small gaps, cling like wet cloth, and stick to the next"""
    X = P[..., 0, None] + Nr[..., 0, None] * V5 * Wd[..., None] / 2; Y = P[..., 1, None] + Nr[..., 1, None] * V5 * Wd[..., None] / 2; raw = M.a[M.ij(X, Y)]; z = raw.copy()
    for k in range(9): z = np.maximum(raw, smooth_s(z, K7)); m = z.mean(2, keepdims=True); z = np.maximum(raw, .72 * z + .28 * m)
    z = raw + (z - raw) * (1 - cling); z = smooth_s(smooth_s(z, K3), K3); z = z + (T[:, None] * .5 + .022 * tw)[..., None]
    q = np.linspace(0, NP - 1, NP * 2); i = np.minimum(q.astype(int), NP - 2); f = (q - i)[None, :, None]; up = lambda a: a[:, i] * (1 - f) + a[:, i + 1] * f; vv = np.linspace(0, NL - 1, 9); j = np.minimum(vv.astype(int), NL - 2); g = vv - j; ac = lambda a: a[..., j] * (1 - g) + a[..., j + 1] * g; hx, hy, hz = (ac(up(a)) for a in (X, Y, z)); np.maximum.at(M.a, M.ij(hx, hy), (hz + T[:, None, None] * sink).astype(np.float32)); return X, Y, z
def settle(M, n, box, L, W, T, r, hand=48, keep=None):
    out = []
    for k in range(0, n, hand):
        m = min(hand, n - k); cx, cy = r.uniform(box[0], box[1], m), r.uniform(box[2], box[3], m)
        if keep is not None: q = keep(cx, cy); cx, cy = cx[q], cy[q]; m = len(cx)
        if not m: continue
        l = np.clip(r.lognormal(np.log(L), .32, m), L * .45, L * 2.1); w = np.clip(r.lognormal(np.log(W), .36, m), .04, W * 1.9); t = np.clip(w * r.uniform(.075, .125, m), .009, T); P, Nr = paths(m, cx, cy, l, r); Wd, tw = widths(w, r); X, Y, z = lay(M, P, Nr, Wd, t, tw); out.append((P, Nr, Wd, z, t, l, r.random(m)))
    return [np.concatenate([o[i] for o in out]) for i in range(7)]
def visible(M, A):
    P, Nr, Wd, z, t = A[:5]; X = P[..., 0, None] + Nr[..., 0, None] * V5 * Wd[..., None] / 2; Y = P[..., 1, None] + Nr[..., 1, None] * V5 * Wd[..., None] / 2; return (z + t[:, None, None] * .5 + .010 > M.a[M.ij(X, Y)]).mean((1, 2))
r = np.random.default_rng(5); Hf = Map(BIG, .10); X, Y = Hf.xy(); Hf.a = land(X, Y).astype(np.float32); inner = lambda x, y: (x > NEAR[0] + 1.5) & (x < NEAR[1] - 1.5) & (y > NEAR[2] + 1.5) & (y < NEAR[3] - 1.5)
ring = lambda x, y: ~inner(x, y) & (np.hypot(x - MID[0], y) < FAR) & (r.random(len(x)) < 1.15 - .75 * np.hypot(x - MID[0], y) / FAR); BOX = (MID[0] - FAR, MID[0] + FAR, -FAR, FAR); both = lambda a, b: [np.concatenate(q) for q in zip(a, b)]; far = both(settle(Hf, 38000, BOX, 3.7, .40, .058, r, 160, ring), settle(Hf, 24000, BOX, 3.0, .19, .035, r, 200, ring)); q = visible(Hf, far) > .05; far = [a[q] for a in far]; print('NOTE far fibres', len(far[0]), round(time.time() - t0, 1), flush=True)
Hn = Map(NEAR, .04); X, Y = Hn.xy(); Hn.a = land(X, Y).astype(np.float32); near = both(settle(Hn, 15500, NEAR, 2.8, .27, .042, r, 40), settle(Hn, 11500, NEAR, 2.3, .105, .024, r, 50)); q = visible(Hn, near) > .035; near = [a[q] for a in near]; print('NOTE near fibres', len(near[0]), round(time.time() - t0, 1), flush=True)

# ---------------------------------------------------------------- places to stand: on the ink, trodden flat
stand = {}
for k, c in enumerate('awful'):
    X, Y = np.meshgrid(np.arange(-1.9, 1.9, .05) + k * PX, np.arange(-1.6, 1.4, .05)); f = F(X, Y); i = np.argmax(f - .10 * np.hypot(X - k * PX - .1, Y)); x, y = X.flat[i], Y.flat[i]; z = float(np.percentile(Hn(*np.meshgrid(np.linspace(x - .3, x + .3, 13), np.linspace(y - .3, y + .3, 13))), 70)); stand[c] = (float(x), float(y), z)
def tread(x, y, z):
    for a, b, c in stand.values(): k = ss(np.hypot(x - a, y - b), .34, .85); z = c + (z - c) * (.16 + .84 * k)
    return z
def lanes(A): P, Nr, Wd = A[:3]; return P[..., 0, None] + Nr[..., 0, None] * V5 * Wd[..., None] / 2, P[..., 1, None] + Nr[..., 1, None] * V5 * Wd[..., None] / 2
X, Y = lanes(near); near[3] = tread(X, Y, near[3]); X, Y = Hn.xy(); Hn.a = tread(X, Y, Hn.a).astype(np.float32)

# ---------------------------------------------------------------- ink and hollows, written at the points of the ribbons
def ink_at(A, r):
    """distance to the edge of the ink; thirsty fibres have drawn it along themselves"""
    X, Y = lanes(A); f = F(X, Y); n = len(X); ds = A[5] / (NP - 1); far_ = np.minimum(maximum_filter1d(f, 9, axis=1), .4); th = (r.random(n) < .45) * r.uniform(.0, .20, n); return np.maximum(f, np.where(f > -.45, far_ - (4 * ds - th)[:, None, None], -9)).astype(np.float32)
def hollow(M, A, sig=.45):
    """0 open .. 1 deep between others"""
    B = Map(M.box, M.step, gaussian_filter(M.a, sig / M.step)); X, Y = lanes(A); return np.clip((B(X, Y) + .05 - A[3]) / .22, 0, 1).astype(np.float32)
ik_n, ik_f, ho_n, ho_f = ink_at(near, r), ink_at(far, r), hollow(Hn, near), hollow(Hf, far); print('NOTE ink', round(time.time() - t0, 1), flush=True)

# ---------------------------------------------------------------- the ink itself: a skin that stands in the valleys, the ribbon's threads pressed into it
def pools(c, k, step=.032):
    box = (k * PX - 2.1, k * PX + 2.1, -2.6, 3.4); x, y = np.meshgrid(np.arange(box[0], box[1], step), np.arange(box[2], box[3], step)); f = F(x, y); B = Map(Hn.box, Hn.step, gaussian_filter(Hn.a, .20 / Hn.step)); b2 = Map(Hn.box, Hn.step, gaussian_filter(Hn.a, .075 / Hn.step)); a = .055; xr, yr = x + a * y, y - a * x; w = 2 * np.pi / (.125 * S); xr, yr = xr + .05 * noise(.8, 60 + k)(x * 2, y * 2), yr + .05 * noise(.8, 70 + k)(x * 2, y * 2); weave = np.abs(np.sin(xr * w / 2)) * .5 + np.abs(np.sin(yr * w / 2)) * .5
    z = .58 * B(x, y) + .42 * b2(x, y) + .026 + .0065 * (weave - .6) * (1 + .8 * noise(1.2, 80 + k)(x, y)) + .016 * noise(.5, 40 + k)(x * 2, y * 2) - .9 * ss(-f, -.02, .16); q = f > -.13; return np.stack([x, y, tread(x, y, z), f, weave], -1).astype(np.float32), q
pool = {c: pools(c, k) for k, c in enumerate('awful')}

# ---------------------------------------------------------------- grains of chalk in the hollows, threads, loose ends, what the blow tears up
def heaps(n, box, r, M):
    B = gaussian_filter(M.a, .4 / M.step); low = Map(M.box, M.step, B - M.a); x, y = r.uniform(box[0], box[1], n * 6), r.uniform(box[2], box[3], n * 6); s = low(x, y) + r.normal(0, .03, n * 6); i = np.argsort(-s)[:n]; x, y = x[i], y[i]; k = np.clip(r.lognormal(3.4, .75, n), 8, 190).astype(int); R_ = .035 * k ** .42 * r.uniform(.8, 1.35, n); X = np.repeat(x, k); Y = np.repeat(y, k); Q = np.repeat(R_, k); a, b = r.uniform(0, 2 * np.pi, len(X)), np.sqrt(r.random(len(X))); X, Y = X + Q * b * np.cos(a), Y + Q * b * np.sin(a); Z = M(X, Y) + .012 + (1 - b ** 1.6) * Q * .55 * r.random(len(X)); d = r.normal(size=(len(X), 3)) * (1, 1, .55); return np.c_[X, Y, Z], d / np.linalg.norm(d, axis=1, keepdims=True), np.clip(r.lognormal(np.log(.0165), .38, len(X)), .007, .05)
gr = heaps(1500, (-8, 24, -10, 11), r, Hn); q = F(gr[0][:, 0], gr[0][:, 1]) < -.05; gr = [a[q] for a in gr]
def threads(n, box, r, M, L=(.5, 2.3), lift=(.0, .055), m=22):
    """fibrils: hair-thin, from one ribbon to the next, hanging free between"""
    x, y, a, l = r.uniform(box[0], box[1], n), r.uniform(box[2], box[3], n), r.uniform(0, 2 * np.pi, n), r.uniform(*L, n); t = np.linspace(0, 1, m)[None]; h = a[:, None] + gaussian_filter1d(np.cumsum(r.normal(0, .42, (n, m)), 1), 1.5, axis=1); P = np.stack([x[:, None] + np.cumsum(np.cos(h), 1) * l[:, None] / m, y[:, None] + np.cumsum(np.sin(h), 1) * l[:, None] / m], -1); g = M(P[..., 0], P[..., 1]); g = gaussian_filter1d(maximum_filter1d(g, 5, axis=1), 1.6, axis=1); return np.concatenate([P, (g + .003 + np.sin(np.pi * t) ** .8 * r.uniform(*lift, (n, 1)) * (1 + .4 * np.sin(t * 9 + a[:, None])))[..., None]], -1).astype(np.float32), np.clip(r.lognormal(np.log(.0034), .4, n), .0016, .0085).astype(np.float32)
th = threads(3400, (-9, 25, -10, 12), r, Hn)
def loose(n, spots, r, M, m=26, L=(.20, .80), W=(.014, .070), rise=(.2, 1.7)):
    """ribbons whose one end has come free: they leave the ground flat and curl up"""
    x, y = spots; a = r.uniform(0, 2 * np.pi, n); l = r.uniform(*L, n); pitch = r.uniform(*rise, n)[:, None] * ss(np.linspace(0, 1, m)[None], r.uniform(.05, .3, (n, 1)), r.uniform(.7, 1.1, (n, 1))) - .06; h = a[:, None] + r.normal(0, 1.4, (n, 1)) * np.linspace(0, 1, m)[None] ** 1.5; d = np.stack([np.cos(pitch) * np.cos(h), np.cos(pitch) * np.sin(h), np.sin(pitch)], -1); P = np.cumsum(d, 1) * (l / m)[:, None, None]; P -= P[:, :1]; z0 = M(x, y) - .015; P += np.stack([x, y, z0], -1)[:, None]; g = M(P[..., 0], P[..., 1]); P[..., 2] = np.maximum(P[..., 2], g + .01 - .05 * (np.linspace(0, 1, m)[None] < .12)); roll = r.normal(0, .5, (n, 1)) + r.normal(0, 2.2, (n, 1)) * np.linspace(0, 1, m)[None]; return P.astype(np.float32), r.uniform(*W, n).astype(np.float32), roll.astype(np.float32), r.random(n).astype(np.float32)
nx, ny = r.uniform(-9, 17, 300), r.uniform(-8, 8, 300); q = (F(nx, ny) < -.25) & (np.min([np.hypot(nx - a, ny - b) for a, b, c in stand.values()], 0) > 1.0); up = loose(int(q.sum()), (nx[q], ny[q]), r, Hn)
torn = {}
for k, c in enumerate('awful'):
    x, y = r.uniform(k * PX - 2, k * PX + 2, 4000), r.uniform(-2.4, 3.2, 4000); q = np.where((F(x, y) > -.04) & (F(x, y) < .16) & (np.hypot(x - stand[c][0], y - stand[c][1]) > .45))[0][:150]; torn[c] = loose(len(q), (x[q], y[q]), r, Hn, 14, (.08, .36), (.004, .022), (.4, 2.2))
x, y = r.normal(3.5, 5.2, 260000), r.normal(0, 3.2, 260000); q = np.where((F(x, y) < -.05) & (x > -8) & (x < 19) & (np.abs(y) < 9))[0][:105000]; fz = loose(len(q), (x[q], y[q]), r, Hn, 5, (.02, .10), (.0013, .0030), (.2, 1.5))      # the nap: short hairs standing up everywhere, what makes it felt
seat = []                                                                                          # where each type sets down: height of the paper in the middle of the letter, its slope
for k, c in enumerate('awful'): X, Y = np.meshgrid(np.linspace(k * PX - 2, k * PX + 2, 41), np.linspace(-1.6, 2.4, 41)); Z = Hn(X, Y); q = np.polyfit(X.ravel() - k * PX, Z.ravel(), 1); seat.append((float(np.percentile(Z - q[0] * (X - k * PX), 60)), float(np.arctan(q[0]))))
print('NOTE seats', [(round(a, 2), round(np.degrees(b), 1)) for a, b in seat])
print('NOTE grains', len(gr[0]), 'threads', len(th[0]), 'loose ends', len(up[0]), round(time.time() - t0, 1), flush=True)

# ---------------------------------------------------------------- what lies under it all (fines), and the plain beyond
def under(M, step, sig, drop): x, y = np.meshgrid(np.arange(M.box[0] + step / 2, M.box[1], step), np.arange(M.box[2] + step / 2, M.box[3], step)); return np.stack([x, y, Map(M.box, M.step, gaussian_filter(M.a, sig / M.step))(x, y) - drop], -1).astype(np.float32)
un, uf = under(Hn, .11, .13, .026), under(Hf, .55, .5, .06)
o = lambda A, d, t='i2': np.clip(np.round(A / d), -32767, 32767).astype(t); D = {}
for n, A, ik, ho in (('near', near, ik_n, ho_n), ('far', far, ik_f, ho_f)): D |= {n + '_P': o(A[0], .003), n + '_W': o(A[2], .0001), n + '_z': o(A[3], .0005), n + '_t': A[4].astype(np.float32), n + '_L': A[5].astype(np.float32), n + '_id': A[6].astype(np.float32), n + '_ink': o(np.clip(ik, -.6, .6), .0002), n + '_ho': (ho * 255).astype('u1')}
for c in 'awful': D |= {f'pool_{c}': pool[c][0], f'poolq_{c}': pool[c][1], f'torn_{c}_P': torn[c][0], f'torn_{c}_w': torn[c][1], f'torn_{c}_r': torn[c][2], f'torn_{c}_id': torn[c][3]}
D |= dict(grain_P=gr[0].astype(np.float32), grain_d=gr[1].astype(np.float32), grain_s=gr[2].astype(np.float32), thread_P=th[0], thread_r=th[1], loose_P=up[0], loose_w=up[1], loose_r=up[2], loose_id=up[3], fuzz_P=fz[0], fuzz_w=fz[1], thread_F=F(th[0][..., 0], th[0][..., 1]).astype(np.float32), seat=np.array(seat, np.float32), under_near=un, under_far=uf, stand=np.array([stand[c] for c in 'awful'], np.float32), field_near=o(np.clip(Fn.a[::2, ::2], -1.2, 1.2), .0004), field_box=np.array(NEAR, np.float32), top_near=o(gaussian_filter(Hn.a, 1.0)[::2, ::2], .0005))
np.savez_compressed(os.path.join(H_, 'world_ground_new.npz'), **D); os.replace(os.path.join(H_, 'world_ground_new.npz'), os.path.join(H_, 'world_ground.npz')); open(os.path.join(H_, 'world_place.json'), 'w').write(__import__('json').dumps(dict(stand={c: [round(q, 4) for q in s] for c, s in stand.items()}, seat={c: [round(q, 4) for q in s] for c, s in zip('awful', seat)}))); print('SAVED world_ground.npz', round(os.path.getsize(os.path.join(H_, 'world_ground.npz')) / 1e6, 1), 'MB', round(time.time() - t0, 1), 's', flush=True)

# ---------------------------------------------------------------- the skin of a fibre: a net of fine folds, threads along it, knees across. 4 kinds one above the other; along: 2.4 m, repeats
def band(nu, nv, lu, lv, seed, wu=2.4, wv=.30, soft=.55):
    """noise of a given grain (length along, length across in metres), repeating"""
    q = np.random.default_rng(seed); fu, fv = np.fft.fftfreq(nu, wu / nu)[None], np.fft.fftfreq(nv, wv / nv)[:, None]; R_ = np.sqrt((fu * lu) ** 2 + (fv * lv) ** 2); a = np.fft.ifft2(np.fft.fft2(q.normal(size=(nv, nu))) * np.exp(-((R_ - 1) / soft) ** 2)).real; return a / a.std()
nu, nv = 2048, 512; U, V = np.meshgrid(np.arange(nu), np.arange(nv)); out, cav = [], []
def shear(a, k): return map_coordinates(a, [V, (U + k * (V - nv / 2)) % nu], order=1, mode='wrap')
for v in range(4):
    e = 10 * v; warp = band(nu, nv, .30, .10, e + 1) * 5; net = 0
    for i, (lu, lv, k, w) in enumerate(((.13, .034, 1.5, 1.0), (.10, .030, -1.9, .8), (.05, .016, .6, .42))): a = shear(band(nu, nv, lu, lv, e + 2 + i), k); a = map_coordinates(a, [np.clip(V + warp, 0, nv - 1), U], order=1); net = np.maximum(net, w * np.exp(-(a / .20) ** 2) * ss(shear(band(nu, nv, .4, .12, e + 6 + i), .5), -1.0, .7))
    lines = band(nu, nv, .9, .009, e + 9); knee = np.exp(-(band(nu, nv, .22, .9, e + 10) / .10) ** 2) * ss(band(nu, nv, .5, .2, e + 11), .6, 1.5); h = .62 * net + .085 * lines + .30 * knee + .20 * band(nu, nv, .22, .07, e + 12) + .05 * band(nu, nv, .012, .012, e + 13); out.append(gaussian_filter(h, .8, mode='wrap')); cav.append(gaussian_filter(h, 7, mode='wrap') - h)
h = np.concatenate(out); c = np.concatenate(cav); im = np.stack([np.clip((c / c.std()) * .18 + .5, 0, 1), np.clip((h - h.min()) / (h.max() - h.min()), 0, 1), np.clip((h - h.min()) / (h.max() - h.min()), 0, 1)], -1); cv2.imwrite(os.path.join(H_, 'tex', 'w_fibre.png'), (im * 65535).astype(np.uint16)); print('SAVED tex/w_fibre.png', h.shape, 'height', round(float(h.min()), 2), round(float(h.max()), 2), round(time.time() - t0, 1), 's')
# a look from above: heights lit from the side, the ink on them
def look(M, step, n): a = cv2.resize(M.a, None, fx=M.step / step, fy=M.step / step, interpolation=cv2.INTER_AREA); gy, gx = np.gradient(a, step); l = np.clip(.45 - .55 * gx - .35 * gy, 0, 1); x, y = np.meshgrid(M.box[0] + (np.arange(a.shape[1]) + .5) * step, M.box[2] + (np.arange(a.shape[0]) + .5) * step); l = l * (1 - .85 * ss(F(x, y), -.03, .03)); os.makedirs(os.path.join(H_, 'looks'), exist_ok=True); cv2.imwrite(os.path.join(H_, 'looks', n), (l[::-1] * 255).astype(np.uint8)); print('LOOK', n, l.shape)
look(Map((-4, 20, -6, 7.5), .04, Hn.a[int((-6 - NEAR[2]) / .04):int((7.5 - NEAR[2]) / .04), int((-4 - NEAR[0]) / .04):int((20 - NEAR[0]) / .04)]), .04, 'w_top.png'); look(Hf, .10, 'w_top_far.png'); print('DONE', {c: tuple(round(q, 2) for q in s) for c, s in stand.items()}, round(time.time() - t0, 1), 's')
