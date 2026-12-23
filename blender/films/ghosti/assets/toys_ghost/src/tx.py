"""small helpers for painting maps in numpy"""
import os, numpy as np, cv2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIB = os.path.abspath(os.path.join(ROOT, '..', '..', '..', '..', 'eidoverse', 'assets', 'cache', 'textures')); cv2.setNumThreads(2)
def soft_noise(shape, cell, seed):
    q = np.random.default_rng(seed); h, w = shape; cy, cx = cell if isinstance(cell, (tuple, list)) else (cell, cell); gy, gx = max(4, int(np.ceil(h / cy)) + 3), max(4, int(np.ceil(w / cx)) + 3); g = q.normal(size=(gy, gx)).astype(np.float32); y = (np.arange(h) / cy + 1).astype(np.float32); x = (np.arange(w) / cx + 1).astype(np.float32); return cv2.remap(g, np.repeat(x[None], h, 0), np.repeat(y[:, None], w, 1), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
def fbm(shape, cell, seed, oct=5, gain=.55):
    s, a, t = 0, 1.0, 0
    for k in range(oct): s = s + a * soft_noise(shape, max(1.5, cell / 2 ** k), seed + 17 * k); t += a * a; a *= gain
    return s / np.sqrt(t)
def photo(name, kind, shape, px_mm, tile_mm, seed=0, grey=True):
    """a CC0 photograph laid at tile_mm a tile, turned and shifted"""
    d = os.path.join(LIB, name); f = next(x for x in sorted(os.listdir(d)) if any(k in x for k in kind)); im = cv2.imread(os.path.join(d, f), cv2.IMREAD_GRAYSCALE if grey else cv2.IMREAD_COLOR); n = max(8, int(tile_mm * px_mm)); im = cv2.resize(im, (n, n), interpolation=cv2.INTER_AREA if n < im.shape[0] else cv2.INTER_CUBIC).astype(np.float32) / 255; q = np.random.default_rng(seed); im = np.rot90(im, q.integers(4)); a, b = q.integers(n), q.integers(n); iy, ix = (np.arange(shape[0]) + a) % n, (np.arange(shape[1]) + b) % n; o = im[np.ix_(iy, ix)]; return o if grey else o[..., ::-1]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a + 1e-12), 0, 1))
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, 12.92 * c, 1.055 * np.clip(c, 1e-7, None) ** (1 / 2.4) - .055)
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), max(.3, s))
def over(base, k, col): return base * (1 - k[..., None]) + np.asarray(col, np.float32) * k[..., None]
def normal(h, px_mm, k=1.0): gx, gy = cv2.Sobel(h.astype(np.float32), cv2.CV_32F, 1, 0, ksize=3) / 8 * px_mm * k, cv2.Sobel(h.astype(np.float32), cv2.CV_32F, 0, 1, ksize=3) / 8 * px_mm * k; n = np.stack([-gx, -gy, np.ones_like(gx)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
u8 = lambda f: (np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)
def save(name, rgb):
    """arrays have v upward; files are written top row first"""
    a = u8(rgb)[::-1]; a = a[..., ::-1] if a.ndim == 3 else a; p = os.path.join(ROOT, 'tex', name); cv2.imwrite(p, a, [cv2.IMWRITE_PNG_COMPRESSION, 5] if name.endswith('png') else [cv2.IMWRITE_JPEG_QUALITY, 95]); return p
