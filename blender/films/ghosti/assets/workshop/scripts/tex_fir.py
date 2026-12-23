"""a snow-laden fir's three cards -> tex/fir_bough.png (from above), fir_snow.png (what lies on it), fir_fringe.png (from the
side: what hangs). RGBA, 1024 x 512, the trunk at u = 0, the tip at u = 1."""
import math, os
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tex')
W, H, SS = 1024, 512, 2
g = np.random.default_rng(5)


def needles(im, x, y, a, L, dens, ln, v0):
    n = int(L * dens)
    for i in range(n):
        t = i / n; px, py = x + math.cos(a) * L * t, y + math.sin(a) * L * t
        for s in (-1, 1):
            b = a + s * g.uniform(.65, 1.05); l = ln * g.uniform(.7, 1.15) * (1 - .35 * t)
            v = int(v0 * g.uniform(.6, 1.25)); cv2.line(im, (int(px * 8), int(py * 8)), (int((px + math.cos(b) * l) * 8), int((py + math.sin(b) * l) * 8)), (v, v, v), 2, cv2.LINE_AA, 3)
    cv2.line(im, (int(x), int(y)), (int(x + math.cos(a) * L), int(y + math.sin(a) * L)), (90, 90, 90), 4, cv2.LINE_AA)


def save(name, cov, rgb):
    a = cv2.resize(cov, (W, H), interpolation=cv2.INTER_AREA); c = cv2.resize(rgb, (W, H), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(OUT, name), np.dstack([c[..., ::-1], a]).clip(0, 255).astype(np.uint8))


w, h = W * SS, H * SS
im = np.zeros((h, w, 3), np.uint8)
cy = h / 2
for i in range(26):                                     # side twigs, longest a third of the way out
    t = .05 + .92 * i / 26; x = t * w; env = math.sin(math.pi * min(1, (t * .9 + .12) ** .7)) * (1 - .35 * t)
    for s in (-1, 1):
        a = s * g.uniform(.75, 1.0); L = h * .47 * env / math.sin(abs(a)) * g.uniform(.75, 1.05)
        needles(im, x, cy, a, L, .16, 30, 170)
        for k in range(int(L / 70)):
            q = (k + .6) * 70 / L; needles(im, x + math.cos(a) * L * q, cy + math.sin(a) * L * q, a + g.choice((-1, 1)) * .7, L * .34 * (1 - q), .16, 24, 170)
needles(im, 0, cy, 0, w * .97, .14, 34, 170)
lum = im[..., 0].astype(np.float32); cov = np.clip(lum * 2.6, 0, 255)
sh = (lum / 170)[..., None]; col = np.array((38, 52, 40), np.float32) * np.clip(sh, .35, 1.4) + np.array((8, 12, 10))
save('fir_bough.png', cov, col)
# the snow on it: pillows along the twigs, eaten away at the edges
bl = gaussian_filter((cov > 60).astype(np.float32), 16); n = sum(cv2.resize(g.normal(size=(int(h / s) + 2, int(w / s) + 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC) * a for s, a in ((130, .55), (60, .4), (26, .25)))
m = np.clip((bl * 1.35 + .16 * n - .60) / .10, 0, 1); lift = gaussian_filter(m, 10)
gy, gx = np.gradient(gaussian_filter(m * (1 + .25 * n), 7)); lit = np.clip(.90 + 7 * (-gy * .8 - gx * .3), .55, 1.12)[..., None]
save('fir_snow.png', gaussian_filter(m, 1.2) * 255, np.array((226, 234, 243), np.float32) * lit)
# from the side: a drooping spray, snow along its top
im = np.zeros((h, w, 3), np.uint8); top = h * .16
for i in range(44):
    t = i / 44; x = t * w * .97; L = h * (.62 * math.sin(math.pi * min(1, (t * .85 + .15) ** .8)) + .06) * g.uniform(.55, 1.1)
    needles(im, x, top + 30 * math.sin(t * 9), g.uniform(1.0, 1.9), L, .17, 26, 165)
needles(im, 0, top, .02, w * .97, .16, 28, 165)
lum = im[..., 0].astype(np.float32); cov = np.clip(lum * 2.6, 0, 255); col = np.array((36, 49, 39), np.float32) * np.clip(lum / 165, .35, 1.4)[..., None] + np.array((8, 12, 10))
yy = np.mgrid[0:h, 0:w][0]; xx = np.mgrid[0:h, 0:w][1] / w
tp = top + 30 * np.sin(np.linspace(0, .97, w) * 9)[None, :]; th = 46 * np.clip(np.sin(np.pi * np.clip(xx, .02, .99)), .1, 1) * (1 + .5 * n)
sn = np.clip((th - np.abs(yy - tp + 14)) / 10, 0, 1); col = col * (1 - sn[..., None]) + np.array((224, 232, 242), np.float32) * sn[..., None] * np.clip(1.05 - (yy - tp + 30) / 160, .6, 1.1)[..., None]
save('fir_fringe.png', np.maximum(cov, sn * 255), col)
print('fir cards')
