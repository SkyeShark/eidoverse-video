"""the type: distance fields of every letter (tex/type_sdf.png: ink, dents and slugs all read it), outlines for the raised type, legends of the keys, the scale of the paper bail.
python glyphs.py   (system python: pillow, opencv, numpy).  Face: Cutive Mono (OFL), made heavier and rounder as a worn machine prints it; legends: Jost (OFL)"""
import json, os, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); T = os.path.join(H, 'tex'); os.makedirs(T, exist_ok=True)
CH = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:'\"-_=+!@#$%¢&*()/?½¼"
PX, W, L, BASE, NX, NY, RANGE = 400, 2.54, 6.35, 2.0, 16, 6, .60          # pixels a mm while drawing; cell in mm; baseline above the cell's foot; cells in the sheet; +- mm held by the field
w, h = round(W * PX), round(L * PX)
def field(mask):
    """distance to the outline in mm, positive inside"""
    m = (mask > 127).astype(np.uint8); return (cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)) / PX
def close(d, r): return -((-(field(((d + r) > 0).astype(np.uint8) * 255) - r)))   # fills what is narrower than 2 r
def letters(font, grow, rnd=.05):
    em = 100; f = ImageFont.truetype(font, em); adv = f.getlength('m'); f = ImageFont.truetype(font, em * w / adv); out = {}
    for c in CH:
        im = Image.new("L", (w + 400, h)); d = ImageDraw.Draw(im); d.text((200, h - BASE * PX), c, 255, f, anchor="ls"); a = np.asarray(im); X = np.where((a > 127).any(0))[0]; b = X[-1] - X[0] + 1; b2 = min(b, int(2.16 * PX)); g = cv2.resize(a[:, X[0]:X[-1] + 1], (b2, h), interpolation=cv2.INTER_AREA)
        a = np.zeros((h, w), np.uint8); m = X[0] - 200 + b / 2; x0 = int(np.clip(m + (w / 2 - m) * .5 - b2 / 2, (w - 2.24 * PX) / 2, (w + 2.24 * PX) / 2 - b2)); a[:, x0:x0 + b2] = g; s = field(a) + grow      # wide letters are cut narrower so that two of them never touch; grown by a hair: a slug prints its line fatter than it is cut
        s = field((s - rnd > 0).astype(np.uint8) * 255) + rnd                                                                     # inside corners stay, outer corners go round
        if c in 'aegsBR8': s = np.maximum(s, close(s, .10 if c in 'ae' else .06))                                                 # the small eyes are half full of old ink
        out[c] = s
    return out
def contours(d, level, eps):
    cs, _ = cv2.findContours(((d > level) * 255).astype(np.uint8), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); R = []
    for c in cs:
        c = cv2.approxPolyDP(c, eps * PX, True)[:, 0]
        if len(c) >= 4: R.append([[round((x + .5) / PX - W / 2, 4), round(L - BASE - (y + .5) / PX, 4)] for x, y in c.tolist()])
    return R
if __name__ == '__main__':
    G = letters(os.path.join(H, 'fonts/CutiveMono-Regular.ttf'), .062)
    cw, ch = 128, 320; A = np.zeros((ch * NY, cw * NX), np.float32) - RANGE; J = {}
    for i, c in enumerate(CH):
        a = cv2.resize(G[c].astype(np.float32), (cw, ch), interpolation=cv2.INTER_AREA); x, y = i % NX * cw, i // NX * ch; A[y:y + ch, x:x + cw] = a
        J[c] = dict(i=i, top=contours(G[c], .012, .006), foot=contours(G[c], -.26, .012))
    A = np.clip(A / (2 * RANGE) + .5, 0, 1); cv2.imwrite(os.path.join(T, 'type_sdf.png'), (A * 65535).astype(np.uint16)); json.dump(dict(chars=CH, W=W, L=L, BASE=BASE, NX=NX, NY=NY, RANGE=RANGE, glyphs=J), open(os.path.join(T, 'type.json'), 'w'))
    print('SAVED type_sdf.png', A.shape, 'widest', max((np.where((G[c] > 0).any(0))[0].ptp() if hasattr(np.ndarray, 'ptp') else np.ptp(np.where((G[c] > 0).any(0))[0])) / PX for c in CH))
    # legends of the keys, one cell a key: a large letter, or a sign above a figure
    K = 192; f1, f2, f3 = (ImageFont.truetype(os.path.join(H, 'fonts/Jost.ttf'), s) for s in (118, 78, 40))
    for f in (f1, f2, f3): f.set_variation_by_axes([460])
    keys = json.load(open(os.path.join(H, 'keys.json')))['legends']; S = np.zeros((K * 8, K * 8), np.float32)
    for i, t in enumerate(keys):
        im = Image.new('L', (K * 4, K * 4)); g = [f.font_variant(size=f.size * 4) for f in (f1, f2, f3)]; [q.set_variation_by_axes([460]) for q in g]; d = ImageDraw.Draw(im); c = K * 2
        if len(t) == 1: d.text((c, c), t, 255, g[0], anchor='mm')
        elif len(t) == 2: d.text((c, c - 175), t[1], 255, g[1], anchor='mm'); d.text((c, c + 170), t[0], 255, g[1], anchor='mm')
        elif t == '<-': d.line([(c - 210, c), (c + 210, c)], 255, 34); d.polygon([(c - 260, c), (c - 110, c - 90), (c - 110, c + 90)], 255)
        elif t: d.multiline_text((c, c), t, 255, g[2], anchor='mm', align='center')
        m = (np.asarray(im) > 127).astype(np.uint8); q = (cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)) / 4; y, x = i // 8 * K, i % 8 * K; S[y:y + K, x:x + K] = cv2.resize(q, (K, K), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(T, 'legends.png'), (np.clip(S / 32 + .5, 0, 1) * 65535).astype(np.uint16)); print('SAVED legends.png', len(keys))
    # the scale on the paper bail: one stroke a letter, 92 letters, numbers every ten; 16 pixels a mm, 7 mm high
    q = 16; n = 92; im = Image.new('L', (round(n * W * q), 7 * q)); d = ImageDraw.Draw(im); f = ImageFont.truetype(os.path.join(H, 'fonts/Jost.ttf'), 44); f.set_variation_by_axes([500])
    for k in range(n + 1):
        x = (k + .5) * W * q; a = 4.4 if k % 10 == 0 else 3.4 if k % 5 == 0 else 2.2; d.rectangle([x - 3, 7 * q - a * q, x + 3, 7 * q], 255)
        if k % 10 == 0 and 0 < k < n: s = str(k); d.text((x - 8, 34), s[0], 255, f, anchor='rm'); d.text((x + 8, 34), s[1:], 255, f, anchor='lm')
    im.save(os.path.join(T, 'scale.png')); print('SAVED scale.png', im.size)
    # a look at it: a word as the ink will show it
    t = 'formalizing that would be awful.'; row = np.concatenate([G[c][::4, ::4] if c != ' ' else np.zeros((h // 4, w // 4)) - 1 for c in t[:16]], 1); row2 = np.concatenate([G[c][::4, ::4] if c != ' ' else np.zeros((h // 4, w // 4)) - 1 for c in t[16:]], 1); cv2.imwrite(os.path.join(H, 'looks/type.png'), cv2.resize(255 - (np.concatenate([row, row2], 0) > 0).astype(np.uint8) * 230, None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA))
