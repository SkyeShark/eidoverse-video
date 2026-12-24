"""small.py <out> <size> <suffix> <page ...>: lighter copies of finished pages for real time (suffix _2k, _1k): colour averaged in linear light, normals averaged as slopes and made straight again, the rest averaged"""
import os, sys
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None; O, S, X = sys.argv[1], int(sys.argv[2]), sys.argv[3]
def shrink(a, k): h, w = a.shape[0] // k * k, a.shape[1] // k * k; return a[:h, :w].reshape(h // k, k, w // k, k, -1).mean((1, 3))
for p in sys.argv[4:]:
    for m in ('colour', 'normal', 'orm', 'light'):
        if not os.path.exists(f'{O}/{p}_{m}.png'): continue
        a = np.asarray(Image.open(f'{O}/{p}_{m}.png').convert('RGB'), 'f4') / 255.; k = max(1, max(a.shape) // S)
        if m in ('colour', 'light'): b = shrink(a ** 2.2, k) ** (1 / 2.2)
        elif m == 'normal': n = shrink(a * 2 - 1, k); b = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6) * .5 + .5
        else: b = shrink(a, k)
        Image.fromarray((np.clip(b, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/{p}{X}_{m}.png', optimize=True)
    print(p + X, b.shape, flush=True)
