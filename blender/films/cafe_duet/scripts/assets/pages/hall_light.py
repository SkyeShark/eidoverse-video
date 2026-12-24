"""hall_light.py: the pages of the hall for the light levels, made from the full ones: <page>_2k_* (desktop, longest side 2048) and <page>_1k_* (headsets, 1024). Sides are multiples of four, normals are made unit length again.
The floor is square on purpose: 2048 x 2048 for 2400 x 1200 mm. Grain is fine ACROSS a board and long ALONG it, so it gets twice the texels across."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
Image.MAX_IMAGE_PIXELS = None; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('PAGES_OUT') or os.path.join(HERE, 'out')
PAGES = 'hbeams hcol_a hcol_b hcol_c hred hredout hgreen hraw hfloor hgate vine hdrum hcarve'.split()
def one(job):
    page, k, side = job; f = f'{OUT}/{page}_{k}.png'
    if not os.path.exists(f): return
    im = Image.open(f); w, h = im.size; q = side / max(w, h); s = (side, side) if page == 'hfloor' else tuple(max(4, round(v * q / 4) * 4) for v in (w, h))
    if k == 'normal': im = im.convert('RGB'); a = np.stack([np.asarray(Image.fromarray(c).resize(s, Image.BOX if q < .5 else Image.LANCZOS)) for c in np.moveaxis(np.asarray(im, np.float32) / 127.5 - 1, -1, 0)], -1); a /= np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-6); im = Image.fromarray((np.clip(a * .5 + .5, 0, 1) * 255 + .5).astype(np.uint8))
    else: im = im.resize(s, Image.LANCZOS)
    im.save(f'{OUT}/{page}_{"2k" if side == 2048 else "1k"}_{k}.png', compress_level=9); return f'{page}_{k} {side}: {s[0]} x {s[1]}'
if __name__ == '__main__':
    with ThreadPoolExecutor(12) as ex: r = [q for q in ex.map(one, [(p, k, s) for p in PAGES for k in ('colour', 'normal', 'orm') for s in (2048, 1024)]) if q]
    from scipy import ndimage as nd; m = np.asarray(Image.open(f'{OUT}/hfloor_map.png').convert('RGB'))
    for s, t, wide in ((2048, '2k', 1), (1024, '1k', 3)):      # the thin lines of the golden figure are widened to a texel, else they break into dashes
        a = m.copy(); a[..., 1] = nd.maximum_filter(a[..., 1], wide) if wide > 1 else a[..., 1]; Image.fromarray(a).resize((s, s), Image.LANCZOS).save(f'{OUT}/hfloor_map_{t}.png', compress_level=9)
    # the plain dressed stone of the plinths: the scan once over 750 mm, as the film's material shows it
    from hallkit import photo, enc, srgb
    c, h, ro = photo('worn_rock_natural_01', 'diff')[0], photo('worn_rock_natural_01', 'disp')[0], photo('worn_rock_natural_01', 'rough')[0]; g = c @ np.array([.2126, .7152, .0722], np.float32); c = (g[..., None] * .7 + c * .3) * np.array([.83, .80, .76]) * .92; q = lambda z, s: np.asarray(Image.fromarray(z.astype(np.float32)).resize((s, s), Image.BOX))
    for s, t in ((1024, '2k'), (512, '1k')):
        z = q(h, s) * .9; gx, gy = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / 2 * s / 750, (np.roll(z, -1, 0) - np.roll(z, 1, 0)) / 2 * s / 750; n = np.stack([-gx, gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); r_ = q(ro, s); enc(srgb(np.stack([q(c[..., k], s) for k in range(3)], -1))).save(f'{OUT}/hstone_{t}_colour.png', compress_level=9); enc(n * .5 + .5).save(f'{OUT}/hstone_{t}_normal.png', compress_level=9); enc(np.stack([np.ones_like(r_), r_, np.zeros_like(r_)], -1)).save(f'{OUT}/hstone_{t}_orm.png', compress_level=9)
    print(len(r), 'pages;', *[q for q in r if 'colour' in q], sep='\n  ')
