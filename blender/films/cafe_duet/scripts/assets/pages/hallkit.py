"""hallkit.py: the painter's bench for the pages of the timber hall. A page is a sheet in millimetres (x right, y down); heights are millimetres and the normal is the slope of the finished height.
The coats are laid as the real ones are: wood, lime and hemp ground, lacquer or mineral paint, raised gilding, then cracks, chips, hands, sun, rain, soot. Scans: photos/ (CC0, photos.py)."""
import json, os, sys, time
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
Image.MAX_IMAGE_PIXELS = None; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('PAGES_OUT') or os.path.join(HERE, 'out'); os.makedirs(OUT, exist_ok=True); T0 = time.time(); F4 = np.float32
lin = lambda h: ((np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2).astype(F4)
_c = {}
def photo(n, w):
    if (n, w) not in _c: a = np.asarray(Image.open(f'{HERE}/photos/{n}_{w}.jpg').convert('RGB' if w == 'diff' else 'L'), F4) / 255.; _c[n, w] = (a ** 2.2 if w == 'diff' else a, json.load(open(f'{HERE}/photos/{n}.json')))
    return _c[n, w]
def take(n, w, X, Y, turn=False, off=(0, 0), zoom=1.):
    """the scan at millimetre places X, Y (turn: its grain runs the other way)"""
    a, d = photo(n, w); H, W = a.shape[:2]; X, Y = (Y, X) if turn else (X, Y); q = np.array([((Y / zoom + off[1]) / d[1] * H) % H, ((X / zoom + off[0]) / d[0] * W) % W])
    return np.stack([nd.map_coordinates(a[..., k], q, order=1, mode='grid-wrap') for k in range(3)], -1) if a.ndim == 3 else nd.map_coordinates(a, q, order=1, mode='grid-wrap')
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(A, B, w): return A * (1 - w[..., None]) + np.asarray(B, F4) * w[..., None]
def unit(a): return (a - a.mean()) / (a.std() + 1e-6)
def srgb(a): return np.clip(a, 0, 1) ** (1 / 2.2)
def enc(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
class Page:
    """w x h millimetres on W x H texels (kx, ky texels a millimetre)"""
    def __init__(s, w, h, W, H=None, seed=1): s.w, s.h, s.W, s.H = w, h, W, H or int(round(W * h / w)); s.kx, s.ky = s.W / w, s.H / h; s.X, s.Y = (a.astype(F4) for a in np.meshgrid((np.arange(s.W) + .5) / s.kx, (np.arange(s.H) + .5) / s.ky)); s.r = np.random.default_rng(seed)
    def f(s, l, m=None):
        """soft noise with features of l (across) by m (down) millimetres, mean 0, spread 1; it repeats at the page's edges"""
        m = m or l; qx, qy = max(1, int(l * s.kx / 3)), max(1, int(m * s.ky / 3)); a = nd.gaussian_filter(s.r.standard_normal((-(-s.H // qy), -(-s.W // qx))).astype(F4), (m * s.ky / qy, l * s.kx / qx), mode='wrap')
        if qx > 1 or qy > 1:
            i, j = (np.arange(s.H) + .5) / s.H * a.shape[0] - .5, (np.arange(s.W) + .5) / s.W * a.shape[1] - .5; a = _lerp(_lerp(a, i, 0), j, 1)
        return unit(a)
    def blur(s, z, l, m=None): return nd.gaussian_filter(z, ((m or l) * s.ky, l * s.kx), mode='wrap')
    def grad(s, z): gy, gx = np.gradient(z); return gx * s.kx, gy * s.ky
    def occ(s, z): return np.clip(sum(np.clip((s.blur(z, l) - z) / l, 0, 1) * w for l, w in ((1.2, .9), (4, 1.2), (14, 1.5))), 0, .85)
    def cells(s, a, b, seed=0, warp=0., wl=30):
        """cracked skin: cells about a by b millimetres. Returns the distance to the nearest crack in cell widths, and a random number for every cell"""
        r = np.random.default_rng(seed); nx, ny = max(2, round(s.w / a)), max(2, round(s.h / b)); g = np.stack(np.meshgrid(np.arange(-1, nx + 1), np.arange(-1, ny + 1)), -1).reshape(-1, 2); j = r.random((ny, nx, 2)); v = r.random((ny, nx)); P = g + .5 + (j[g[:, 1] % ny, g[:, 0] % nx] - .5) * .95; V = v[g[:, 1] % ny, g[:, 0] % nx]
        x, y = s.X / s.w * nx, s.Y / s.h * ny
        if warp: x = x + warp * s.f(wl); y = y + warp * s.f(wl)
        d, i = cKDTree(P).query(np.stack([x, y], -1).reshape(-1, 2), k=2, workers=-1); return ((d[:, 1] - d[:, 0]) / 2).reshape(s.H, s.W).astype(F4), V[i[:, 0]].reshape(s.H, s.W).astype(F4)
    def save(s, name, col, rough, metal, z, keep=None, light=2048):
        gx, gy = s.grad(z); n = np.stack([-gx, gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); im = dict(colour=enc(srgb(col)), normal=enc(n * .5 + .5), orm=enc(np.stack([1 - s.occ(z), rough, metal], -1)))
        for k, i in im.items():
            i.save(f'{OUT}/{name}_{k}.png', compress_level=4)
            if light and max(i.size) > light: q = light / max(i.size); i.resize((round(i.width * q), round(i.height * q)), Image.LANCZOS).save(f'{OUT}/{name}_2k_{k}.png', compress_level=6)
        print('PAGE', name, col.shape, round(time.time() - T0, 1), 's', flush=True)
def _lerp(a, i, ax):
    i0 = np.floor(i).astype(int); t = (i - i0).astype(F4); n = a.shape[ax]; t = t * t * (3 - 2 * t); t = t[:, None] if ax == 0 else t[None]; return np.take(a, i0 % n, ax) * (1 - t) + np.take(a, (i0 + 1) % n, ax) * t
def peel(p, turn, off=(0, 0), zoom=1.):
    """0..1, high where a scanned paint had come off first; its outline is the outline of real chips"""
    c = take('wood_peeling_paint_weathered', 'diff', p.X, p.Y, turn, off, zoom); d = c[..., 0] - c[..., 2]; lo, hi = np.percentile(d[::7, ::7], (3, 97)); return np.clip((d - lo) / (hi - lo), 0, 1)
def timber(p, turn, off=(0, 0), tint='8a6a4c', grey=0.):
    """bare old wood: the scan's colour, its height in millimetres (spread 1), fine fibres"""
    c = take('wood_table_worn', 'diff', p.X, p.Y, turn, off); c = c / c.mean((0, 1)) * lin(tint); h = take('old_planks_02', 'disp', p.X, p.Y, not turn, off); h = unit(h - p.blur(h, 30)); g = p.f(.6, 30) if turn else p.f(30, .6); c = c * (1 + .16 * g)[..., None]
    return (mix(c, c.mean(-1, keepdims=True) * np.array([1., .97, .92]), np.full_like(h, grey)) if grey else c), h, g
def painted_page(p, name, C0, gilt_, turn=False, z0=0., hurt=0., low=0., fade0=.16, off0=(140, 30), line=1.5, light=2048, wood='7d6a55', smear=1., leaf='b98c3c', rubbed=1.1):
    """mineral painting with raised gilding on a thin ground, then a hundred and fifty years: leaf rubbed to the red bole, paint faded, broken and fallen along the grain, soot in the hollows. C0: linear colours, gilt_: 0..1 where the raised gold lies, turn: the timber stands"""
    N = lambda a, b=None: p.f(b or a, a) if turn else p.f(a, b); K = p.kx; gold = np.clip(gilt_, 0, 1); d = nd.distance_transform_edt(gold > .5) / K; z = z0 + np.sqrt(np.clip(line ** 2 - (line - np.minimum(d, line)) ** 2, 0, None)) * .95; lum = C0.mean(-1); z = z + .14 * unit(p.blur(lum, .5) - p.blur(lum, 5)).clip(-2, 2) * (1 - gold) + .05 * N(24, 1.6) * (1 - gold)
    wc, wd, g = timber(p, turn, off0, wood, .35); check = np.clip((-N(420, 1.3) - 2.45) * 2.2, 0, 1) * sm(-.4, .9, N(500, 120)); dc, dv = p.cells(*((7, 58) if turn else (58, 7)), 5, .30, 40); fine = sm(.055, .012, dc) * sm(.1, 1.6, N(190, 60)); h = .66 * N(170, 60) + .42 * N(46, 18) + 1.6 * check + hurt + .55 * (dv - .5) + .30 * peel(p, turn, (400, 90)); off = sm(1.72, 1.86, h); bare = sm(2.12, 2.24, h); grd = np.clip(off - bare, 0, 1)
    rub = np.clip(.5 * N(90, 26) + .45 * N(9, 3) - .35 + .8 * (low + 0.), 0, 1); c = C0 * (1 + .07 * N(130, 40) + .06 * N(26, 2.2) + .045 * N(3, 1))[..., None]; leaf = lin(leaf) * (1 + .10 * p.f(12))[..., None]; worn = np.clip(rub * rubbed * gold, 0, 1); c = mix(c, leaf, gold); c = mix(c, lin('8a3a22'), worn * .75)
    fade = np.clip(fade0 + .10 * N(420, 90), 0, .5) * (1 - .6 * gold); c = mix(c, c.mean(-1, keepdims=True) * np.array([1.12, 1.06, .92]) + .018, fade); c = mix(c, c * .45, fine * .42); c = mix(c, lin('a99a80') * (1 + .10 * p.f(5))[..., None], grd * .92); c = mix(c, wc * .9, bare); z = z - .5 * off - .25 * bare + .05 * wd * (.3 + bare) - .8 * check - .05 * fine
    o = p.occ(z * 1.3); soot = np.clip(.10 * smear + 1.25 * o + .13 * np.clip(N(200, 60), 0, 2) + .07 * np.clip(N(30, 14), 0, 2) + .45 * low, 0, .8); c = mix(c, lin('2a2018'), soot * .62); ro = np.clip(.52 + .06 * N(60, 20) + .05 * p.f(4) + .22 * off, .2, .95); ro = ro * (1 - gold) + (.33 + .10 * worn + .05 * p.f(8)) * gold; ro = np.clip(ro + .25 * soot, .2, .96); p.save(name, c, ro, gold * (1 - .75 * worn) * (1 - off) * (1 - .4 * soot), z, light=light)
