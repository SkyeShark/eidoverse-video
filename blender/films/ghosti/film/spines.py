"""spines.py calls | paint : the backs of the books my finger goes along, with words on them. Every spine is painted again exactly as the workshop's painter did it (same seeds, same wear, same tools), only the lettering, which was
an alphabet nobody reads, is set in real type; then it is laid over a copy of the workshop's pictures -> art/spines/books_<atlas>_{diff,orm,normal}.jpg (the workshop's own stay as they are)"""
import os, sys, json
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); WS = os.path.join(G, 'assets', 'workshop'); sys.path.insert(0, os.path.join(WS, 'scripts'))
import tex_books as T
FT = lambda n, s: ImageFont.truetype(os.path.join(G, 'assets', 'fonts', n + '.ttf'), s)
_words, _script, _paint = T.words, T.script, T.paint; NOW = dict(q=None, k=0, s=0, log=None)
# what stands on them, line by line in the order the painter asks for lines; a set of volumes has one title
TITLES = {}
if os.path.exists(os.path.join(HERE, 'spines.json')): TITLES = {int(k): v for k, v in json.load(open(os.path.join(HERE, 'spines.json'), encoding='utf-8')).items()}
def setline(t, H=96, face='oldstd_bold', track=.055):
    """capitals as high as the picture is high, a little spaced"""
    f = FT(face, 400); b = f.getbbox('H', anchor='ls'); f = FT(face, int(round(400 * (H - 4) / -b[1]))); w = sum(f.getlength(c) for c in t) + track * H * len(t); im = Image.new('L', (int(w) + 8, H), 0); d = ImageDraw.Draw(im); x = 4.0
    for c in t: d.text((x, H - 2), c, 255, f, anchor='ls'); x += f.getlength(c) + track * H
    a = np.asarray(im).copy(); c = np.where(a.max(0) > 40)[0]; return a[:, max(0, c[0] - 1):c[-1] + 2]
def words(g, n, H=96):
    old = _words(g, n, H); q, k = NOW['q'], NOW['k']; NOW['k'] += 1                                              # (asked first, so that every die the painter throws afterwards falls as it fell before)
    if NOW['log'] is not None: NOW['log'].append(('words', n))
    L = TITLES.get(q['seed'] if q else None)
    if not L: return old
    t = L[k] if k < len(L) else ''
    if t == '#': t = ('I', 'II', 'III', 'IV', 'V', 'VI')[q.get('vol') or 0]
    return setline(t.upper(), H) if t else np.zeros((H, 40), np.uint8)
def script(g, L, H=60):
    old = _script(g, L, H); q, k = NOW['q'], NOW['s']; NOW['s'] += 1
    if NOW['log'] is not None: NOW['log'].append(('script', int(L), H))
    W = TITLES.get(-(q['seed'] if q else 0)) or (['no.'] if q and q['seed'] in TITLES else None)
    if not W: return old
    t = W[k] if k < len(W) else ''; f = FT('labelle', int(H * 1.55)); w = int(f.getlength(t)) + 60 if t else 40; im = Image.new('L', (max(w, 40), H * 2), 0); ImageDraw.Draw(im).text((24, H * 1.32), t, 255, f, anchor='ls', stroke_width=max(1, H // 40)); return np.asarray(im)
def paint(q): NOW.update(q=q, k=0, s=0); return _paint(q)
T.words, T.script = words, script
P = json.load(open(os.path.join(T.OUT, 'books_plan.json'))); BK = P['books']; SEEN = [b for b in BK if b['row'] == 'E' and -1.12 < b['y'] < .40]
def patch(todo):
    from concurrent.futures import ProcessPoolExecutor
    A = {}; O = os.path.join(G, 'art', 'spines'); load = lambda at, k: A.setdefault((at, k), cv2.imread(os.path.join(T.OUT, f'books_{at}_{k}.jpg')))
    with ProcessPoolExecutor(3) as ex:
        for i, c, r, gd, z in ex.map(paint, todo, chunksize=2):
            b = BK[i]; x, y, w, h = b['rect']; px = b['px']; at = b['atlas']; gx, gy = cv2.Sobel(z, cv2.CV_32F, 1, 0, ksize=3) / 8 * px, cv2.Sobel(z, cv2.CV_32F, 0, 1, ksize=3) / 8 * px; n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); orm = np.stack([np.zeros_like(r), gd, r], -1)
            for k, im in (('diff', T.srgb(c)[..., ::-1]), ('orm', orm), ('normal', (n * .5 + .5)[..., ::-1])):
                m = 1; load(at, k)[y + m:y + h - m, x + m:x + w - m] = (np.clip(im, 0, 1) * 255).astype(np.uint8)[m:h - m, m:w - m]
    for (at, k), im in A.items(): cv2.imwrite(os.path.join(O, f'books_{at}_{k}.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 94]); print('wrote', at, k)
if __name__ == '__main__':
    if sys.argv[1] == 'calls':
        done = set()
        for b in SEEN:
            if b['seed'] in done: continue
            done.add(b['seed']); NOW['log'] = []; paint(b); print(b['seed'], b['kind'], 'y', round(b['y'], 2), 't', round(b['t']), b['atlas'], NOW['log'], flush=True)
    else: patch(SEEN)
