"""book.py <pictures dir> <out dir> [t0=18] : steam for real time: one page a cup, 8 x 8 pictures of 128 x 288, 12 a second, read left to right, top to bottom; the last ones melt into the first, so it runs for ever (5.3 s)"""
import sys
import numpy as np
from PIL import Image
D, O = sys.argv[1:3]; t0 = float(dict(a.split('=') for a in sys.argv[3:]).get('t0', 18)); f = lambda w, i: (np.asarray(Image.open(f'{D}/{w}_{int(t0 * 24) + 1 + 2 * i:04d}.jpg').convert('L').resize((128, 288), Image.LANCZOS), 'f4') / 255.) ** 2
for w in ('rose', 'jade'):
    P = np.zeros((8 * 288, 8 * 128), 'f4')
    for i in range(64): a = f(w, i); k = i / 18.; a = a if i >= 18 else a * k + f(w, i + 64) * (1 - k); x = (np.arange(128) + .5) / 128; y = 1 - (np.arange(288) + .5) / 288; s = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1)); a = a * (s(x / .09) * s((1 - x) / .09))[None] * (s((1 - y) / .22) * s(y / .02))[:, None]; P[i // 8 * 288:i // 8 * 288 + 288, i % 8 * 128:i % 8 * 128 + 128] = a
    Image.fromarray((np.sqrt(np.clip(P, 0, 1)) * 255 + .5).astype(np.uint8)).save(f'{O}/steam_book_{w}.png', optimize=True); print(w, P.shape)
