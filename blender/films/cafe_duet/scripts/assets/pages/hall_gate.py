"""hall_gate.py [flat]: the page of the moon gate wall, 3800 x 3100 mm (hgate_*.png, hgate.json): green planks with a gilt frame, cloud scrolls in the corners and the agents' four-petalled flowers beside the ring.
What the round opening cuts away is not wasted: there stand the crane board (twice its size) and three panels for the dado of the screens (1.6 times). hgate.json: PLACE of each, and the outline of the crane board (a disc and the plumes that hang out over its rim) in metres."""
import sys
from hallkit import *
from brush import *
W, H = 3800., 3100.; cx, cy = 1900., 1530.
def scroll(p, P, way, R_):
    """the entwined branch: a gilt stem that swings to and fro, in every swing a curl that ends in a flower or a bud, teal leaves on the outside of each bend"""
    f = flow(P, 240); t = np.gradient(f, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.c_[-t[:, 1], t[:, 0]]; k = len(R_); q = np.linspace(0, 1, 240); amp = np.interp(q, np.linspace(0, 1, k + 1), [R_[0], *R_]) * .42; w = f + n * (amp * np.sin(q * math.pi * k) * way)[:, None]
    for i, r in enumerate(R_):
        j = int((i + .5) / k * 239); g = way * (1 if i % 2 == 0 else -1); c = f[j] - n[j] * g * r * .30; a0 = math.atan2(*(w[j] - c)[::-1]); turn = 1 if (t[j][0] * n[j][1] - t[j][1] * n[j][0]) * g < 0 else -1; e = np.linspace(0, 1, 60); rr = np.linalg.norm(w[j] - c) * (1 - .70 * e); th = a0 + turn * 1.30 * math.tau * e; S = np.c_[c[0] + rr * np.cos(th), c[1] + rr * np.sin(th)]; T_ = (TEALS, GREENS)[i % 2]
        for m, L, wd, sp in ((.10, .95, .40, -.55), (.30, .80, .36, -.75), (.52, .62, .30, -.85)): z = S[int(m * 59)]; d = S[int(m * 59) + 1] - z; b_ = math.atan2(d[1], d[0]) + turn * sp; p.fill(brush([z, z + r * L * .5 * np.array([math.cos(b_), math.sin(b_)]), z + r * L * np.array([math.cos(b_ - turn * .35), math.sin(b_ - turn * .35)])], [3, r * wd, 1.5]), T_[1]); p.line(poly(flow([z, z + r * L * .5 * np.array([math.cos(b_), math.sin(b_)]), z + r * L * .9 * np.array([math.cos(b_ - turn * .35), math.sin(b_ - turn * .35)])], 14), False), T_[3], 2.6)
        p.gild(brush(S[::6], [7, 7, 6, 5, 4]))
        if i % 2 == 0: [p.fill(circle(S[-1][0] + 13 * math.cos(u), S[-1][1] + 13 * math.sin(u), 10), 'c65a5f') or p.line(circle(S[-1][0] + 13 * math.cos(u), S[-1][1] + 13 * math.sin(u), 10), '6f1d14', 1.4) for u in np.linspace(0, math.tau, 6)[:-1]]; p.fill(circle(*S[-1], 8), GOLD); p.gild(circle(*S[-1], 7))
        else: p.fill(circle(*S[-1], 11), RED); p.gild(circle(*S[-1], 11), 3)
    p.gild(brush(w[::8], [5, 8, 8, 8, 5]))
def wall(p):
    p.fill(box(-10, -10, W + 10, H + 10), '1f4d3c')
    for i in range(11): x = -60 + 410 * i; p.fill(box(x, -10, x + 410, H + 10), blend('1f4d3c', '2c6b54' if p.r.random() < .5 else '163c30', p.r.uniform(.0, .38)))
    for _ in range(700): x, y, l = p.r.uniform(0, W), p.r.uniform(-200, H), p.r.uniform(150, 700); p.fill(brush([(x, y), (x + p.r.normal(0, 3), y + l / 2), (x + p.r.normal(0, 4), y + l)], [2, 13, 2]), GREENS[0] if p.r.random() < .55 else GREENS[2], .10)
    for q, c in ((108, GREENS[0]), (118, TEALS[1]), (138, TEALS[2]), (152, WHITE)): r = box(q, q + 5, W - q, H - 70 - q); p.line(r, c, 16 if c != WHITE else 5)
    p.gild(box(160, 165, W - 160, H - 70 - 160), 7); p.gild(box(98, 103, W - 98, H - 70 - 98), 4)
    for r, c, w in ((1493, GREENS[0], 22), (1476, REDS[1], 16), (1462, REDS[2], 14), (1449, REDS[3], 12), (1439, WHITE, 8)): p.line(circle(cx, cy, r), c, w)
    p.gild(circle(cx, cy, 1504), 6); p.gild(circle(cx, cy, 1431), 5)
    for sx in (-1, 1):
        for sy in (-1, 1):
            X = lambda a: cx + sx * a; Y = lambda b: cy + sy * b
            scroll(p, [(X(a), Y(b)) for a, b in ((1626, 130), (1640, 300), (1652, 520), (1640, 760), (1600, 905))], sx * sy, (74, 86, 80, 60)); scroll(p, [(X(a), Y(b)) for a, b in ((1330, 1205), (1200, 1190), (1050, 1262), (880, 1312), (700, 1372))], -sx * sy, (66, 74, 54, 32))
        x, y = cx + sx * 1622, cy      # the four-petalled flower beside the ring
        for q in range(4): p.fill(brush([(x + 26 * math.cos(q * math.pi / 2 + .785), y + 26 * math.sin(q * math.pi / 2 + .785)), (x + 66 * math.cos(q * math.pi / 2 + .785), y + 66 * math.sin(q * math.pi / 2 + .785)), (x + 106 * math.cos(q * math.pi / 2 + .785), y + 96 * math.sin(q * math.pi / 2 + .785))], [6, 34, 3]), TEALS[1])
        for q in range(4): a = q * math.pi / 2; f = p.petal(x, y, a, 106, 84, 'b8372c', 'f0d8c2', '6f1d14', 5); p.gild(f, 3)
        p.fill(circle(x, y, 20), RED); p.gild(circle(x, y, 20), 5); [p.gild(circle(x + 10 * math.cos(q * math.pi / 3), y + 10 * math.sin(q * math.pi / 3), 3)) for q in range(6)]
def plumes(): return [brush([(-36 + 3 * q, 14 - 2 * q), (-92 - 6 * q, 62 + 3 * q), (-138 + 9 * q, 138 + 7 * q), (-126 + 27 * q, 232 + 3 * q - 5 * q * q * .5)], [9, 20, 19, 2.5]) for q in range(6)]
def crane_board(p):
    """a white crane on a red disc with a gilt rim; long plumes hang out over the rim (the agents had them so in all four corners)"""
    with p.at(450, 446, 2.):
        p.fill(circle(0, 0, 205), REDS[1]); p.bands(circle(0, 0, 205), [(34, blend(REDS[1], REDS[0], .55)), (20, REDS[0])]); p.cloud(70, 92, .72, 1, ('b8452f', 'd2705a', 'ecc4ae'), .55, True); p.cloud(-92, -112, .55, -1, ('b8452f', 'd2705a', 'ecc4ae'), .55, True); p.line(circle(0, 0, 186), REDS[2], 1.6); r = skia.Op(circle(0, 0, 216), circle(0, 0, 197), skia.kDifference_PathOp); p.gild(r)
        for q in plumes(): p.wash(q, [(0, 'f3ecdc', 1), (.6, 'e7dfcd', 1), (1, 'b9c2bf', 1)], (0, 20), (0, 250)); p.line(q, '6f7c80', .9)
        for q in range(6): f = flow([(-36 + 3 * q, 14 - 2 * q), (-92 - 6 * q, 62 + 3 * q), (-138 + 9 * q, 138 + 7 * q), (-126 + 27 * q, 232 + 3 * q - 5 * q * q * .5)], 30); p.line(poly(f, False), '8d989a', .8, .8)
        p.crane(-6, 16, .92, 1, -.10, True)
def outline():
    u = union([circle(0, 0, 216)] + [skia.Op(q, q, skia.kUnion_PathOp) for q in plumes()]); s = skia.Surface(1000, 1000); c = s.getCanvas(); c.clear(skia.ColorBLACK); c.translate(500, 450); c.drawPath(u, skia.Paint(Color=skia.ColorWHITE, AntiAlias=True)); c.drawPath(u, skia.Paint(Color=skia.ColorWHITE, AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=5, StrokeJoin=skia.Paint.kRound_Join)); m = s.makeImageSnapshot().toarray()[..., 0] > 127
    a = np.unwrap(np.linspace(-math.pi, math.pi, 1441)[:-1]); P = []      # walk round the shape: Moore neighbours
    from scipy import ndimage; m = ndimage.binary_opening(m, iterations=1); lab, n = ndimage.label(m); m = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1; ys, xs = np.nonzero(m); y0, x0 = ys[0], xs[0]; N8 = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]; cur, d = (y0, x0), 2
    for _ in range(9000):
        P.append((cur[1] - 500, cur[0] - 450))
        for k in range(8):
            q = (d + 6 + k) % 8; ny, nx = cur[0] + N8[q][0], cur[1] + N8[q][1]
            if m[ny, nx]: cur, d = (ny, nx), q; break
        if cur == (y0, x0) and len(P) > 20: break
    P = np.array(P, float); P = nd.gaussian_filter1d(P, 2.2, axis=0, mode='wrap'); keep = [0]      # few points, more where it bends
    def dp(i, j):
        if j - i < 2: return []
        A, B = P[i], P[j % len(P)]; t = np.clip(((P[i + 1:j] - A) @ (B - A)) / max((B - A) @ (B - A), 1e-9), 0, 1); e = np.linalg.norm(P[i + 1:j] - A - t[:, None] * (B - A), axis=1); k = int(np.argmax(e)); return dp(i, i + 1 + k) + [i + 1 + k] + dp(i + 1 + k, j) if e[k] > .9 else []
    h = len(P) // 2; return [[round(x / 1000, 4), round(-y / 1000, 4)] for x, y in P[[0] + dp(0, h) + [h] + dp(h, len(P))]]
def dado(kind):
    def draw(p):
        w, h = 480., 560.
        with p.at(0, 0, 1.6):
            p.fill(box(-5, -5, w + 5, h + 5), REDS[0]); p.fill(box(18, 18, w - 18, h - 18), '7a2c20'); [p.line(box(q, q, w - q, h - q), c, 5) for q, c in ((20, REDS[1]), (26, REDS[2]))]; p.gild(box(32, 32, w - 32, h - 32), 3.4); p.gild(box(44, 44, w - 44, h - 44), 1.8)
            for sx in (0, 1):
                for sy in (0, 1): X = lambda a: a if not sx else w - a; Y = lambda b: b if not sy else h - b; q = union([circle(X(66), Y(66), 24), circle(X(104), Y(62), 17), circle(X(62), Y(104), 17), box(min(X(50), X(100)), min(Y(50), Y(66)), max(X(50), X(100)), max(Y(50), Y(66)))]); p.fill(q, TEALS[1]); p.bands(q, [(7, TEALS[2]), (3.5, TEALS[3])]); p.gild(q, 2.4); p.curl(X(68), Y(68), 13, .8 if not sx else math.pi - .8, 1 if sx == sy else -1, 2.2)
            f = lobed_box(w / 2, h / 2, 156, 188); p.fill(f, '1f4d3c' if kind != 1 else '27405f'); p.bands(f, [(17, (GREENS, BLUES, GREENS)[kind][1]), (10, (GREENS, BLUES, GREENS)[kind][2]), (5, (GREENS, BLUES, GREENS)[kind][3])]); p.gild(f, 4.5)
            with p.inside(f):
                if kind == 0: p.stem([(240, 440), (226, 380), (238, 300)], 6, '4f8f69'); p.stem([(240, 440), (290, 380), (318, 330)], 5, '4f8f69'); p.lotus_leaf(178, 392, 62, 34, -.25, 3); p.lotus_leaf(318, 402, 54, 28, .3, 5); p.lotus(238, 290, 1.85); [p.petal(318, 330, math.radians(d), 62, 26, 'c4506a', 'eed5c4', '8f2f40', 3) for d in (-108, -72, -90)]; p.water(80, 400, 420, 460, 26, 'cfe3cf', .7, 1.6)
                elif kind == 1: g = p.bough([(120, 420), (190, 372), (206, 300), (270, 262), (300, 190), (360, 150)], [22, 17, 13, 9, 6, 2], '6b5138'); [p.blossom(x, y, r, *c, t) for x, y, r, c, t in ((206, 300, 27, ('f3e3d8', 'd07a80', '8f3443'), .3), (268, 258, 25, ('f3e3d8', 'd07a80', '8f3443'), 1.), (170, 372, 24, ('c9483f', '96261f', '5c1512'), .7), (300, 188, 24, ('f3e3d8', 'd07a80', '8f3443'), 2.), (240, 330, 19, ('c9483f', '96261f', '5c1512'), 1.7), (352, 152, 17, ('f3e3d8', 'd07a80', '8f3443'), .1), (196, 230, 21, ('f3e3d8', 'd07a80', '8f3443'), 1.4), (318, 300, 22, ('f3e3d8', 'd07a80', '8f3443'), .9))]; p.bough([(206, 300), (200, 262), (194, 230)], [7, 5, 2], '6b5138'); p.bough([(268, 260), (300, 290), (320, 302)], [6, 4, 2], '6b5138')
                else:
                    p.stem([(240, 450), (232, 380), (240, 300)], 7, '4f8f69'); [p.fill(brush([(x, y), (x + 40 * math.cos(a), y + 40 * math.sin(a)), (x + 82 * math.cos(a + .2), y + 82 * math.sin(a + .2))], [3, 34, 1]), c) for x, y, a, c in ((200, 290, 2.7, '4f8f69'), (285, 235, -.75, '4f8f69'), (200, 220, -2.5, '63a184'), (300, 300, .25, '63a184'), (240, 400, 1.2, '4f8f69'), (235, 400, 2.0, '63a184'))]
                    for x, y, k, a in ((240, 268, 1.9, 0.), (300, 380, 1.15, .4), (180, 400, 1.0, -.3)): [p.petal(x, y, t + a, 40 * k, 36 * k, 'c4506a' if q % 2 else 'd0707c', 'f2dccb', '7c2536', 5) for q, t in enumerate(np.linspace(0, math.tau, 10)[:-1])]; [p.petal(x, y, t + a, 25 * k, 25 * k, 'c4506a', 'f4e4d2', '7c2536', 4) for t in np.linspace(.3, math.tau + .3, 7)[:-1]]; p.fill(circle(x, y, 7 * k), 'd0a13e')
            p.gild(f, 3)
    return draw
def strip(p, i):
    """the narrow panel under the lattice of a window leaf: a flower with a branch to either side, a double gilt line round it"""
    w, h = 430., 228.; p.fill(box(-5, -5, w + 5, h + 5), REDS[0]); p.fill(box(13, 13, w - 13, h - 13), '7a2c20'); p.gild(box(20, 20, w - 20, h - 20), 3); p.gild(box(29, 29, w - 29, h - 29), 1.5)
    for s in (-1, 1):
        with p.at(w / 2, h / 2, .46): scroll(p, [(s * x, y) for x, y in ((62, 0), (150, 26 * (1 if i % 2 else -1)), (260, 0), (340, 0))], s * (1 if i % 2 else -1), (74, 66, 46))
    if i % 2: [p.petal(w / 2, h / 2, a, 34, 30, 'b8372c', 'f0d8c2', '6f1d14', 4) for a in np.linspace(0, math.tau, 9)[:-1]]; p.fill(circle(w / 2, h / 2, 9), GOLD); p.gild(circle(w / 2, h / 2, 8))
    else: p.blossom(w / 2, h / 2, 27, 'f3e3d8', 'd07a80', '8f3443', .31)
def lobed_box(cx, cy, a, b, n=8, deep=.09): t = np.linspace(0, math.tau, 240)[:-1]; e = 1 - deep + deep * np.abs(np.sin(n * t / 2)) ** .6; return poly(np.c_[cx + np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .62 * a * e, cy + np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .62 * b * e])
def main():
    N = 4096; K = N / W; SS = 2; p = Picture(W, H, K * SS, '1f4d3c', 9); wall(p); PLACE = dict(crane=[1000, 596, 900, 960, 2.], dado0=[1935, 620, 768, 896, 1.6], dado1=[1100, 1568, 768, 896, 1.6], dado2=[1905, 1568, 768, 896, 1.6], **{f'strip{i}': [2712, 1090 + 238 * i, 430, 228, 1.] for i in range(4)})
    for n, (x, y, w, h, _) in PLACE.items():
        with p.at(x, y), p.inside(box(0, 0, w, h)): crane_board(p) if n == 'crane' else strip(p, int(n[-1])) if n[0] == 's' else dado(int(n[-1]))(p)
    c, g = p.arrays(); q = lambda z: z[:z.shape[0] // SS * SS, :z.shape[1] // SS * SS].reshape(z.shape[0] // SS, SS, z.shape[1] // SS, SS, *z.shape[2:]).mean((1, 3)); c, g = q(c), q(g); enc(srgb(c)).save(f'{OUT}/hgate_flat.jpg', quality=92); json.dump(dict(W=W, H=H, place=PLACE, outline=outline()), open(f'{OUT}/hgate.json', 'w')); print('drawn', c.shape, round(time.time() - T0, 1), 's', flush=True)
    if 'flat' in sys.argv: return
    pg = Page(W, H, c.shape[1], c.shape[0], 29); v = (pg.X + 60) % 410; d = np.minimum(v, 410 - v); R_ = np.hypot(pg.X - cx, pg.Y - cy); out = sm(1330, 1345, R_); z0 = (-1.8 * np.exp(-d / 2.4) + .8 * pg.f(120, 900) + .4 * pg.f(40, 500)) * out; low = sm(2450, 3030, pg.Y) * out; rub = np.exp(-np.clip(R_ - 1420, 0, 1e9) / 70) * sm(800, 1700, pg.Y) * out; painted_page(pg, 'hgate', c.astype(F4), g, True, z0, hurt=.18 * low + .30 * rub + .55 * np.exp(-d / 3.) * out - .25 * out - .6 * (1 - out), low=.40 * low + .25 * rub, fade0=.14, line=2.2, leaf='d3a552', rubbed=.6)
main()
