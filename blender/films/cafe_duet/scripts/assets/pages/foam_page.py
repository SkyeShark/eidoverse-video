"""foam_page.py <out>: the broken line of bubbles, pollen and dust that the lake leaves along stone and hull, for the light levels: 4 m along the edge (repeats without a seam) by 0.5 m outwards (bottom of the picture = the edge). lake_foam_2k.png (2048 x 256) and lake_foam_1k.png, colour with alpha. Own drawing"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
W, H = 2048, 256; k = W / 4000.; r = np.random.default_rng(6); X, D = np.meshgrid((np.arange(W) + .5) / k, (H - np.arange(H) - .5) / H * 500.); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def f(l, m=None): m = m or l; a = nd.gaussian_filter(r.standard_normal((H, W)), (m * k, l * k), mode=('reflect', 'wrap')); return (a - a.mean()) / a.std()
def line(l): a = nd.gaussian_filter1d(r.standard_normal(W), l * k, mode='wrap'); return ((a - a.mean()) / a.std())[None, :]
patch = sm(-.40, .80, .70 * line(75) + .60 * line(30)); clump = sm(-.7, 1.1, f(34, 20) * .7 + f(12) * .6); c1 = 12 + 20 * np.clip(line(120), 0, 2.2) + 5 * line(35); one = sm(1., 0., np.abs(D - c1) / (10 + 44 * clump)); c2 = 190 + 34 * line(160) + 10 * line(50); two = sm(1., 0., np.abs(D - c2) / (5 + 30 * clump)) * .55 * sm(.0, 1.0, line(90)); grain = np.clip(.62 + .40 * f(3.2) + .28 * f(7), 0, 1.3); dots = sm(1.5, 2.3, f(2.6)) * .8
a = np.clip(2.1 * (one + two) * patch * (.12 + .88 * clump) * grain + dots * (.25 + .75 * patch) * sm(260, 0, D) * .55, 0, 1) * .92 * sm(500, 430, D); c = np.array([.72, .70, .62]) * (1 + .07 * f(20))[..., None]; P = np.dstack([np.clip(c, 0, 1), a]); im = Image.fromarray((P * 255 + .5).astype(np.uint8), 'RGBA'); im.save(sys.argv[1] + '/lake_foam_2k.png'); im.resize((1024, 128), Image.LANCZOS).save(sys.argv[1] + '/lake_foam_1k.png'); print('foam', P.shape, round(float(a.mean()), 4))
