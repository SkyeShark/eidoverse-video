"""tex_books.py: every spine on the west wall painted at its real size from books_plan.json -> tex/books_<atlas>_{diff,orm,normal}
(orm: R roughness, G gilding). Leather, cloth, vellum, sugar paper from CC0 scans of the real stuff (their grain and weave),
and over it what a binder did (bands' fillets, labels, blocked scrolls, lettering in an alphabet nobody reads) and what a
hundred years did (sunned middles, rubbed joints, frayed heads and tails, cracks, a shelf-mark's paper). Beside
refs/shelf_ov4.jpg, shelf_ov1.jpg.      python tex_books.py [--only hero] [--workers 6]"""
import json, math, os, sys, time
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter
HERE = os.path.dirname(os.path.abspath(__file__)); WS = os.path.dirname(HERE)
LIB = os.path.abspath(os.path.join(WS, '..', '..', '..', '..', 'eidoverse', 'assets', 'cache', 'textures'))
OUT = os.path.join(WS, 'tex')
cv2.setNumThreads(1)
SRC = {}


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def lin(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def load():
    """the scans' own light and shade and relief, each about zero with a spread of one"""
    if SRC:
        return
    T = os.path.join(WS, 'cc0', 'tex')

    def flat(p, s):
        a = cv2.imread(p, 0).astype(np.float32) / 255
        a = a - cv2.GaussianBlur(a, (0, 0), s)
        return a / max(1e-4, a.std())
    for k, d, f, r, ppm, s in (('cloth', LIB + '/book_pattern_2k', None, 'book_pattern_displacement.jpg', 2048 / 300, 14), ('linen', LIB + '/rough_linen_2k', 'rough_linen_diff.jpg', 'rough_linen_displacement.jpg', 2048 / 271, 18),
                               ('lea1', T + '/brown_leather_2k', 'brown_leather_diff.jpg', 'brown_leather_disp.jpg', 2048 / 400, 60), ('lea2', T + '/fabric_leather_01_2k', 'fabric_leather_01_diff.jpg', 'fabric_leather_01_disp.jpg', 2048 / 400, 60),
                               ('leaw', T + '/leather_white_2k', 'leather_white_diff.jpg', 'leather_white_disp.jpg', 2048 / 300, 60), ('paper', LIB + '/Paper001_2k', 'Paper001_Color.jpg', 'Paper001_Displacement.jpg', 2048 / 350, 40)):
        rp = os.path.join(d, r)
        rel = flat(rp, s)
        dp = os.path.join(d, f) if f else rp
        SRC[k] = (flat(dp, s) if f and os.path.exists(dp) else rel, rel, ppm)


def crop(k, w, h, S, g):
    a, b, ppm = SRC[k]
    ny, nx = min(a.shape[0], b.shape[0]), min(a.shape[1], b.shape[1]); f = ppm / S
    ww, hh = int(math.ceil(w * f)) + 2, int(math.ceil(h * f)) + 2
    ix, iy = (np.arange(ww) + g.integers(nx)) % nx, (np.arange(hh) + g.integers(ny)) % ny
    if g.random() < .5: ix = ix[::-1]
    if g.random() < .5: iy = iy[::-1]
    it = cv2.INTER_AREA if f > 1 else cv2.INTER_CUBIC
    q = np.ix_(iy, ix)
    return cv2.resize(a[q], (w, h), interpolation=it), cv2.resize(b[q], (w, h), interpolation=it)


def fbm(h, w, s, g, oct=4, ax=1.0, ay=1.0):
    """noise with features of s px (ax, ay stretch it), about unit spread"""
    out = np.zeros((h, w), np.float32); a = 1.0; t = 0
    for _ in range(oct):
        sx, sy = max(1.2, s * ax), max(1.2, s * ay)
        n = g.normal(size=(int(h / sy) + 4, int(w / sx) + 4)).astype(np.float32)
        big = cv2.resize(n, (int((n.shape[1]) * sx) + 1, int((n.shape[0]) * sy) + 1), interpolation=cv2.INTER_CUBIC)
        oy, ox = int(g.uniform(0, max(1, big.shape[0] - h - 1))), int(g.uniform(0, max(1, big.shape[1] - w - 1)))
        out += a * big[oy:oy + h, ox:ox + w]; t += a * a; a *= .55; s /= 2.1
    return out / math.sqrt(t)


def sst(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------------------- letters and ornament ---

def glyph(g, H=96):
    """one letter of an alphabet nobody reads: stems, bowls, bars, thick and thin, small serifs"""
    W = int(H * g.uniform(.50, .92)); im = np.zeros((H, W), np.uint8); tk, tn = int(H * .155), max(3, int(H * .055)); m = tk // 2 + 2; k = int(g.integers(9))

    def stem(x, y0=3, y1=None, t=tk):
        y1 = H - 4 if y1 is None else y1
        cv2.line(im, (int(x), y0), (int(x), y1), 255, t, cv2.LINE_AA)
        for y in (y0, y1):
            cv2.line(im, (int(x - t), y), (int(x + t), y), 255, tn, cv2.LINE_AA)
    if k == 0: stem(m + 4); cv2.ellipse(im, (m + 4, int(H * .3)), (W - 2 * m - 6, int(H * .22)), 0, -90, 90, 255, tn + 4, cv2.LINE_AA)
    elif k == 1: stem(m + 4, t=tn + 2); stem(W - m - 4); cv2.line(im, (m, int(H * g.uniform(.3, .7))), (W - m, int(H * g.uniform(.3, .7))), 255, tn, cv2.LINE_AA)
    elif k == 2: stem(W / 2); cv2.line(im, (4, 6), (W - 4, 6), 255, tn + 2, cv2.LINE_AA); cv2.line(im, (6, 6), (6, 20), 255, tn, cv2.LINE_AA)
    elif k == 3: cv2.ellipse(im, (W // 2 + 4, H // 2), (W // 2 - m, H // 2 - 6), 0, 40, 320, 255, tk - 3, cv2.LINE_AA)
    elif k == 4: cv2.line(im, (6, H - 4), (W // 2, 4), 255, tn + 1, cv2.LINE_AA); cv2.line(im, (W // 2, 4), (W - 8, H - 4), 255, tk, cv2.LINE_AA); cv2.line(im, (W // 4, int(H * .62)), (int(W * .72), int(H * .62)), 255, tn, cv2.LINE_AA)
    elif k == 5: stem(m + 4); [cv2.line(im, (m + 4, int(H * f)), (int(W * q), int(H * f)), 255, tn + 1, cv2.LINE_AA) for f, q in ((.05, .9), (.5, .7), (.95, .92))]
    elif k == 6: cv2.ellipse(im, (W // 2, H // 2), (W // 2 - m, H // 2 - 6), 0, 0, 360, 255, tk - 4, cv2.LINE_AA)
    elif k == 7: stem(m + 4, t=tn + 1); stem(W - m - 4, t=tn + 1); cv2.line(im, (m, 4), (W - m, H - 4), 255, tk, cv2.LINE_AA)
    else: cv2.ellipse(im, (W // 2, int(H * .29)), (W // 2 - m, int(H * .23)), 0, 110, 380, 255, tk - 5, cv2.LINE_AA); cv2.ellipse(im, (W // 2, int(H * .70)), (W // 2 - m, int(H * .25)), 0, -70, 200, 255, tk - 5, cv2.LINE_AA)
    if g.random() < .30: im = im[::-1]
    if g.random() < .25: im = im[:, ::-1]
    return im


def words(g, n, H=96):
    out = []
    for i in range(n):
        out += [glyph(g, H), np.zeros((H, int(H * .13)), np.uint8)]
    return np.concatenate(out[:-1], 1)


def paste(dst, im, cx, cy, hh, S, maxw=None, rot=False, v=1.0):
    """a drawing's mask into dst at (cx, cy) px, hh mm high (or across), no wider than maxw px"""
    im = np.rot90(im) if rot else im
    s = hh * S / (im.shape[1] if rot else im.shape[0])
    if maxw and im.shape[1] * s > maxw:
        s = maxw / im.shape[1]
    w, h = max(2, int(im.shape[1] * s)), max(2, int(im.shape[0] * s))
    q = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 * v
    x, y = int(cx - w / 2), int(cy - h / 2)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 > x0 and y1 > y0:
        dst[y0:y1, x0:x1] = np.maximum(dst[y0:y1, x0:x1], q[y0 - y:y1 - y, x0 - x:x1 - x])


MOT = {}


def motif(k):
    """a binder's tool: scrolls, leaves and a rosette, the same left and right (and up and down for some)"""
    if k in MOT:
        return MOT[k]
    g = np.random.default_rng(700 + k); n = 512; im = np.zeros((n, n), np.uint8); c = n // 2

    def leaf(x, y, a, l, w):
        cv2.ellipse(im, (int(x + math.cos(a) * l / 2), int(y + math.sin(a) * l / 2)), (max(1, int(l / 2)), max(1, int(w / 2))), math.degrees(a), 0, 360, 255, -1, cv2.LINE_AA)

    def scroll(x, y, a, L, k0, k1, t0):
        px, py = x, y; m = 90
        for i in range(m):
            t = i / m; a += (k0 + (k1 - k0) * t * t) * L / m; nx, ny = px + math.cos(a) * L / m, py + math.sin(a) * L / m
            cv2.line(im, (int(px * 8), int(py * 8)), (int(nx * 8), int(ny * 8)), 255, max(1, int(t0 * (1 - .55 * t))), cv2.LINE_AA, 3); px, py = nx, ny
            if i in (22, 45, 66) and g.random() < .85:
                s = 1 if g.random() < .5 else -1; leaf(px, py, a + s * .9, 34 * (1 - .5 * t), 13 * (1 - .4 * t))
        cv2.circle(im, (int(px), int(py)), int(t0 * .9), 255, -1, cv2.LINE_AA)
    for _ in range(int(g.integers(3, 6))):
        y = c + g.uniform(-190, 190); a = g.uniform(-1.3, 1.3); s = 1 if g.random() < .5 else -1
        scroll(c, y, a, g.uniform(210, 420), s * .004, s * g.uniform(.018, .040), g.uniform(5, 9))
    im[:, :c] = im[:, :c:-1][:, :c] if n % 2 else im[:, c:][:, ::-1]
    p = int(g.integers(5, 9))
    for i in range(p):
        leaf(c, c, 2 * math.pi * i / p + .3, 58, 24)
    cv2.circle(im, (c, c), 13, 0, -1, cv2.LINE_AA); cv2.circle(im, (c, c), 7, 255, -1, cv2.LINE_AA)
    if k % 3 == 0:
        im = np.maximum(im, im[::-1])
    for y in (28, n - 28):
        leaf(c - 20, y, 0, 40, 15)
    yy, xx = np.where(im > 40); im = im[yy.min():yy.max() + 1, xx.min():xx.max() + 1]
    MOT[k] = im
    return im


def script(g, L, H=60):
    """a line of a hand's ink: loops, rises and tails run together, slanted, no word in it"""
    L = int(L); im = np.zeros((H * 2, L), np.uint8); x0, yb = 10.0, H * 1.18; adv = H * .27; sl = .34
    while x0 < L - adv * 4:
        n = int(g.integers(3, 10)); pts = []; kind = g.choice(5, size=n, p=(.40, .26, .14, .12, .08))
        for i, k in enumerate(kind):
            a_ = {0: .50, 1: .95, 2: .95, 3: .80, 4: .30}[int(k)] * g.uniform(.9, 1.1); hh = {0: .42, 1: .42, 2: 1.0, 3: -.62, 4: .50}[int(k)] * H * g.uniform(.88, 1.1)
            for t in np.linspace(0, 1, 26, endpoint=False):
                up = (1 - math.cos(2 * math.pi * t)) / 2; low = 0.0 if hh > 0 else .42 * H * max(0, math.sin(2 * math.pi * t))
                pts.append((x0 + (i + t) * adv * (1.0 if k != 4 else 1.35) + a_ * adv * .62 * math.sin(2 * math.pi * t), yb - (hh * up + low)))
        pts = np.array(pts); pts[:, 0] += (yb - pts[:, 1]) * sl
        if pts[-1, 0] > L - 6: break
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            down = by > ay; cv2.line(im, (int(ax * 16), int(ay * 16)), (int(bx * 16), int(by * 16)), 255, max(1, int(round(H * (.062 if down else .032)))), cv2.LINE_AA, 4)
        if g.random() < .4:
            q = pts[len(pts) // 2]; cv2.line(im, (int(q[0]), int(yb - H * .62)), (int(q[0] + adv * 1.3), int(yb - H * .66)), 255, max(1, int(H * .04)), cv2.LINE_AA)
        x0 = pts[:, 0].max() + adv * g.uniform(.9, 1.5)
    return im


def paint(q):
    """one spine -> (h, w, 3) linear colour, roughness, gilding, height in mm. Row 0 is the head"""
    load()
    S = q['px']; w, h = q['rect'][2], q['rect'][3]; g = np.random.default_rng(q['seed'] + 97 * q.get('vol', 0)); gd = np.random.default_rng(q['seed'])
    kind = q['kind']; arc, wr = q['arc'] * S, q['wrap'] * S
    xx = (np.arange(w)[None, :] - (w - 1) / 2).astype(np.float32); u = xx / (arc / 2)                 # -1..1 over the spine's own arc
    yy = np.arange(h)[:, None].astype(np.float32); hd, tl = yy / S, (h - 1 - yy) / S                   # mm from the head, from the tail
    onsp = np.abs(u) <= 1
    big, mid, fine = fbm(h, w, 38 * S / 4 * 4, g), fbm(h, w, 7 * S, g), fbm(h, w, 1.1 * S, g, 3)
    leather = kind in ('calf', 'half'); C = np.array(q['col'], np.float32)
    src = {'calf': 'lea1', 'half': 'lea2', 'vellum': 'leaw', 'victorian': 'cloth', 'cloth': 'linen' if q['seed'] % 3 == 0 else 'cloth', 'label': 'paper', 'wrap': 'paper'}[kind]
    dl, rl = crop(src, w, h, S, g)
    G = np.zeros((h, w), np.float32); K = np.zeros((h, w), np.float32)                                # gilding, black or ink blocking
    hgt = np.zeros((h, w), np.float32)
    if leather:
        col = C * (1 + .13 * dl + .10 * mid + .16 * big)[..., None]; rough = .50 - .05 * dl + .06 * mid; hgt += .045 * rl
        if kind == 'calf' and gd.random() < .45:                                                       # sprinkled or tree calf
            sp = fbm(h, w, .8 * S, g, 2) > 1.15; col = np.where(sp[..., None], col * .45, col); col *= (1 - .30 * sst(fbm(h, w, 16 * S, g, 4, .4, 1.5), .4, 1.4))[..., None]
    elif kind == 'vellum':
        col = C * (1 + (.045 * dl + .05 * mid + .06 * big)[..., None] * np.array((.8, 1.0, 1.35), np.float32)); rough = .46 + .05 * mid; hgt += .020 * rl
        st = sst(fbm(h, w, 18 * S, g) + .3 * mid, .6, 2.1); col = col * (1 - st[..., None] * np.array((.30, .42, .58), np.float32))        # brown clouds
        vn = np.exp(-(fbm(h, w, 9 * S, g, 3, .8, 1.6) / .075) ** 2); col *= (1 - .10 * vn[..., None] * np.array((.5, .9, 1.2), np.float32))    # the skin's own veins
    elif kind in ('cloth', 'victorian'):
        col = C * (1 + .17 * dl + .05 * mid + .10 * big)[..., None]; rough = .80 - .05 * dl; hgt += .055 * rl
    else:
        col = C * (1 + .05 * dl + .06 * mid + .10 * big)[..., None]; rough = .86 + .02 * dl; hgt += .015 * rl
    # ---- what the binder did
    W = arc * .5
    bands = q.get('bandz') or []
    bpx = [h - z * S for z in bands]                                                                   # rows of the raised bands, head to tail
    ed = [2.5 * S] + sorted(bpx) + [h - 3.0 * S]
    line = lambda M, y, t=.45, v=1.0: M.__setitem__((slice(max(0, int(y - t * S / 2)), max(1, int(math.ceil(y + t * S / 2)))), slice(int(w / 2 - W * .97), int(w / 2 + W * .97))), v)
    lab = None
    if leather or (kind == 'vellum' and bands):
        for y in bpx:
            for s in (-1, 1):
                line(G, y + s * 4.0 * S, .40)
                if gd.random() < .8: line(G, y + s * 5.1 * S, .28)
            if gd.random() < .5:
                for xk in np.arange(-W * .9, W * .9, 2.1 * S): cv2.circle(G, (int(w / 2 + xk), int(y)), max(1, int(.33 * S)), 1.0, -1, cv2.LINE_AA)
        line(G, 1.8 * S, .4); line(G, h - 1.8 * S, .4); line(G, 3.4 * S, .25); line(G, h - 9 * S, .3)
        mt = motif(q['motif']); pan = list(zip(ed, ed[1:]))
        lb = {1} if len(pan) > 3 else {0}
        if q.get('label2') and len(pan) > 5: lb.add(3)
        for i, (a, b) in enumerate(pan):
            if b - a < 9 * S: continue
            cy, ph = (a + b) / 2, (b - a) / S - 10
            if i in lb and q.get('label'):
                y0, y1 = int(a + 3.2 * S), int(b - 3.2 * S); x0, x1 = int(w / 2 - W * .90), int(w / 2 + W * .90)
                lk = np.zeros((h, w), np.float32); lk[y0:y1, x0:x1] = 1; wv = .5 * S * fbm(h, w, 6 * S, g, 3)
                lk = np.clip(cv2.GaussianBlur(lk, (0, 0), .35 * S + .3) + .0 * wv, 0, 1)
                lc = np.array(q['label'], np.float32) * (1 + .08 * dl + .10 * mid)[..., None]; col = col * (1 - lk[..., None]) + lc * lk[..., None]; hgt += .10 * lk
                for t in (0, 1.0): line(G, y0 + (.9 + t) * S, .28); line(G, y1 - (.9 + t) * S, .28)
                n = int(gd.integers(2, 4)) if i == 1 or i == 0 else 1; av = (y1 - y0) / S - 5
                for j in range(n):
                    big_ = 1.0 if j == 0 else gd.uniform(.5, .75); paste(G, words(gd, int(gd.integers(3, 8))), w / 2, y0 + 2.6 * S + (j + .5) * av / n * S, min(5.2, av / n * .66) * big_, S, 1.55 * W)
            elif gd.random() < .9 or q.get('hero'):
                paste(G, mt, w / 2, cy, min(ph * .82, 30), S, 1.30 * W)
                if ph > 26:
                    for sx in (-1, 1):
                        for sy in (-1, 1): cv2.circle(G, (int(w / 2 + sx * W * .78), int(cy + sy * ph * .43 * S)), max(1, int(.7 * S)), 1.0, -1, cv2.LINE_AA)
    elif kind == 'vellum':
        if q.get('hero'):
            for y in (5, 6.4, h / S - 5, h / S - 6.4, 40, 41.2, 78, 79.2, h / S - 44, h / S - 45.2): line(G, y * S, .34)
            mt = motif(q['motif'])
            for cy, s in ((22, 25), (h / S - 25, 28), (h / S / 2 + 24, 34)): paste(G, mt, w / 2, cy * S, s, S, 1.35 * W)
            for j in range(3): paste(K, script(gd, 520 - 110 * j, 78), w / 2, (49.5 + 10.0 * j) * S, 13.0, S, 1.55 * W, v=.95)
        else:
            for j in range(int(gd.integers(2, 4))): paste(K, script(gd, 300 - 60 * j), w / 2, (22 + 9 * j) * S, 8.5, S, 1.45 * W, v=.8)
    elif kind == 'victorian':
        blk = gd.random() < .55; mt, m2 = motif(q['motif']), motif((q['motif'] + 5) % 12)
        for y in (3, 4.3, h / S - 3, h / S - 4.3, 8.5, h / S - 8.5): line(G, y * S, .45)
        for y in (h / S * .19, h / S * .43): line(K if blk else G, y * S, .5); line(G, (y + 1.3) * S, .25)
        paste(G, mt, w / 2, h * .12, min(26, h / S * .115), S, 1.6 * W); paste(G, m2, w / 2, h * .66, h / S * .30, S, 1.55 * W); paste(K if blk else G, mt, w / 2, h * .90, 20, S, 1.5 * W)
        n = int(gd.integers(2, 5)); hh = h / S * .20 / n
        for j in range(n): paste(G, words(gd, int(gd.integers(3, 8))), w / 2, (h / S * .215 + (j + .5) * hh) * S, min(7.5, hh * .68) * (1 if j == 0 else gd.uniform(.5, .95)), S, 1.62 * W)
    elif kind == 'cloth':
        M = G if (sum(q['col']) < .25 or gd.random() < .3) else K
        if q['t'] < 19 or gd.random() < .2:
            paste(M, words(gd, int(gd.integers(9, 17))), w / 2, h * .42, min(.50 * q['arc'], 6.5), S, None, rot=True)
        else:
            n = int(gd.integers(1, 4)); y0 = h * gd.uniform(.12, .2)
            for j in range(n): paste(M, words(gd, int(gd.integers(3, 9))), w / 2, y0 + j * 8.0 * S, gd.uniform(3.4, 5.6), S, 1.6 * W)
            paste(M, words(gd, int(gd.integers(4, 9))), w / 2, y0 + (n * 8 + 9) * S, 3.0, S, 1.5 * W)
            if gd.random() < .6: line(M, y0 - 8 * S, .5); line(M, y0 + (n * 8 + 16) * S, .5)
        if gd.random() < .7: paste(M, words(gd, int(gd.integers(4, 8))), w / 2, h - 9 * S, 2.4, S, 1.4 * W)
        if gd.random() < .35: line(M, 4 * S, .7); line(M, h - 4 * S, .7)
    if kind == 'label' or (kind == 'wrap' and q['arc'] > 9):
        lh, y0 = gd.uniform(34, 62), h / S * gd.uniform(.10, .2); lw = min(1.72 * W, arc * .9)
        lk = np.zeros((h, w), np.float32); lk[int(y0 * S):int((y0 + lh) * S), int(w / 2 - lw / 2):int(w / 2 + lw / 2)] = 1
        lk = sst(cv2.GaussianBlur(lk, (0, 0), .5 * S) + .16 * fine + .12 * mid * (gd.random() < .5), .42, .58)
        lc = np.array((.50, .42, .285), np.float32) * (1 + .04 * dl + .07 * mid)[..., None]; rim = np.exp(-np.abs(cv2.GaussianBlur(lk, (0, 0), 1.0 * S) - .5) / .2); lc *= (1 - .30 * rim)[..., None]
        col = col * (1 - lk[..., None]) + lc * lk[..., None]; hgt += .12 * lk
        n = int(gd.integers(2, 5))
        for j in range(n): paste(K, words(gd, int(gd.integers(3, 9))), w / 2, (y0 + 4 + (j + .5) * (lh - 8) / n) * S, min(5.5, (lh - 8) / n * .6), S, lw * .84, v=.9)
        for y in (y0 + 2, y0 + lh - 2):
            K[int(y * S):int(y * S) + max(1, int(.3 * S)), int(w / 2 - lw * .42):int(w / 2 + lw * .42)] = .8
    # ---- what the years did
    wear = q['wear']; n1 = fbm(h, w, 5 * S, g, 5); n2 = fbm(h, w, 2.4 * S, g, 4, .35, 2.2)
    keep = sst(.75 * n1 + .5 * fine + 1.35 - 1.5 * wear * (1 - .5 * q['gilt']) - .9 * np.exp(-(np.abs(np.abs(u) - .86) / .16) ** 2) * wear, -.5, .5)
    G *= keep * (.55 + .45 * q['gilt']); K *= .45 + .55 * keep
    ink = np.array((.055, .030, .016) if kind == 'vellum' else (.014, .012, .011), np.float32); col = col * (1 - .86 * K[..., None]) + ink * .86 * K[..., None]; hgt -= .03 * K
    fd = q['fade'] * onsp * np.clip(1.05 - .55 * u * u + .22 * big + .10 * mid, 0, 1)                    # the sun gets at the middle of a spine
    gy = col.mean(-1, keepdims=True); pale = (gy * .65 + col * .35) * 1.35 + np.array((.050, .036, .018), np.float32) * (1 if kind != 'vellum' else .3); f_ = (.62 if kind != 'vellum' else .2) * fd[..., None]
    col = col * (1 - f_) + pale * f_
    de = np.minimum(hd * (1.0 + .25 * n1), tl * (1.15 + .25 * n1)); under = np.array((.225, .145, .078) if leather else (.215, .170, .110), np.float32) * (1 + .22 * fine + .12 * mid)[..., None]; under = under * .72 + col * .28 + .10 * under
    if kind == 'vellum': under = np.array((.38, .27, .15), np.float32) * (1 + .1 * mid)[..., None]
    lost = sst(1.0 - de / (1.1 + 4.2 * wear) + .33 * n1 + .16 * fine - .10, .30, .62) * (.25 + .75 * wear)      # frayed heads and tails
    jt = np.exp(-((np.abs(u) - 1.0) * arc / 2 / S / .85) ** 2); lost = np.maximum(lost, sst(jt * (.50 + .55 * wear) + .20 * n2 + .22 * n1 + .10 * fine, .74, 1.10) * (.70 if leather else .52))      # rubbed joints
    for y in bpx:
        lost = np.maximum(lost, np.exp(-((yy - y) / S / 1.5) ** 2) * onsp * sst(n1 * .5 + .4 * fine + 1.1 * wear - .55 * np.abs(u), .15, 1.0) * .75)               # the bands' tops
        col *= 1 - .35 * (np.exp(-((np.abs(yy - y) / S - 3.1) / .8) ** 2) * onsp)[..., None]                                                     # dirt at their feet
    if leather:
        cr = np.exp(-(fbm(h, w, 5.5 * S, g, 4, .30, 3.0) / (.030 + .02 * wear)) ** 2) * sst(n1 * .6 + big * .5 + 1.4 * wear - .5, .2, 1.1) * onsp * np.clip(1.15 - np.abs(u), 0, 1)
        lost = np.maximum(lost, cr * .85); hgt -= .16 * cr
        rr = sst(n1 + .6 * mid + 1.5 * wear - 1.75, .1, .9) * .45; lost = np.maximum(lost, rr * onsp)
    col = col * (1 - .88 * lost[..., None]) + under * .88 * lost[..., None]; rough = rough * (1 - lost) + .90 * lost; hgt -= (.11 if leather else .06) * lost; G *= 1 - lost
    sc = np.zeros((h, w), np.float32)                                                                    # scuffs
    for _ in range(int(g.integers(2, 9) * (.4 + wear))):
        x, y, L, a = g.uniform(0, w), g.uniform(0, h), g.gamma(2, 3.2) * S, g.normal(0, .5) + (math.pi / 2 if g.random() < .5 else 0)
        cv2.line(sc, (int(x), int(y)), (int(x + L * math.cos(a)), int(y + L * math.sin(a))), float(g.uniform(.2, .8)), max(1, int(.25 * S)), cv2.LINE_AA)
    sc = cv2.GaussianBlur(sc, (0, 0), .18 * S + .2); col = col * (1 - .35 * sc[..., None]) + under * .35 * sc[..., None]
    soil = np.clip(.10 + .12 * mid + .10 * big + .55 * np.exp(-hd / 9) + .30 * np.exp(-tl / 7), 0, 1) * (.75 if kind != 'vellum' else .34); col *= (1 - .55 * soil)[..., None] * 1.0 + (.55 * soil)[..., None] * np.array((.50, .42, .33), np.float32)
    if g.random() < .30 and not q.get('hero') and arc / S > 17:                                         # a library's shelf-mark
        lw, lh = min(15, arc / S * .72), g.uniform(13, 20); cy = h / S - g.uniform(16, 34); r = np.zeros((h, w), np.float32); r[int((cy - lh / 2) * S):int((cy + lh / 2) * S), int(w / 2 - lw / 2 * S):int(w / 2 + lw / 2 * S)] = 1
        r = sst(cv2.GaussianBlur(r, (0, 0), .5 * S) + .22 * n1 * (g.random() < .5) + .08 * fine, .42, .58); lc = np.array((.52, .45, .32), np.float32) * (1 + .06 * mid + .04 * dl)[..., None]
        col = col * (1 - r[..., None]) + lc * r[..., None]; hgt += .10 * r; rough = rough * (1 - r) + .88 * r; G *= 1 - r
        kk = np.zeros((h, w), np.float32); paste(kk, script(g, 120), w / 2, (cy - 2) * S, 8, S, lw * .8 * S, v=.8); paste(kk, words(g, int(g.integers(2, 5))), w / 2, (cy + 4) * S, 3.2, S, lw * .7 * S, v=.75)
        col = col * (1 - .8 * kk[..., None]) + np.array((.03, .026, .035), np.float32) * .8 * kk[..., None]
    gold = np.array((.72, .46, .165), np.float32) * (1 + .10 * fine)[..., None]
    col = col * (1 - G[..., None]) + gold * G[..., None]; rough = rough * (1 - G) + .33 * G; hgt -= .045 * G
    return q['i'], np.clip(col, .002, .95).astype(np.float32), np.clip(rough, .15, .97).astype(np.float32), np.clip(G, 0, 1), hgt.astype(np.float32)


def main():
    plan = json.load(open(os.path.join(OUT, 'books_plan.json')))
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    wk = int(sys.argv[sys.argv.index('--workers') + 1]) if '--workers' in sys.argv else 6
    bk = plan['books']
    for at, (W, H) in plan['pages'].items():
        if only and at not in only:
            continue
        t = time.time(); D = np.full((H, W, 3), .04, np.float32); O = np.zeros((H, W, 3), np.float32); O[..., 2] = .8; Z = np.zeros((H, W), np.float32); mk = np.zeros((H, W), np.uint8)
        sel = [q for q in bk if q['atlas'] == at]; S = sel[0]['px']; px = np.zeros((H, W), np.float32) + S
        with ProcessPoolExecutor(wk) as ex:
            for i, c, r, G, z in ex.map(paint, sel, chunksize=4):
                x, y, w, h = bk[i]['rect']
                D[y:y + h, x:x + w], O[y:y + h, x:x + w, 2], O[y:y + h, x:x + w, 1], Z[y:y + h, x:x + w], mk[y:y + h, x:x + w], px[y:y + h, x:x + w] = c, r, G, z, 1, bk[i]['px']
        # the gutters take their neighbours' edge, so no mip pulls in a dark seam
        inv = (mk == 0).astype(np.uint8); _, lbl = cv2.distanceTransformWithLabels(inv, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        ys, xs = np.where(mk > 0); lut = np.zeros((lbl.max() + 1, 2), np.int32); lut[lbl[ys, xs]] = np.stack([ys, xs], -1); nn = lut[lbl]; near = (inv > 0)
        for A in (D, O, Z):
            A[near] = A[nn[..., 0], nn[..., 1]][near]
        gx, gy = cv2.Sobel(Z, cv2.CV_32F, 1, 0, ksize=3) / 8 * px, cv2.Sobel(Z, cv2.CV_32F, 0, 1, ksize=3) / 8 * px
        n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        cv2.imwrite(os.path.join(OUT, f'books_{at}_diff.jpg'), (srgb(D)[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93])
        cv2.imwrite(os.path.join(OUT, f'books_{at}_orm.jpg'), (np.clip(O, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
        cv2.imwrite(os.path.join(OUT, f'books_{at}_normal.jpg'), ((n * .5 + .5) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 94])
        print(at, len(sel), 'spines', f'{time.time() - t:.1f} s', flush=True)


if __name__ == '__main__':
    main()
