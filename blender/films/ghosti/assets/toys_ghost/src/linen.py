"""THE LINEN, thread by thread: 384 x 384 irregular threads over the 132 mm square -> tex/linen_color.png, linen_normal.png, linen_light.png
(light: how much gets through: open between the threads, dim where two cross). Plain python + numpy."""
import os, sys, numpy as np, cv2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = int(sys.argv[1]) if len(sys.argv) > 1 else 4096; SIDE = 132.0; NT = 384; r = np.random.default_rng(20261221); cv2.setNumThreads(2)
px = SIDE / S; pitch = SIDE / NT
def smooth_noise(shape, cell, seed):
    """soft noise, about unit size; cell in pixels (y, x)"""
    q = np.random.default_rng(seed); h, w = shape; gy, gx = max(4, int(np.ceil(h / cell[0])) + 3), max(4, int(np.ceil(w / cell[1])) + 3); g = q.normal(size=(gy, gx)).astype(np.float32); y = (np.arange(h) / cell[0] + 1).astype(np.float32); x = (np.arange(w) / cell[1] + 1).astype(np.float32); return cv2.remap(g, np.repeat(x[None], h, 0), np.repeat(y[:, None], w, 1), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
def set_of_threads(seed):
    """centres, and along each thread its half width and tone"""
    q = np.random.default_rng(seed); d = np.clip(1 + .10 * q.normal(size=NT) + .10 * np.sin(np.cumsum(q.normal(size=NT)) * .5), .72, 1.34); e = np.concatenate([[0], np.cumsum(d)]); e *= SIDE / e[-1]; c = (e[1:] + e[:-1]) / 2
    n = 2048; W = .395 * (1 + .09 * smooth_noise((NT, n), (.8, 40), seed + 1) + .07 * smooth_noise((NT, n), (.8, 9), seed + 2)) * (1 + .10 * q.normal(size=(NT, 1)))
    for _ in range(int(NT * 1.6)): i, a, L, k = q.integers(NT), q.integers(n), q.uniform(18, 90), q.uniform(.18, .62); t = (np.arange(n) - a) / L; W[i] *= 1 + k * np.exp(-t * t * 4)       # slubs
    tone = .034 * smooth_noise((NT, n), (.8, 160), seed + 3) + .038 * q.normal(size=(NT, 1)) + .025 * smooth_noise((NT, n), (.8, 14), seed + 4); return e, c, np.clip(W, .24, .72).astype(np.float32), tone.astype(np.float32)
y, x = np.mgrid[0:S, 0:S].astype(np.float32); x = (x + .5) * px; y = (y + .5) * px
mm = 1 / px; wob = lambda s: pitch * (.55 * smooth_noise((S, S), (26 * mm, 26 * mm), s) + .22 * smooth_noise((S, S), (5 * mm, 5 * mm), s + 1)); xx, yy = np.clip(x + wob(11), 0, SIDE - 1e-3), np.clip(y + wob(21), 0, SIDE - 1e-3)
eu, cu, Wu, Tu = set_of_threads(31); ev, cv, Wv, Tv = set_of_threads(47)
iu = np.clip(np.searchsorted(eu, xx.ravel()) - 1, 0, NT - 1).reshape(S, S); iv = np.clip(np.searchsorted(ev, yy.ravel()) - 1, 0, NT - 1).reshape(S, S); du = (eu[1:] - eu[:-1]).astype(np.float32); dv = (ev[1:] - ev[:-1]).astype(np.float32); cu, cv = cu.astype(np.float32), cv.astype(np.float32)
pu, pv = (xx - cu[iu]) / du[iu], (yy - cv[iv]) / dv[iv]; n = Wu.shape[1]; ky, kx = np.minimum((y / SIDE * n).astype(int), n - 1), np.minimum((x / SIDE * n).astype(int), n - 1)
wu, wv = Wu[iu, ky], Wv[iv, kx]; a, b = pu / wu, pv / wv; sg = 1 - 2 * ((iu + iv) % 2).astype(np.float32); A = .052
fib = lambda acr, alo, s: .012 * np.sin(2 * np.pi * (acr * 1.35 + alo / .62 + .6 * smooth_noise((S, S), (6, 6), s))) + .008 * smooth_noise((S, S), (2.2, 2.2), s + 1)
hu = np.where(np.abs(a) < 1, wu * pitch * .78 * np.sqrt(np.maximum(0, 1 - a * a)) + A * sg * np.cos(np.pi * pv) + fib(a, y, 61), -.16); hv = np.where(np.abs(b) < 1, wv * pitch * .78 * np.sqrt(np.maximum(0, 1 - b * b)) - A * sg * np.cos(np.pi * pu) + fib(b, x, 71), -.16)
H = np.maximum(hu, hv); top_u = hu >= hv; cover = (np.abs(a) < 1).astype(np.float32) + (np.abs(b) < 1).astype(np.float32); H = cv2.GaussianBlur(H, (0, 0), .8)
# ---- washed and folded away, many times: soft creases, and the two folds it was ironed in
ridge = lambda c, s: 1 - 2 * np.abs(np.tanh(1.3 * smooth_noise((S, S), (c * mm, c * mm * 1.25), s))); wx, wy = smooth_noise((S, S), (30 * mm, 30 * mm), 81), smooth_noise((S, S), (30 * mm, 30 * mm), 82)
def warped(f, k):
    mx, my = (x / px + k * mm * wx).astype(np.float32), (y / px + k * mm * wy).astype(np.float32); return cv2.remap(f.astype(np.float32), mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
C = warped(.11 * ridge(15, 91) + .060 * ridge(7.5, 92) - .045 * ridge(9, 93) + .026 * ridge(3.6, 94), 5.0); env = np.clip(.75 + .45 * smooth_noise((S, S), (24 * mm, 24 * mm), 95), .15, 1.5); C *= env
for d, s, k in ((x - SIDE / 2, 1, .17), (y - SIDE / 2, 1, .14), (x - SIDE * .25, -1, .07), (x - SIDE * .75, -1, .07), (y - SIDE * .25, -1, .06), (y - SIDE * .75, -1, .06)): C += s * k * np.exp(-np.abs(d + .25 * wx) / .85)
C = cv2.GaussianBlur(C.astype(np.float32), (0, 0), .16 * mm); np.save(os.path.join(ROOT, 'tmp', 'crease.npy'), cv2.resize(C, (1024, 1024), interpolation=cv2.INTER_AREA))
HH = H + C; gx = cv2.Sobel(HH, cv2.CV_32F, 1, 0, ksize=3) / (8 * px); gy = cv2.Sobel(HH, cv2.CV_32F, 0, 1, ksize=3) / (8 * px); N = np.stack([-gx, -gy, np.ones_like(gx)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
# rows run along v upward: image row 0 is v = 1, so flip when writing
W = lambda name, im: cv2.imwrite(os.path.join(ROOT, 'tex', name), im[::-1], [cv2.IMWRITE_PNG_COMPRESSION, 6]); u8 = lambda f: (np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)
W('linen_normal.png', u8(N[..., ::-1] * .5 + .5))
tone = np.where(top_u, Tu[iu, ky], Tv[iv, kx]) + .030 * smooth_noise((S, S), (3, 3), 101)
base = np.array([.915, .882, .822], np.float32)                                                               # scene-linear, an old ivory
yel = np.clip(.5 + .5 * smooth_noise((S, S), (34 * mm, 34 * mm), 103), 0, 1) * .45; edge = np.minimum(np.minimum(x, SIDE - x), np.minimum(y, SIDE - y)); grime = np.clip(1 - edge / (7 + 3 * wx), 0, 1) ** 1.6 * np.clip(.65 + .5 * smooth_noise((S, S), (6 * mm, 6 * mm), 104), 0, 1)
col = base[None, None] * (1 + tone[..., None]); col *= 1 - yel[..., None] * np.array([.02, .055, .15], np.float32); col *= 1 - grime[..., None] * np.array([.20, .235, .28], np.float32)
stain = np.exp(-(((x - 30) / 9) ** 2 + ((y - 92) / 7) ** 2 - .4 * wx) ** 2 * .9); col *= 1 - .07 * stain[..., None] * np.array([.6, 1.0, 1.6], np.float32); col *= (1 - .10 * np.clip(-H / .1, 0, 1))[..., None]
fl = (r.random((S, S)) > .99998).astype(np.float32); fl = cv2.GaussianBlur(fl, (0, 0), 1.6); fl = np.clip(fl / (fl.max() + 1e-9) * 1.4, 0, 1); col = col * (1 - fl[..., None] * np.array([.35, .5, .62], np.float32))                    # flecks of flax straw
srgb = np.where(col <= .0031308, 12.92 * col, 1.055 * np.clip(col, 1e-6, 1) ** (1 / 2.4) - .055); W('linen_color.png', u8(srgb[..., ::-1]))
L = np.where(cover > 1.5, .30, np.where(cover > .5, .52, 1.0)) * (1 - .5 * np.maximum(wu, wv) * .35); L = cv2.GaussianBlur(L.astype(np.float32), (0, 0), .9); W('linen_light.png', u8(L))
print('linen', S, 'open', float((cover < .5).mean()), 'light', float(L.mean()))
q = S // 8; o = S // 2; cv2.imwrite(os.path.join(ROOT, 'tmp', 'linen_crop.png'), np.hstack([u8(srgb[o:o + q, o:o + q, ::-1]), u8(N[o:o + q, o:o + q, ::-1] * .5 + .5), np.repeat(u8(L[o:o + q, o:o + q])[..., None], 3, -1)]))
