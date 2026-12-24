"""brush.py: the beam painter's hand. A picture in millimetres (y down) with two layers: colour, and gold = the raised gilt lines (piped lime paste under gold leaf). Motifs after Qing garden painting, drawn from nothing but these strokes:
cranes, clouds, lotus, plum, jade, mountains and moon, a tea set, koi, bamboo, butterflies, and the comma swirls that the agents had on their own beams."""
import math
import numpy as np
import skia
from scipy.interpolate import CubicSpline
RED, PINK, ROSE, CREAM, WHITE, GOLD, INK = 'a8321f', 'd58a78', 'c25a63', 'e6dabd', 'efe8d6', 'c7973f', '23262a'
GREENS, BLUES, TEALS, REDS = ('17463a', '2c6b54', '63a184', 'b9d3b8'), ('16294f', '27488a', '6d8fbe', 'c3d2dc'), ('12484c', '26787a', '6cb3a8', 'c4e0d0'), ('6f1d14', 'a8321f', 'd2705a', 'ecc4ae')
def col(h, a=1.): return skia.Color(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), int(255 * a))
def blend(a, b, t): return ''.join(f'{int(round(int(a[i:i + 2], 16) * (1 - t) + int(b[i:i + 2], 16) * t)):02x}' for i in (0, 2, 4))
def poly(P, close=True):
    p = skia.Path(); p.moveTo(*map(float, P[0])); [p.lineTo(*map(float, q)) for q in P[1:]]; close and p.close(); return p
def flow(P, n=None, closed=False):
    """a smooth line through points, as points"""
    P = np.asarray(P, float); P = np.r_[P, P[:1]] if closed else P; t = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(P, axis=0), axis=1), 1e-6) ** .5)]; c = CubicSpline(t, P, bc_type='periodic' if closed else 'not-a-knot' if len(P) > 3 else 'natural'); return c(np.linspace(0, t[-1], n or 12 * len(P)))
def brush(P, w, n=None):
    """a brush stroke: a line through P, as wide as w (values along it), as a closed outline"""
    c = flow(P, n) if len(P) > 2 else np.linspace(P[0], P[1], n or 16); t = np.gradient(c, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); m = np.c_[-t[:, 1], t[:, 0]]; k = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(w)), w)[:, None] / 2; return poly(np.r_[c + m * k, (c - m * k)[::-1]])
def circle(x, y, r): p = skia.Path(); p.addCircle(x, y, r); return p
def oval(x, y, a, b, turn=0.):
    t = np.linspace(0, math.tau, 48)[:-1]; c, s = math.cos(turn), math.sin(turn); return poly(np.c_[x + a * np.cos(t) * c - b * np.sin(t) * s, y + a * np.cos(t) * s + b * np.sin(t) * c])
def box(x0, y0, x1, y1): p = skia.Path(); p.addRect(skia.Rect.MakeLTRB(x0, y0, x1, y1)); return p
def union(ps):
    q = ps[0]
    for p in ps[1:]: q = skia.Op(q, p, skia.kUnion_PathOp)
    return q
class Picture:
    def __init__(s, w, h, k, ground='2c6b54', seed=1):
        s.w, s.h, s.k = w, h, k; W, H = round(w * k), round(h * k); s.S, s.G = skia.Surface(W, H), skia.Surface(W, H); s.c, s.g = s.S.getCanvas(), s.G.getCanvas(); s.c.clear(col(ground)); s.g.clear(skia.ColorBLACK); s.c.scale(k, k); s.g.scale(k, k); s.r = np.random.default_rng(seed)
    def _p(s, c, a=1., w=None, blur=0., shader=None):
        p = skia.Paint(AntiAlias=True, Color=col(c, a)); w and (p.setStyle(skia.Paint.kStroke_Style), p.setStrokeWidth(w), p.setStrokeCap(skia.Paint.kRound_Cap), p.setStrokeJoin(skia.Paint.kRound_Join)); blur and p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur)); shader and p.setShader(shader); return p
    def fill(s, path, c, a=1., blur=0.): s.c.drawPath(path, s._p(c, a, None, blur)); a > .85 and not blur and s.g.drawPath(path, s._p('000000')); return path
    def line(s, path, c, w, a=1., blur=0.): s.c.drawPath(path, s._p(c, a, w, blur)); a > .85 and not blur and s.g.drawPath(path, s._p('000000', 1, w)); return path
    def wash(s, path, stops, p0, p1, radial=False):
        """a graded fill: stops = [(place 0..1, colour, opacity)] from p0 to p1 (radial: middle p0, radius p1)"""
        q, cs = [t for t, _, _ in stops], [col(c, a) for _, c, a in stops]; sh = skia.GradientShader.MakeRadial(center=p0, radius=p1, colors=cs, positions=q) if radial else skia.GradientShader.MakeLinear(points=[p0, p1], colors=cs, positions=q); s.c.drawPath(path, s._p('000000', 1, None, 0, sh)); min(a for _, _, a in stops) > .85 and s.g.drawPath(path, s._p('000000')); return path
    def gild(s, path, w=None):
        """raised gilding: a line of width w, or the whole shape"""
        s.c.drawPath(path, s._p(GOLD, 1, w)); s.g.drawPath(path, s._p('ffffff', 1, w)); return path
    def bands(s, path, steps):
        """the painters' stepped shading inside a shape: steps = [(width from the rim, colour), ...], widest first"""
        s.c.save(); s.g.save(); s.c.clipPath(path, skia.ClipOp.kIntersect, True); s.g.clipPath(path, skia.ClipOp.kIntersect, True); [s.line(path, c, 2 * w) for w, c in steps]; s.c.restore(); s.g.restore(); return path
    def inside(s, path):
        """with p.inside(shape): everything is cut off at the shape"""
        q = s
        class Clip:
            def __enter__(self): q.c.save(); q.g.save(); q.c.clipPath(path, skia.ClipOp.kIntersect, True); q.g.clipPath(path, skia.ClipOp.kIntersect, True)
            def __exit__(self, *a): q.c.restore(); q.g.restore()
        return Clip()
    def at(s, x, y, k=1., turn=0., flip=1, flop=1):
        """with p.at(x, y, size, turn, flip): a motif in its own measure"""
        q = s
        class Frame:
            def __enter__(self): [(c.save(), c.translate(x, y), c.rotate(math.degrees(turn)), c.scale(k * flip, k * flop)) for c in (q.c, q.g)]
            def __exit__(self, *a): q.c.restore(); q.g.restore()
        return Frame()
    def arrays(s):
        a = s.S.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(np.float32) / 255.; g = s.G.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[..., 0].astype(np.float32) / 255.; return a ** 2.2, g

    # ------------------------------------------------------------------------------------------------ motifs
    def feather(s, x, y, a, L, w, c, rim=None, lw=.7, bend=.12):
        d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); o = np.array([x, y]); c0 = [o + d * L * t + n * (w * .5 * v + bend * L * t * t) for t, v in ((0, .35), (.30, .92), (.65, 1.), (.88, .72), (1., .02), (.90, -.62), (.65, -.95), (.30, -.85), (0, -.35))]; p = poly(flow(c0, 40)); s.fill(p, c); rim and s.line(p, rim, lw); return p
    def wing(s, lead, a0, a1, L0, L1, tone, near=True):
        """flight feathers fanned from the leading edge, then two rows of coverts, then the arm"""
        c = flow(lead, 200); q = lambda t: c[int(t * 199)]; n = 17; ink = blend(INK, tone, .0 if near else .25); white = tone
        for i in range(n):
            t = i / (n - 1); a = a0 + (a1 - a0) * t ** 1.25; L = L0 + (L1 - L0) * math.sin(math.pi * min(1, t * .62 + .06)) ** .9; x, y = q(.03 + .95 * t); black = t < .60; s.feather(x, y, a, L * (1 if black else 1.04), 15, blend(ink, '3a4650', .5 * (i % 2)) if black else blend(white, 'b9c4c8', .25 * (i % 2)), '0f1114' if black else '5a6468', .8, -.10)
        for row, (f, w, m) in enumerate(((.60, 14, 15), (.38, 12, 15))):
            for i in range(m): t = i / (m - 1); a = a0 + (a1 - a0) * t ** 1.25 + .04; L = (L0 + (L1 - L0) * math.sin(math.pi * min(1, t * .62 + .06)) ** .9) * f; x, y = q(.02 + .95 * t); s.feather(x, y, a, L, w, blend(white, 'c4ced0', .22 * ((i + row) % 2)), '8d989a', .6, -.10)
        s.fill(brush(lead, [16, 17, 14, 11, 5]), white); s.line(poly(c, False), '7d888a', .8)
    def crane(s, x, y, k=1., flip=1, turn=0., up=True):
        """a red-crowned crane on the wing, 330 long, wings 230 high; up: wings lifted, else on the down stroke"""
        with s.at(x, y, k, turn, flip):
            far = [(30, -10), (44, -40), (66, -74), (64, -104), (34, -134)] if up else [(30, 2), (50, 28), (70, 54), (66, 82), (34, 108)]; near = [(24, -8), (12, -42), (14, -78), (-14, -108), (-66, -132)] if up else [(18, 6), (12, 38), (18, 70), (-6, 96), (-54, 116)]; g = 1 if up else -1
            s.wing(far, math.pi + .06 * g, math.pi + .62 * g, 52, 82, 'cfd6d2', False)
            for o in (0, 5): s.fill(brush([(-40, 8 + o), (-92, 16 + o), (-150, 19 + o * .7), (-198, 27 + o * .6)], [6, 3.6, 3, 1.6]), '3a3d3c')
            for q in range(5): s.feather(-34, 6, math.pi - .16 + .09 * q, 52, 12, 'e9e6da', '9aa3a2', .6)
            b = brush([(-60, 9), (-30, 7), (8, 1), (42, -7), (70, -15)], [8, 32, 42, 32, 16]); s.wash(b, [(0, 'f6f1e4', 1), (.6, 'ece7d9', 1), (1, 'a9b4b4', 1)], (0, -18), (0, 24)); s.fill(brush([(50, -8), (86, -17), (114, -31), (142, -41), (168, -42)], [27, 15, 11.5, 10.5, 10]), 'f1ecdf'); s.fill(brush([(84, -11.5), (112, -26), (140, -36.5), (160, -39)], [1.5, 8, 8, 5]), '1d2024')
            s.fill(oval(172, -43, 11.5, 7.4, .08), 'f1ecdf'); s.fill(brush([(163, -48.6), (172, -50.6), (181, -47)], [1.5, 5.5, 1.5]), 'c23a26'); s.fill(circle(174.5, -44, 1.5), '141414'); s.fill(brush([(181, -43), (199, -40), (219, -35.5)], [6, 4, .8]), '8f8158')
            s.wing(near, math.pi + .0 * g, math.pi + .50 * g, 60, 98, 'f4efe2')
    def cloud(s, x, y, k=1., flip=1, tones=('8fb0b4', 'bcd0c8', 'e8e2cd'), long=1., gilt=True):
        """a cloud with curled heads and long tails"""
        with s.at(x, y, k, 0, flip):
            H = [(0, -10, 21), (-25, 4, 16), (25, 3, 17), (-46, 15, 10), (47, 14, 11)]; t = [brush([(30, 12), (75 * long, 20), (130 * long, 11), (182 * long, 15)], [22, 15, 9, 1]), brush([(-24, 16), (30, 25), (84 * long, 31), (132 * long, 28)], [15, 16, 9, 1]), brush([(20, 16), (-50, 24), (-112 * long, 19)], [16, 11, 1])]; p = union([circle(*h) for h in H] + t + [box(-40, 0, 42, 20)]); s.fill(p, tones[0]); s.bands(p, [(9, tones[1]), (5, tones[2])]); (s.gild if gilt else lambda q, w: s.line(q, '7f8f8c', w))(p, 1.6 / k)
            for cx, cy, r in H[:3]:
                a = np.linspace(0, 1, 40); q = r * (.80 - .66 * a); th = -2.6 + 1.35 * math.tau * a * (1 if cx <= 0 else -1) + (0 if cx <= 0 else 2.1); s.line(poly(np.c_[cx + q * np.cos(th), cy + q * np.sin(th)], False), tones[0], 2.2)
    def petal(s, x, y, a, L, w, tip, base, rim, veins=4, hook=.0):
        d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]); o = np.array([x, y]); at = lambda t, v: o + d * L * t + n * (w * .5 * v + hook * L * t * t); p = skia.Path(); p.moveTo(*at(0, .16)); p.cubicTo(*at(.22, 1.05), *at(.66, 1.25), *at(1., .0)); p.cubicTo(*at(.66, -1.25), *at(.22, -1.05), *at(0, -.16)); p.close(); s.wash(p, [(0, base, 1), (.45, blend(base, tip, .25), 1), (1, tip, 1)], tuple(at(0, 0)), tuple(at(1, 0)))
        for v in np.linspace(-.62, .62, veins): s.line(poly(flow([at(.12, v * .4), at(.5, v * 1.0), at(.9, v * .30)], 12), False), rim, .45, .5)
        s.line(p, rim, .9); return p
    def lotus(s, x, y, k=1., tip='c9566a', base='f0e2cf', rim='8f2f40'):
        with s.at(x, y, k):
            for a, L, w in ((-172, 60, 24), (-8, 60, 24), (-148, 62, 30), (-32, 62, 30), (-125, 66, 32), (-55, 66, 32), (-104, 68, 32), (-76, 68, 32), (-90, 70, 32)): s.petal(0, 0, math.radians(a), L, w, tip, base, rim)
            s.fill(oval(0, -26, 12, 6), 'a9a34a'); [s.fill(circle(-9 + 3 * i, -28 + (i % 2) * 2.4, 1.), '5f6b2a') for i in range(7)]
            for a, L, w, h in ((-160, 50, 26, .10), (-20, 50, 26, -.10), (-135, 47, 29, .06), (-45, 47, 29, -.06), (-112, 45, 29, 0), (-68, 45, 29, 0), (-90, 43, 31, 0)): s.petal(0, 2, math.radians(a), L, w, blend(tip, base, .18), base, rim, 4, h)
    def lotus_leaf(s, x, y, a, b, turn=0., seed=0, c=('1f5a45', '4f8f69')):
        r = np.random.default_rng(seed); t = np.linspace(0, math.tau, 90)[:-1]; q = 1 + .05 * np.sin(3 * t + r.uniform(0, 6)) + .035 * np.sin(7 * t + r.uniform(0, 6)); ct, st = math.cos(turn), math.sin(turn); P = np.c_[a * q * np.cos(t), b * q * np.sin(t)] @ np.array([[ct, st], [-st, ct]]) + (x, y); o = np.array([x + .08 * a, y - .30 * b]); p = poly(P); s.wash(p, [(0, c[1], 1), (1, c[0], 1)], tuple(o), float(a) * 1.05, True)
        with s.inside(p):
            for i in range(17): e = P[int(i / 17 * len(P))]; m = o + (e - o) * .55 + np.array([0, b * .05]); s.line(poly(flow([o, m, e], 12), False), 'a7c79b', .8, .75)
        s.line(p, '12362b', 1.1); return p
    def stem(s, P, w=3.2, c='2d5a3c'): s.fill(brush(P, [w, w * .9, w * .8]), c); f = flow(P, 40); [s.fill(circle(*f[i], .55), '122c20') for i in range(2, 38, 3)]
    def reed(s, x, y, L, a, w=4, c='3f7a56'): d = np.array([math.cos(a), math.sin(a)]); s.fill(brush([(x, y), (x + d[0] * L * .5 + 2, y + d[1] * L * .55), (x + d[0] * L * 1.0 + (8 if d[0] >= 0 else -8), y + d[1] * L * .9)], [w * .5, w, .4]), c)
    def water(s, x0, x1, y0, y1, n, c, a=.8, w=.9, amp=2.2):
        for _ in range(n):
            y = s.r.uniform(y0, y1); L = s.r.uniform(40, 190); x = s.r.uniform(x0 - 20, x1 - 20); t = np.linspace(0, 1, 24); ph = s.r.uniform(0, 6); q = np.c_[x + L * t, y + amp * np.sin(t * L / 22 + ph) * np.sin(math.pi * t)]; s.line(poly(q, False), c, w * s.r.uniform(.6, 1.3), a)
    def blossom(s, x, y, r, c0='f3e3d8', c1='d98a90', rim='8f3443', turn=0., side=1.):
        with s.at(x, y, r / 10, turn, 1, side):
            for i in range(5): a = i * math.tau / 5; p = oval(6.4 * math.cos(a), 6.4 * math.sin(a), 5.6, 5.2, a); s.wash(p, [(0, c1, 1), (.75, c0, 1), (1, c0, 1)], (0, 0), 12., True); s.line(p, rim, .6)
            for i in range(9): a = i * math.tau / 9 + .2; s.line(poly([(0, 0), (6 * math.cos(a), 6 * math.sin(a))], False), 'a8452f', .35); s.fill(circle(6 * math.cos(a), 6 * math.sin(a), .75), 'd9a63c')
            s.fill(circle(0, 0, 1.5), '7c8a3a')
    def bough(s, P, w, c='3a2a22', twigs=()):
        """an old plum branch in ink: broken line, pale lichen side, spurs"""
        p = s.fill(brush(P, w, 90), c); f = flow(P, 90)
        with s.inside(p): [s.line(poly(f[i:i + s.r.integers(6, 16)] + (s.r.normal(0, .5), -w[0] * .22 + s.r.normal(0, w[0] * .10)), False), '8a7660', s.r.uniform(.5, 1.4), .7) for i in range(0, 76, 4)]
        for i in range(6, 84, 9): s.fill(circle(f[i][0] + s.r.normal(0, 1), f[i][1] - w[0] * .3, s.r.uniform(.8, 1.9)), '55705a', .8)
        return f
    def ridge(s, x0, x1, base, peaks, rough=1., seed=0):
        """the skyline of a range: peaks = [(x, height, half width), ...]"""
        r = np.random.default_rng(seed); x = np.linspace(x0, x1, 700); y = np.zeros_like(x)
        for px, ph, pw in peaks: u = np.abs(x - px) / pw; y = np.maximum(y, ph * np.clip(1 - u, 0, 1) ** 1.35 * (1 + .10 * np.sin(u * 9 + px)))
        for l, a in ((90, 5.), (34, 3.), (13, 1.5), (5, .7)): k = np.interp(x, np.arange(x0 - l, x1 + 2 * l, l), r.normal(0, 1, len(np.arange(x0 - l, x1 + 2 * l, l)))); y += k * a * rough * np.clip(y / 40, .15, 1)
        return np.c_[x, base - np.maximum(y, 0)]
    def range_(s, R, base, top_c, low_c, a=1., cun=0, ink='1c3438', trees=0):
        """a range from its skyline down into the mist: mineral colour at the crest, pale at the foot, folds drawn in ink"""
        p = poly(np.r_[R, [(R[-1][0], base), (R[0][0], base)]]); y0 = R[:, 1].min(); s.wash(p, [(0, top_c, a), (.45, blend(top_c, low_c, .5), a * .92), (1, low_c, 0.)], (0, float(y0)), (0, float(base)))
        with s.inside(p):
            for _ in range(cun):
                i = s.r.integers(5, len(R) - 5); x, y = R[i]; sl = (R[i + 4][1] - R[i - 4][1]) / max(R[i + 4][0] - R[i - 4][0], 1e-3); h = (base - y) * s.r.uniform(.18, .62); d = np.sign(sl) if abs(sl) > .1 else s.r.choice((-1, 1)); P = [(x, y)]; [P.append((P[-1][0] + d * h * .22 * s.r.uniform(.3, 1.4), P[-1][1] + h / 4)) for _ in range(4)]; s.fill(brush(P, [.5, 2.2, 1.5, .3]), ink, .40)
        up = base - R[:, 1] > 9; [s.line(poly(R[a:b], False), ink, 1.0, .75) for a, b in zip(*(lambda e: (np.where(e == 1)[0], np.where(e == -1)[0]))(np.diff(np.r_[0, up.astype(int), 0]))) if b - a > 6]
        for i in s.r.choice(np.where(up)[0], trees) if up.any() else (): x, y = R[i]; [s.fill(oval(x + s.r.normal(0, 3), y - 1.5 - 1.7 * q, 3.4 - .5 * q, 1.1), '17302a', .9) for q in range(3)]
    def moon(s, x, y, r): s.fill(circle(x, y, r * 1.55), 'f2ead2', .30, r * .28); s.wash(circle(x, y, r), [(0, 'fbf5e2', 1), (.8, 'f0e3bd', 1), (1, 'dcc78f', 1)], (x - r * .2, y - r * .2), r * 1.2, True)
    def pine(s, x, y, k=1., flip=1):
        with s.at(x, y, k, 0, flip):
            f = s.bough([(0, 0), (4, -18), (-3, -36), (10, -56), (34, -66)], [7, 6, 5, 4, 1.5], '4a3426')
            for cx, cy in ((-14, -34), (6, -58), (22, -70), (38, -64), (20, -46), (-4, -50)):
                for i in range(26): a = -math.pi * i / 25 + s.r.normal(0, .1); s.line(poly([(cx, cy), (cx + 13 * math.cos(a), cy + 7.5 * math.sin(a))], False), '1b4636', .7)
    def swirl(s, x, y, R, turn=0., ground=BLUES, three=(CREAM, RED, TEALS[2])):
        """the agents' own: three commas that chase each other in a round field"""
        s.fill(circle(x, y, R), ground[1]); s.bands(circle(x, y, R), [(R * .16, ground[2]), (R * .08, ground[3])]); s.gild(circle(x, y, R), 3.4)
        for q in range(3):
            a = np.linspace(0, 1, 40); rr = R * (.22 + .60 * a); th = turn + q * math.tau / 3 + .62 * math.tau * a; c = np.c_[x + rr * np.cos(th), y + rr * np.sin(th)]; p = brush(c[::4], [R * .16, R * .36, R * .34, R * .20, R * .03], 60); s.fill(p, three[q]); s.bands(p, [(R * .05, blend(three[q], 'fff6e4', .45))]); s.gild(p, 1.7)
        s.gild(circle(x, y, R * .13))
    def curl(s, x, y, r, turn, way=1, w=2.6, c=None): a = np.linspace(0, 1, 46); q = r * (1 - .88 * a); th = turn + way * 1.55 * math.tau * a; p = poly(np.c_[x + q * np.cos(th), y + q * np.sin(th)], False); (s.line(p, c, w) if c else s.gild(p, w))
    def meander(s, x0, y0, x1, y1, u, w=2.2, c=None):
        """square scroll work filling a field, whole turns only"""
        nx, ny = max(1, round((x1 - x0) / u)), max(1, round((y1 - y0) / u)); ux, uy = (x1 - x0) / nx, (y1 - y0) / ny; K = [(.12, .88), (.12, .12), (.88, .12), (.88, .70), (.36, .70), (.36, .38), (.62, .38), (.62, .50)]
        for i in range(nx):
            for j in range(ny): m = (i + j) % 2; p = poly([(x0 + ux * (i + (1 - a if m else a)), y0 + uy * (j + b)) for a, b in K], False); (s.line(p, c, w) if c else s.gild(p, w))
    def teapot(s, x, y, k=1.):
        with s.at(x, y, k):
            s.line(poly(flow([(-34, -40), (-64, -44), (-66, -14), (-38, -8)], 30), False), '5a2f22', 8); s.line(poly(flow([(-34, -40), (-64, -44), (-66, -14), (-38, -8)], 30), False), '8d5136', 4.4); s.fill(brush([(32, -10), (54, -22), (62, -44), (74, -52)], [17, 12, 8, 6]), '7d432d'); b = poly(flow([(-28, 0), (-46, -22), (-34, -48), (0, -56), (34, -48), (46, -22), (28, 0), (0, 3)], 80, True)); s.wash(b, [(0, 'b87650', 1), (.55, '8a4a32', 1), (1, '4e261b', 1)], (-14., -36.), 62., True); s.line(b, '3a1a12', 1.2); s.fill(brush([(-26, -52), (0, -60), (26, -52)], [3, 9, 3]), '9a5a3e'); s.fill(circle(0, -66, 6), '9a5a3e'); s.line(poly(flow([(-40, -34), (0, -42), (40, -34)], 20), False), 'c98f5f', 1.2)
    def cup(s, x, y, k, c, rim):
        with s.at(x, y, k): p = skia.Path(); p.moveTo(-20, -26); p.cubicTo(-19, -8, -12, 0, -8, 1); p.lineTo(8, 1); p.cubicTo(12, 0, 19, -8, 20, -26); p.close(); s.wash(p, [(0, blend(c, 'ffffff', .45), 1), (.5, c, 1), (1, blend(c, '101010', .35), 1)], (-18, 0), (20, 0)); s.fill(oval(0, -26, 20, 5), blend(c, '101010', .30)); s.fill(oval(0, -24.6, 16, 3.4), '9a7a3c'); s.line(oval(0, -26, 20, 5), rim, 1.3)
    def koi(s, x, y, k=1., flip=1, turn=0., c='c8432c', body='f0e6d4'):
        with s.at(x, y, k, turn, flip):
            for q in ([(-52, 0), (-74, -12), (-96, -28)], [(-52, 2), (-78, 4), (-104, 10)]): s.fill(brush(q, [5, 17, 1]), 'e6c9b8', .9)
            for q in ([(10, 10), (0, 26), (-18, 36)], [(-18, 9), (-28, 20), (-40, 24)]): s.fill(brush(q, [10, 14, 1]), 'e2bfa9', .9)
            p = s.fill(union([brush([(-58, 1), (-30, -1), (6, 0), (36, 1), (50, 3)], [7, 22, 31, 26, 15]), circle(49, 3, 7.5)]), body); s.fill(brush([(-20, -14), (4, -25), (22, -13)], [3, 15, 2]), 'd9a58c')
            with s.inside(p): [s.fill(oval(a, b, u, v), c) for a, b, u, v in ((34, -4, 12, 9), (6, -6, 14, 10), (-26, -3, 13, 8))]; [s.line(poly(flow([(a, -15), (a + 5, 0), (a, 15)], 10), False), '9a5a48', .5, .5) for a in range(-48, 26, 6)]
            s.line(p, '6a3428', .8); s.fill(circle(41, -3, 1.7), '141414')
    def bamboo(s, x, y, L, a=-1.45, c='2f5b41', k=1.):
        d = np.array([math.cos(a), math.sin(a)]); n = 6
        for i in range(n): p0, p1 = np.array([x, y]) + d * L * i / n, np.array([x, y]) + d * L * (i + .93) / n; s.fill(brush([p0, p1], [5 * k, 4.2 * k, 5 * k]), c)
        for i in range(2, n + 1):
            q = np.array([x, y]) + d * L * (i - .05) / n
            for b in s.r.normal(0, 1.1, 4): u = (.35 if s.r.random() < .5 else math.pi - .35) + b * .45; s.fill(brush([q, q + 15 * k * np.array([math.cos(u), math.sin(u)]), q + 32 * k * np.array([math.cos(u + .1), math.sin(u + .1)])], [1, 6 * k, .3]), blend(c, '16241d', s.r.uniform(0, .5)))
    def butterfly(s, x, y, k, turn, c='c9713f', d='22313a'):
        with s.at(x, y, k, turn):
            for g in (-1, 1):
                for P in ([(0, 0), (16 * g, -22), (34 * g, -20), (30 * g, -4), (12 * g, 2)], [(0, 2), (14 * g, 4), (24 * g, 14), (14 * g, 24), (4 * g, 14)]): p = poly(flow(P, 40, True)); s.wash(p, [(0, blend(c, 'fff0d0', .5), 1), (.7, c, 1), (1, d, 1)], (0., 0.), 38., True); s.line(p, d, 1.); s.fill(circle(P[2][0] * .72, P[2][1] * .72, 2.2), CREAM)
            s.fill(brush([(0, -10), (0, 2), (0, 16)], [2, 4, 1]), d); [s.line(poly(flow([(0, -9), (4 * g, -18), (9 * g, -22)], 10), False), d, .6) for g in (-1, 1)]
