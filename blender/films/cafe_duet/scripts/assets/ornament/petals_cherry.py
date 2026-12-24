"""petals_cherry.py <out>: what lies about after the wedding, drawn, CC0.
cherry_petals (2 x 2 petals, colour + alpha, normal): fresh, pale, bruised, wet; as in photographs of fallen Prunus x yedoensis petals: nearly white, pink at the foot and rim, a notch, a crease down the middle, fine veins.
drift_petals (2 x 2 tiles of a dozen petals each, colour + alpha, normal): for the light levels, where one card stands for a handful.    ribbon_page (36 mm x 750 mm, the cut and frayed end below): red silk, a worn gold thread along both edges.
paper_page: left red paper printed with small white blossoms (the folded crane), right cream mulberry paper with long fibres (the little boats)"""
import os, sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
from scipy.interpolate import PchipInterpolator
O = sys.argv[1]; hexl = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2; sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); i8 = lambda q: (np.clip(q, 0, 1) * 255 + .5).astype('u1'); srgb = lambda c: i8(np.clip(c, 0, 1) ** (1 / 2.2))
def nrm(h, px): gy, gx = np.gradient(h); n = np.stack([-gx / px, gy / px, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def f(N, sx, sy, s): q = nd.gaussian_filter(np.random.default_rng(s).standard_normal((N, N) if np.isscalar(N) else N), (sy, sx), mode='wrap'); return q / q.std()
def bleed(C, A): i = nd.distance_transform_edt(A < .35, return_distances=False, return_indices=True); return np.where((A < .35)[..., None], C[i[0], i[1]], C)
def petal(N, seed, kind):
    """one petal in a square of 17 mm"""
    R = np.random.default_rng(seed); x, y = np.meshgrid((np.arange(N) + .5) / N * 2 - 1, 1 - (np.arange(N) + .5) / N); t = np.clip(y, 0, 1); k = N / 1024; bend = .05 * R.normal() * np.sin(np.pi * t); X = x - bend; w = PchipInterpolator(*zip(*[(0, .05), (.06, .11), (.18, .34), (.36, .62), (.55, .77), (.70, .80), (.84, .69), (.93, .47), (1, .10)]))(t) * R.uniform(.92, 1.06); w = nd.gaussian_filter1d(w, 9 * k, axis=0)
    ang = np.arctan2(X, y - .5); wob = np.interp(ang, np.linspace(-np.pi, np.pi, 90), nd.gaussian_filter1d(R.standard_normal(90), 2.2, mode='wrap')); nx = R.uniform(-.05, .05); d = np.minimum(w - np.abs(X) + .012 * wob, (.975 - R.uniform(.055, .10) * np.exp(-np.abs((X - nx) / R.uniform(.035, .055)) ** 1.3) - y + .010 * wob)); d = np.minimum(d, y - .004); A = np.clip(d * N / 2 / 1.2 + .5, 0, 1); u = X / np.maximum(w, .03); v = np.zeros((N, N))
    for c in np.linspace(-1, 1, 15): v += np.exp(-((u - c * (1 - .1 * (1 - t))) * np.maximum(w, .06) / (.0040 + .003 * (1 - t))) ** 2) * (1 - .5 * t)
    crease = np.exp(-(X / .012) ** 2) * sm(.02, .15, t) * (1 - .6 * t); cloud = f(N, 60 * k, 60 * k, seed + 1); fine = f(N, 2 * k, 14 * k, seed + 2); P = dict(fresh=('f0b8c4', 'f7dfe2', 'fcf3f1'), pale=('ecc6ca', 'f8ebe8', 'fdf8f4'), bruised=('d9a392', 'ecd3c4', 'f3e6d8'), wet=('d98fa2', 'eab9c4', 'f0cfd4'))[kind]; m = sm(.0, .45, t + .08 * cloud); C = hexl(P[0]) * (1 - m[..., None]) + hexl(P[1]) * m[..., None]; m = sm(.45, 1., t + .08 * cloud); C = C * (1 - m[..., None]) + hexl(P[2]) * m[..., None]
    rim = np.exp(-np.clip(d, 0, 1) / .05); C = C * (1 - .30 * rim[..., None]) + hexl(P[0]) * .30 * rim[..., None]; C *= (1 - .055 * np.clip(v, 0, 1) - .07 * crease + .02 * fine)[..., None]
    if kind == 'bruised': b = sm(1.05, 2.1, .55 * f(N, 40 * k, 60 * k, seed + 5) + 1.7 * rim); C = C * (1 - .7 * b[..., None]) + hexl('9a6a48') * .7 * b[..., None]
    h = .000026 * nd.gaussian_filter(v, 3 * k) - .00009 * nd.gaussian_filter(crease, 5 * k) + .00016 * cloud + .000003 * fine; return C, A * (.96 if kind != 'wet' else .86), h, 17e-3 / N
T = 1024; C4 = np.zeros((2 * T, 2 * T, 3)); A4 = np.zeros((2 * T, 2 * T)); N4 = np.zeros((2 * T, 2 * T, 3)); PET = []
for i, k in enumerate(('fresh', 'pale', 'bruised', 'wet')): C, A, h, px = petal(T, 60 + i, k); PET.append((C, A)); y, x = i // 2 * T, i % 2 * T; C4[y:y + T, x:x + T] = bleed(C, A); A4[y:y + T, x:x + T] = A; N4[y:y + T, x:x + T] = nrm(h, px)
for s, e in ((2 * T, ''), (T, '_2k')): Image.fromarray(np.dstack([srgb(C4), i8(A4)])).resize((s, s), Image.LANCZOS).save(f'{O}/cherry_petals_colour{e}.png'); Image.fromarray(i8(N4 * .5 + .5)).resize((s, s), Image.LANCZOS).save(f'{O}/cherry_petals_normal{e}.png')
# ---- cards with a dozen petals
D = 512; big = Image.new('RGBA', (2 * D, 2 * D)); R = np.random.default_rng(9)
for q in range(4):
    c = np.zeros((D, D, 3)); a = np.zeros((D, D)); sh = np.zeros((D, D))
    for j in range(15):
        k = R.choice(4, p=(.40, .40, .12, .08)); s = int(R.uniform(66, 92)); im = Image.fromarray(np.dstack([srgb(PET[k][0]), i8(PET[k][1])])).resize((s, max(20, int(s * R.uniform(.62, 1.)))), Image.LANCZOS).rotate(R.uniform(0, 360), expand=True, resample=Image.BICUBIC); p = np.asarray(im).astype(float) / 255; e = np.clip(R.normal(D / 2, D * .20, 2), 50, D - 50).astype(int); y, x = e[0] - p.shape[0] // 2, e[1] - p.shape[1] // 2; Y, X = slice(max(y, 0), min(y + p.shape[0], D)), slice(max(x, 0), min(x + p.shape[1], D)); p = p[Y.start - y:Y.stop - y, X.start - x:X.stop - x]; al = p[..., 3]
        blur = nd.gaussian_filter(np.pad(al, 8), 3.5)[8:-8, 8:-8]; c[Y, X] *= (1 - .45 * blur * (1 - al))[..., None]; c[Y, X] = c[Y, X] * (1 - al[..., None]) + p[..., :3] ** 2.2 * R.uniform(.80, 1.) * al[..., None]; a[Y, X] = np.maximum(a[Y, X], al)
    big.paste(Image.fromarray(np.dstack([srgb(bleed(c, a)), i8(a)])), (q % 2 * D, q // 2 * D))
big.save(f'{O}/drift_petals_colour.png')
# ---- the ribbon: 512 across (36 mm), 4096 long (750 mm), its end at the bottom
W, H = 512, 4096; x, y = np.meshgrid((np.arange(W) + .5) / W * 36, (H - np.arange(H) - .5) / H * 750); R = np.random.default_rng(17); a, b, c = f((H, W), 90, 260, 1), f((H, W), 3, 60, 2), f((H, W), 40, 3, 3); C = hexl('b3131a') * (1 + .16 * a + .05 * b + .05 * c)[..., None]; fade = sm(.6, 2.2, f((H, W), 160, 420, 4)); C = C * (1 - .35 * fade[..., None]) + hexl('c9534a') * .35 * fade[..., None]
e = np.minimum(x, 36 - x); gold = np.exp(-((e - 2.4) / .42) ** 4) * (sm(-1.5, -.6, f((H, W), 2, 70, 5) + .4 * f((H, W), 2, 9, 6))); C = C * (1 - gold[..., None]) + hexl('d9a441') * (1 + .25 * np.sin(y * 9.))[..., None] * gold[..., None]; C *= (1 - .30 * np.exp(-(e / .5) ** 2))[..., None]
spot = sm(1.9, 2.3, f((H, W), 26, 26, 7)); C *= (1 - .22 * spot)[..., None]; h = 2.0e-5 * c + 6e-5 * gold + 1.6e-4 * f((H, W), 30, 260, 8) + sum(3.0e-4 * np.exp(-((y - q - 1.2 * np.sin(x / 9 + q)) / 1.1) ** 2) for q in (88, 176, 262, 351, 440, 527, 615, 703)); cut = 16 + 9 * (x / 36 - .5) * 2 + .8 * np.interp(np.arange(W), np.arange(0, W, 4), R.normal(0, 1, W // 4))[None] + 1.2 * np.interp(np.arange(W), np.arange(0, W, 40), R.normal(0, 1, len(range(0, W, 40))))[None]
A = np.clip((y - cut) * 3 + .5, 0, 1); ln = np.where(R.random(W) < .36, R.exponential(5.5, W), 0)[None]; sway = (np.clip(cut - y, 0, 30) * 2.6 * np.interp(np.arange(W), np.arange(0, W, 24), R.normal(0, 1, len(range(0, W, 24))))[None]).astype(int); xi = np.clip(np.arange(W)[None] + sway, 0, W - 1); lx = np.take_along_axis(np.broadcast_to(ln, (H, W)), xi, 1); A = np.maximum(A, (y > cut - lx) * (y < cut + 1) * .9); C = np.where((y < cut + .4)[..., None], hexl('c22a2a') * (1 + .2 * b[..., None]), C); lo = sm(1.5, 2.6, f((H, W), 1.2, 60, 11)) * np.exp(-((y - cut) / 14) ** 2); C *= (1 + .25 * lo)[..., None]
nn = nrm(h, 36e-3 / W); Image.fromarray(np.dstack([srgb(C), i8(A)])).save(f'{O}/ribbon_page_colour.png'); Image.fromarray(i8(nn * .5 + .5)).save(f'{O}/ribbon_page_normal.png'); Image.fromarray(np.dstack([srgb(C), i8(A)])).resize((W // 2, H // 2), Image.LANCZOS).save(f'{O}/ribbon_page_colour_2k.png'); Image.fromarray(i8(nn * .5 + .5)).resize((W // 2, H // 2), Image.LANCZOS).save(f'{O}/ribbon_page_normal_2k.png')
# ---- papers
N = 1024; R = np.random.default_rng(5); im = Image.new('RGB', (N * 2, N * 2), (150, 18, 22)); d = ImageDraw.Draw(im); pts = []
while len(pts) < 95:
    p = R.uniform(0, 2 * N, 2)
    if all((min(abs(p[0] - q[0]), 2 * N - abs(p[0] - q[0]))) ** 2 + (min(abs(p[1] - q[1]), 2 * N - abs(p[1] - q[1]))) ** 2 > 150 ** 2 for q in pts): pts.append(p)
for p in pts:
    r, t0 = R.uniform(38, 62), R.uniform(0, 6.28)
    for ox in (-2 * N, 0, 2 * N):
        for oy in (-2 * N, 0, 2 * N):
            c = p + (ox, oy)
            if not (-90 < c[0] < 2 * N + 90 and -90 < c[1] < 2 * N + 90): continue
            for j in range(5):
                q = [(c[0] + r * rr * np.cos(t0 + j * 1.2566 + da), c[1] + r * rr * np.sin(t0 + j * 1.2566 + da)) for rr, da in ((.12, 0), (.55, -.42), (.92, -.36), (1.0, -.14), (.86, 0), (1.0, .14), (.92, .36), (.55, .42))]; d.polygon(q, fill=(246, 226, 214))
                d.line([tuple(c), (c[0] + r * .55 * np.cos(t0 + j * 1.2566), c[1] + r * .55 * np.sin(t0 + j * 1.2566))], fill=(214, 120, 110), width=4)
            d.ellipse([c[0] - 7, c[1] - 7, c[0] + 7, c[1] + 7], fill=(222, 170, 70))
red = (np.asarray(im.resize((N, N), Image.LANCZOS)).astype(float) / 255) ** 2.2 * (1 + .05 * f(N, 3, 3, 1) + .05 * f(N, 40, 40, 2))[..., None]; fib = Image.new('L', (N, N)); d = ImageDraw.Draw(fib)
for _ in range(900): p = R.uniform(0, N, 2); t0 = R.uniform(0, 6.28); L = R.uniform(30, 170); cv = R.normal(0, .012); q = [p]; [q.append(q[-1] + 6 * np.array([np.cos(t0 + cv * j), np.sin(t0 + cv * j)])) for j in range(int(L / 6))]; d.line([tuple(z) for z in q], fill=int(R.uniform(60, 220)), width=int(R.integers(1, 3)))
fb = nd.gaussian_filter(np.asarray(fib).astype(float) / 255, .7); cream = hexl('eadfc6') * (1 + .06 * f(N, 30, 30, 3) + .03 * f(N, 2, 2, 4))[..., None] * (1 - .28 * fb)[..., None]; Image.fromarray(srgb(np.concatenate([red, cream], 1))).save(f'{O}/paper_page.png'); print('cherry, drift, ribbon, paper pages ok')
s = Image.new('RGB', (2100, 1040), (60, 52, 48)); q = Image.open(f'{O}/cherry_petals_colour_2k.png'); s.paste(q, (0, 0), q); q = Image.open(f'{O}/drift_petals_colour.png').resize((520, 520)); s.paste(q, (1030, 0), q); q = Image.open(f'{O}/ribbon_page_colour_2k.png'); w_ = q.crop((0, 1100, 256, 2048)); s.paste(w_, (1560, 40), w_); s.paste(Image.open(f'{O}/paper_page.png').resize((520, 260)), (1030, 540)); s.save('/tmp/look.jpg', quality=90)
