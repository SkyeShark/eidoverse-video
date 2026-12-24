"""pages.py <out>: the pavilion's texture pages, layered the way the real thing is made: photographed wood, chalk ground, lacquer, then hands, feet, rain and dust.
Wear comes from edge and curvature plus the shapes in which real paint peeled (a scan), dirt from hollows, polish where hands go. Heights are millimetres, the normal is the slope of the finished height."""
import json, os, sys, time
import numpy as np
from PIL import Image
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); lin = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2
_c = {}
def photo(n, w):
    if (n, w) not in _c:
        a = np.asarray(Image.open(f'{HERE}/photos/{n}_{w}.jpg').convert('RGB' if w == 'diff' else 'L'), np.float32) / 255.; _c[n, w] = (a ** 2.2 if w == 'diff' else a, json.load(open(f'{HERE}/photos/{n}.json')))
    return _c[n, w]
def take(n, w, X, Y, turn=False, off=(0, 0), zoom=1.):
    """the scan at millimetre places X, Y (turn: its grain runs the other way)"""
    a, d = photo(n, w); H, W = a.shape[:2]; X, Y = (Y, X) if turn else (X, Y); q = np.array([((Y / zoom + off[1]) / d[1] * H) % H, ((X / zoom + off[0]) / d[0] * W) % W])
    return np.stack([nd.map_coordinates(a[..., k], q, order=1, mode='grid-wrap') for k in range(3)], -1) if a.ndim == 3 else nd.map_coordinates(a, q, order=1, mode='grid-wrap')
class Page:
    def __init__(s, w, h, W, seed=1): s.w, s.h, s.W, s.H = w, h, W, int(round(W * h / w)); s.k = W / w; s.X, s.Y = np.meshgrid((np.arange(s.W) + .5) / s.k, (np.arange(s.H) + .5) / s.k); s.r = np.random.default_rng(seed)
    def f(s, l, m=None):      # soft noise with features of l (across) by m (down) millimetres, mean 0, spread 1
        m = m or l; q = max(1, int(min(l, m) * s.k / 3)); a = nd.gaussian_filter(s.r.standard_normal((s.H // q + 2, s.W // q + 2)), (m * s.k / q, l * s.k / q), mode='wrap'); a = nd.zoom(a, q, order=1)[:s.H, :s.W] if q > 1 else a[:s.H, :s.W]; return ((a - a.mean()) / a.std()).astype(np.float32)
    def grad(s, z): gy, gx = np.gradient(z); return gx * s.k, gy * s.k
    def curv(s, z, l): return (z - nd.gaussian_filter(z, l * s.k, mode='wrap')) / l
    def occ(s, z): return np.clip(sum(np.clip((nd.gaussian_filter(z, l * s.k, mode='wrap') - z) / l, 0, 1) * w for l, w in ((1.2, .9), (4, 1.2), (14, 1.5))), 0, .85)
    def save(s, name, col, rough, metal, z, keep=None):
        gx, gy = s.grad(z); n = np.stack([-gx, gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = 1 - s.occ(z); e = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
        e(np.clip(col, 0, 1) ** (1 / 2.2)).save(f'{OUT}/{name}_colour.png'); e(n * .5 + .5).save(f'{OUT}/{name}_normal.png'); e(np.stack([ao, rough, metal], -1)).save(f'{OUT}/{name}_orm.png'); print(name, col.shape, round(time.time() - T0, 1), flush=True)
mix = lambda A, B, w: A * (1 - w[..., None]) + np.asarray(B, np.float32) * w[..., None]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def peel(p, turn, off=(0, 0), zoom=1.):
    """0..1, high where the scanned paint had come off first; its outline is the outline of real chips"""
    c = take('wood_peeling_paint_weathered', 'diff', p.X, p.Y, turn, off, zoom); d = c[..., 0] - c[..., 2]; lo, hi = np.percentile(d, (3, 97)); return np.clip((d - lo) / (hi - lo), 0, 1)
def lacquer(p, name, paint, z0, edge, turn, hand=0., low=0., amount=0., coat=1., wood='wood_table_worn', gold=None, seed=(0, 0)):
    """paint: colour page; z0: height of the carpentry in mm; edge 0..1; turn: the grain runs down the page; hand: where hands polish and thin it; low: where splashes and dust sit"""
    wc = take(wood, 'diff', p.X, p.Y, turn, seed); wd = take('old_planks_02', 'disp', p.X, p.Y, not turn, seed); wd = wd - nd.gaussian_filter(wd, 30 * p.k, mode='wrap'); wd /= wd.std() + 1e-6; g = p.f(.7, 26) if turn else p.f(26, .7)
    check = np.clip((-(p.f(1.1, 190) if turn else p.f(190, 1.1)) - 2.35) * 2, 0, 1) * sm(-.3, .8, p.f(240))      # drying cracks along the grain
    off = np.clip(1.55 * peel(p, turn, seed) + 2.1 * edge + .42 * p.f(120) + .28 * p.f(26) + 1.5 * check + amount - 2.05 + .55 * low, 0, 1); bare = sm(.18, .30, off); ground = np.clip(sm(.05, .16, off) - bare, 0, 1); thin = np.clip(.55 * hand + .5 * edge + .08 * p.f(40), 0, 1) * (1 - bare)
    craq = np.clip((p.f(1.0, 34) if turn else p.f(34, 1.0)) - 2.3, 0, 1) * sm(-.1, 1.1, p.f(90)) * (1 - bare)      # fine crazing in the lacquer
    z = z0 + .10 * wd * (.35 + bare) + .045 * g * (.6 + bare) - .55 * check + .42 * (1 - bare) * (1 - .55 * ground) - .06 * craq + .035 * p.f(9, 60) * (1 - bare)
    m = np.zeros_like(z) if gold is None else gold.astype(np.float32); col = paint * (1 + .10 * p.f(200) + .07 * p.f(34) + .06 * (p.f(3, 70) if turn else p.f(70, 3)))[..., None]; col = mix(col, col * [1.15, .72, .6] + [.02, .012, .006], thin * .7 * (1 - m)); col = mix(col, col * .25, craq * .7)
    sun = np.clip(.10 + .08 * p.f(300), 0, .3); col = mix(col, col * [1.12, 1.5, 1.35] + .006, sun * (1 - m)); col = mix(col, lin('cbb48f') * (1 + .1 * g)[..., None], ground * .9); col = mix(col, wc * (1.05 + .12 * g)[..., None] * [1.05, .95, .88], bare)
    o = p.occ(z); dirt = np.clip(o * 1.7 + .30 * low + .16 * np.clip(p.f(60), 0, 2) * low + .10 * np.clip(p.f(14), 0, 2), 0, .9); col = mix(col, lin('2b1f16'), dirt * .62)
    gl = take('lacquered_cherry_wood', 'rough', p.X, p.Y, turn, seed); gl = (gl - gl.mean()) / (gl.std() + 1e-6); smear = p.f(16, 30)
    ro = .27 + .045 * gl + .05 * smear + .07 * p.f(110) - .06 * hand + .10 * (1 - coat); ro = ro * (1 - bare - ground) + .66 * bare + .74 * ground; ro = np.clip(ro + .42 * dirt + .1 * craq, .13, .95); p.save(name, col, ro, m * (1 - np.clip(bare + ground, 0, 1)) * (1 - .5 * dirt), z)
def column():
    """a column unrolled: 1257 mm round, 3080 mm high; y = 0 is the top. Collar and gold bands included"""
    p = Page(1257, 3080, 1536, 3); y = p.Y; h = 3080 - y; red = np.broadcast_to(lin('7d2014'), (p.H, p.W, 3)).copy(); z = 1.6 * p.f(420, 900) + .5 * p.f(60, 700); gold = np.zeros((p.H, p.W), bool); blue = (y > 150) & (y < 410)
    red[blue] = lin('1a3557'); edge = np.zeros_like(z)
    for a, b in ((128, 156), (404, 440)): q = (y > a) & (y < b); gold |= q; c = np.clip(1 - np.abs((y - (a + b) / 2) / ((b - a) / 2)) ** 2, 0, 1) ** .5; z += 5 * c; edge = np.maximum(edge, .42 * (c > 0) * c ** 3)
    red[gold] = lin('c08f38'); hand = np.exp(-((h - 1120) / 330.) ** 2) * (.7 + .3 * p.f(170)); low = sm(700, 0, h) ** 1.6; run = np.clip(p.f(7, 420) - 1.5, 0, 1) * (~gold); lacquer(p, 'column', red * (1 - .22 * run)[..., None], z + .25 * run, edge + .30 * sm(60, 0, h), True, np.clip(hand, 0, 1), low, .12, gold=gold)
def trims():
    """red carpentry: strips across the page, 2000 mm long, repeating; both borders of a strip are the edges of the timber. Rows (mm): 0-60, 60-140, 140-250, 250-420, 420-700, 700-1000"""
    p = Page(2000, 1000, 4096, 7); R = (0, 60, 140, 250, 420, 700, 1000); d = np.full_like(p.X, 1e3)
    for a, b in zip(R, R[1:]): q = (p.Y >= a) & (p.Y < b); d[q] = np.minimum(p.Y - a, b - p.Y)[q]
    w = 1 + .5 * p.f(60, 6); edge = np.exp(-d / (3.2 * np.clip(w, .4, 2.5))); z = -2.2 * np.exp(-d / 2.4) + .5 * p.f(500, 40); hand = np.where(p.Y < 250, .55 + .25 * p.f(260), .12); lacquer(p, 'trim', np.broadcast_to(lin('792015'), (p.H, p.W, 3)), z, edge * .62, False, np.clip(hand, 0, 1), np.where(p.Y > 420, .25, .1), .0, seed=(311, 90))
def boards():
    """four floor boards, 2400 mm long, 300 mm wide each: red-brown stain walked thin along the middle, seams, wooden plugs, heel dents"""
    p = Page(2400, 1200, 8192, 11); i = (p.Y // 300).astype(int); v = p.Y % 300; d = np.minimum(v, 300 - v); wc = np.zeros((p.H, p.W, 3), np.float32); wd = np.zeros_like(p.X)
    for b in range(4): q = i == b; o = (p.r.uniform(0, 2000), p.r.uniform(0, 2000)); c = take('wood_table_worn', 'diff', p.X, p.Y, b % 2 == 0, o)[q]; tn = take('dark_wooden_planks', 'diff', p.X, v * .5 + 40, False, (o[0], 0))[q].mean(-1, keepdims=True); c = (c / c.mean(0)) ** 1.35 * (tn / tn.mean()) ** .7 * lin('6d3a24'); wc[q] = c * p.r.uniform(.72, 1.3); t = take('wood_table_worn', 'disp', p.X, p.Y, b % 2 == 0, o)[q]; wd[q] = (t - t.mean()) / t.std()
    walk = np.clip(.5 + .45 * p.f(420, 160) + .25 * p.f(90, 40), 0, 1); g = p.f(34, .75); plug = np.zeros_like(p.X); ring = np.zeros_like(p.X)
    for b in range(4):
        for x in (90, 1290):
            for yy in (55, 245): q = np.hypot(p.X - x - p.r.normal(0, 6), p.Y - 300 * b - yy - p.r.normal(0, 4)); plug = np.maximum(plug, sm(10.5, 9.7, q)); ring = np.maximum(ring, np.exp(-((q - 10.4) / .8) ** 2))
    check = np.clip((-p.f(230, 1.2) - 2.2) * 2, 0, 1) * sm(0, 1, p.f(300)); stain = np.clip(.78 - .22 * walk * (1 + .15 * wd) - .5 * np.exp(-d / 5) + .15 * p.f(18), 0, 1); col = wc * (1 + .13 * g + .06 * wd)[..., None]; col = mix(col, col * [1.15, .42, .30] + [.012, .001, 0], stain * .85); col = mix(col, col * .55, np.clip(ring, 0, 1)); col = mix(col, col * 1.25, plug * .6)
    dent = np.zeros_like(p.X)
    for _ in range(85): x, y0, a = p.r.uniform(0, 2400), p.r.uniform(0, 1200), p.r.uniform(2, 7); s0, s1 = int(max((y0 - 20) * p.k, 0)), int(min((y0 + 20) * p.k, p.H)); t0, t1 = int(max((x - 20) * p.k, 0)), int(min((x + 20) * p.k, p.W)); X, Y = p.X[s0:s1, t0:t1] - x, p.Y[s0:s1, t0:t1] - y0; dent[s0:s1, t0:t1] += p.r.uniform(.15, .6) * np.exp(-(X ** 2 + (Y * 1.4) ** 2) / a ** 2)
    scr = np.clip(p.f(60, .5) - 3.1, 0, 1) * sm(.2, 1.2, p.f(200)); pore = np.clip(p.f(9, .28) - 1.3, 0, 1.5); col = col * (1 - .30 * pore)[..., None]; z = .16 * wd + .07 * g - .10 * pore - .9 * check - dent - 3.2 * np.exp(-d / 2.6) - 1.1 * np.exp(-d / 14) - .5 * ring + .12 * plug - .1 * scr + .5 * p.f(700, 200); o = p.occ(z); dirt = np.clip(1.5 * o + .55 * np.exp(-d / 4) + .10 * np.clip(p.f(70), 0, 2), 0, .9); col = mix(col, lin('21170f'), dirt * .68)
    ro = np.clip(.42 - .03 * walk + .05 * p.f(26) + .05 * p.f(150) + .07 * wd * .4 + .4 * dirt + .12 * (1 - stain) * (1 - walk), .17, .92); p.save('boards', col, ro, np.zeros_like(z), z)
def carved():
    """the drawn ornaments again (ornament_a), painted on real wood with real chips"""
    A = os.path.join(HERE, '..', 'ornament', 'out'); im = lambda n: np.asarray(Image.open(f'{A}/{n}.png').resize((4096, 4096), Image.BICUBIC), np.float32); D = np.load(f'{A}/page.npz'); up = lambda a: nd.zoom(a, (4096 / a.shape[0], 4096 / a.shape[1]) + (1,) * (a.ndim - 2), order=1)
    p = Page(1000, 1000, 4096, 13); lacquer(p, 'carved', up(D['albedo']) * .82, up(D['height']), np.clip(up(D['edge']) * .75, 0, 1), False, 0., .22, -.05, coat=.3, gold=up(D['metal'].astype(np.float32)) > .5, seed=(77, 510)); Image.open(f'{A}/ornament_a_mask.png').save(f'{OUT}/carved_mask.png')
def gatewall():
    """the wall round the moon gate, 3800 x 3100 mm: broad planks painted deep green, a thin gilt line along the frame, wear at the ring where shoulders brush past"""
    p = Page(3800, 3100, 3072, 17); v = (p.X + 60) % 410; d = np.minimum(v, 410 - v); R = np.hypot(p.X - 1900, p.Y - (3030 - 1500)); z = -1.6 * np.exp(-d / 2.2) + .7 * p.f(120, 900) + .4 * p.f(40, 500); g = np.broadcast_to(lin('1d4a39'), (p.H, p.W, 3)).copy(); sh = 1 + .10 * p.f(7, 300) + .07 * p.f(260); g *= sh[..., None]
    inn = np.minimum.reduce([p.X - 95, 3705 - p.X, p.Y - 120, 3030 - 70 - p.Y]); line = (np.abs(inn - 60) < 5) & (R > 1500) | ((np.abs(R - 1475) < 5) & (inn > 60)); g[line] = lin('b98a36'); z += .5 * line; low = sm(2350, 3030, p.Y); rub = np.exp(-np.clip(R - 1350, 0, 1e9) / 90) * sm(900, 1500, p.Y)
    lacquer(p, 'gatewall', g, z, .32 * np.exp(-d / 3.5) + .34 * rub, True, np.clip(.7 * rub, 0, 1), .55 * low, -.10, coat=.4, gold=line, seed=(120, 40))
T0 = time.time()
for q in (sys.argv[2:] or ['column', 'trims', 'boards', 'carved']): globals()[q]()
