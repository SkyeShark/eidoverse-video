"""the bench's top, painted at 4.1 px a millimetre: tex/bench_top_{diff,rough,normal}.jpg (2.0 x 0.68 m; x runs along u, the
front edge at v = 0). Beech laid plank by plank as bench.py builds it, waxed and handled for fifty years: knife cuts, saw kerfs at
the right-hand end, chisel stabs, hammer moons, a mug's rings, glue, an ink blot in the corner where letters get written.
Beside refs/bench_0.jpg, bench_1.jpg."""
import math, os
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); WS = os.path.dirname(HERE)
W, H = 8192, 2784
S = W / 2000.0                                   # px per mm
g = np.random.default_rng(1949)
# plank edges in mm from the front edge (bench.py's own table), the end cleats' width
SEAMS = [0.0, 58.0, 82.5, 292.0, 491.0, 680.0]
CLEAT = 70.0
HOLES = [i * 130.0 + 680.0 for i in range(10)]   # dog holes' middles, mm from the left end


def lin(a):
    a = a.astype(np.float32) / 255
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def fbm(s, oct=5, sx=1.0, seed=None):
    r = np.random.default_rng(seed) if seed is not None else g
    out = np.zeros((H, W), np.float32); a = 1.0; t = 0
    for _ in range(oct):
        n = r.normal(size=(max(3, int(H / s) + 3), max(3, int(W / (s * sx)) + 3))).astype(np.float32)
        out += a * cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC); t += a * a; a *= 0.55; s = max(1.5, s / 2)
    return out / math.sqrt(t)


def P(x, y):
    """mm -> the picture's pixel (row 0 is the back edge)"""
    return x * S, H - y * S


def line(img, x0, y0, x1, y1, w, v):
    (a, b), (c, d) = P(x0, y0), P(x1, y1)
    cv2.line(img, (int(a * 16), int(b * 16)), (int(c * 16), int(d * 16)), float(v), max(1, int(round(w * S))), cv2.LINE_AA, 4)


src = cv2.imread(os.path.join(WS, 'cc0/tex/Wood094_4k/Wood094_diff.jpg'))[..., ::-1]
nsp = cv2.resize(cv2.imread(os.path.join(WS, 'cc0/tex/Wood094_4k/Wood094_disp.jpg'), 0), (4096, 4096), interpolation=cv2.INTER_CUBIC)
f2 = src
base = np.zeros((H, W, 3), np.uint8); fleck = np.zeros((H, W, 3), np.uint8); hgt = np.zeros((H, W), np.float32); tone = np.ones((H, W), np.float32)


def lay(x0, x1, y0, y1, along_x=True):
    """one piece of beech into the rectangle (mm)"""
    a, b = int(round(x0 * S)), int(round(x1 * S)); r1, r0 = H - int(round(y0 * S)), H - int(round(y1 * S))
    a, b, r0, r1 = max(a, 0), min(b, W), max(r0, 0), min(r1, H)
    h, w = r1 - r0, b - a
    if h <= 0 or w <= 0:
        return
    if not along_x:
        h, w = w, h
    ox, oy = int(g.integers(4096)), int(g.integers(4096)); fx, fy = g.random() < .5, g.random() < .5
    iy = (np.arange(h) + oy) % 4096; ix = (np.arange(w) + ox) % 4096
    if fy: iy = iy[::-1]
    if fx: ix = ix[::-1]
    p, q, k = src[np.ix_(iy, ix)], f2[np.ix_(iy, ix)], nsp[np.ix_(iy, ix)]
    if not along_x:
        p, q, k = np.rot90(p), np.rot90(q), np.rot90(k)
    base[r0:r1, a:b], fleck[r0:r1, a:b], hgt[r0:r1, a:b] = p, q, k.astype(np.float32) / 255
    tone[r0:r1, a:b] = g.uniform(0.74, 1.16)


lay(0, CLEAT, 0, 680, False); lay(2000 - CLEAT, 2000, 0, 680, False)
for i, (y0, y1) in enumerate(zip(SEAMS, SEAMS[1:])):
    if i == 1:
        ed = [CLEAT] + [v for h in HOLES for v in (h - 10, h + 10)] + [2000 - CLEAT]
        for a, b in zip(ed[::2], ed[1::2]):
            lay(a, b, y0, y1)
    else:
        lay(CLEAT, 2000 - CLEAT, y0, y1)
bl = lin(base); fl = lin(fleck)
L = bl.mean(-1); L[base.max(-1) == 0] = L[base.max(-1) > 0].mean(); L = L / gaussian_filter(L, 220)                                     # the figure, about 1.0
F = L / gaussian_filter(L, 9)
pore = fbm(3.2, 2, 14.0); pore = np.clip((pore - 1.05) / .9, 0, 1) * np.clip(.6 + .5 * fbm(120, 3, 3.0), 0, 1)     # open grain, packed dark with wax
ringl = fbm(34, 4, 26.0)                                                                                 # the slow bands of the growth rings
fig = np.clip(L ** 3.2 * F ** 2.2 * (1 + .10 * ringl), 0.30, 1.7) * tone * (1 - .42 * pore)
big, mid, fine = fbm(900), fbm(170), fbm(14, 4)
# the colour of old waxed beech: honey where it is rubbed clean, brown where hands and oil live
honey, brown = np.array((0.238, 0.133, 0.064), np.float32), np.array((0.048, 0.025, 0.0135), np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); X = xx / S; Y = (H - yy) / S
front = np.exp(-Y / 70.0); back = np.exp(-(680 - Y) / 110.0); ends = np.exp(-np.minimum(X, 2000 - X) / 120.0)
vice = np.exp(-(((X - 260) / 260) ** 2 + ((Y - 30) / 130) ** 2))
work = np.exp(-(((X - 1050) / 620) ** 2 + ((Y - 260) / 190) ** 2))                    # the middle, planed on and wiped every day
streak = fbm(26, 5, 9.0); patch = fbm(330, 6, 1.6)
dirt = np.clip(0.42 + 0.15 * big + 0.15 * mid + 0.16 * streak + 0.16 * patch + 0.05 * fine + 0.34 * front + 0.26 * back + 0.32 * ends + 0.42 * vice - 0.30 * work, 0, 1)
dirt = dirt * dirt * (3 - 2 * dirt) * 0.5 + dirt * 0.5
col = honey[None, None] * (1 - dirt[..., None]) + brown[None, None] * dirt[..., None]
col = col * fig[..., None]
rough = 0.40 + 0.14 * dirt - 0.07 * work + 0.05 * fine + 0.10 * np.clip(1 - fig, 0, 1)
h = (hgt - 0.5) * 0.06 + 0.03 * (fig - 1) - 0.07 * pore                                     # mm, open grain
h += 0.10 * mid + 0.22 * big                                                         # hollows worn by work


def lose(mask, c, k):
    """mask of the colour replaced by c"""
    global col
    m = np.clip(mask * k, 0, 1)[..., None]
    col = col * (1 - m) + np.array(c, np.float32) * m


# --- scratches along the bench, from boards dragged and planes set down
sc = np.zeros((H, W), np.float32)
for _ in range(620):
    x, y, l, a = g.uniform(0, 2000), g.uniform(0, 680), g.gamma(2, 45), g.normal(0, 0.10)
    line(sc, x, y, x + l * math.cos(a), y + l * math.sin(a), 0.14, g.uniform(0.15, 0.8))
sc = gaussian_filter(sc, 0.6); h -= 0.05 * sc; rough += 0.10 * sc; lose(sc, (0.40, 0.25, 0.13), 0.20)
# --- knife cuts: marking out, cutting card and leather
kn = np.zeros((H, W), np.float32)
for _ in range(520):
    cx = np.clip(g.normal(1080, 430), 90, 1920); cy = np.clip(g.normal(250, 130), 12, 665)
    a = g.choice((math.pi / 2, 0.3, -0.5, 1.2, 0.0)) + g.normal(0, 0.25); l = g.gamma(2.2, 16)
    line(kn, cx - l / 2 * math.cos(a), cy - l / 2 * math.sin(a), cx + l / 2 * math.cos(a), cy + l / 2 * math.sin(a), 0.22, g.uniform(0.35, 1.0))
kn = gaussian_filter(kn, 0.55); h -= 0.30 * kn; rough += 0.25 * kn; lose(kn, (0.030, 0.017, 0.010), 0.80)
# --- saw kerfs where the bench hook slipped: the right-hand end, from the front edge
kf = np.zeros((H, W), np.float32)
for _ in range(34):
    x = float(np.clip(g.normal(1700, 95), 1440, 1960)); l = g.gamma(2.0, 9) + 4; y0 = g.choice((0.0, 0.0, g.uniform(60, 240))); a = math.pi / 2 + g.normal(0, 0.10)
    line(kf, x, y0, x + l * math.cos(a), y0 + l * math.sin(a), g.uniform(0.7, 1.1), g.uniform(0.6, 1.0))
kf = gaussian_filter(kf, 0.8); h -= 0.9 * kf; rough += 0.3 * kf; lose(kf, (0.020, 0.012, 0.007), 0.92)
# --- chisel stabs, in families, square to one another
cs = np.zeros((H, W), np.float32)
for _ in range(48):
    cx, cy, b, a0 = g.uniform(300, 1800), g.uniform(90, 480), g.choice((6, 10, 12, 19, 25)), g.uniform(0, math.pi)
    for _ in range(int(g.integers(2, 9))):
        x, y, a = cx + g.normal(0, 26), cy + g.normal(0, 18), a0 + g.choice((0, math.pi / 2)) + g.normal(0, 0.06)
        line(cs, x - b / 2 * math.cos(a), y - b / 2 * math.sin(a), x + b / 2 * math.cos(a), y + b / 2 * math.sin(a), 0.42, g.uniform(0.4, 1))
cs = gaussian_filter(cs, 0.7); h -= 0.55 * cs; rough += 0.22 * cs; lose(cs, (0.026, 0.015, 0.009), 0.85)
# --- checks: long splits along the grain, from the ends and round the bolts
ck = np.zeros((H, W), np.float32)
for _ in range(34):
    e_ = g.random() < .75; x = (g.choice((CLEAT + 2, 2000 - CLEAT - 2)) if e_ else g.uniform(200, 1800)); y = g.uniform(90, 670); L_ = g.gamma(2.2, 42) + 20; s_ = 1 if x < 1000 else -1
    px, py = x, y
    for k_ in range(int(L_ / 4)):
        nx_, ny_ = px + s_ * 4, py + g.normal(0, .22); line(ck, px, py, nx_, ny_, max(.2, .75 * (1 - k_ * 4 / L_)), 1 - .5 * k_ * 4 / L_); px, py = nx_, ny_
ck = gaussian_filter(ck, 0.6); h -= 1.0 * ck; rough += 0.3 * ck; lose(ck, (0.012, 0.007, 0.004), 0.93)
# --- gouges: a chisel that ran on, a dropped iron
gg = np.zeros((H, W), np.float32)
for _ in range(40):
    x, y, L_, a_ = g.uniform(120, 1900), g.uniform(60, 640), g.gamma(2, 11) + 6, g.normal(0, .5) + (math.pi / 2 if g.random() < .4 else 0); w_ = g.uniform(1.2, 4.2)
    for k_ in range(12):
        t_ = k_ / 12; line(gg, x + L_ * t_ * math.cos(a_), y + L_ * t_ * math.sin(a_), x + L_ * (t_ + .09) * math.cos(a_), y + L_ * (t_ + .09) * math.sin(a_), w_ * math.sin(math.pi * (t_ + .06)) + .2, 1)
gg = gaussian_filter(gg, 1.0); h -= 0.55 * gg; rough += .12 * gg; lose(gg * np.clip(.55 + .5 * mid, 0, 1), (0.24, 0.145, 0.075), 0.55); lose(np.clip(gaussian_filter(gg, 3) - gg, 0, 1), (0.04, 0.022, 0.012), 0.6)
# --- hammer moons and dents
dn = np.zeros((H, W), np.float32)
for _ in range(300):
    x, y, r = g.uniform(60, 1940), g.uniform(20, 660), g.gamma(3, 1.35) + 1.2
    (a, b) = P(x, y); q = np.zeros((int(6 * r * S) | 1,) * 2, np.float32); c = q.shape[0] // 2
    u, v = np.meshgrid(np.arange(q.shape[1]) - c, np.arange(q.shape[0]) - c)
    th = g.uniform(0, 6.28); sq = g.uniform(0.45, 1.0)
    uu, vv = (u * math.cos(th) + v * math.sin(th)) / S, (-u * math.sin(th) + v * math.cos(th)) / S / sq
    d = np.hypot(uu, vv) / r; q = np.clip(1 - d ** 3, 0, 1) * g.uniform(0.2, 1)
    if g.random() < 0.4: q *= np.clip(0.5 + uu / r, 0, 1)
    ix, iy = int(a) - c, int(b) - c
    x0, y0, x1, y1 = max(ix, 0), max(iy, 0), min(ix + q.shape[1], W), min(iy + q.shape[0], H)
    if x1 > x0 and y1 > y0:
        dn[y0:y1, x0:x1] = np.maximum(dn[y0:y1, x0:x1], q[y0 - iy:y1 - iy, x0 - ix:x1 - ix])
h -= 0.45 * dn; col *= (1 - 0.22 * np.clip(dn, 0, 1))[..., None]
# --- drill holes, nails pulled
ho = np.zeros((H, W), np.float32)
for _ in range(26):
    x, y, r = g.uniform(200, 1850), g.uniform(110, 640), g.choice((0.9, 1.2, 1.6, 2.5, 3.2, 4.0), p=(0.3, 0.25, 0.2, 0.12, 0.08, 0.05))
    a, b = P(x, y); cv2.circle(ho, (int(a * 16), int(b * 16)), int(r * S * 16), 1.0, -1, cv2.LINE_AA, 4)
ho = gaussian_filter(ho, 0.7); h -= 1.6 * ho; lose(ho, (0.010, 0.006, 0.004), 0.97); rough += 0.3 * ho
halo = np.clip(gaussian_filter(ho, 7) * 3, 0, 1); lose(halo, (0.045, 0.028, 0.018), 0.45)
# --- rings a mug left, broken where it was wiped
for (x, y, r, k) in ((560, 470, 39.5, 0.62), (604, 505, 39.0, 0.38), (1520, 520, 41, 0.42), (1210, 560, 33, 0.30)):
    d = np.hypot(X - x, Y - y); rg = np.exp(-((d - r) / 1.5) ** 2) * np.clip(0.55 + 0.6 * mid + 0.3 * fine, 0, 1) + 0.16 * (d < r) * np.clip(0.4 + 0.4 * mid, 0, 1)
    lose(rg, (0.050, 0.026, 0.014), k); rough -= 0.05 * rg
# --- oil and finish: soft dark clouds
for _ in range(16):
    x, y, r = g.uniform(80, 1950), g.uniform(20, 660), g.gamma(3, 13) + 10
    d = np.hypot(X - x, (Y - y) * g.uniform(1.0, 1.7)) / r + 0.30 * mid; lose(np.clip(1.15 - d, 0, 1) ** 0.7 * (d < 1.15), (0.060, 0.031, 0.016), g.uniform(0.2, 0.55))
# --- hide glue and varnish: raised drops, amber, shining
gl = np.zeros((H, W), np.float32)
for _ in range(54):
    x, y, r = g.normal(1180, 420), g.normal(400, 150), g.gamma(2, 1.5) + 0.8
    a, b = P(x, y); cv2.ellipse(gl, (int(a * 16), int(b * 16)), (int(r * S * 16), int(r * S * 16 * g.uniform(0.5, 1))), g.uniform(0, 180), 0, 360, float(g.uniform(0.5, 1)), -1, cv2.LINE_AA, 4)
gl = gaussian_filter(gl, 1.6); h += 0.30 * gl; lose(gl, (0.150, 0.080, 0.030), 0.55); rough = rough * (1 - 0.6 * np.clip(gl, 0, 1)) + 0.16 * np.clip(gl, 0, 1)
# --- the writing corner: an ink blot, its spatter, the bottle's square foot (left, toward the back)
ik = np.zeros((H, W), np.float32)
d = np.hypot((X - 372) * 1.0, (Y - 548) * 1.25) + 6 * mid + 1.3 * fine
ik = np.maximum(ik, np.clip((17 - d) / 1.2, 0, 1) * 0.92)
for _ in range(60):
    a, l = g.uniform(-0.6, 1.4), g.gamma(2, 17) + 14; x, y, r = 372 + l * math.cos(a), 548 + l * math.sin(a), g.gamma(1.5, 0.45) + 0.2
    u, v = P(x, y); cv2.circle(ik, (int(u * 16), int(v * 16)), int(r * S * 16), float(g.uniform(0.5, 0.95)), -1, cv2.LINE_AA, 4)
sqd = np.maximum(np.abs(X - 425 + 0.12 * (Y - 505)), np.abs(Y - 505 - 0.12 * (X - 425)))
ik = np.maximum(ik, np.exp(-((sqd - 23.5) / 0.9) ** 2) * np.clip(0.4 + 0.7 * mid, 0, 0.8))
ik = gaussian_filter(ik, 0.8); lose(ik, (0.0075, 0.010, 0.022), 0.90); rough -= 0.04 * ik
# --- specks of paint: limewash and blue
for c, n, sd in (((0.40, 0.37, 0.31), 1, 5), ((0.035, 0.060, 0.115), 1, 6)):
    pt = np.zeros((H, W), np.float32)
    for _ in range(7):                                                      # a shaken brush: each spatter its own place and run
        ox, oy, dr = g.uniform(150, 1900), g.uniform(60, 640), g.uniform(0, 6.28)
        for _ in range(int(g.integers(4, 16))):
            q_ = g.gamma(1.6, 16); x, y, r = ox + q_ * math.cos(dr + g.normal(0, .35)), oy + q_ * math.sin(dr + g.normal(0, .35)), g.gamma(1.2, 0.34) + 0.16
            a, b = P(x, y); cv2.ellipse(pt, (int(a * 16), int(b * 16)), (int(r * S * 16 * g.uniform(1, 2.2)), int(r * S * 16)), -math.degrees(dr), 0, 360, 1.0, -1, cv2.LINE_AA, 4)
    pt = pt * np.clip(.75 + .6 * fine, 0, 1)
    pt = gaussian_filter(pt, 0.7); lose(pt, c, 0.8); h += 0.10 * pt; rough += 0.12 * pt
# --- joints: dirt in the seams, paler rubbed arrises along the edges
seam = np.full((H, W), 1e3, np.float32)
inx = (X > CLEAT) & (X < 2000 - CLEAT)
for y in SEAMS[1:-1]:
    seam = np.where(inx, np.minimum(seam, np.abs(Y - y)), seam)
seam = np.minimum(seam, np.minimum(np.abs(X - CLEAT), np.abs(X - 2000 + CLEAT)))
for hx in HOLES:
    dd = np.maximum(np.abs(X - hx) - 10, np.abs(Y - 70.25) - 12.25)
    seam = np.minimum(seam, np.abs(dd) * 0.9)
lose(np.exp(-(seam / (2.2 + 0.8 * mid)) ** 2), (0.020, 0.012, 0.007), 0.80)
lose(np.exp(-(seam / 9.0) ** 2), (0.050, 0.027, 0.015), 0.35)
edge = np.minimum(np.minimum(X, 2000 - X), np.minimum(Y, 680 - Y))
lose(np.exp(-(edge / 5.0) ** 2) * np.clip(0.5 + 0.6 * mid + 0.3 * fine, 0, 1), (0.36, 0.20, 0.095), 0.45)
# dust lodged in everything low
low = np.clip(-(h - gaussian_filter(h, 10)) * 3.0, 0, 1); lose(low, (0.20, 0.135, 0.075), 0.14)
rough = np.clip(rough, 0.14, 0.92)
O = os.path.join(WS, 'tex')
cv2.imwrite(os.path.join(O, 'bench_top_diff.jpg'), (srgb(col)[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93])
cv2.imwrite(os.path.join(O, 'bench_top_rough.jpg'), (rough * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8 * S; gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8 * S
n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
cv2.imwrite(os.path.join(O, 'bench_top_normal.jpg'), ((n * 0.5 + 0.5) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 95])
cv2.imwrite(os.path.join(O, '_bench_preview.jpg'), cv2.resize((srgb(col)[..., ::-1] * 255).astype(np.uint8), None, fx=0.22, fy=0.22, interpolation=cv2.INTER_AREA))
cv2.imwrite(os.path.join(O, '_bench_crop.jpg'), (srgb(col)[..., ::-1] * 255).astype(np.uint8)[900:1900, 1200:2900])
print('bench top', col.mean((0, 1)).round(3), 'rough', rough.mean().round(3))
