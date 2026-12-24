"""stone_gain.py <page folder>: lifts the colour of finished stone pages (one time, 12-24 03:25: they were darker than real grey-buff stone; stone_pages.py now draws them lighter by itself)"""
import sys, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; P = sys.argv[1]
for n, g in (('slabs', (1.35, 1.35, 1.35)), ('steps', (1.6, 1.6, 1.6)), ('band', (1.75, 1.75, 1.75))):
    a = (np.asarray(Image.open(f'{P}/terrace_{n}_colour.png').convert('RGB'), np.float32) / 255.) ** 2.2; b = a * np.float32(g)
    if n == 'band': b[int(258 * 2.048):] = a[int(258 * 2.048):] * 1.25; b[int(262 * 2.048):int(284 * 2.048)] = a[int(262 * 2.048):int(284 * 2.048)] * np.float32((1.5, 1.6, 1.7))
    b = np.where(b > .6, .6 + .3 * (1 - np.exp(-(b - .6) / .3)), b); Image.fromarray((np.clip(b, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(f'{P}/terrace_{n}_colour.png'); print(n, b.mean((0, 1)).round(3), flush=True)
