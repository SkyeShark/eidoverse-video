"""roof_pages.py <out> [glaze] [paint] [beam] [size=4096]: the pages of the roof, drawn with the pen (inkpen.py) true to size after _rooflayout.py, then aged.
glaze: green lead glaze on buff clay: dark where it pooled in hollows, pale and yellowish where it ran thin over edges, crazed, chipped to the clay, grey lime in the joints, moss and lichen. paint: mineral blue and green with a pale and a dark line, worn from the edges in. beam: the painted roof timbers."""
import importlib.util, os, sys, time
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); T0 = time.time()
for d in (os.path.join(HERE, '..', 'roof'), HERE): os.path.exists(os.path.join(d, 'inkpen.py')) and sys.path.insert(0, d)
from inkpen import Sheet, path, rect, curve
sp = importlib.util.spec_from_file_location('rooflayout', os.path.join(ROOT, 'venue', 'parts', '_rooflayout.py')); LY = importlib.util.module_from_spec(sp); sp.loader.exec_module(LY)
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); KV = dict(a.split('=') for a in sys.argv[2:] if '=' in a); SIZE = int(KV.get('size', 4096))
lin = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2
mix = lambda A, B, w: A * (1 - w[..., None]) + np.asarray(B, np.float32) * w[..., None]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Page:
    """a sheet of w x h mm at W pixels, with its own noise"""
    def __init__(s, w, h, W, seed): s.w, s.h, s.W, s.H = w, h, W, int(round(W * h / w)); s.k = W / w; s.X, s.Y = np.meshgrid((np.arange(s.W, dtype=np.float32) + .5) / s.k, (np.arange(s.H, dtype=np.float32) + .5) / s.k); s.r = np.random.default_rng(seed)
    def f(s, l, m=None):
        m = m or l; q = max(1, int(min(l, m) * s.k / 3)); a = nd.gaussian_filter(s.r.standard_normal((s.H // q + 2, s.W // q + 2)).astype(np.float32), (max(m * s.k / q, .4), max(l * s.k / q, .4)), mode='wrap'); a = nd.zoom(a, q, order=1)[:s.H, :s.W] if q > 1 else a[:s.H, :s.W]; return ((a - a.mean()) / a.std()).astype(np.float32)
    def blur(s, z, l): return nd.gaussian_filter(z, l * s.k, mode='nearest')
    def occ(s, z): return np.clip(sum(np.clip((s.blur(z, l) - z) / l, 0, 1) * w for l, w in ((1.2, .9), (4, 1.2), (12, 1.4))), 0, .85)
    def cracks(s, cell, w):
        """a net of fine cracks: 1 on the crack; cells about `cell` mm"""
        n = int(s.w * s.h / cell ** 2); q = .5; W, H = int(s.w * s.k * q), int(s.h * s.k * q); P = np.ones((H, W), bool); P[s.r.integers(0, H, n), s.r.integers(0, W, n)] = False; lab = nd.distance_transform_edt(P, return_distances=False, return_indices=True); c = lab[0].astype(np.int64) * W + lab[1]; e = (c != np.roll(c, 1, 0)) | (c != np.roll(c, 1, 1)); e = nd.zoom(nd.gaussian_filter(e.astype(np.float32), .6), (s.H / H, s.W / W), order=1); return np.clip(e / max(e.max(), 1e-6) * 1.6 * w, 0, 1).astype(np.float32)
    def save(s, name, col, rough, metal, z):
        gy, gx = np.gradient(z); gx, gy = gx * s.k, gy * s.k; n = np.stack([-gx, gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); ao = 1 - s.occ(z); e = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
        for k, a in (('colour', np.clip(col, 0, 1) ** (1 / 2.2)), ('normal', n * .5 + .5), ('orm', np.stack([ao, rough, np.broadcast_to(metal, z.shape)], -1))): im = e(a); im.save(f'{OUT}/{name}_{k}.png'); [im.resize((im.width // q, im.height // q), Image.LANCZOS).save(f'{OUT}/{name}_{k}_{q_}.png') for q, q_ in ((2, '2k'), (4, '1k'))]
        # a look at it: light from above left
        L = np.array([-.5, .62, .6]); L /= np.linalg.norm(L); hv = L + [0, 0, 1]; hv /= np.linalg.norm(hv); q = slice(None, None, 2); N, c, ro = n[q, q], np.clip(col, 0, 1)[q, q], rough[q, q]; v = c * (1.7 * np.clip(N @ L, 0, 1) + .35 * ao[q, q])[..., None] + (np.clip(N @ hv, 0, 1) ** (2 / np.clip(ro, .12, 1) ** 3) * (1 - ro) * .5)[..., None]; e(np.clip(v, 0, 1) ** (1 / 2.2)).convert('RGB').save(f'{OUT}/{name}_look.jpg', quality=90); print(name, col.shape, round(time.time() - T0, 1), 's', flush=True)
def stroke(P, w, step=1.2):
    c = curve(P, step); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.c_[-t[:, 1], t[:, 0]]; k = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(w)), w)[:, None] / 2; V = np.r_[c + n * k, (c - n * k)[::-1]]; return V if np.sum(V[:, 0] * np.roll(V[:, 1], -1) - np.roll(V[:, 0], -1) * V[:, 1]) > 0 else V[::-1]
def spiral(x, y, r0, r1, a0, turns, k=40): a = np.linspace(0, 1, k); q = r0 + (r1 - r0) * a; t = a0 + turns * 2 * np.pi * a; return np.c_[x + q * np.cos(t), y + q * np.sin(t)]
def lobes(x, y, R, n, deep, turn=0.): t = np.linspace(0, 2 * np.pi, 181)[:-1]; q = R * (1 - deep + deep * np.abs(np.cos(n * (t - turn) / 2)) ** .7); return np.c_[x + q * np.cos(t), y + q * np.sin(t)]
def leafy(s, V, h, mat=-1, lip=1.6, draft=34, wear=1.): s.sink(V, -h, lip, .8, draft, wear, mat)

# ---- motifs: the agents' own flower, their triple swirl, clouds, a vine
def flower4(s, x, y, R, h=1., mats=(-1, -1, -1, -1), turn=0.):
    """the four-petalled flower with leaf points between"""
    k = R / 92
    for q in range(4):
        a = q * np.pi / 2 + turn; c, z = np.cos(a), np.sin(a); f = lambda u, v: (x + (u * c - v * z) * k, y + (u * z + v * c) * k); b = a + np.pi / 4
        leafy(s, stroke([(x + 20 * k * np.cos(b), y + 20 * k * np.sin(b)), (x + 48 * k * np.cos(b), y + 48 * k * np.sin(b)), (x + 82 * k * np.cos(b), y + 82 * k * np.sin(b))], [7 * k, 24 * k, 2 * k]), 3 * h, mats[2], 1.4 * h)
        leafy(s, path([f(6, 0), f(42, -36), f(92, 0), f(42, 36)], [2 * k, 16 * k, 3 * k, 16 * k]), 4.4 * h, mats[0], 2 * h, 42); leafy(s, path([f(22, 0), f(43, -17), f(70, 0), f(43, 17)], [2 * k, 8 * k, 2 * k, 8 * k]), 2. * h, mats[1], 1.2 * h, 40)
    s.dome(('disc', x, y, 16 * k), 16 * k, 4.6 * h, mats[3])
def swirl3(s, x, y, R, h=1., mats=(-1, -1, -1, -1)):
    k = R / 50
    for q in range(3): leafy(s, stroke(spiral(x, y, 14 * k, 47 * k, q * 2 * np.pi / 3 + .4, .55), [12 * k, 25 * k, 22 * k, 13 * k, 3 * k]), 4.2 * h, mats[q], 2.2 * h, 38)
    s.dome(('disc', x, y, 13 * k), 13 * k, 5 * h, mats[3])
def cloud(s, x, y, L, g=1, h=1., mats=(-1, -1)):
    """a ruyi cloud head with its tail, L long"""
    k = L / 100
    for w, hh, m in ((15, 3.4, mats[0]), (6, 1.6, mats[1])): leafy(s, stroke([(x - g * 50 * k, y + 14 * k), (x - g * 24 * k, y + 17 * k), (x + g * 4 * k, y + 9 * k), (x + g * 26 * k, y - 8 * k), (x + g * 40 * k, y - 22 * k), (x + g * 22 * k, y - 32 * k), (x + g * 6 * k, y - 20 * k), (x + g * 14 * k, y - 9 * k)], [2 * k, w * .8 * k, w * k, w * 1.1 * k, w * k, w * .9 * k, w * .7 * k, w * .4 * k]), hh * h, m, 1.5 * h)
def vine(s, y0, h_, W, per, h=1., mats=(-1, -1, -1), amp=.17):
    """a flowering vine along a strip that repeats every W mm"""
    yc = y0 + h_ / 2; wave = lambda x: yc + amp * h_ * np.sin(2 * np.pi * x / (2 * per)); u = h_ / 180; leafy(s, stroke([(x, wave(x)) for x in np.arange(-60, W + 61, 15.)], [9 * u, 9 * u]), 3.6 * h, mats[0], 1.8)
    for i in range(-1, int(W / per * 2) + 2):
        x = per / 2 * i + per / 4; y = wave(x); up = 1 if i % 4 in (0, 1) else -1; b = up * (1 if i % 2 else 1.12)
        for d, L, w in ((-1, 58, 30), (1, 52, 27), (-.25, 48, 21)): L, w = L * u, w * u; V = stroke([(x, y), (x + d * L * .45, y - b * L * .5), (x + d * L * .95, y - b * L * .62), (x + d * L * 1.3, y - b * L * .34)], [4 * u, w, w * .8, 2 * u]); leafy(s, V, 3. * h, mats[0]); s.groove(curve([(x + d * L * .2, y - b * L * .22), (x + d * L * .6, y - b * L * .53), (x + d * L * 1.05, y - b * L * .5)], 1.5), 1.5 * u, 1.1 * h, .5, .4, wear=0, closed=False)
    for i in range(-1, int(W / per) + 2):
        x = per / 2 + per * i; y = wave(x)
        for R, n, d, hh, m, t in ((52, 8, .2, 4.2, mats[1], 0), (39, 8, .22, 3., mats[2], np.pi / 8), (26, 6, .25, 2.8, mats[1], 0)): leafy(s, lobes(x, y, R * u, n, d, t), hh * h, m, 1.8, 40)
        s.dome(('disc', x, y, 12 * u), 12 * u, 4.5 * h, mats[2])

# ================================================================================================ the glazed tiles
def glaze_col(p, z, edge, tint, bare0, mortar, soil):
    """z mm; edge 0..1; tint -1..1 darker or paler tile; bare0: more or less of the glaze gone; mortar, soil 0..1 -> colour, roughness, height. Used for the drawn page and for the baked figures alike"""
    c1, c2 = (z - p.blur(z, 1.1)) / 1.1, (z - p.blur(z, 3.6)) / 3.6; flow = .30 * p.f(26, 90) + .22 * p.f(5, 60) + .16 * p.f(2.2, 34); th = np.clip(.52 - 1.5 * c1 - 1.35 * c2 - .42 * edge + .16 * flow - .20 * tint, 0, 1)      # how thick the glaze stands
    deep, mid, thin, clay = lin('0b3a22'), lin('297245'), lin('82a052'), lin('bd9871'); col = np.where(th[..., None] > .5, mid + (deep - mid) * ((th - .5) * 2)[..., None], thin + (mid - thin) * (th * 2)[..., None] ** .7).astype(np.float32); col *= (1 + .10 * p.f(60) + .07 * p.f(14))[..., None]
    soot = np.clip(sm(.7, 2., p.f(7, 95) + .6 * p.f(40, 160) + .35 * p.f(2.4, 30)), 0, 1); col = mix(col, col * .34, soot * .60)      # soot and rain have run down the slope
    chip = .85 * p.f(5.5) + .55 * p.f(1.8) + .75 * p.f(38) + 3.0 * edge + 1.2 * np.clip(c1, 0, 1); bare = sm(2.75, 2.95, chip + bare0); lip = np.clip(sm(2.45, 2.75, chip + bare0) - bare, 0, 1); cr = p.cracks(6.5, 1.) * sm(-.2, 1., p.f(70)) * (1 - bare)
    cl = clay * (1 + .10 * p.f(9) + .08 * p.f(1.5))[..., None]; cl = mix(cl, lin('6d5a45'), np.clip(.35 + .25 * p.f(12), 0, .8)); col = mix(col, thin * .9, lip * .55); col = mix(col, col * .42, cr * .55); col = mix(col, cl, bare); z = z - .55 * bare - .05 * cr + .03 * p.f(7) + .05 * p.f(1.1) * bare
    ro = .14 + .04 * p.f(18) + .20 * soot + .10 * lip + .16 * cr + .06 * np.clip(-c2 * 4, 0, 1); ro = ro * (1 - bare) + .82 * bare; o = p.occ(z)
    dirt = np.clip(1.25 * o + soil * (.62 + .30 * p.f(9)) + .10 * np.clip(p.f(24), 0, 2), 0, .95); ds = lin('3a3122') * (1 + .15 * p.f(4))[..., None]; col = mix(col, ds, dirt * .72)
    ms = np.clip(soil * 1.5 * sm(.1, 1.3, p.f(13) + .5 * p.f(3)), 0, 1); moss = (lin('4a5a22') * (1 + .35 * p.f(1.3))[..., None]).clip(0); col = mix(col, moss, ms * .9); z = z + 1.6 * ms * (1 + .35 * p.f(1.4))
    lich = sm(2.9, 3.2, p.f(3.2) + .8 * p.f(26)) * (1 - ms); col = mix(col, lin('a9ad8c') * (1 + .2 * p.f(.9))[..., None], lich * .8); z = z + .25 * lich
    mo = np.clip(mortar, 0, 1); lime = lin('a49a86') * (1 + .10 * p.f(5) + .12 * p.f(1.2))[..., None]; lime = mix(lime, lin('544a38'), np.clip(.30 + .3 * p.f(16), 0, .85)); col = mix(col, lime, mo); z = z + mo * (.7 + .35 * p.f(2.4)); w = np.maximum.reduce([dirt * .9, ms, lich, mo]); return col, np.clip(ro * (1 - w) + .88 * w, .08, .96), z
def glaze():
    W, H = LY.GLAZE_W, LY.GLAZE_H; s = Sheet(W, H)
    for i, (x, y) in enumerate(LY.CAPS):      # round eave ends: a broad rim, the sunk field with its relief
        s.sink(('disc', x, y, 57), 5., 1.6, 1.4, 16); s.groove(np.array([(x + 62.5 * np.cos(a), y + 62.5 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 121)[:-1]]), 2.2, 1.1, .6, .4)
        flower4(s, x, y, 52, 1.05, turn=np.pi / 4) if i < 3 else swirl3(s, x, y, 50, 1.1)
    for i, (x, y) in enumerate(LY.DRIPS):      # drip tiles: a rim along the outline, inside it a cloud on either side of a small flower
        O = np.array(LY.drip_outline()) * 1000; V = np.c_[x + 127 + O[:, 0], y + 46 - O[:, 1]]; ce = V.mean(0); from_in = ce + (V - ce) * [.90, .82]; s.sink(path(from_in, 3.), 3.6, 1.2, 1.2, 18); flower4(s, x + 127, y + 74, 22, .75, turn=np.pi / 4); [cloud(s, x + 127 + g * 62, y + 62, 62, -g, .78) for g in (-1, 1)]
    y0, h = LY.RIDGE; vine(s, y0 + 12, h - 24, W, 240, 1.25, amp=.13); x, y, w, h_ = LY.SCROLL; [s.groove(np.array([(x - 10., q), (x + w + 10., q)]), 2.6, 1.4, .7, .5, closed=False) for q in (y + 5, y + h_ - 5)]
    for i in range(6):      # running scrolls for the blocks at the hip ends
        cx = x + 34 + 66 * i; cy = y + h_ / 2 + 1; leafy(s, stroke(np.r_[[(cx - 40, cy + 24), (cx - 26, cy + 20)], spiral(cx, cy, 21, 4, np.pi * .75, -1.35, 26)], [2, 7, 9.5, 9, 8, 7, 5]), 3.2); leafy(s, stroke([(cx + 18, cy + 23), (cx + 32, cy + 10), (cx + 36, cy - 12)], [2, 8, 1.5]), 2.6)
    for y, d in ((y0 + 5, 9), (y0 + h - 5, 9)): s.groove(np.array([(-50., y), (W + 50., y)]), 3., 1.6, .8, .5, closed=False)
    t = time.time(); m = s.page(SIZE, 3, ao_reach=14.); print('pen', round(time.time() - t, 1), 's', flush=True); p = Page(W, H, SIZE, 31); z = m['height'].copy(); X, Y = p.X, p.Y; edge = np.clip(m['edge'] * .55, 0, 1); tint, bare, mortar, soil = (np.zeros_like(z) for _ in range(4)); r = np.random.default_rng(8)
    cw, ch = LY.COVER_S; z += .25 * p.f(30, 120) + .10 * p.f(9, 40)
    for i, (x, y) in enumerate(LY.COVER):      # covers: thin over the crown, lime along both feet and in the joint, a rounded front edge
        q = (X >= x - 3) & (X < x + cw + 3) & (Y >= y - 3) & (Y < y + ch + 3); u, v = (X[q] - x) / cw, (Y[q] - y); tint[q] = r.uniform(-.5, .5); front = ch - v; crown = np.exp(-((u - .5) / .16) ** 2); z[q] += -2.2 * np.exp(-np.clip(front, 0, 99) / 2.) - .8 * np.exp(-np.clip(v, 0, 99) / 3.); edge[q] = np.maximum(edge[q], .75 * np.exp(-np.clip(front, 0, 99) / 4.)); bare[q] += .55 * crown * r.uniform(.2, 1.4) - .25 + (2.6 + .9 * crown if i == 3 else 0.); n1, n2 = p.f(12)[q], p.f(4)[q]
        foot = np.minimum(u, 1 - u) * cw; mortar[q] = np.maximum(sm(22, 13, foot + 5 * n1 + 2.5 * n2), .85 * sm(9, 3.5, v + 2.2 * n1 + 1.2 * n2)); soil[q] = .30 * sm(60, 15, foot) + .10
    pw, ph = LY.PAN_S
    for i, (x, y) in enumerate(LY.PAN):      # pans: the front lip pale, soil and moss in the middle of the trough, lime at both sides
        q = (X >= x - 3) & (X < x + pw + 3) & (Y >= y - 3) & (Y < y + ph + 3); u, v = (X[q] - x) / pw, Y[q] - y; front = ph - v; tint[q] = r.uniform(-.7, .4); z[q] += -2.6 * np.exp(-np.clip(front, 0, 99) / 2.4); edge[q] = np.maximum(edge[q], .85 * np.exp(-np.clip(front, 0, 99) / 4.5)); mid = np.exp(-((u - .5) / .22) ** 2); soil[q] = np.clip(.18 + .55 * mid * r.uniform(.3, 1.2) + .75 * sm(26, 2, v), 0, 1); mortar[q] = sm(30, 16, np.minimum(u, 1 - u) * pw + 6 * p.f(12)[q]); bare[q] += -.2 + .35 * mid
    for i, (x, y) in enumerate(LY.CAPS): q = (np.abs(X - x) < 80) & (np.abs(Y - y) < 80); tint[q] = (.1, -.3, .5)[i % 3]; rr = np.hypot(X[q] - x, Y[q] - y); edge[q] = np.maximum(edge[q], .8 * sm(70, 76, rr)); bare[q] += (0., -.5, .7)[i % 3]; soil[q] = .10 + .15 * (rr < 57)
    for i, (x, y) in enumerate(LY.DRIPS): q = (X >= x - 3) & (X < x + 257) & (Y >= y - 3) & (Y < y + 153); tint[q] = (-.2, .25, -.5)[i]; bare[q] += (0., .6, -.4)[i]; soil[q] = .16
    y0, h = LY.RIDGE; q = (Y >= y0 - 4) & (Y < y0 + h + 4); jo = np.minimum(X % 600, 600 - X % 600); tint[q] = np.where(X[q] % 1200 < 600, -.15, .25); mortar[q] = sm(5., 2.5, jo[q] + 1.2 * p.f(6)[q]); z[q] -= 2.0 * np.exp(-jo[q] / 2.5); soil[q] = .08 + .25 * sm(y0 + h - 40, y0 + h, Y[q]); bare[q] += .15
    y0, h = LY.MOULD; q = (Y >= y0 - 4) & (Y < H); jo = np.minimum(X % 300, 300 - X % 300); tint[q] = np.array([-.3, .2, 0., .45])[(X[q] // 300).astype(int) % 4]; mortar[q] = sm(4.5, 2., jo[q] + 1.2 * p.f(5)[q]); z[q] -= 1.8 * np.exp(-jo[q] / 2.2); soil[q] = .08; bare[q] += .2
    x, y, w, h = LY.PLAIN; q = (X >= x - 3) & (X < x + w + 3) & (Y >= y - 3) & (Y < y + h + 3); soil[q] = .06
    col, ro, z = glaze_col(p, z, edge, tint, bare, mortar, soil); p.save('roof_glaze', col, ro, 0., z)

# ================================================================================================ paint on wood
def aged(p, name, col, z, edge, metal=0., low=.0, amount=0., size=None):
    """paint of a brush thickness on a chalk ground on wood; it goes from the edges in, along the grain"""
    g = p.f(26, .8); wood = lin('7d6450') * (1 + .16 * g + .10 * p.f(60, 5))[..., None]; wood = mix(wood, lin('8d857a'), np.clip(.35 + .25 * p.f(90), 0, .8)); brush = .6 * p.f(30, 1.1) + .4 * p.f(14, 2.); col = col * (1 + .07 * brush + .09 * p.f(120) + .06 * p.f(22))[..., None]; col = mix(col, col.mean(-1, keepdims=True) * 1.15 + .012, np.clip(.13 + .08 * p.f(160), 0, .35))
    hit = .80 * p.f(18, 4) + .85 * p.f(4.5, 1.1) + .45 * p.f(1.6, .6) + 1.15 * p.f(150, 60) + 2.9 * edge + .40 * np.clip(-g, 0, 2) + amount - .42; bare = sm(2.75, 2.90, hit); ground = np.clip(sm(2.56, 2.68, hit) - bare, 0, 1); check = np.clip((-p.f(200, 1.2) - 2.5) * 2, 0, 1); craq = np.clip(p.f(1.1, 8) - 2.2, 0, 1) * (1 - bare)
    col = mix(col, lin('cdbd9c'), ground * .85); col = mix(col, wood, bare); col = mix(col, col * .3, np.clip(.8 * check + .5 * craq, 0, 1)); z = z + .06 * brush * (1 - bare) + .09 * g * (.3 + bare) - .35 * bare - .12 * ground - .5 * check - .05 * craq; o = p.occ(z); dirt = np.clip(1.4 * o + low * (.4 + .3 * p.f(30)) + .10 * np.clip(p.f(50), 0, 2), 0, .85); col = mix(col, lin('2a2018'), dirt * .62)
    me = metal * (1 - np.clip(bare + ground, 0, 1)) * (1 - .55 * dirt); ro = np.clip((.46 + .05 * p.f(20)) * (1 - me) + .30 * me + .24 * bare + .2 * ground + .25 * dirt, .2, .95); p.save(name, col, ro, me, z)
BLU, GRN, PAL, DRK, RED, GLD, TEAL = (lin(c) for c in ('2b5a96', '2c8262', 'd8c79c', '14181c', '8a2418', 'd09c3c', '4c9c8a'))
def paint():
    W, H = LY.PAINT_W, LY.PAINT_H; P = LY.PAINT; s = Sheet(W, H); M = {k: s.material(tuple(c), .5, .9 if k == 'gld' else 0.) for k, c in dict(blu=BLU, grn=GRN, pal=PAL, drk=DRK, red=RED, gld=GLD, teal=TEAL).items()}; LT = {k: s.material(tuple(c), .5, 0.) for k, c in dict(blu=.45 * BLU + .55 * PAL, grn=.45 * GRN + .55 * PAL).items()}; bar = lambda y, h, m: s.paint(rect(-60, y, W + 120, h), m); bar(-10, H + 20, M['red'])
    for k in 'bg':
        f = M['blu' if k == 'b' else 'grn']; y, h = P['line_' + k]; bar(y - 5, h + 10, f); bar(y + .9, 4.6, M['pal']); bar(y + 5.5, 1.5, M['drk'])
        for q in ('rim_', 'field_', 'tie_'): y, h = P[q + k]; bar(y - 4, h + 8, f)
        y, h = P['tie_' + k]      # the long ties: gilt lines, small gilt clouds in turn
        for a in (y + 6, y + h - 10): bar(a, 4, M['gld'])
        for i in range(-1, 9):      # their own two signs in turn: the triple swirl in a ring, the four-petalled flower; small leaves lead from one to the next
            x, c = 87.5 + 175 * i, y + h / 2; s.sink(('ring', x, c, 35, 3.2), -.5, .3, .2, 20, 1., M['gld']); swirl3(s, x, c, 28, .16, (M['pal'], M['gld'], M['teal' if k == 'b' else 'pal'], M['gld'])); flower4(s, x + 87.5, c, 27, .16, (M['gld'], f, M['pal'], M['gld']), np.pi / 4)
            for g in (-1, 1): leafy(s, stroke([(x + g * 40, c), (x + g * 52, c - g * 13), (x + g * 60, c - g * 2)], [1.5, 7, 1.5]), .4, M['pal'], .4); leafy(s, stroke([(x + g * 40, c + g * 2), (x + g * 50, c + g * 13), (x + g * 59, c + g * 4)], [1.5, 6, 1.5]), .4, M['gld'], .4)
    y, h = P['rafter']; bar(y - 4, h * .46 + 4, M['red']); bar(y + h * .46, h * .54 + 4, M['grn']); x, y, w, h = LY.BOARD; s.paint(rect(x - 3, y - 3, w + 6, h + 6), M['red'])
    cx, cy = x + w / 2, y + h - 131      # the board between two sets: the flower in a wreath of dots, under it a cloud head, over it a bud
    for ww, hh, m_ in ((17, .30, M['gld']), (7, .2, M['pal'])): [leafy(s, stroke([(cx, cy + 58), (cx + g * 34, cy + 60), (cx + g * 66, cy + 74), (cx + g * 70, cy + 90), (cx + g * 52, cy + 95), (cx + g * 42, cy + 85), (cx + g * 50, cy + 77)], [ww, ww, ww, ww, ww * .9, ww * .7, ww * .3]), hh, m_, .4) for g in (-1, 1)]
    flower4(s, cx, cy, 47, .22, (M['pal'], M['red'], M['grn'], M['gld']), np.pi / 4); [s.dome(('disc', cx + 56 * np.cos(q * np.pi / 6), cy + 56 * np.sin(q * np.pi / 6), 3.6), 3.6, .5, M['gld']) for q in range(12) if q not in (3,)]
    for g in (-1, 0, 1): leafy(s, stroke([(cx + g * 5, cy - 60), (cx + g * 16, cy - 76), (cx + g * 11, cy - 94 - (0 if g else 8))], [4, 14 if g else 12, 1.5]), .3, M['gld' if g == 0 else 'teal'], .4)
    for i, (x, y) in enumerate(LY.EYES):      # round rafter ends: the painted eye, its rings touching at the top
        a, b = (M['blu'], M['grn']) if i < 3 else (M['grn'], M['blu']); s.paint(('disc', x, y, 53), a); s.paint(('disc', x, y - 9, 37), M['pal']); s.paint(('disc', x, y - 17, 27), LT['blu' if i < 3 else 'grn']); s.paint(('disc', x, y - 30, 12.5), a); s.dome(('disc', x, y - 31, 9.5), 9.5, .7, M['gld'])
    for k, (x, y, w_, h_) in LY.ARM.items():
        s.paint(rect(x - 3, y - 3, w_ + 6, h_ + 6), M['blu' if k == 'b' else 'grn'])
        for a, b, c_ in ((1., 5., 'pal'), (6., 1.6, 'drk'), (h_ - 6., 5., 'pal'), (h_ - 7.6, 1.6, 'drk')): s.paint(rect(x - 3, y + a, w_ + 6, b), M[c_])
    for i, (x, y) in enumerate(LY.SIGNS): q = LY.SIGN; s.paint(rect(x - 3, y - 3, q + 6, q + 6), M['grn']); [s.paint(r, M['gld']) for r in (rect(x + 5, y + 5, q - 10, 4), rect(x + 5, y + q - 9, q - 10, 4), rect(x + 5, y + 5, 4, q - 10), rect(x + q - 9, y + 5, 4, q - 10))]; flower4(s, x + q / 2, y + q / 2, 30, .30, (M['gld'], M['grn'], M['gld'], M['pal']), np.pi / 4 if i % 2 else 0.)
    m = s.page(SIZE, 3, ao_reach=6.); p = Page(W, H, SIZE, 47); X, Y = p.X, p.Y; edge, low, am = np.zeros_like(X), np.zeros_like(X), np.full_like(X, -.15); J = .5 + .35 * p.f(30, 8)
    for k in 'bg':
        y, h = P['line_' + k]; q = (Y > y - 5) & (Y < y + h + 5); edge[q] = np.clip(np.exp(-np.clip(Y[q] - y, 0, 99) / 1.8) * J[q] * 1.6, 0, 1)
        for n, w in (('rim_', 2.2), ('tie_', 2.4)): y, h = P[n + k]; q = (Y > y - 5) & (Y < y + h + 5); d = np.minimum(Y[q] - y, y + h - Y[q]); edge[q] = np.clip(np.exp(-np.clip(d, 0, 99) / w) * J[q] * 1.5, 0, 1); am[q] += .15
    y, h = P['rafter']; q = (Y > y - 4) & (Y < y + h + 4); am[q] -= .22; z = m['height']
    for i, (x, y) in enumerate(LY.SIGNS): q = (np.abs(X - x - 42) < 46) & (np.abs(Y - y - 42) < 46); d = np.minimum.reduce([X[q] - x, x + 84 - X[q], Y[q] - y, y + 84 - Y[q]]); edge[q] = np.clip(np.exp(-np.clip(d, 0, 99) / 3.) * J[q] * 1.7, 0, 1); am[q] += (-.2, .3, .9, .1)[i % 4]
    for i, (x, y) in enumerate(LY.EYES): q = (np.abs(X - x) < 54) & (np.abs(Y - y) < 54); edge[q] = np.clip(np.exp(-np.clip(LY.EYE_R - np.hypot(X[q] - x, Y[q] - y), 0, 99) / 3.) * J[q] * 1.6, 0, 1); am[q] += (-.2, .2, .8)[i % 3]
    x, y, w, h = LY.EAVE; q = (X > x - 5) & (X < x + w + 5) & (Y > y - 5) & (Y < y + h + 5); u, v = X[q] - x, (Y[q] - y) / h; run = np.zeros_like(u); pale = np.zeros_like(u); r = np.random.default_rng(4)      # rain runs down behind every drip tile: soot at the sides, lime washed out of the joints
    for i in range(-1, 4):
        for off, wd, st, lm in [(r.normal(0, 26), r.uniform(5, 12), r.uniform(.4, .9), r.uniform(.45, 1.1)) for _ in range(5)] + [(r.choice((-1, 1)) * r.uniform(48, 74), r.uniform(8, 18), r.uniform(.5, 1.), r.uniform(.7, 1.2))]: run += st * np.exp(-((u - (235 * i + 117.5 + off) - 3 * np.sin(v * 5 + off)) / wd) ** 2) * np.clip((lm - v) * 3, 0, 1)
        for _ in range(3): pale += r.uniform(.25, .7) * np.exp(-((u - (235 * i + 117.5 + r.normal(0, 60)) - 2 * np.sin(v * 7 + i)) / r.uniform(1.5, 4.)) ** 2) * np.clip((r.uniform(.4, 1.1) - v) * 4, 0, 1)
    n = np.clip(.72 + .35 * p.f(3, 30)[q], 0, 1.4); A = m['albedo']; c = A[q] * (1 - .62 * np.clip(run * n, 0, 1))[..., None]; c = c * (1 - .55 * np.clip(pale * n, 0, 1))[..., None] + lin('b8ac96') * (.55 * np.clip(pale * n, 0, 1))[..., None]; c = c * (1 - .45 * np.exp(-v / .10))[..., None]; A[q] = c; low[q] = np.maximum(low[q], .35 * np.clip(run, 0, 1)); am[q] += .35 * (v > .8)
    aged(p, 'roof_paint', m['albedo'], z, edge, m['metal'], low, am)

def beam():
    """the great beams: a blue end band with the triple swirl, green lines, a full rosette of petals with its halves above and below, then the long red field that begins with a point; all outlined pale and dark"""
    W, H = LY.BEAM_W, LY.BEAM_H; s = Sheet(W, H); M = {k: s.material(tuple(c), .5, .9 if k == 'gld' else 0.) for k, c in dict(blu=BLU, grn=GRN, pal=PAL, drk=DRK, red=RED, gld=GLD, teal=TEAL, lblu=.5 * BLU + .5 * PAL, lgrn=.5 * GRN + .5 * PAL).items()}; x0, y0, w, h = LY.BEAM['end']; cy = y0 + h / 2; s.paint(rect(-20, -20, W + 40, H + 40), M['red']); s.paint(rect(-20, y0 - 8, 1020, h + 16), M['grn'])
    def bars(x, ww, m): s.paint(rect(x, y0 - 8, ww, h + 16), M[m])
    bars(-20, 145, 'blu'); [bars(x, ww, m) for x, ww, m in ((4, 6, 'pal'), (11, 2, 'drk'), (112, 6, 'pal'), (119, 2, 'drk'), (128, 26, 'lgrn'), (154, 4, 'pal'), (160, 30, 'grn'), (190, 6, 'pal'), (197, 2, 'drk'))]
    for q in (-1, 0, 1): s.sink(('ring', 62, cy + q * 100, 43, 4), -.6, .3, .2, 20, 1., M['gld']); swirl3(s, 62, cy + q * 100, 34, .2, (M['pal'], M['gld'], M['teal'], M['gld'])) if q == 0 else flower4(s, 62, cy + q * 100, 33, .2, (M['gld'], M['blu'], M['pal'], M['gld']), np.pi / 4)
    def rosette(cx, c, R_):
        """rings of round petals, each with its pale outline and a lighter fold, one ring inside the other"""
        for r, n, col, lt, t in ((R_, 10, 'blu', 'lblu', 0), (R_ * .76, 10, 'grn', 'lgrn', np.pi / 10), (R_ * .54, 8, 'blu', 'lblu', 0), (R_ * .34, 8, 'red', 'gld', np.pi / 8)):
            q = np.sin(np.pi / n); rp = r * q / (1 + q) * 1.12; C = [(cx + (r - rp) * np.cos(t + 2 * np.pi * i / n), c + (r - rp) * np.sin(t + 2 * np.pi * i / n)) for i in range(n)]; li = max(2.2, R_ * .030)
            for x, y in C: s.sink(('disc', x, y, rp), -.25, .3, .2, 30, 1., M['pal']); s.paint(('disc', x, y, rp - li), M[col]); s.paint(('disc', x + .10 * (cx - x), y + .10 * (c - y), rp * .52), M[lt])
            s.paint(('disc', cx, c, r - rp * 1.25), M[col])
        s.dome(('disc', cx, c, R_ * .14), R_ * .14, 1.6, M['gld']); s.sink(('ring', cx, c, R_ * .15, 2.), -.3, .2, .2, 20, 1., M['pal'])
    [rosette(cx, c, R_) for cx, c, R_ in ((560, y0 + 6, 118), (560, y0 + h - 6, 118), (360, cy, 134), (200, y0 - 4, 84), (200, y0 + h + 4, 84))]
    for g in (-1, 1):      # the point of the long field: three outlines, one inside the other
        pass
    P = lambda d: path([(640 + d * 1.7, cy), (712 + d, cy - 40), (745 + d, cy - 92), (820 + d, y0 + 26 + d * .55), (1040, y0 + 26 + d * .55), (1040, y0 + h - 26 - d * .55), (820 + d, y0 + h - 26 - d * .55), (745 + d, cy + 92), (712 + d, cy + 40)], [2, 30, 22, 30, 0, 0, 30, 22, 30])
    for d, m in ((0, 'pal'), (7, 'drk'), (9.5, 'blu'), (30, 'pal'), (36, 'red')): s.paint(P(d), M[m])
    x1, y1, w1, h1 = LY.BEAM['mid']; s.paint(rect(1000, y1 - 8, 1020, 34), M['grn']); s.paint(rect(1000, y1 + h1 - 26, 1020, 34), M['grn'])
    for d, t, m in ((0, 7 * .55, 'pal'), (7, 2.5 * .55, 'drk'), (9.5, 20.5 * .55, 'blu'), (30, 6 * .55, 'pal')): s.paint(rect(1000, y1 + 26 + d * .55, 1020, t), M[m]); s.paint(rect(1000, y1 + h1 - 26 - d * .55 - t, 1020, t), M[m])
    for i in range(2):      # on the red field, thin and gilt: a pair of clouds that drift towards the middle, a small swirl
        cx = 1000 + 250 + 500 * i
        for g in (-1, 1):      # tendrils that run out from the swirl and curl up and down in turn
            m_ = lambda P: [(cx + g * (x - cx), y) for x, y in P]; leafy(s, stroke(m_([(cx + 36, cy + 2), (cx + 66, cy + 24), (cx + 104, cy + 18), (cx + 134, cy - 6), (cx + 164, cy - 22), (cx + 196, cy - 12), (cx + 226, cy + 4)]), [3, 7, 7.5, 7, 7, 5, 1.5]), .3, M['gld'], .4)
            for x0, y0_, r_, up_ in ((cx + 82, cy - 8, 23, 1), (cx + 152, cy + 14, 23, -1)): P = np.array(spiral(x0, y0_, r_, 4.5, (np.pi * .42 if up_ > 0 else -np.pi * .62), -1.25 * up_, 26)); leafy(s, stroke(m_([tuple(q) for q in P]), [5.5, 6.5, 6.5, 6, 5, 4]), .3, M['gld'], .4); s.dome(('disc', cx + g * (x0 - cx), y0_, 5), 5, .6, M['pal'])
            for x0, y0_, dx, dy in ((cx + 60, cy + 26, -6, 26), (cx + 118, cy + 6, 22, 24), (cx + 188, cy - 18, 14, -24), (cx + 206, cy - 6, 20, 18)): leafy(s, stroke(m_([(x0, y0_), (x0 + dx * .55 + 4, y0_ + dy * .45), (x0 + dx, y0_ + dy)]), [2.5, 9, 1.5]), .25, M['pal'], .4)
        s.sink(('ring', cx, cy, 31, 3), -.4, .3, .2, 20, 1., M['gld']); swirl3(s, cx, cy, 24, .16, (M['pal'], M['gld'], M['teal'], M['gld']))
    x2, y2, w2, h2 = LY.BEAM['under']; s.paint(rect(-20, y0 + h + 8, W + 40, 400), M['red']); [s.paint(rect(-20, y, W + 40, t), M[m]) for y, t, m in ((y2 - 8, 24, 'grn'), (y2 + 16, 4, 'pal'), (y2 + 20, 1.5, 'drk'), (y2 + h2 - 16, 24, 'grn'), (y2 + h2 - 20, 4, 'pal'), (y2 + h2 - 21.5, 1.5, 'drk'))]
    m = s.page(SIZE, 3, ao_reach=6.); p = Page(W, H, SIZE, 71); Y = p.Y; e = np.zeros_like(Y); J = .5 + .35 * p.f(40, 8)
    for y, hh in ((y0, h), (y2, h2)): q = (Y > y - 6) & (Y < y + hh + 6); d = np.minimum(Y[q] - y, y + hh - Y[q]); e[q] = np.clip(np.exp(-np.clip(d, 0, 99) / 2.4) * J[q] * 1.3, 0, 1)
    aged(p, 'roof_beam', m['albedo'], m['height'], e, m['metal'], np.full_like(Y, .10), np.full_like(Y, -.55))

def red():
    """the red lacquer of purlins, posts and boards for the light levels: the strips of trim_* (pages.py) at 2K and 1K under the roof's own name, duller (old lacquer in the shade)"""
    for k in ('colour', 'normal', 'orm'): im = Image.open(f'{OUT}/trim_{k}.png').convert('RGB'); im = im if k != 'orm' else Image.merge('RGB', [c.point(lambda v: min(245, int(v * .8 + 78))) if i == 1 else c for i, c in enumerate(im.split())]); [im.resize((im.width // q, im.height // q), Image.LANCZOS).save(f'{OUT}/roof_red_{k}_{n}.png') for q, n in ((2, '2k'), (4, '1k'))]
    print('roof_red', im.size, flush=True)
if __name__ == '__main__':
    for q in [a for a in sys.argv[2:] if '=' not in a] or ['glaze', 'paint', 'beam', 'red']: globals()[q]()
