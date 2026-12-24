"""words_check.py <folder of developed frames> <out.jpg> <second> [second ...]: the words over single pictures, cut out round the lines, one below the other"""
import glob, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from words import Words
src, out = sys.argv[1:3]; W, rows = None, []
for s in map(float, sys.argv[3:]):
    f = int(round(s * 24)) + 1; p = glob.glob(f'{HERE}/{src}/*/f_{f:05d}.*')
    P = np.asarray(Image.open(p[0]).convert('RGB'), np.float32) / 255; W = W or Words(P.shape[1], P.shape[0], tracks=os.path.join(HERE, 'tracks'), test='test' in src); o = W.over(P, (f - 1) / 24); rows.append((np.clip(o, 0, 1) * 255).astype(np.uint8)[690:1040, 400:1520])
Image.fromarray(np.concatenate(rows)).save(out, quality=92)
