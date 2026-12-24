"""textures.py <baked folder> <out folder>: the plates of bake_materials.py become pictures an engine reads: <name>_color.png (sRGB, cover in alpha), _normal.png (y up), _orm.png (occlusion 1, roughness, metal), _emit.png.
A surface that hardly varies needs no picture: it becomes a plain factor. Solid surfaces are made to repeat without a seam. Writes <out>/materials.json for pack.py."""
import json, os, sys, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); B = json.load(open(os.path.join(SRC, 'materials.json')))
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
q8 = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype('u1')
def seam(a):
    """how much worse the step over the border is than an ordinary step inside"""
    g = a.mean(-1); i = np.abs(np.diff(g, axis=1)).mean() + np.abs(np.diff(g, axis=0)).mean() + 1e-6; return (np.abs(g[:, 0] - g[:, -1]).mean() + np.abs(g[0] - g[-1]).mean()) / i
def repeat(a, w=.10):
    """cross-fades a band at the borders with the same surface moved by half its size"""
    h, k = a.shape[:2]; b = np.roll(a, (h // 2, k // 2), (0, 1)); f = lambda n: np.clip(np.minimum(np.arange(n) + .5, n - np.arange(n) - .5) / (w * n), 0, 1); s = lambda t: t * t * (3 - 2 * t); m = np.minimum(s(f(h))[:, None], s(f(k))[None])[..., None]; return a * m + b * (1 - m)
def one(name):
    j = B[name]; z = np.load(os.path.join(SRC, name + '.npz')); R = {k: z[k].astype('f4') for k in z.files}; C = j['const']; r = dict(kind=j['kind'], metres=j['metres'], through=j['through'], px=j['px'], maps={}); note = ''
    if j['kind'] == 'solid':
        s = max((seam(v) for k, v in R.items() if k in ('color', 'normal')), default=0)
        if s > 1.6: R = {k: repeat(v) for k, v in R.items()}; note += f' seam {s:.1f} closed'
    save = lambda k, a, mode: (Image.fromarray(a[::-1], mode).save(os.path.join(OUT, f'{name}_{k}.png'), compress_level=3), r['maps'].__setitem__(k, f'{name}_{k}.png'))
    c = R.get('color'); al = R.get('alpha'); al = None if al is not None and al.min() > .995 else al; r['alpha'] = al is not None or C.get('alpha', 1.) < 1
    if c is not None:
        m = c.reshape(-1, 3).mean(0); v = srgb(c).reshape(-1, 3).std(0).max(); r['mean'] = m.tolist()
        if v < .012 and al is None: r['color'] = m.tolist(); note += f' colour plain ({v:.3f})'
        else: r['color'] = [1., 1., 1.]; k = q8(srgb(c)); save('color', k if al is None else np.concatenate([k, q8(al)], -1), 'RGB' if al is None else 'RGBA')
    else: r['color'] = C.get('color', [1., 1., 1.]); r['mean'] = r['color']
    ro, me = R.get('rough'), R.get('metal'); r['rough'], r['metal'] = C.get('rough', 1.), C.get('metal', 0.)
    if ro is not None and ro.std() < .015: r['rough'] = float(ro.mean()); ro = None
    if me is not None and me.std() < .01: r['metal'] = float(me.mean()); me = None
    if ro is not None or me is not None:
        n = (ro if ro is not None else me).shape[:2]; o = np.stack([np.ones(n, 'f4'), ro[..., 0] if ro is not None else np.full(n, r['rough'], 'f4'), me[..., 0] if me is not None else np.full(n, r['metal'], 'f4')], -1); save('orm', q8(o), 'RGB'); r['rough'] = r['metal'] = 1.
    if 'normal' in R:
        n = R['normal'] * 2 - 1; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6); tilt = float(np.sqrt((n[..., :2] ** 2).sum(-1).mean()))
        if tilt > .012: save('normal', q8(n * .5 + .5), 'RGB')
        note += f' relief {tilt:.3f}'
    r['coat'] = C.get('coat', 0.); e = R.get('emit'); p = R.get('power')
    if e is not None or C.get('power', 0.) > 0 and max(C.get('emit', [0])) > 0:
        e = e if e is not None else np.ones((8, 8, 3), 'f4') * np.array(C['emit'], 'f4'); e = e * (p if p is not None else C.get('power', 1.)); k = float(np.percentile(e.max(-1), 99.8))
        if k > .004: save('emit', q8(srgb(np.clip(e / k, 0, 1))), 'RGB'); r['power'] = k; note += f' light {k:.2f}'
    return name, r, note
if __name__ == '__main__':
    with ProcessPoolExecutor(24) as ex: q = list(ex.map(one, sorted(B)))
    json.dump({n: r for n, r, _ in q}, open(os.path.join(OUT, 'materials.json'), 'w'), indent=1); [print(f'{n}: {r["kind"]} {list(r["maps"])} mean {[round(c, 3) for c in r["mean"]]} rough {r["rough"]:.2f} metal {r["metal"]:.2f}{t}') for n, r, t in q]
    T = [(n, r) for n, r, _ in q if r['maps']]; W = 200; s = Image.new('RGB', (W * 4 * 2 + 20, (W // 2 + 4) * ((len(T) + 1) // 2)))
    for i, (n, r) in enumerate(T):
        for k, m in enumerate(('color', 'normal', 'orm', 'emit')):
            if m in r['maps']: s.paste(Image.open(os.path.join(OUT, r['maps'][m])).convert('RGB').resize((W - 4, W // 2)), (i % 2 * (4 * W + 20) + k * W, i // 2 * (W // 2 + 4)))
    s.save(os.path.join(OUT, '_sheet.jpg'), quality=90)
