"""System Python: the smaller pages of the light levels. sampan 2k and 1k (already graded as the film level grades it), bark and sprigs 1k (they are 2k as made), and one little page of four fallen petals.      small.py"""
import json, os, numpy as np
from PIL import Image
from rast import linear, srgb, fill
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); TEX, DATA, PG = os.path.join(ROOT, 'textures'), os.path.join(ROOT, 'data'), os.path.normpath(os.path.join(ROOT, '..', '..', 'assets', 'pages', 'out')); f8 = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)
def halve(a, k):
    """mean of k x k; what is cut out weighs nothing in the colour"""
    h, w = a.shape[0] // k, a.shape[1] // k; q = a[:h * k, :w * k].reshape(h, k, w, k, -1)
    if a.shape[2] == 4: g = q[..., 3:]; c = (q[..., :3] * (g + 1e-3)).sum((1, 3)) / (g + 1e-3).sum((1, 3)); return np.concatenate([c, g.mean((1, 3))], -1)
    return q.mean((1, 3))
def small(folder, name, new, kind, width):
    a = np.asarray(Image.open(os.path.join(folder, name + '.png')), np.float32) / 255; a = a[..., None] if a.ndim == 2 else a; k = a.shape[1] // width
    if k > 1:
        if kind == 'colour': a = np.concatenate([linear(a[..., :3]), a[..., 3:]], -1)
        a = halve(a, k)
        if kind == 'normal': n = a[..., :3] * 2 - 1; a = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6) * .5 + .5
        if kind == 'colour': a = np.concatenate([srgb(a[..., :3]), a[..., 3:]], -1)
    Image.fromarray(f8(a)).save(os.path.join(folder, new + '.png'), optimize=True); print(new, a.shape, os.path.getsize(os.path.join(folder, new + '.png')) // 1024, 'KB', flush=True)
def boat():
    L = {k: np.asarray(Image.open(os.path.join(PG, f'sampan_{k}.png')).convert('RGB'), np.float32) / 255 for k in ('colour', 'normal', 'orm')}; c = linear(L['colour']); c = halve(c, 2); o = halve(L['orm'], 2); n = halve(L['normal'], 2) * 2 - 1; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6); H, W = c.shape[:2]
    m = c.max(-1, keepdims=True); c = np.clip((m - (m - c) * .82) * 1.8, 0, 1);
    for nm, k in (('2k', 1), ('1k', 2)):
        C, O, N = (halve(q, k) if k > 1 else q for q in (c, o, n)); N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-6); [Image.fromarray(f8(q)).save(os.path.join(PG, f'sampan_{nm}_{t}.png'), optimize=True) for t, q in (('colour', srgb(C)), ('orm', O), ('normal', N * .5 + .5))]; print('sampan', nm, C.shape, flush=True)
boat()
for p in ('sprig', 'bark_cherry'):
    for k, kind, w in (('a', 'colour', 1024), ('n', 'normal', 1024), ('m', 'data', 512)): small(TEX, f'{p}_{k}', f'{p}_1k_{k}', kind, w)
J = json.load(open(os.path.join(DATA, 'bloom.json'))); B = np.asarray(Image.open(os.path.join(TEX, 'bloom_a.png')), np.float32)[::-1] / 255; Z = 256; S = np.zeros((Z, Z, 4), np.float32); O = dict(page='fallen', size=Z, parts={})
for i in range(4):
    c = J['parts'][f'petal{i}']['face']; x, y, w, h = c['at']; t = f8(np.concatenate([srgb(np.clip(linear(B[y:y + h, x:x + w, :3]), 0, 1)), B[y:y + h, x:x + w, 3:]], -1)); q = 124 / max(w, h); tw, th = int(w * q), int(h * q); t = np.asarray(Image.fromarray(t).resize((tw, th), Image.BOX), np.float32) / 255; X, Y = 2 + 128 * (i % 2), 2 + 128 * (i // 2); S[Y:Y + th, X:X + tw] = t; O['parts'][f'petal{i}'] = dict(face=dict(at=[X, Y, tw, th], win=c['win']))
G = fill(linear(S[..., :3]).astype(np.float32), S[..., 3]); Image.fromarray(f8(np.concatenate([srgb(G), S[..., 3:]], -1))[::-1]).save(os.path.join(TEX, 'fallen_a.png'), optimize=True); json.dump(O, open(os.path.join(DATA, 'fallen.json'), 'w')); print('fallen', flush=True)
