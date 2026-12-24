"""System Python: the CC0 bark scans (Poly Haven) graded to the species: textures/bark_<kind>_a.png (albedo), _n.png (normal, y up), _m.png (half size: R occlusion, G roughness, B height).      bark.py [kind ...]"""
import sys, os, numpy as np
from PIL import Image
from rast import srgb, linear
Image.MAX_IMAGE_PIXELS = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PH = os.path.join(ROOT, 'photos'); TEX = os.path.join(ROOT, 'textures')
# scan, mean albedo wanted (linear), how much of the scan's own colour stays, contrast, the scan's size in metres
KINDS = dict(pine=('pine_bark', (.128, .104, .083), .42, 1.25, 2048), cherry=('sakura_bark', (.120, .098, .088), .70, 1.0, 2048), willow=('bark_willow_02', (.150, .128, .100), .70, .95, 2048), broad=('japanese_camphor_bark', (.118, .098, .078), .55, 1.25, 1024))
def go(k):
    n, want, keep, con, size = KINDS[k]; im = lambda m, L=False: np.array(Image.open(os.path.join(PH, '%s_%s.jpg' % (n, m))).convert('L' if L else 'RGB').resize((size, size), Image.LANCZOS)).astype(np.float32) / 255
    c = linear(im('diff')); l = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True); m = l.mean(); hue = c / np.maximum(l, 1e-4); hue = hue / hue.mean((0, 1)); w = np.array(want); lw = (w * [.2126, .7152, .0722]).sum(); out = lw * (l / m) ** con * (w / lw) * (1 + keep * (np.clip(hue, .4, 2.2) - 1)); out *= lw / (out * [.2126, .7152, .0722]).sum(-1).mean(); q = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(q(srgb(out))).save(os.path.join(TEX, 'bark_%s_a.png' % k)); Image.fromarray(q(im('nor'))).save(os.path.join(TEX, 'bark_%s_n.png' % k)); h = size // 2; M = np.dstack([im('ao', 1), im('rough', 1), im('disp', 1)]).reshape(h, 2, h, 2, 3).mean((1, 3)); Image.fromarray(q(M)).save(os.path.join(TEX, 'bark_%s_m.png' % k)); print('bark', k, size, 'mean', out.mean((0, 1)).round(3), 'rough', M[..., 1].mean().round(2), flush=True)
if __name__ == '__main__': [go(k) for k in (sys.argv[1:] or KINDS)]
