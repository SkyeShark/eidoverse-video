"""System Python: the small pages of the light levels, from textures/: textures_game/ (desktop, at most 2K) and textures_vr/ (headset, at most 1K). Colour is averaged as light, every view of a sheet for itself.      shrink.py [game vr]"""
import sys, os, json, glob, numpy as np; from PIL import Image
from rast import srgb, linear
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = os.path.join(ROOT, 'textures'); Image.MAX_IMAGE_PIXELS = None
def area(A, m):
    """square image A (floats) to m x m by area"""
    n = A.shape[0]; e = np.linspace(0, n, m + 1); W = np.zeros((m, n), np.float32)
    for i in range(m): a, b = e[i], e[i + 1]; k = np.arange(int(a), min(n, int(np.ceil(b)))); W[i, k] = np.minimum(k + 1, b) - np.maximum(k, a)
    W /= W.sum(1, keepdims=True); c = A.shape[2]; A = np.ascontiguousarray(A, np.float32); H = (W @ A.reshape(n, n * c)).reshape(m, n, c).transpose(1, 0, 2); return (W @ np.ascontiguousarray(H).reshape(n, m * c)).reshape(m, m, c).transpose(1, 0, 2)
def page(f, out, m, colour, tiles=1):
    im = np.asarray(Image.open(f)).astype(np.float32) / 255; im = im[..., None] if im.ndim == 2 else im; c = im.shape[2]
    if colour: im = np.concatenate([linear(im[..., :3]), im[..., 3:]], -1).astype(np.float32)
    n = im.shape[0]; t = n // tiles; w = m // tiles
    if m >= n: r = im
    elif tiles == 1: r = area(im, m)
    else: r = np.concatenate([np.concatenate([area(im[j * t:(j + 1) * t, i * t:(i + 1) * t], w) for i in range(tiles)], 1) for j in range(tiles)], 0)
    if colour: r = np.concatenate([srgb(np.clip(r[..., :3], 0, 1)), r[..., 3:]], -1)
    q = (np.clip(r, 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(q[..., 0] if c == 1 else q).save(out, compress_level=6); return q.shape[0]
SETS = dict(game=dict(tall=92, small=.5, leaf=(2048, 1024, 512), bark=(1024, 1024, 512)), vr=dict(tall=56, small=.5, leaf=(1024, 512, 256), bark=(512, 512, 256)))
def one(k):
    S = SETS[k]; D = os.path.join(ROOT, 'textures_' + k); os.makedirs(D, exist_ok=True); tot = 0; line = []
    for f in sorted(glob.glob(os.path.join(T, '*.png'))):
        n = os.path.basename(f)[:-4]; what, ch = n.rsplit('_', 1); o = os.path.join(D, n + '.png')
        if what.startswith('imp_'):
            J = json.load(open(os.path.join(ROOT, 'data', what + '.json'))); w = (S['tall'] if J['kind'] not in ('shrub', 'grass') else int(J['px'] * S['small'])); w = 64 if J['N'] == 16 and k == 'vr' else 104 if J['N'] == 16 else w; w = w if ch == 'a' else w // 2; m = page(f, o, J['N'] * w, ch == 'a', J['N'])
        else: m = page(f, o, S['bark' if what.startswith('bark') else 'leaf']['anm'.index(ch)], ch == 'a')
        tot += m * m * 4 * 4 / 3 / 1e6; line.append('%s %d' % (n, m))
    print('PAGES', k, 'textures_%s/' % k, '%.0f MB in memory uncompressed, %.0f packed (BC7 / ASTC 4x4), %.0f MB on disk' % (tot, tot / 4, sum(os.path.getsize(q) for q in glob.glob(os.path.join(D, '*.png'))) / 1e6), ' '.join(line), flush=True)
if __name__ == '__main__':
    for k in sys.argv[1:] or SETS: one(k)
