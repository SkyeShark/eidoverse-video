"""stone_pages.py <out> [slabs] [steps] [band] [light]: the round terrace's stones, face by face. Every cell of a page is ONE finished stone face, true to size, with its own arris, chips, chisel lines, cracks, stains, lichen, and dirt and moss at its joints; nothing is stretched, no face is
cut through. Heights in millimetres; the normal is the slope of the finished height, wear comes from edges and curvature, dirt from hollows. Built on CC0 scans (Poly Haven: rock_boulder_dry, worn_rock_natural_01, lichen_rock); the carved band is drawn with the pen.
slabs: 4000 x 4000 mm, 3 x 4 paving stones of 1333 x 1000.  steps: 4000 x 4000 mm, 4 rows of 3 step stones (1333 long; from below: riser 320, tread 480) and one row of 3 coping stones (front 130, top 670).
band: 2000 x 500 mm: lotus band with pearls (y 0 to 250, 12 petals), the inlaid brass strip (258 to 288), joint filling (300 to 500)."""
import json, os, sys, time
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); T0 = time.time(); lin = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.) ** 2.2
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda A, B, w: A * (1 - w[..., None]) + np.asarray(B, np.float32) * w[..., None]; _c = {}
def photo(n, w):
    if (n, w) not in _c: a = np.asarray(Image.open(f'{HERE}/photos/{n}_{w}.jpg').convert('RGB' if w == 'diff' else 'L'), np.float32) / 255.; _c[n, w] = (a ** 2.2 if w == 'diff' else a, json.load(open(f'{HERE}/photos/{n}.json')))
    return _c[n, w]
def take(n, w, X, Y, zoom=1.):
    """the scan at millimetre places"""
    a, d = photo(n, w); H, W = a.shape[:2]; q = np.array([(Y / zoom / d[1] * H) % H, (X / zoom / d[0] * W) % W]); return np.stack([nd.map_coordinates(a[..., k], q, order=1, mode='grid-wrap') for k in range(3)], -1) if a.ndim == 3 else nd.map_coordinates(a, q, order=1, mode='grid-wrap')
class Page:
    def __init__(s, w, h, W, seed=1): s.w, s.h, s.W, s.H = w, h, W, int(round(W * h / w)); s.k = W / w; s.X, s.Y = (a.astype(np.float32) for a in np.meshgrid((np.arange(s.W) + .5) / s.k, (np.arange(s.H) + .5) / s.k)); s.r = np.random.default_rng(seed)
    def f(s, l, m=None):      # soft noise with features of l (across) by m (down) millimetres, mean 0, spread 1
        m = m or l; q = max(1, int(min(l, m) * s.k / 3)); a = nd.gaussian_filter(s.r.standard_normal((s.H // q + 2, s.W // q + 2)).astype(np.float32), (m * s.k / q, l * s.k / q), mode='wrap'); a = nd.zoom(a, q, order=1)[:s.H, :s.W] if q > 1 else a[:s.H, :s.W]; return ((a - a.mean()) / a.std()).astype(np.float32)
    def blur(s, z, l):
        q = max(1, int(l * s.k / 4)); a = z[:s.H // q * q, :s.W // q * q].reshape(s.H // q, q, s.W // q, q).mean((1, 3)) if q > 1 else z; a = nd.gaussian_filter(a, l * s.k / q, mode='wrap'); return nd.zoom(a, (s.H / a.shape[0], s.W / a.shape[1]), order=1) if q > 1 else a
    def occ(s, z): return np.clip(sum(np.clip((s.blur(z, l) - z) / l, 0, 1) * w for l, w in ((1.6, .8), (5, 1.2), (18, 1.4))), 0, .85)
    def save(s, name, col, rough, metal, z, ao=None):
        gy, gx = np.gradient(z); n = np.stack([-gx * s.k, gy * s.k, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = 1 - s.occ(z) if ao is None else ao; e = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
        e(np.clip(col, 0, 1) ** (1 / 2.2)).save(f'{OUT}/{name}_colour_4k.png'); e(n * .5 + .5).save(f'{OUT}/{name}_normal_4k.png'); e(np.stack([ao, np.clip(rough, .05, 1), metal], -1)).save(f'{OUT}/{name}_orm_4k.png'); Image.fromarray((np.clip(col, 0, 1) ** (1 / 2.2) * 255 * (.35 + .65 * np.clip(n @ np.array([-.45, .55, .70]), 0, 1) / .8)[..., None] * ao[..., None]).clip(0, 255).astype(np.uint8)).resize((1600, int(1600 * s.H / s.W)), Image.LANCZOS).save(f'{OUT}/{name}_look.jpg', quality=90); np.save(f'{OUT}/{name}_height.npy', (s.blur(z, 2.) if s.k < 1.5 else z)[::4, ::4].astype(np.float16)); print(name, col.shape, round(time.time() - T0, 1), 's', flush=True)
def high(p, a, l): a = a - p.blur(a, l); return a / (a.std() + 1e-6)
def norm(c): return c / c.mean((0, 1), keepdims=True)
def cracks(p, cells, boxes):
    """distance (mm) to a hairline crack in some of the cells"""
    D = np.full((p.H, p.W), 1e3, np.float32)
    for c in cells:
        x0, y0, w, h = boxes[c]; i0, i1, j0, j1 = int(y0 * p.k), int((y0 + h) * p.k), int(x0 * p.k), int((x0 + w) * p.k); im = Image.new('L', (j1 - j0, i1 - i0), 255); d = ImageDraw.Draw(im); a, b = p.r.uniform(.2, .8), p.r.uniform(.2, .8); n = 26; t = np.linspace(0, 1, n); u = a + (b - a) * t + np.cumsum(p.r.normal(0, .014, n)) * np.sin(math_pi * t) ** .5
        P = [(float(q * (j1 - j0)), float(s_ * (i1 - i0))) for q, s_ in zip(u, t)] if p.r.random() < .6 else [(float(s_ * (j1 - j0)), float(q * (i1 - i0))) for q, s_ in zip(u, t)]; d.line(P, fill=0, width=1); D[i0:i1, j0:j1] = nd.distance_transform_edt(np.asarray(im) > 0) / p.k
    return D
math_pi = np.pi
def stone(p, name, d, d_soft, field, groove, streak, walk, cell, boxes, nick, crack=(), dirt_at=None, moss_at=None, tint=1.):
    """d: distance to the nearest sharp arris (mm); d_soft: to the nearest joint or corner where dirt gathers; field 0..1: where the chisel lines run; groove: their height -1..0; streak 0..1: where rain runs down; walk 0..1: where feet polish; nick: how badly the arris is knocked"""
    n = int(cell.max()) + 1; per = lambda lo, hi: p.r.uniform(lo, hi, n).astype(np.float32)[cell]; ox, oy = per(0, 1800), per(0, 1800); X, Y = p.X + ox, p.Y + oy; big, mid, small, fine = p.f(260), p.f(70), p.f(16), p.f(4)
    a = high(p, take('rock_boulder_dry', 'disp', X, Y), 60); b = high(p, take('worn_rock_natural_01', 'disp', X * 1.1, Y * 1.1), 30); grit = p.f(1.3); pit = np.clip(p.f(2.6) - 1.55, 0, 2.2) * sm(-.6, 1.2, p.f(90)); wear = np.clip(walk + .22 * big + .10 * mid, 0, 1)
    z = .55 * a * (1 - .5 * wear) + .42 * b * (1 - .4 * wear) + .09 * grit * (1 - .7 * wear) - .55 * pit * (1 - .4 * wear) + .8 * p.f(480) + (cut := groove * field * np.clip(1.12 - 1.15 * wear + .25 * small, 0, 1.15)) + .30 * p.f(2.4, 9) * (1 - field) * (1 - wear) * .6
    ra = np.clip(6.5 + 2.5 * p.f(150), 2.5, 14); e = d + .5 * small + .15 * fine; z -= ra * (1 - np.sqrt(np.clip(1 - np.clip(1 - e / ra, 0, 1) ** 2, 0, 1))) * .8
    c1 = p.f(46) + .55 * p.f(15) + .35 * mid; wc = nick * np.clip(c1 - .95, 0, 1.6); f1 = d + 1.6 * p.f(6) + .7 * fine; chip = f1 < wc; zc = -(wc - f1) * (.42 + .1 * p.f(30)) - .5 * np.abs(p.f(7)); z = np.where(chip, np.minimum(z, zc), z); chip = sm(0, 2.5, wc - f1)
    dc = cracks(p, crack, boxes) if len(crack) else np.full_like(z, 1e3); z -= 2.6 * np.exp(-(dc / 1.1) ** 2) + .7 * np.exp(-dc / 7)
    o = p.occ(z - .72 * cut); cv = np.clip((z - p.blur(z, 3.)) / 1.2, -1, 1) * np.where(cut < -.05, .4, 1.)      # the chisel lines are drawn by light, hardly by dirt: seen from afar they must fade, not weave
    # colour: grey-buff stone, each block from another bed of the quarry
    c = norm(take('rock_boulder_dry', 'diff', X, Y)) ** .60 * norm(take('worn_rock_natural_01', 'diff', X * 1.1, Y * 1.1)) ** .55; tone = per(.80, 1.17); warm = per(-1, 1); base = np.stack([.300 * (1 + .055 * warm), .262 * np.ones_like(warm), .213 * (1 - .10 * warm)], -1) * tone[..., None] * tint * 1.35; c = np.clip(c, .25, 2.4) * base * (1 + .05 * small + .07 * mid)[..., None]
    c = mix(c, c * [1.20, 1.16, 1.10], np.clip(cv, 0, 1) * .55); c = mix(c, c * [1.18, 1.15, 1.10] + .012, chip * sm(.2, 1.4, p.f(60)) * .7); c = mix(c, lin('7c5a36') * (1 + .2 * mid)[..., None], sm(1.25, 2.4, p.f(120) + .3 * small) * .34); c = mix(c, c * [.55, .54, .53], sm(.3, 1.9, p.f(210) + .35 * mid) * .42 * (1 - .6 * wear))      # iron, old dark crust
    if streak is not None: q = sm(-.1, 2.3, p.f(11, 420) * .75 + p.f(38, 700) * .8 + .25 * p.f(60, 60)) * np.clip(.75 + .35 * p.f(26, 90), .2, 1.2) * streak; c = mix(c, c * [.42, .41, .39], np.clip(q, 0, 1) * .74); w_ = np.clip(p.f(5, 380) - 2.05, 0, 1) * streak; c = mix(c, lin('b9b3a4'), w_ * .5); z = z + .12 * w_
    L = take('lichen_rock', 'diff', X, Y); g = L.mean(-1); g = (g - g.mean()) / g.std(); g = g + .55 * sm(-1, 2, fine); keepoff = np.clip(1 - 1.5 * walk, 0, 1); li = sm(.75, 1.35, g + .45 * p.f(150) + .25 * small - .25) * sm(.35, 1.35, p.f(230)) * keepoff; c = mix(c, np.clip(L * 1.15, 0, 1) * [.95, 1.0, .88] + [.02, .022, .012], li * .78); z = z + .45 * li
    r2 = np.clip(p.f(13) - 2.0, 0, 1) * keepoff * sm(0, 1, p.f(330)); c = mix(c, lin('8d7a2e'), sm(.05, .3, r2) * .7)      # a few ochre spots
    dirt = np.clip(1.25 * o + .75 * np.exp(-np.clip(d_soft, 0, 1e4) / 9.) * (1 + .4 * mid) + .20 * np.exp(-np.clip(d_soft, 0, 1e4) / 45.) + (0 if dirt_at is None else dirt_at), 0, 1); c = mix(c, lin('30271b') * (1 + .15 * fine)[..., None], dirt * .74); c = mix(c, lin('17130d'), np.exp(-(dc / 1.3) ** 2) * .85)
    m = sm(.35, 1.0, 1.25 * np.exp(-np.clip(d_soft - 2, 0, 1e4) / 8.) + .55 * p.f(34) + .25 * small - .25 + (0 if moss_at is None else moss_at)) * sm(40 + 10 * mid + 6 * small, 12 + 4 * mid, d_soft); c = mix(c, (lin('363f1e') * (1 + .30 * fine + .22 * p.f(9))[..., None] + lin('5d5c30') * (.25 * np.clip(p.f(22), 0, 2))[..., None]).clip(0, 1), m * .92); z = z + m * (1.6 + .7 * p.f(3) + .8 * p.f(8))
    ro = .74 + .05 * mid + .06 * p.f(40) + .05 * fine - .27 * wear * (1 - field * .15) - .05 * np.clip(cv, 0, 1); ro = ro * (1 - m) + .93 * m; ro = ro + .14 * dirt * (1 - m) + .05 * li; p.save(name, c, ro, np.zeros_like(z), z, 1 - o)
def lines(p, u, period, wob, deep, sharp=.60):
    """chisel lines: V grooves at an even, hand-made distance"""
    g = np.abs(((u + wob) / period) % 1 - .5) * 2; return -deep * sm(sharp, 1., g)
def slabs():
    p = Page(4000, 4000, 4096, 31); cw, ch = 4000 / 3, 1000.; xl, yl = p.X % cw, p.Y % ch; cell = (p.Y // ch).astype(int) * 3 + np.minimum((p.X // cw).astype(int), 2); boxes = [(i * cw, j * ch, cw, ch) for j in range(4) for i in range(3)]; d = np.minimum(np.minimum(xl, cw - xl), np.minimum(yl, ch - yl)); per = lambda lo, hi: p.r.uniform(lo, hi, 12).astype(np.float32)[cell]
    a = per(-.045, .045); m = 32 + 2.5 * p.f(40); field = sm(m - 3, m + 3, d); g = lines(p, xl + a * yl, per(9.8, 11.4), 1.5 * p.f(60, 200) + .5 * p.f(12, 40), .95); walked = np.isin(cell, (1, 4, 6, 9, 11)).astype(np.float32); walk = np.clip(walked * .55 + .30 * sm(60, 420, d) + .18 * p.f(380), 0, 1); stone(p, 'terrace_slabs', d, d, field, g, None, walk, cell, boxes, 11., (2, 7, 9))
def steps():
    p = Page(4000, 4000, 4096, 32); cw, ch = 4000 / 3, 800.; xl, v = p.X % cw, ch - p.Y % ch; row = (p.Y // ch).astype(int); cell = row * 3 + np.minimum((p.X // cw).astype(int), 2); boxes = [(i * cw, j * ch, cw, ch) for j in range(5) for i in range(3)]; fold = np.where(row == 4, 130., 320.).astype(np.float32); back = np.where(row == 4, 800., 760.).astype(np.float32); per = lambda lo, hi: p.r.uniform(lo, hi, 15).astype(np.float32)[cell]
    dx = np.minimum(xl, cw - xl); q = v - fold; dn = np.abs(q); d = np.minimum(dx, dn); front = q < 0; m = 34 + 2.5 * p.f(40); field = sm(m - 3, m + 3, np.minimum(dx, dn)) * np.where(front, sm(18, 26, v), 1.) * np.where(front, .55, 1.); g = np.where(front, lines(p, xl + .10 * v, 6.4, .9 * p.f(30, 90) + .5 * p.f(8, 20), .55, .45), lines(p, xl + per(-.03, .03) * v, per(10.2, 11.6), 1.4 * p.f(60, 200) + .5 * p.f(12, 40), 1.0))
    mid_ = np.exp(-((xl / cw - .5) / .33) ** 2); walk = np.where(front, .05 + .30 * np.exp(-dn / 22), np.clip(.30 + .42 * np.exp(-(q / 210.) ** 2) * mid_ + .16 * p.f(300), 0, 1) * sm(back, back - 170, v)); streak = np.where(front, np.clip(.35 + .65 * sm(0, fold, v), 0, 1), 0.); joint = np.minimum(dx, np.where(front, v, np.abs(back - v)))
    dirt_at = np.where(front, .30 * np.exp(-v / 40.), .55 * np.exp(-np.clip(back - v, 0, 1e4) / 38.)); moss_at = np.where(front, .25 * np.exp(-v / 14.), .45 * np.exp(-np.clip(back - v, 0, 1e4) / 20.)); stone(p, 'terrace_steps', d, joint, field, g, streak, walk, cell, boxes, 17., (4, 10), dirt_at, moss_at, 1.18)
def band():
    sys.path.insert(0, os.environ.get('PEN', os.path.join(HERE, '..', 'pages')))
    from inkpen import Sheet, path, rect, curve
    W, H = 2000., 500.; n = 12; w = W / n; s = Sheet(W, H); S1 = s.material((.5, .5, .5), .7)
    def stroke(P, wd, step=1.2): c = curve(P, step); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); m = np.c_[-t[:, 1], t[:, 0]]; k = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(wd)), wd)[:, None] / 2; V = np.r_[c + m * k, (c - m * k)[::-1]]; return V if np.sum(V[:, 0] * np.roll(V[:, 1], -1) - np.roll(V[:, 0], -1) * V[:, 1]) > 0 else V[::-1]
    def petal(x, yb, yt, a, k=1.):      # a lotus petal standing on its foot, the tip up (y runs down the page)
        h = yb - yt; L = [(-.62, 0), (-.86, .20), (-1., .44), (-.93, .64), (-.66, .80), (-.30, .905), (0, 1.)]; half = curve([(x + a * u * k, yb - h * v) for u, v in L], 1.5); other = np.c_[2 * x - half[::-1, 0], half[::-1, 1]]; return np.r_[half, other[1:]]
    s.sink(rect(-60, 6, W + 120, 15), -4.5, 3.5, 1., 12)      # fillet under the coping
    for i in range(-1, n + 1): s.sink(petal(w * i + w, 214, 44, w * .40), -5.5, 3, 1.5, 38)      # the row behind, seen between the others
    for i in range(-1, n + 1): x = w * (i + .5); s.groove(np.c_[petal(w * i + w, 214, 58, w * .30)], 2.4, 1.6, .8, .5, wear=0, closed=False)
    with s.lying(2.):
        for i in range(-1, n + 1):
            x = w * (i + .5); s.sink(petal(x, 214, 34, w * .485), -13., 7., 2., 42); s.sink(petal(x, 206, 52, w * .385), 3.4, 1.6, 1.4, 24)
    for i in range(-1, n + 1):      # the cloud head carved into every petal: two scrolls that meet under the tip, a bud between them
        x = w * (i + .5)
        for g in (-1, 1): s.sink(stroke([(x + g * 5, 196), (x + g * 20, 180), (x + g * 42, 158), (x + g * 47, 128), (x + g * 32, 106), (x + g * 13, 112), (x + g * 11, 130), (x + g * 24, 137), (x + g * 30, 126)], [5, 9, 12, 12.5, 12, 10, 8.5, 7, 4]), -4.2, 2.4, .8, 34); s.sink(stroke([(x + g * 4, 98), (x + g * 13, 88), (x + g * 17, 76), (x + g * 6, 66)], [4, 8, 7, 2]), -3.2, 2, .8, 34)
        s.sink(petal(x, 178, 142, 11.), -4.5, 3.2, .8, 36); s.dome(('disc', x, 190, 5.5), 5.5, 3.2)
    s.sink(rect(-60, 214, W + 120, 5), 3., 1., 1., 20)
    for i in range(-2, n * 8 + 2): s.dome(('disc', (i + .5) * w / 8, 230, 8.6), 8.6, 7.)      # a string of pearls
    s.sink(rect(-60, 241, W + 120, 5), 3., 1., 1., 20); m = s.page(4096, 3, ao_reach=26.); H0 = m['height'].astype(np.float32)
    p = Page(W, H, 4096, 33); Y = p.Y; X = p.X; carved = Y < 250; e = m['edge']; a = high(p, take('rock_boulder_dry', 'disp', X, Y + 300), 60); b = high(p, take('worn_rock_natural_01', 'disp', X, Y), 30); small, fine, mid = p.f(14), p.f(3.5), p.f(60)
    soft = p.blur(H0, 1.1) * .75 + H0 * .25; z = soft + .30 * a + .30 * b + .07 * p.f(1.1) - .4 * np.clip(p.f(2.4) - 1.6, 0, 2); cv = np.clip((soft - p.blur(soft, 5.)) / 2.5, -1, 1); knock = np.clip(p.f(40) + .5 * p.f(13) - 1.35, 0, 1.4) * np.clip(cv * 1.6, 0, 1); z -= 5. * knock      # a century of rain has rounded it, some tips are broken
    o = np.clip(p.occ(z) + 1.1 * (1 - m['ao']), 0, 1); c = np.clip(norm(take('rock_boulder_dry', 'diff', X, Y + 300)) ** .55 * norm(take('worn_rock_natural_01', 'diff', X, Y)) ** .5, .3, 2.2) * np.array([.84, .755, .63], np.float32); c = mix(c, c * [1.22, 1.18, 1.12], np.clip(cv, 0, 1) * .6); run = np.clip(p.f(8, 260) * .7 + p.f(30, 400) * .7 - .5, 0, 1.4); c = mix(c, c * [.42, .41, .39], np.clip(run, 0, 1) * .55); c = mix(c, lin('2a2218'), np.clip(o * .95, 0, .92))
    green = sm(.35, 1.1, 1.3 * o + .5 * p.f(40) - .35) * sm(.0, 1.1, p.f(200)); c = mix(c, lin('3a4520') * (1 + .25 * fine)[..., None], green * .55); ro = .72 + .06 * mid + .12 * o - .05 * np.clip(cv, 0, 1); me = np.zeros_like(z)
    # the brass strip: 22 mm of old metal, scratched bright where feet go, brown in the hollows, a dark seam on both sides
    v = Y - 273.; q = np.abs(v); br = q < 11; seam = (q >= 11) & (q < 15); rub = np.clip(.55 + .45 * p.f(160, 20) + .15 * p.f(18, 6) + .2 * p.f(40, .5), 0, 1); cb = mix(np.broadcast_to(lin('6a5228'), c.shape).copy(), lin('e6b765'), rub * .95) * (1 + .07 * p.f(50, .45))[..., None]; cb = mix(cb, lin('3f6b57'), sm(1.5, 2.4, p.f(22)) * .5); zb = .10 * p.f(60, .4) - .8 * np.exp(-(11 - q).clip(0, 1e3) / 1.2) - .35 * np.clip(p.f(7) - 1.7, 0, 2) + .3 * p.f(120)
    w_ = br.astype(np.float32); c = mix(c, cb, w_); z = np.where(br, zb, z); ro = np.where(br, np.clip(.52 - .26 * rub + .05 * fine, .16, .9), ro); me = np.where(br, np.clip(.35 + .75 * rub, 0, 1), me); c = mix(c, lin('1b150e'), seam.astype(np.float32) * .92); z = np.where(seam, -3. + .4 * fine, z); ro = np.where(seam, .92, ro)
    # what fills the joints: black earth, grit, cushions of moss
    j = (Y > 294); ms = sm(-.15, .75, p.f(42) + .45 * p.f(14) + .15 * fine); cj = mix(lin('2b2117') * (1 + .35 * p.f(3) + .2 * p.f(1.4))[..., None], lin('373f1f') * (1 + .35 * p.f(2.2) + .3 * p.f(9))[..., None] + lin('5f5e33') * (.22 * np.clip(p.f(18), 0, 2))[..., None], ms * .95); gr = np.clip(p.f(4.5) - 1.5, 0, 1) * (1 - ms); cj = mix(cj, lin('8a7f6c'), np.clip(gr * 1.4, 0, 1)); zj = 2.2 * ms + ms * (1.3 * p.f(2.6) + 1.2 * p.f(8)) + .5 * p.f(3) + 1.5 * gr; c = np.where(j[..., None], np.clip(cj, 0, 1), c); z = np.where(j, zj, z); ro = np.where(j, .93, ro); me = np.where(j, 0, me); p.save('terrace_band', c, ro, me, z, np.where(carved, np.clip(1 - o, .1, 1), 1 - p.occ(z)))
def light():
    """the pages for the light levels, made from the _4k ones: _2k (desktop) and _1k (headsets). There the lake's mark is painted in: the three stones of the fourth row of 'steps' are wet, dark and green at the water (their riser stands from z = -0.10 to +0.22 m)"""
    for n in ('slabs', 'steps', 'band'):
        I = {k: Image.open(f'{OUT}/terrace_{n}_{k}_4k.png').convert('RGB') for k in ('colour', 'normal', 'orm')}
        for tag, W in (('2k', 2048), ('1k', 1024)):
            H = int(round(W * I['colour'].height / I['colour'].width)); c, m, o = (np.asarray(I[k].resize((W, H), Image.BOX), np.float32) / 255. for k in ('colour', 'normal', 'orm')); c = c ** 2.2; m = m * 2 - 1
            if n == 'steps':
                p = Page(4000, 4000, W, 41); sl = p.Y // 800 == 3; v = 800 - p.Y % 800; z = np.minimum(v, 320.) / 1000. - .10; wob = .035 * p.f(300) + .02 * p.f(70); w1, w2 = sm(.13, .035, z - wob) * sl, sm(.50, .16, z - 1.4 * wob) * .72 * sl; al = sm(.085, -.005, z + .7 * wob) * (.5 + .5 * sm(-.4, .8, p.f(40))) * sl; c = mix(c, c * [.50, .49, .47], w2); c = mix(c, c * [.52, .53, .50], w1); g = (.5 + .5 * np.clip(p.f(14), -1, 1))[..., None]; c = mix(c, np.array([.010, .020, .006], np.float32) * (1 - g) + np.array([.030, .046, .012], np.float32) * g, al * .86); k = np.exp(-((z - .205 - .35 * wob) / .007) ** 2) * sm(0, 1, p.f(60)) * .3 * sl * (v < 318); c = mix(c, [.42, .40, .34], k); o[..., 1] = o[..., 1] * (1 - w2) + .46 * w2; o[..., 1] = o[..., 1] * (1 - w1) + .20 * w1; pud = sm(.15, .5, p.f(330) + .3 * p.f(90)) * sl * (v > 322); o[..., 1] = o[..., 1] * (1 - pud) + .06 * pud; c = c * (1 - .4 * pud[..., None]); m = mix(m, [0, 0, 1], pud * .9)
            m /= np.linalg.norm(m, axis=-1, keepdims=True); e = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); e(c ** (1 / 2.2)).save(f'{OUT}/terrace_{n}_colour_{tag}.png'); e(m * .5 + .5).save(f'{OUT}/terrace_{n}_normal_{tag}.png'); e(o).save(f'{OUT}/terrace_{n}_orm_{tag}.png')
        print('light', n, round(time.time() - T0, 1), 's', flush=True)
for q in (sys.argv[2:] or ['slabs', 'steps', 'band', 'light']): globals()[q]()
