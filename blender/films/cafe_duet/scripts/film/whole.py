"""blender -b -P whole.py -- [seconds]: reads every raw frame to its end; one that cannot be read, or has empty rows, is deleted, so that the next run renders it again"""
import glob, os, sys
import numpy as np, OpenImageIO as oiio
from concurrent.futures import ThreadPoolExecutor as T
H = os.path.dirname(os.path.abspath(__file__))
def one(p):
    i = oiio.ImageInput.open(p)
    if not i: return p, 'cannot open ' + oiio.geterror()
    a = i.read_image(oiio.HALF); e = i.geterror(); i.close()
    if a is None or e: return p, 'cannot be read: ' + str(e)[:80]
    a = np.asarray(a, np.float32); r = np.abs(a).sum((1, 2)); return (p, f'{int((r == 0).sum())} empty rows') if (r == 0).sum() > 0 or not np.isfinite(a).all() else (p, None)
P = sorted(glob.glob(os.path.join(H, 'frames', '*', '*.exr')))
with T(24) as t: bad = [(p, w) for p, w in t.map(one, P) if w]
for p, w in bad: print('BAD', os.path.relpath(p, H), w); os.remove(p)
print('WHOLE', len(P) - len(bad), 'of', len(P))
