"""paint.py: the wear of the enamelled shades, painted by numbers (numpy, scipy), on a disc where radius 1 is always the lobed edge and .55 the glass ring, so one picture fits every form of shade.
  python paint.py       -> tex/wear_a.png (the hero, 4096), tex/wear_b.png (the many, 2048): red = bare iron, green = the black ground coat under the enamel, blue = stain (rust that has run, old cracks, grime)
                            tex/skin_a.png, tex/skin_b.png: red, green = slopes (chips have a step, enamel is never flat), blue = roughness"""
import os, sys
import numpy as np
from scipy import ndimage as nd
D = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(D, 'tex'); MM = 1 / 134.0                                   # one millimetre in radii of the shade
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(r, N, cell, octaves=4, gain=.5):
    """soft noise, 0 .. 1; cell = size of its largest spots in pixels"""
    out = np.zeros((N, N), np.float32); a = 1.0; tot = 0
    for o in range(octaves):
        c = max(2, cell / 2 ** o); n = int(np.ceil(N / c)) + 3; g = r.random((n, n), np.float32); z = nd.zoom(g, (N / (n - 3)), order=3 if c > 6 else 1, mode='nearest', grid_mode=False); out += a * z[:N, :N] if z.shape[0] >= N else 0; tot += a; a *= gain
        if c <= 3: break
    out /= tot; lo, hi = np.percentile(out[::7, ::7], (1, 99)); return np.clip((out - lo) / (hi - lo), 0, 1)
class Disc:
    def __init__(s, N, seed): s.N = N; s.r = np.random.default_rng(seed); s.px = 2 / .98 / N; v = ((np.arange(N) + .5) / N * 2 - 1) / .98; s.X, s.Y = np.meshgrid(v.astype(np.float32), -v.astype(np.float32)); s.R = np.hypot(s.X, s.Y); s.A = np.arctan2(s.Y, s.X); s.d = np.full((N, N), 9.0, np.float32)
    def win(s, x, y, w): i, j = ((x * .98 + 1) / 2 * s.N, (1 - y * .98) / 2 * s.N); k = w * .98 / 2 * s.N; return slice(max(0, int(j - k)), min(s.N, int(j + k) + 1)), slice(max(0, int(i - k)), min(s.N, int(i + k) + 1))
    def chip(s, x, y, size, flat=1.0, turn=0.0, teeth=5):
        """one flake that has sprung off: an uneven round bite with a few straight breaks; keeps the signed distance (radii)"""
        q = s.win(x, y, size * 2.6 + .16); u, v = s.X[q] - x, s.Y[q] - y; c, k = np.cos(turn), np.sin(turn); u, v = c * u + k * v, (-k * u + c * v) / flat; a = np.arctan2(v, u); R = np.ones_like(a)
        for n in range(2, 12): R += s.r.normal(0, .20 / n ** .75) * np.cos(n * a + s.r.uniform(0, 6.3))
        for _ in range(teeth): b = s.r.uniform(0, 6.3); R = np.minimum(R, s.r.uniform(.72, 1.05) / np.maximum(.25, np.cos(a - b)))                # shell-like breaks: straight edges between the curves
        s.d[q] = np.minimum(s.d[q], np.hypot(u, v) - size * np.clip(R, .3, 1.7))
def crack(s, L, x, y, a, length, w):
    """a hairline in the glass, dark with old dirt, wandering"""
    n = int(length / s.px / 1.5); P = []
    for i in range(n): P.append((x, y)); a += s.r.normal(0, .045); x += np.cos(a) * s.px * 1.5; y += np.sin(a) * s.px * 1.5
    P = np.array(P); i = ((P[:, 0] * .98 + 1) / 2 * s.N).astype(int); j = ((1 - P[:, 1] * .98) / 2 * s.N).astype(int); ok = (i > 0) & (j > 0) & (i < s.N - 1) & (j < s.N - 1); L[j[ok], i[ok]] = np.maximum(L[j[ok], i[ok]], w * np.linspace(1, .25, n)[ok]); return P
def paint(name, N, seed, hero):
    s = Disc(N, seed); r = s.r; k = N / 4096; line = np.zeros((N, N), np.float32); t = lambda a: (np.cos(np.radians(a)), np.sin(np.radians(a)))
    big, mid, fine = noise(r, N, 620 * k, 4), noise(r, N, 90 * k, 4, .6), noise(r, N, 22 * k, 3, .6)
    if hero:                                               # the one lobe that hit something once
        x, y = t(48); s.chip(x * .992, y * .992, 8.2 * MM, .62, np.radians(48 + 90), 6); s.chip(*(np.array(t(41.5)) * .996), 4.0 * MM, .6, np.radians(130), 5); s.chip(*(np.array(t(53.5)) * .975), 2.4 * MM, .8, 1.0, 4)
        for a in np.radians((20, 65, 118, 160, 205, 240, 262)): crack(s, line, x * .95, y * .95, np.radians(48) + np.pi + (a - np.pi * .78) * .55, r.uniform(7, 19) * MM, .85)
    for _ in range(26 if hero else 34):                    # small bites along the edge: many tiny, few large, in groups
        a = r.choice([112, 196, 205, 283, 318, 12]) + r.normal(0, 9) if r.random() < .55 else r.uniform(0, 360); z = np.clip(r.lognormal(.25, .62), .5, 5.5) * MM; x, y = t(a); q = 1.004 - r.exponential(.25) * z; s.chip(x * q, y * q, z, r.uniform(.45, .85), np.radians(a + 90), 3)
    for _ in range(7 if hero else 9):                      # lonely spots on the face of it, often with a small one beside
        a, q, z = r.uniform(0, 360), r.uniform(.64, .95), np.clip(r.lognormal(.10, .5), .5, 3.2) * MM; x, y = t(a); s.chip(x * q, y * q, z, r.uniform(.6, 1), r.uniform(0, 6), 4)
        if r.random() < .5: s.chip(x * q + r.normal(0, 4) * MM, y * q + r.normal(0, 4) * MM, z * .4, .8, 0, 3)
        for _ in range(r.integers(0, 4)): crack(s, line, x * q, y * q, r.uniform(0, 6.3), r.uniform(3, 9) * MM, .5)
    pins = np.zeros((N, N), np.float32); i, j = r.integers(0, N, (2, 420 if hero else 160)); pins[i, j] = 1; pins = np.clip(nd.gaussian_filter(pins, 2.4 * k) * 60 * k * k, 0, 1) * (mid > .5)
    edge = (1 - s.R) / MM; rub = smooth(big * .60 + mid * .40, .56, .80); worn = edge + 2.2 - 4.2 * rub - .9 * smooth(fine, .5, .95) * rub             # mm: along the bead the enamel is thin and rubbed through in places
    d = s.d / MM + (fine - .5) * .55 + (mid - .5) * .30; d = np.minimum(d, np.maximum(worn, .0 - 9)); step = .62                                                         # mm from the broken edge; the step down through the enamel is about half a millimetre wide
    iron = smooth(-d, step * .85, step * 1.35); ground = smooth(-d, -.03, .10) * (1 - iron); iron = np.maximum(iron, pins * .8)
    halo = np.exp(-np.maximum(d, 0) / 1.5) * smooth(mid * .6 + fine * .4, .25, .70) * .50 + np.exp(-np.maximum(d, 0) / 5.0) * smooth(big, .35, .9) * .20; hole = (d < -step).astype(np.float32); run = hole.copy()                    # rust that has run down with the damp: the hole's shadow pulled downwards
    L = int(210 * k); kern = np.exp(-np.arange(L) / (L * .30)).astype(np.float32); kern /= kern.sum(); run = nd.convolve1d(nd.gaussian_filter1d(hole, 3 * k, axis=1), np.concatenate([np.zeros(L - 1, np.float32), kern]), axis=0, mode='constant'); run = np.clip(run * 2.2, 0, 1) * smooth(noise(r, N, 46 * k, 2), .2, .7) * .55
    lines = nd.gaussian_filter(line, .75 * k) * 1.9; a6 = np.abs(np.cos(6 * (s.A - np.pi / 12))); crease = np.exp(-(a6 * s.R / 6 / MM) / 1.6) * smooth(s.R, .60, .92); ring = np.exp(-(s.R - .55) / MM / 3.2); grime = (crease * .55 + ring * .75) * (.35 + .65 * mid) + smooth(noise(r, N, 300 * k, 5, .62), .62, .95) * .10
    stain = np.clip(halo + run + lines * .55 + grime * .62, 0, 1) * (1 - iron)
    h = -.30 * smooth(-d, -.02, step * 1.05) * 1.0 + iron * (fine - .5) * .09 - lines * .02 + (noise(r, N, 70 * k, 2) - .5) * .010 + (noise(r, N, 260 * k, 2) - .5) * .05                              # millimetres
    h = nd.gaussian_filter(h, .8 * k); gy, gx = np.gradient(h, s.px / MM); nx, ny = -gx, gy
    scr = np.zeros((N, N), np.float32)
    for _ in range(260 if hero else 90): a = r.uniform(0, 6.3); q = r.uniform(.56, .99); x, y = t(np.degrees(a)); crack(s, scr, x * q, y * q, a + np.pi / 2 + r.normal(0, .7), r.uniform(3, 26) * MM, r.uniform(.2, 1))
    try:
        from PIL import Image
        f = np.asarray(Image.open(os.path.join(D, 'cache', 'Fingerprints004', 'Fingerprints004_2K-JPG_Opacity.jpg')).convert('L').resize((N, N)), np.float32) / 255; f = np.clip((f - np.median(f)) * 1.6, -.2, .5)
    except Exception as e: print('NOTE no fingerprints', e); f = 0
    rough = .105 + .10 * smooth(noise(r, N, 240 * k, 5, .6), .45, .95) + np.abs(f) * .22 * smooth(s.R, .72, .95) + nd.gaussian_filter(scr, .7 * k) * .35 + .60 * iron + .14 * ground + .22 * stain; img = lambda *c: (np.clip(np.stack(c, -1), 0, 1) * 255 + r.random((N, N, 1)) * .999).astype(np.uint8)
    from PIL import Image
    os.makedirs(T, exist_ok=True); Image.fromarray(img(iron, ground, stain)).save(f'{T}/wear_{name}.png'); Image.fromarray(img(nx / 1.6 + .5, ny / 1.6 + .5, rough)).save(f'{T}/skin_{name}.png')
    c = np.array((.83, .77, .635)); c = c * (1 - stain[..., None] * .9) + np.array((.30, .15, .055)) * stain[..., None] * .9; c = c * (1 - ground[..., None]) + np.array((.03, .032, .04)) * ground[..., None]; c = c * (1 - iron[..., None]) + (np.array((.10, .05, .025)) * (.6 + fine[..., None])) * iron[..., None]; sh = np.clip(1 + (nx * -.6 + ny * .6), .3, 1.7)[..., None]; pre = np.where(((s.R > .55) & (s.R < 1.012))[..., None], c * sh, .02); Image.fromarray((np.clip(pre, 0, 1) ** .4545 * 255).astype(np.uint8)).resize((2048, 2048)).save(f'{D}/looks/p_{name}.jpg', quality=92); print('LOOK paint', name, N, 'iron share', round(float(iron[(s.R > .55) & (s.R < 1)].mean()), 4), flush=True)
if __name__ == '__main__': os.makedirs(os.path.join(D, 'looks'), exist_ok=True); [paint(n, N, sd, h) for n, N, sd, h in (('a', 4096, 11, True), ('b', 2048, 5, False)) if len(sys.argv) < 2 or n in sys.argv[1:]]
