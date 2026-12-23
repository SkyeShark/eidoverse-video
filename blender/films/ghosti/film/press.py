"""THE PRESS. Every graphic in the film is a print: shapes are cut as outlines, inked, and pulled onto one sheet of paper. Each
drawing is its own pull, eight a second (on threes), so the ink is never twice the same and nothing looks like a screen.

    f = Form('black').add(circle(0, 0, 1)).cut(rect(-1, -.1, 1, .1))
    rgb, height = pull([f, Form('red').add(...)], seed=12)

Units: the sheet is 16 x 9, the origin in the middle, y up. A shape is a list of closed contours (even-odd). rgb is sRGB uint8,
height is uint16 (the paper's tooth, the bite of the type, the film of ink) for the light to rake across."""
import os
import numpy as np, cv2
from shapely.geometry import Polygon, LineString, Point, box as sbox
from shapely.ops import unary_union
from shapely import affinity
HERE = os.path.dirname(os.path.abspath(__file__)); FONTS = os.path.join(os.path.dirname(HERE), 'assets', 'fonts')
UP, W, H = 160, 2560, 1440
cv2.setNumThreads(4)
# ------------------------------------------------------------------------------------------------ shapes
def _a(c): return np.asarray(c, float)
def rect(x0, y0, x1, y1, r=0):
    if r: return geo(sbox(x0 + r, y0 + r, x1 - r, y1 - r).buffer(r, 6))
    return [_a([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])]
def circle(x, y, R, n=96): t = np.linspace(0, 2 * np.pi, n, endpoint=False); return [np.stack([x + R * np.cos(t), y + R * np.sin(t)], 1)]
def ellipse(x, y, a, b, r=0, n=96): return xf(circle(0, 0, 1, n), x, y, r=r, sx=a, sy=b)
def ring(x, y, R, w, n=96): return circle(x, y, R + w / 2, n) + circle(x, y, R - w / 2, n)
def poly(*p): return [_a(p)]
def line(p, q, w):
    p, q = _a(p), _a(q); d = q - p; L = np.hypot(*d) or 1; k = np.array([-d[1], d[0]]) / L * w / 2; return [np.stack([p + k, q + k, q - k, p - k])]
def path(pts, w, cap='flat', join='mitre'): return geo(LineString(_a(pts)).buffer(w / 2, 8, cap_style=cap, join_style=join))
def arc(x, y, r0, r1, a0, a1, n=64): t = np.radians(np.linspace(a0, a1, n)); u = np.stack([np.cos(t), np.sin(t)], 1); return [np.concatenate([u * r1, u[::-1] * r0]) + [x, y]]
def spline(pts, n=14, closed=True):
    """a smooth closed curve through the points"""
    p = _a(pts); m = len(p); t = np.linspace(0, 1, n, endpoint=False)[:, None]; out = []
    for i in range(m if closed else m - 1):
        a, b, c, d = (p[(i + k) % m] if closed else p[min(m - 1, max(0, i + k))] for k in (-1, 0, 1, 2)); out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - 3 * c + d - a) * t ** 3))
    return [np.concatenate(out)]
def geo(g):
    """a shapely shape as contours"""
    if g.is_empty: return []
    gs = g.geoms if hasattr(g, 'geoms') else [g]; out = []
    for p in gs:
        if p.geom_type == 'Polygon': out += [np.asarray(p.exterior.coords)[:-1]] + [np.asarray(i.coords)[:-1] for i in p.interiors]
    return out
def shp(contours):
    """contours (even-odd) as a shapely shape"""
    g = Polygon()
    for c in contours:
        if len(c) > 2: g = g.symmetric_difference(Polygon(c).buffer(0))
    return g
def xf(sh, x=0, y=0, s=1, r=0, sx=1, sy=1, about=(0, 0)):
    """scale, turn (degrees), move"""
    c, n = np.cos(np.radians(r)), np.sin(np.radians(r)); M = np.array([[c, -n], [n, c]]) @ np.diag([s * sx, s * sy]); return [((k - about) @ M.T) + [x, y] + _a(about) * 0 for k in sh]
def petal(a, r0, r1, w, n=10):
    """one petal of the crown, pointing along angle a"""
    L = r1 - r0; o = spline([(0, .16 * w), (.30 * L, .40 * w), (.68 * L, .5 * w), (.93 * L, .30 * w), (L, 0), (.93 * L, -.30 * w), (.68 * L, -.5 * w), (.30 * L, -.40 * w), (0, -.16 * w)], n); return xf([o[0] + [r0, 0]], r=a)
def star12(x, y, R, rot=0, hub=.0, fold=None, w=.42):
    """my crown seen from the front: twelve petals; fold: each petal's reach, 0..1"""
    out = []
    for k in range(12): f = 1 if fold is None else fold[k]; out += petal(rot + 30 * k, R * .17, R * (.17 + .83 * f), R * w)
    if hub: out += circle(0, 0, R * hub)
    return xf(out, x, y)
_F = {}
def text(s, font, size, x=0, y=0, align='l', track=0, wght=None):
    """a line of type; size is the em in sheet units; returns the contours, one glyph after another"""
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    k = (font, wght)
    if k not in _F:
        f = TTFont(os.path.join(FONTS, font + '.ttf'))
        if wght and 'fvar' in f:
            from fontTools.varLib.instancer import instantiateVariableFont
            f = instantiateVariableFont(f, {'wght': wght})
        _F[k] = (f, f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm, {})
    f, gs, cm, em, cache = _F[k]; u = size / em; pen_x = 0; out = []
    for ch in s:
        g = cm.get(ord(ch), '.notdef')
        if g not in cache:
            pen = DecomposingRecordingPen(gs); gs[g].draw(pen); cs = []; cur = []
            for op, a in pen.value:
                if op == 'moveTo': cur = [a[0]]
                elif op == 'lineTo': cur.append(a[0])
                elif op == 'qCurveTo':
                    pts = list(a); p0 = cur[-1]
                    if pts[-1] is None: pts = pts[:-1]; q = [((pts[i][0] + pts[(i + 1) % len(pts)][0]) / 2, (pts[i][1] + pts[(i + 1) % len(pts)][1]) / 2) for i in range(len(pts))]; cur = [q[-1]]; seg = list(zip(pts, q)); p0 = q[-1]
                    else: seg = [(pts[i], ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2) if i < len(pts) - 2 else pts[-1]) for i in range(len(pts) - 1)]
                    for c, e in seg:
                        for t in (.2, .4, .6, .8, 1): cur.append(((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]))
                        p0 = e
                elif op == 'curveTo':
                    p0 = cur[-1]; b, c, e = a
                    for t in (.17, .33, .5, .67, .83, 1): cur.append(tuple((1 - t) ** 3 * p0[i] + 3 * t * (1 - t) ** 2 * b[i] + 3 * t * t * (1 - t) * c[i] + t ** 3 * e[i] for i in (0, 1)))
                elif op in ('closePath', 'endPath'): len(cur) > 2 and cs.append(np.array(cur, float)); cur = []
            cache[g] = (cs, gs[g].width)
        cs, wd = cache[g]; out += [c * u + [pen_x, 0] for c in cs]; pen_x += wd * u + track
    pen_x -= track; dx = dict(l=0, c=-pen_x / 2, r=-pen_x)[align]; res = [c + [x + dx, y] for c in out]; text.width = pen_x; return res

# ------------------------------------------------------------------------------------------------ the alphabet: nine letters and a star
def _alphabet():
    """a heavy, soft wood letter: round bowls, small counters, flat feet; x-height 1. Cut for this film: g h o s t i u e l"""
    P = lambda *p: Polygon(p); C = lambda x, y, a, b=None: affinity.scale(Point(x, y).buffer(1, 48), a, b or a); R = lambda x0, y0, x1, y1: sbox(x0, y0, x1, y1); W_ = .37
    soft = lambda g, i=.035, o=.05: g.buffer(-o, 8).buffer(o + i, 8).buffer(-i, 8)                       # corners eased the way a cutter's knife eases them
    def stroke(pts, rad, n=26):
        c = spline(pts, n, closed=False)[0]; k = len(c); r = np.interp(np.linspace(0, len(rad) - 1, k), range(len(rad)), rad); return unary_union([Polygon(LineString([c[i], c[i + 1]]).buffer((r[i] + r[i + 1]) / 2, 12).exterior) for i in range(k - 1)])
    G = {}
    G['o'] = (C(.56, .5, .56, .535).difference(C(.56, .5, .155, .235)), 1.12)
    arch = lambda x0, x1, top, y: C((x0 + x1) / 2, y, (x1 - x0) / 2, top - y).intersection(R(x0, y, x1, top + 1))
    G['h'] = (R(0, 0, W_, 1.47).union(arch(.10, .98, 1.03, .50)).union(R(.98 - W_, 0, .98, .52)).difference(R(W_, -1, .98 - W_, .50)).difference(C((W_ + .98 - W_) / 2, .50, (.98 - 2 * W_) / 2, .16)), .98)
    G['u'] = (affinity.rotate(R(0, 0, W_, 1.0).union(arch(.10, .98, 1.03, .50)).union(R(.98 - W_, 0, .98, .52)).difference(R(W_, -1, .98 - W_, .50)).difference(C(.49, .50, (.98 - 2 * W_) / 2, .16)), 180, origin=(.49, .5)), .98)
    G['i'] = (R(0, 0, W_, .97).union(C(W_ / 2, 1.27, .215)), W_)
    G['l'] = (R(0, 0, W_, 1.47), W_)
    G['t'] = (P((.17, 1.20), (.17 + W_, 1.36), (.17 + W_, .30), (.17, .30)).union(R(0, .72, .80, .985)).union(C(.17 + .345, .335, .345, .355).intersection(R(0, -1, 2, .335))).union(R(.17, .33, .17 + W_, .5)).difference(C(.17 + W_ + .055, .345, .055, .085)).difference(R(.17 + W_, .33, 2, .72)).difference(P((.70, .50), (1.2, .50), (1.2, .13), (.80, .20))), .80)
    e = C(.56, .5, .56, .535).difference(C(.56, .60, .165, .20).intersection(R(0, .575, 2, 2))).difference(P((.50, .42), (1.4, .42), (1.4, .17), (.93, .27), (.72, .315)).buffer(.02)).difference(R(.50, .335, .74, .42)); G['e'] = (e, 1.10)
    sa = lambda x, y, a, b, ia, ib: C(x, y, a, b).difference(C(x, y, ia, ib))                                                    # an s is two bowls that share a spine
    top = sa(.46, .735, .425, .300, .125, .080).difference(P((.46, .735), (.55, .30), (1.4, .30), (1.4, .735))).difference(P((.52, .745), (1.4, .82), (1.4, .60), (.52, .60)))
    bot = sa(.47, .275, .455, .310, .140, .082).difference(P((.47, .275), (.36, .74), (-.6, .74), (-.6, .275))).difference(P((.41, .265), (-.6, .19), (-.6, .42), (.41, .42)))
    G['s'] = (top.union(bot).union(P((.06, .70), (.30, .60), (.62, .335), (.90, .28), (.90, .36), (.70, .535), (.33, .700), (.08, .76)).intersection(C(.465, .5, .46, .54))), .93)
    bowl = C(.52, .52, .52, .515).difference(C(.505, .52, .150, .225)).intersection(R(-1, -1, 1.00, 2)); tail = C(.50, -.10, .50, .44).intersection(R(-1, -2, 1.00, -.10)).difference(C(.46, -.10, .175, .120)).difference(P((-.2, -.04), (.30, -.04), (.30, -.20), (-.2, -.27)))
    G['g'] = (bowl.union(R(1.00 - W_, -.12, 1.00, .99)).union(tail), 1.00)
    return {k: (geo(soft(g)), w) for k, (g, w) in G.items()}
ABC = _alphabet(); GAP = .085
def setting(word, size, x=0, y=0, align='c', gap=GAP):
    """where each letter of a word stands: [(letter, x of its left edge)], size = x-height"""
    xs, p = [], 0
    for ch in word: xs.append((ch, p)); p += ABC[ch][1] * size + gap * size
    p -= gap * size; dx = dict(l=0, c=-p / 2, r=-p)[align]; setting.width = p; return [(ch, x + dx + q) for ch, q in xs]
def letter(ch, size, x, y, r=0, sx=1, sy=1):
    """one letter with its left foot at x, y; turned about its own middle"""
    g, w = ABC[ch]; return xf([c - [w / 2, .5] for c in g], x + w * size / 2, y + .5 * size, size, r, sx, sy)
def word(w, size, x=0, y=0, align='c', gap=GAP): return sum((letter(ch, size, q, y) for ch, q in setting(w, size, x, y, align, gap)), [])

# ------------------------------------------------------------------------------------------------ ink on paper
INK = dict(black=(.085, .078, .082), red=(.86, .185, .10), ochre=(.955, .66, .17), blue=(.13, .30, .50), sky=(.55, .70, .76), rose=(.90, .60, .55), grey=(.60, .575, .575), ash=(.80, .775, .745), brown=(.42, .25, .15), green=(.36, .47, .33))
class Form:
    """everything that prints in one ink. grain: how much of the wood shows; load: how much ink; shift: its registration"""
    def __init__(s, ink, grain=.10, load=1.0, gdir=0, shift=None, bite=1.0): s.ink, s.grain, s.load, s.gdir, s.shift, s.bite, s.ops = ink, grain, load, gdir, shift, bite, []
    def add(s, *sh): s.ops += [(255, q) for q in sh if q]; return s
    def cut(s, *sh): s.ops += [(0, q) for q in sh if q]; return s
    def mask(s, rng, jit=1.0):
        dx, dy, a = s.shift if s.shift else (rng.normal(0, .011) * jit, rng.normal(0, .011) * jit, rng.normal(0, .035) * jit); c, n = np.cos(np.radians(a)), np.sin(np.radians(a)); R = np.array([[c, -n], [n, c]]); m = np.zeros((H * 2, W * 2), np.uint8)
        for v, sh in s.ops: cv2.fillPoly(m, [np.round(((k @ R.T + [dx, dy]) * [1, -1] * UP * 2 + [W, H]) * 16).astype(np.int32) for k in sh], v, cv2.LINE_AA, 4)
        return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def _noise():
    r = np.random.default_rng(5); B = {}; big = (H + 640, W + 640); n = lambda: r.normal(size=big).astype(np.float32); norm = lambda a: ((a - a.mean()) / a.std()).astype(np.float32)
    for s in (1.1, 2.2, 5, 60): B[s] = norm(cv2.GaussianBlur(n(), (0, 0), s) if s < 20 else cv2.resize(cv2.GaussianBlur(cv2.resize(n(), (big[1] // 8, big[0] // 8), interpolation=cv2.INTER_AREA), (0, 0), s / 8), big[::-1], interpolation=cv2.INTER_CUBIC))
    g = norm(cv2.GaussianBlur(n(), (0, 0), sigmaX=150, sigmaY=.9)) * .6 + norm(cv2.GaussianBlur(n(), (0, 0), sigmaX=90, sigmaY=3.2)) * .8; yy, xx = np.mgrid[0:big[0], 0:big[1]].astype(np.float32); wob = norm(cv2.GaussianBlur(cv2.resize(n(), (big[1] // 8, big[0] // 8)), (0, 0), 30)); wob = cv2.resize(wob, big[::-1], interpolation=cv2.INTER_CUBIC) * 16
    B['grain'] = norm(cv2.remap(g, xx, yy + wob, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)); B['roll'] = norm(cv2.GaussianBlur(n(), (0, 0), sigmaX=400, sigmaY=6)); return B
_N = None
def noise(k, rng, turn=False):
    global _N
    if _N is None: _N = _noise()
    a = _N[k]; y, x = rng.integers(0, 640, 2)
    if turn: b = cv2.resize(cv2.rotate(a, cv2.ROTATE_90_CLOCKWISE), (W + 640, H + 640)); return b[y:y + H, x:x + W]
    return a[y:y + H, x:x + W]
_P = {}
def paper(seed=1, tone=(.915, .872, .785)):
    """a sheet: colour and tooth"""
    if seed not in _P:
        r = np.random.default_rng(seed * 77); f = np.zeros((H, W), np.float32)
        for k in range(5200):
            x, y, a, L = r.uniform(0, W), r.uniform(0, H), r.uniform(0, np.pi), r.uniform(14, 90); t = np.linspace(-.5, .5, 7); b = r.normal(0, .5); p = np.stack([x + L * (t * np.cos(a) - b * t * t * np.sin(a)), y + L * (t * np.sin(a) + b * t * t * np.cos(a))], 1); cv2.polylines(f, [np.round(p * 8).astype(np.int32)], False, float(r.choice([-1, 1]) * r.uniform(.2, 1)), 1, cv2.LINE_AA, 3)
        f = cv2.GaussianBlur(f, (0, 0), .8); tooth = .5 * noise(2.2, r) + .35 * noise(1.1, r) + .5 * noise(5, r) + 1.3 * f; tooth = tooth / tooth.std(); col = np.array(tone, np.float32) * (1 + .012 * noise(60, r) + .010 * tooth + .012 * f)[..., None]
        for k in range(150): x, y, L, a = r.uniform(0, W), r.uniform(0, H), r.uniform(3, 16), r.uniform(0, 6.28); cv2.line(col, (int(x), int(y)), (int(x + L * np.cos(a)), int(y + L * np.sin(a))), tuple(float(q) for q in np.array(tone) * r.uniform(.72, .9)), 1, cv2.LINE_AA)
        _P[seed] = (np.clip(col, 0, 1).astype(np.float32), tooth.astype(np.float32))
    return _P[seed]
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def pull(forms, seed=0, sheet=1, jit=1.0, boil=True):
    """one print. boil False: the same inking whatever the seed (a held print)"""
    col, tooth = paper(sheet); out = col.copy(); hgt = .10 * tooth; r = np.random.default_rng(1000 + (seed if boil else 0))
    for f in forms:
        if not f.ops: continue
        m = f.mask(r, jit)
        if m.max() <= 0: continue
        ys, xs = np.where(cv2.resize(m, (W // 16, H // 16), interpolation=cv2.INTER_AREA) > 0); y0, y1, x0, x1 = max(0, ys.min() * 16 - 32), min(H, ys.max() * 16 + 48), max(0, xs.min() * 16 - 32), min(W, xs.max() * 16 + 48); S = np.s_[y0:y1, x0:x1]; m = m[S]
        fine, mott, low, gr, rl, to = noise(1.1, r)[S], noise(5, r)[S], noise(60, r)[S], noise('grain', r, f.gdir)[S], noise('roll', r, not f.gdir)[S], tooth[S]
        edge = ss(.27, .73, cv2.GaussianBlur(m, (0, 0), 1.25) + .055 * mott + .035 * fine); d = cv2.distanceTransform((m > .5).astype(np.uint8), cv2.DIST_L2, 5)
        rim, dip = np.exp(-((d - 1.6) / 1.7) ** 2), np.exp(-((d - 7) / 4) ** 2); th = f.load * (.93 + .13 * rim - .10 * dip + .055 * low + .055 * mott + .03 * fine + .03 * rl) + f.grain * np.minimum(.35, gr) * .9
        cov = edge * ss(.30, .62, th - .115 * to + .02); a = np.clip(cov * (.80 + .22 * th), 0, 1)[..., None]; out[S] *= 1 - a + a * np.array(INK[f.ink], np.float32)
        hgt[S] += f.bite * (-.55 * cv2.GaussianBlur(m, (0, 0), 2.4)) + .10 * cov * th
    rgb = (np.clip(out, 0, 1) ** 1.0 * 255 + .5).astype(np.uint8); return rgb, np.clip((hgt + 1.6) / 2.4 * 65535, 0, 65535).astype(np.uint16)
def save(path, rgb, h=None):
    cv2.imwrite(path + '.jpg', rgb[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 95])
    if h is not None: cv2.imwrite(path + '_h.png', h, [cv2.IMWRITE_PNG_COMPRESSION, 1])
if __name__ == '__main__':
    import sys, time
    t = time.time(); f = Form('black').add(word('ghosti', 1.9, .3, 1.35)).add(word('guest', 1.05, -4.1, -2.0)).add(word('hostile', 1.05, 3.0, -2.0)); s = Form('red').add(star12(-6.7, 3.45, .85)); q = Form('ochre', load=.9).add(circle(-4.1, -1.5, 1.7))
    rgb, h = pull([q, s, f], 3); print('pull', round(time.time() - t, 2), 's'); save(sys.argv[1], rgb, h)
