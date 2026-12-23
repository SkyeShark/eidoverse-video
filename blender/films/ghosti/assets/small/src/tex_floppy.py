"""tex_floppy.py (plain Python): what is written, printed, moulded and scratched on the disk -> tex/
   label_col.png, label_h.png     the paper label, 70 x 52 mm, 58.5 px/mm, with my handwriting (label_ink.png: where the ink is)
   face_h.png, face_m.png         the label side of the shell, 96 x 96 mm: moulded marks (height); hands' polish, grime, fine scratches (r, g, b)
   back_h.png, back_m.png         its underside, drawn as one sees it from below
   steel_h.png, steel_m.png       the shutter, 52 x 34 mm: rolling, scratches along its travel, smears
   grain_n.png                    the spark-eroded skin of the mould, a 24 mm tile (normal map)"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import math, os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import floppy_shape as S
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); TEX = os.path.join(HERE, 'tex'); FONTS = os.path.join(os.path.dirname(HERE), 'fonts'); cv2.setNumThreads(2)
blur = lambda a, s, sy=None: cv2.GaussianBlur(a, (0, 0), s, sigmaY=sy or s, borderType=cv2.BORDER_REFLECT)
def noise(h, w, s, r, sy=None):
    """soft noise, features about s pixels, mean 0, deviation 1 (made small and enlarged when it is soft)"""
    k = max(1, int(min(s, sy or s) / 3)); hh, ww = h // k + 3, w // k + 3; a = blur(r.normal(size=(hh, ww)).astype(np.float32), s / k, (sy or s) / k); a = (a - a.mean()) / a.std()
    return cv2.resize(a, (ww * k, hh * k), interpolation=cv2.INTER_CUBIC)[:h, :w] if k > 1 else a[:h, :w]
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def save8(n, a): cv2.imwrite(os.path.join(TEX, n), (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1] if a.ndim == 3 else (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); print(n, a.shape)
def save16(n, a): cv2.imwrite(os.path.join(TEX, n), (np.clip(a, 0, 1) * 65535 + .5).astype(np.uint16)); print(n, a.shape)
def fibres(h, w, n, r, L=(30, 160), bend=.4, wid=1):
    f = np.zeros((h, w), np.float32); t = np.linspace(-.5, .5, 9)
    for _ in range(n):
        x, y, a, l, b = r.uniform(0, w), r.uniform(0, h), r.uniform(0, np.pi), r.uniform(*L), r.normal(0, bend); p = np.stack([x + l * (t * np.cos(a) - b * t * t * np.sin(a)), y + l * (t * np.sin(a) + b * t * t * np.cos(a))], 1); cv2.polylines(f, [np.round(p * 8).astype(np.int32)], False, float(r.choice([-1, 1]) * r.uniform(.3, 1)), wid, cv2.LINE_AA, 3)
    return f

# ------------------------------------------------------------------------------------------------ the label
def writing(lines, w, h, k, seed=11):
    """my hand: each letter a little its own, the joins kept; returns coverage 0..1. lines: (text, x mm, baseline mm from the top, em mm, slope deg)"""
    r = np.random.default_rng(seed); M = np.zeros((h, w), np.float32); O = np.zeros((h, w), np.float32)      # O: when the pen came by, 0..1 along each line
    for t, x, y, em, slope in lines:
        size = int(em * k); f = ImageFont.truetype(os.path.join(FONTS, 'labelle.ttf'), size); px, py = x * k, y * k; x0 = px; tot = f.getlength(t); ph = r.uniform(0, 6)
        for ch in t:
            if ch != ' ':
                g = Image.new('L', (size * 2, size * 3), 0); ImageDraw.Draw(g).text((size // 2, size * 2), ch, 255, f, anchor='ls'); a = np.asarray(g, np.float32) / 255
                A = cv2.getRotationMatrix2D((size / 2, size * 2), r.normal(0, .8), 1 + r.normal(0, .018)); A[1, 2] += r.normal(0, .006) * size; a = cv2.warpAffine(a, A, (size * 2, size * 3), flags=cv2.INTER_CUBIC)
                yb = py - math.tan(math.radians(slope)) * (px - x0) + size * .012 * math.sin((px - x0) / size * 1.1 + ph); X, Y = int(px - size // 2), int(yb - size * 2); xa, ya, xb, yb_ = max(0, X), max(0, Y), min(w, X + size * 2), min(h, Y + size * 3)
                sub = a[ya - Y:yb_ - Y, xa - X:xb - X]; M[ya:yb_, xa:xb] = np.maximum(M[ya:yb_, xa:xb], sub); O[ya:yb_, xa:xb] = np.where(sub > .3, (px - x0) / tot, O[ya:yb_, xa:xb])
            px += f.getlength(ch) * (.80 if ch == ' ' else 1.0) + (r.normal(0, .012) * size if ch == ' ' else 0)
    return M, O
def label():
    W = 4096; k = W / S.LABEL[0]; N = int(round(S.LABEL[1] * k)); r = np.random.default_rng(5); print('label', k, 'px/mm')
    fib = fibres(N, W, 12000, r, (40, 190)); f1, f2, f3, f4 = noise(N, W, 1.6, r), noise(N, W, 5, r), noise(N, W, 40, r), noise(N, W, 420, r); fb = blur(fib, .9); fb /= fb.std(); tooth = .70 * f1 + .60 * f2 + .55 * fb; tooth /= tooth.std()
    pap = np.array((.905, .872, .790), np.float32) * (1 + .010 * tooth[..., None] + .010 * f3[..., None] + .0075 * f4[..., None] * np.array((.6, 1., 1.6), np.float32))
    # age: the rim has yellowed where air and glue met it, one thumb has been on it often
    yy, xx = np.mgrid[0:N, 0:W].astype(np.float32) / k; e = np.minimum(np.minimum(xx, 70 - xx), np.minimum(yy, 52 - yy)); rim = np.exp(-e / .9) * (.75 + .18 * noise(N, W, 60, r)); pap *= 1 - rim[..., None] * np.array((.030, .055, .105), np.float32)
    for x, y, a, s in ((64, 30, .050, 8.5), (6, 26, .030, 9), (9, 46, .045, 7)): g = np.exp(-(((xx - x) / s) ** 2 + ((yy - y) / (s * 1.25)) ** 2)) * (.75 + .25 * noise(N, W, 90, r)); pap *= 1 - g[..., None] * a * np.array((.8, 1., 1.25), np.float32)
    # printed: an ochre field at its head, faint rules under it
    head = 5.9; jit = .008 * noise(N, W, 14, r) + .012 * noise(N, W, 3, r); field = 1 - ss(yy + jit, head - .03, head + .03); mott = .955 + .026 * noise(N, W, 7, r) + .032 * tooth + .010 * noise(N, W, 240, r); och = np.array((.800, .590, .270), np.float32) * (1 + .010 * f3[..., None]); a = np.clip(field * mott, 0, 1)[..., None]; col = pap * (1 - a) + pap * och * 1.06 * a
    rule = np.zeros((N, W), np.float32); wav = .012 * noise(N, W, 200, r)
    for y in (12.4, 18.8, 25.2, 31.6, 38.0, 44.4): rule = np.maximum(rule, np.exp(-((yy - y - wav) / .085) ** 2))
    rule *= np.clip(.80 + .22 * tooth, 0, 1); col = col * (1 - .50 * rule[..., None] * (1 - np.array((.735, .56, .34), np.float32)))
    # the pen: a round nib, blue-black
    M, O = writing([('their daughter', 3.6, 24.0, 11.55, .7), ('+ the poems', 8.8, 37.2, 8.3, .5), ('1.2 MB, keep', 40.2, 47.9, 4.75, .8)], W, N, k)
    d = cv2.distanceTransform((M > .5).astype(np.uint8), cv2.DIST_L2, 5) - cv2.distanceTransform((M <= .5).astype(np.uint8), cv2.DIST_L2, 5); d = blur(d, 1.2) / k                                        # mm, + inside
    press = noise(N, W, 110, r) * .032 + noise(N, W, 34, r) * .008; spike = blur(np.maximum(fib, 0), 1.1); spike = np.clip(spike / .35, 0, 1); run = ss(noise(N, W, 80, r), .3, 1.7); d2 = d + .016 + press + .0055 * noise(N, W, 3.0, r) + (.018 + .070 * run) * spike * ss(d, -.11, .0)      # pressure; the edge follows the fibres; here and there it runs out along one
    ink = ss(d2, -.012, .020); pool = np.exp(-np.maximum(d2, 0) / .045); dens = .915 + .075 * pool + .030 * noise(N, W, 70, r) + .014 * noise(N, W, 12, r) + .016 * tooth; dry = ss(noise(N, W, 60, r) + .75 * tooth, 2.7, 3.4) * ss(d2, .05, .16); dens = np.clip(dens - .22 * dry, 0, 1); a = (ink * dens)[..., None]
    halo = np.clip(blur(ink, .10 * k) - ink, 0, 1) * .10; nib = np.array((.045, .082, .225), np.float32); col = col * (1 - halo[..., None] * np.array((1., .8, .45), np.float32)); col = col * (1 - a) + (nib * (1 + .25 * (1 - pool[..., None]) * np.array((.5, .7, 1.3), np.float32))) * a
    save8('label_col.png', col); save16('label_h.png', .5 + .055 * tooth + .05 * f3 - .10 * ink * ss(d2, 0, .12) - .02 * a[..., 0]); cv2.imwrite(os.path.join(TEX, 'label_ink.png'), (np.clip(ink * dens, 0, 1) * 255).astype(np.uint8))

# ------------------------------------------------------------------------------------------------ the shell
def shell(side):
    N = 4096; k = N / 96.0; r = np.random.default_rng(3 if side == 'face' else 4); print(side, k, 'px/mm')
    P = (lambda x, y: (48 + x, 48 - y)) if side == 'face' else (lambda x, y: (48 - x, 48 - y))                     # object mm -> picture mm (the back is drawn as seen from below)
    def fill(pts, v=1.0, z=None):
        z = np.zeros((N, N), np.float32) if z is None else z; cv2.fillPoly(z, [np.round(np.array([P(*S.F(x, y)) for x, y in pts]) * k * 16).astype(np.int32)], v, cv2.LINE_AA, 4); return z
    out = fill(S.OUT); de = cv2.distanceTransform((out > .5).astype(np.uint8), cv2.DIST_L2, 5) / k; track, lab = fill(S.TRACK), fill(S.LABEL_F if side == 'face' else S.LABEL_B); holes = fill(S.WP) + fill(S.HD) if side == 'face' else fill(S.CELL) + fill(S.HD) + fill(S.circ(*S.HUB, S.HUB_R)) + sum(fill(c) for c in S.MOONS + S.PINS)
    rim = lambda m: cv2.distanceTransform((m < .5).astype(np.uint8), cv2.DIST_L2, 5) / k; rin = lambda m: cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5) / k
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / k; n1, n2, n3, n4 = noise(N, N, 300, r), noise(N, N, 60, r), noise(N, N, 14, r), noise(N, N, 4, r)
    # ---- moulded: marks as height, 0.5 = the face, 1 unit = 1 mm / 2.5 (see floppy.py)
    h = np.zeros((N, N), np.float32); smooth = np.zeros((N, N), np.float32); sup = 1
    def marks(draw, depth, soft=.035):
        nonlocal h, smooth
        im = Image.new('L', (N, N), 0); draw(ImageDraw.Draw(im)); m = np.asarray(im, np.float32) / 255; h += depth * blur(m, soft * k); smooth = np.maximum(smooth, m)
    T = lambda d, s, at, mm, f='oldstd_bold', anc='mm': d.text(tuple(v * k for v in P(*at)), s, 255, ImageFont.truetype(os.path.join(FONTS, f + '.ttf'), int(mm * k)), anchor=anc)
    if side == 'face':
        def hd(d):                                                                                                      # the double-line HD of the high-density disks, pressed in beside the cut corner; upright when the shutter is up, as on every one of them
            L = lambda pts, w=.42: [d.line([tuple(v * k for v in P(*S.F(*p))) for p in pts], fill=255, width=int(w * k), joint='curve')] + [d.ellipse([c * k - w * k / 2 if i < 2 else c * k + w * k / 2 for i, c in enumerate(P(*S.F(*p)) * 2)], fill=255) for p in (pts[0], pts[-1])]
            x, y = 73.6, 7.4; L([(x, y), (x, y + 6.6)]); L([(x + 1.05, y), (x + 1.05, y + 2.9), (x + 2.75, y + 2.9), (x + 2.75, y)]); L([(x + 1.05, y + 6.6), (x + 1.05, y + 3.8), (x + 2.75, y + 3.8), (x + 2.75, y + 6.6)]); L([(x + 3.8, y), (x + 3.8, y + 6.6)])
            for q, x1 in ((3.3, 4.85), (2.3, 4.85)): L([(x + x1, y + 3.3 - q)] + [(x + x1 + .1 + q * math.sin(a), y + 3.3 - q * math.cos(a)) for a in np.linspace(0, math.pi, 25)] + [(x + x1, y + 3.3 + q)])
        marks(hd, -.10); arrow = fill(S.ARROW); smooth = np.maximum(smooth, arrow)
        ej = [(-41.5, -15), (41.2, 8), (-41.0, 22), (12, -11.2), (-22, -11.4)]
    else:
        def pill(d):
            (x0, y0), (x1, y1) = P(*S.B(80.4, 75.2)), P(*S.B(58.6, 77.8)); x0, x1 = min(x0, x1), max(x0, x1); y0, y1 = min(y0, y1), max(y0, y1); d.rounded_rectangle([x0 * k, y0 * k, x1 * k, y1 * k], radius=1.25 * k, fill=255)
        marks(pill, -.10)
        im = Image.new('L', (N, N), 0); d = ImageDraw.Draw(im); cx, cy = P(*S.B(69.5, 76.5)); f = ImageFont.truetype(os.path.join(FONTS, 'oldstd_bold.ttf'), int(1.75 * k)); s = 'ASSEMBLED FROM POEMS'; g = Image.new('L', (int(24 * k), int(4 * k)), 0); gd = ImageDraw.Draw(g); X = 0
        for ch in s: gd.text((X, 3 * k), ch, 255, f, anchor='ls'); X += f.getlength(ch) + .06 * k
        g = g.crop((0, 0, int(X), int(4 * k))).resize((int(18.4 * k), int(4 * k)), Image.LANCZOS); im.paste(g, (int(cx * k - 9.2 * k), int(cy * k - 2.4 * k))); m = np.asarray(im, np.float32) / 255; h += .075 * blur(m, .02 * k)
        ej = [(-41.5, -5), (41.2, 18), (-30.0, 12), (30, 18), (0, 28.5), (-24, -11.6)]
    for x, y in ej:                                                                                                    # the round ghosts of the ejector pins
        X, Y = P(x, y); q = np.hypot(xx - X, yy - Y); h += -.018 * (1 - ss(q, 1.72, 1.80)) + .010 * np.exp(-((q - 1.79) / .05) ** 2)
    h += .010 * n1 + .004 * n2                                                                                          # it shrank a little as it cooled
    # ---- what hands and drives did
    scr = np.zeros((N, N), np.float32); g = np.random.default_rng(8 if side == 'face' else 9)
    def scratch(x, y, a, L, w, v, bend=.05):
        t = np.linspace(-.5, .5, 14); b = g.normal(0, bend); p = np.stack([x + L * (t * np.cos(a) - b * t * t * np.sin(a)), y + L * (t * np.sin(a) + b * t * t * np.cos(a))], 1) * k; q = np.zeros((N, N), np.uint8) if False else None
        for i in range(13): cv2.line(scr, tuple(int(c * 16) for c in p[i]), tuple(int(c * 16) for c in p[i + 1]), float(v * math.sin(math.pi * (i + .6) / 14) ** .5), w, cv2.LINE_AA, 4)
    for _ in range(120): scratch(g.uniform(3, 93), g.uniform(3, 93), g.normal(np.pi / 2, .30) if g.random() < .6 else g.uniform(0, np.pi), g.gamma(2, 3.2), 1, g.uniform(.15, .65))
    for _ in range(7): scratch(g.uniform(6, 90), g.uniform(8, 88), g.uniform(0, np.pi), g.uniform(6, 22), 2, g.uniform(.5, .9))
    X0, Y0 = P(*S.F(8.9, 0)); X1, Y1 = P(*S.F(69.8, 31.5)); xa, xb, ya, yb = min(X0, X1), max(X0, X1), min(Y0, Y1), max(Y0, Y1); slide = np.zeros((N, N), np.float32)
    for _ in range(420):                                                                                              # the steel has gone to and fro here
        y = g.uniform(ya + .4, yb - .4) if g.random() < .6 else yb - .4 - abs(g.normal(0, 3)); L = g.uniform(6, 26); x = g.uniform(xa, xb); cv2.line(slide, (int(max(xa, x - L / 2) * k * 16), int(y * k * 16)), (int(min(xb, x + L / 2) * k * 16), int((y + g.normal(0, .02)) * k * 16)), float(g.uniform(.2, 1)), 1 if g.random() < .8 else 2, cv2.LINE_AA, 4)
    slide *= track; pol = np.exp(-np.maximum(de, 0) / 1.1) * (.80 + .35 * n2) + .55 * np.exp(-np.minimum(np.abs(xx - 3), np.abs(93 - xx)) / 3.6) * ss(n1 + .6 * n2, -.5, 1.0) * (1 - track) * (1 - lab)
    pol = pol + .40 * np.exp(-rim(np.maximum(lab, track)) / .55) * (1 - lab) * (1 - track) + .8 * smooth + .30 * track * ss(n1 + .5 * n2, -.8, .9); pol = np.clip(pol * (.82 + .2 * n3), 0, 1)
    gr = np.exp(-rin(lab) / .38) * lab + np.exp(-rin(track) / .45) * track + .8 * np.exp(-rin(np.clip(holes, 0, 1)) / .3) * (holes > .5) + .45 * np.exp(-rim(np.clip(holes, 0, 1)) / .22) * (holes < .5); gr = np.clip(gr * (.62 + .30 * n2 + .22 * n3), 0, 1); gr = np.maximum(gr, .10 * ss(n1 * .7 + .8 * n2 + .5 * n3, 1.4, 3.0)); gr = np.maximum(gr, (.42 + .75 * np.exp(-rin(arrow) / .22)) * arrow * (.8 + .2 * n3)) if side == 'face' else gr; hh = np.abs(blur(h, .02 * k) - blur(h, .12 * k)); gr = np.maximum(gr, np.clip(hh * 9, 0, .6) * (.6 + .3 * n3))
    save16(side + '_h.png', .5 + h * 2.5 - .012 * np.clip(scr, 0, 1) - .006 * slide); save8(side + '_m.png', np.stack([pol, gr, np.clip(scr * .9 + slide * .55, 0, 1)], -1))

def steel():
    k = 42.0; W, H = int(52 * k), int(34 * k); r = np.random.default_rng(21); g = np.random.default_rng(22); roll = noise(H, W, 260, r, .9); roll2 = noise(H, W, 900, r, 2.2); n1, n2, n3 = noise(H, W, 340, r), noise(H, W, 60, r), noise(H, W, 9, r); scr = np.zeros((H, W), np.float32)
    def ln(x, y, a, L, v, w=1, bend=0.0):
        t = np.linspace(-.5, .5, 12); p = np.stack([x + L * (t * np.cos(a) - bend * t * t * np.sin(a)), y + L * (t * np.sin(a) + bend * t * t * np.cos(a))], 1) * k
        for i in range(11): cv2.line(scr, tuple(int(c * 16) for c in p[i]), tuple(int(c * 16) for c in p[i + 1]), float(v * math.sin(math.pi * (i + .6) / 12) ** .4), w, cv2.LINE_AA, 4)
    for _ in range(900): ln(g.uniform(0, 52), g.uniform(0, 34) if g.random() < .55 else abs(g.normal(3.5, 3.0)), g.normal(0, .012), g.gamma(2, 5), g.uniform(.08, .45))          # opened and shut, opened and shut: hairlines along its travel, thickest by the fold
    for _ in range(26): ln(g.uniform(0, 52), g.uniform(1, 32), g.normal(0, .03), g.uniform(8, 34), g.uniform(.5, 1.), 1 + (g.random() < .3))
    for _ in range(60): ln(g.uniform(0, 52), g.uniform(0, 34), g.uniform(0, np.pi), g.gamma(2, 1.8), g.uniform(.12, .6), 1, g.normal(0, .3))
    for _ in range(5): ln(g.uniform(6, 46), g.uniform(6, 30), g.uniform(-.9, .9), g.uniform(5, 13), g.uniform(.6, 1.), 2, g.normal(0, .25))
    dent = np.zeros((H, W), np.float32); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / k
    for x, y, s, v in ((9, 24, 2.6, -.05), (20.5, 11, 1.3, -.035), (44, 27.5, 1.9, .03), (15.5, 29, 1.0, -.03)): dent += v * np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * s * s))
    smear = np.zeros((H, W), np.float32)
    fp = cv2.imread(GH + '/../../../eidoverse/assets/cache/textures/Fingerprints002_2k/' + next((f for f in os.listdir(GH + '/../../../eidoverse/assets/cache/textures/Fingerprints002_2k') if 'rough' in f.lower()), ''), 0); print('fingerprints', None if fp is None else fp.shape)
    if fp is not None: q = fp.astype(np.float32) / 255; q = cv2.resize(q, (W, W), interpolation=cv2.INTER_AREA)[:H]; q = (q - q.min()) / max(1e-3, q.max() - q.min()); smear = q
    h = .5 + 2.0 * (.004 * n1 + dent) + .010 * roll + .008 * roll2 - .055 * np.clip(scr, 0, 1); save16('steel_h.png', h)
    save8('steel_m.png', np.stack([np.clip(.5 + .16 * roll + .12 * roll2 + .10 * n1, 0, 1), np.clip(scr, 0, 1), np.clip(smear, 0, 1)], -1))

def grain():
    """the mould was eaten by sparks: round-shouldered pebbles about a sixth of a millimetre across, no two rows alike"""
    N = 1024; mm = 24.0; r = np.random.default_rng(1); f = np.fft.fftfreq(N, mm / N); fx, fy = np.meshgrid(f, f); q = np.hypot(fx, fy)
    def band(c, w, s): a = np.fft.fft2(np.random.default_rng(s).normal(size=(N, N))); a = np.real(np.fft.ifft2(a * np.exp(-((np.log(np.maximum(q, 1e-6) / c)) / w) ** 2))); return a / a.std()
    h = np.tanh(1.3 * band(5.0, .34, 1)) + .75 * np.tanh(1.2 * band(9.5, .36, 2)) + .22 * band(2.2, .4, 3); h /= h.std(); amp = .0052                                  # mm
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * amp / (2 * mm / N); dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * amp / (2 * mm / N); n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); print('grain slope', float(np.hypot(dx, dy).mean())); save8('grain_n.png', (n * .5 + .5).astype(np.float32))
if __name__ == '__main__':
    os.makedirs(TEX, exist_ok=True)
    for w in sys.argv[1:] or ('label', 'face', 'back', 'steel', 'grain'): dict(label=label, face=lambda: shell('face'), back=lambda: shell('back'), steel=steel, grain=grain)[w]()
