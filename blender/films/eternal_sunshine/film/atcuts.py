"""the pictures round every cut inside a scene: python film/atcuts.py <folder> <out.jpg> [scene ...]: finds the cuts by what changes from one picture to the next, puts two pictures before and two after side by side"""
import os, sys
import numpy as np
from multiprocessing import Pool
from PIL import Image, ImageDraw
SRC, OUT, W = sys.argv[1], sys.argv[2], sys.argv[3:] or sorted(os.listdir(sys.argv[1]))
def small(p): im = Image.open(p).convert('RGB'); im.draft('RGB', (240, 135)); return np.asarray(im.resize((64, 36), Image.BILINEAR), np.float32) / 255
if __name__ == '__main__':
    rows = []
    for s in W:
        d = os.path.join(SRC, s); F = sorted(f for f in os.listdir(d) if f.endswith('.jpg'))
        if len(F) < 6: continue
        with Pool(16) as P: T = P.map(small, [os.path.join(d, f) for f in F], 8)
        D = np.array([np.abs(a - b).mean() for a, b in zip(T, T[1:])]); med = np.array([np.median(D[max(0, i - 12):i + 13]) for i in range(len(D))]); cut = [i + 1 for i in range(len(D)) if D[i] > max(.035, 6 * med[i] + .01)]; keep = []
        for c in cut:
            if not keep or c - keep[-1] > 3: keep.append(c)
        for c in keep: rows.append((s, F[c][:5], [os.path.join(d, F[k]) for k in range(max(0, c - 2), min(len(F), c + 3))]))
    w, h = 384, 216; S = Image.new('RGB', (5 * (w + 4), max(1, len(rows)) * (h + 4))); dr = ImageDraw.Draw(S)
    for y, (s, f, L) in enumerate(rows):
        for x, p in enumerate(L): S.paste(Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS), (x * (w + 4), y * (h + 4)))
        dr.text((6, y * (h + 4) + 4), f'{s} {f}', fill=(255, 230, 80))
    S.save(OUT, quality=88); print(len(rows), 'cuts', [(s, f) for s, f, _ in rows])
