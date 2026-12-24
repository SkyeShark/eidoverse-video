"""hall_beams.py: the painted beams of the hall, composed the way garden halls of the Qing were painted (Suzhou manner): round fields at the ends, a stepped cloud rim, pictures on a pale ground, small framed pictures between them.
Everything is drawn 270 mm high in PIECES that a carpenter's eye can join: E end (380 long), S a narrow band (112), B a framed small picture (601), M the main field (1379), F the long front beam (4800 x 270, cut in two), U the undersides (1000, repeating).
_timber.py joins them to any beam length: E S.. B.. M ..B S.. E, all in one scale. Places on the page: PLACES (millimetres), written to beams.json. Pictures: cranes in clouds, lotus and water, plum and jade, mountains and moon; small ones: a tea set for two, koi, bamboo and moon, butterflies.
hall_beams.py [quick]: writes hbeams_*.png (4096 square for 2440 mm) and a flat sheet beams_flat.jpg. (beams_*.png without the h is the earlier state of 03:52 that the film of 12-24 was shot with: only the long front beam differs)"""
import json, math, sys
import numpy as np
from hallkit import *
from brush import *
QUICK = 'quick' in sys.argv; SIDE, N = 2440., 2048 if QUICK else 4096; K = N / SIDE; SS = 2; H = 270.; BLEED = 9.
PLACES = {}; SHEET = np.zeros((N, N, 3), F4); GILT = np.zeros((N, N), F4); SEAM = np.full((N, N), 1e3, F4)
def lay(name, w, h, y, x, draw, ground='2c6b54', seed=1, wrap=False, cut=None):
    """draws one piece with a little bleed round it and lays it on the page. cut: only this stretch of the drawing (from, to)"""
    a, b = cut or (0, w); p = Picture(w + 2 * BLEED, h + 2 * BLEED, K * SS, ground, seed)
    with p.at(BLEED, BLEED): draw(p)
    c, g = p.arrays(); q = lambda z: z[:z.shape[0] // SS * SS, :z.shape[1] // SS * SS].reshape(z.shape[0] // SS, SS, z.shape[1] // SS, SS, *z.shape[2:]).mean((1, 3)); c, g = q(c), q(g); i0, i1 = round(a * K), round((b + 2 * BLEED) * K); c, g = c[:, i0:i1], g[:, i0:i1]; r0, c0 = round((y - BLEED) * K), round((x - BLEED) * K); hh, ww = min(c.shape[0], N - max(r0, 0)), min(c.shape[1], N - max(c0, 0)); r1, c1 = max(-r0, 0), max(-c0, 0); r0, c0 = max(r0, 0), max(c0, 0); SHEET[r0:r0 + hh - r1, c0:c0 + ww - c1] = c[r1:hh, c1:ww]; GILT[r0:r0 + hh - r1, c0:c0 + ww - c1] = g[r1:hh, c1:ww]; PLACES[name] = [x, y, b - a, h]
def bandv(p, x, w, tones, h=H, way=1):
    """an upright band, stepped from dark to pale, white and gilt line on its bright side"""
    n = len(tones)
    for i, c in enumerate(tones): u = w * i / n; p.fill(box(x + u if way > 0 else x + w - u - w / n - .3, -10, x + u + w / n + .3 if way > 0 else x + w - u, h + 10), c)
    e = x + w if way > 0 else x; p.fill(box(e - 2.2, -10, e + 2.2, h + 10), WHITE); p.gild(poly([(e + 3.4 * way, -10), (e + 3.4 * way, h + 10)], False), 3)
def rims(p, h=H):
    """every beam has the same quiet edge above and below: dark, pale, gilt"""
    for y, g in ((0, 1), (h, -1)): p.fill(box(-20, y - 12 if g > 0 else y - 9, p.w + 40, y + 9 if g > 0 else y + 12), GREENS[0]); p.fill(box(-20, y + g * 9 - 1.5, p.w + 40, y + g * 9 + 1.5), GREENS[3]); p.gild(poly([(-20, y + g * 13), (p.w + 40, y + g * 13)], False), 2.4)
def end_piece(kind):
    """E: joint band, a field with the agents' three commas, joint band, the first stretch of the open ground"""
    G, O = (BLUES, GREENS) if kind == 0 else (GREENS, BLUES)
    def draw(p):
        p.fill(box(-20, -20, 420, 300), O[1]); p.fill(box(62, -20, 258, 300), G[1]); rims(p); bandv(p, 0, 26, O[0:3]); bandv(p, 30, 26, O[2::-1], way=-1); bandv(p, 262, 26, O[0:3]); bandv(p, 292, 26, O[2::-1], way=-1)
        p.swirl(159, H / 2, 82, .4, BLUES if kind else TEALS)
        for sx in (-1, 1):
            for sy in (-1, 1): x, y = 159 + sx * 74, H / 2 + sy * 92; p.fill(brush([(x + sx * 17, y - sy * 44), (x + sx * 14, y + sy * 6), (x - sx * 40, y + sy * 14)], [1, 17, 1]), G[2]); p.curl(x + sx * 4, y - sy * 6, 13, math.pi / 2 * (1 - sx * .3), sx * sy, 2.2)
        rims(p); [p.curl(352, H / 2 + s * 46, 30, s * 1.2, s, 2.6) for s in (-1, 1)]; p.gild(brush([(330, H / 2), (352, H / 2 - 12), (376, H / 2), (352, H / 2 + 12), (330, H / 2)][:3], [1, 5, 1])); p.fill(circle(352, H / 2, 8), RED); p.gild(circle(352, H / 2, 8), 2)
    return draw
def band_piece(kind):
    """S: a narrow band: square scroll in gilt lines on red between stepped bands"""
    def draw(p):
        p.fill(box(-20, -20, 140, 300), REDS[1] if kind == 0 else '1b1d20'); rims(p); bandv(p, 0, 20, (GREENS if kind == 0 else BLUES)[0:3]); bandv(p, 92, 20, (GREENS if kind == 0 else BLUES)[2::-1], way=-1); p.meander(31, 20, 81, H - 20, 25, 2.1) if kind == 0 else [p.wash(circle(56, 39 + 48 * i, 19.5), [(0, 'fbf6ea', 1), (.6, 'e6dbc2', 1), (1, 'a0937a', 1)], (50, 32 + 48 * i), 23., True) for i in range(5)]; rims(p)
    return draw
def cartouche(x0, x1, y0, y1, d=46, n=20):
    """the long field: its ends run out in a point between two hollow corners (one outline, clockwise)"""
    m, h = (y0 + y1) / 2, (y1 - y0) / 2; q = [(0, -1.), (.30, -.97), (.42, -.74), (.52, -.60), (.74, -.56), (.86, -.40), (.90, -.22), (1.02, 0.)]; R_ = flow([(x1 - d + a * d, m + b * h) for a, b in q], 40); L_ = R_[::-1].copy(); r = np.r_[R_, np.c_[R_[::-1, 0], 2 * m - R_[::-1, 1]]]; l = np.c_[x0 + x1 - r[::-1, 0], r[::-1, 1]]; return poly(np.r_[r, l])
def cloud_rim(p, path, inner=TEALS, outer=REDS, w=1.):
    """the stepped cloud rim round a field: rose outside, then white, gilt, then the smoke colours from pale to dark"""
    for q, c in ((74, outer[1]), (66, outer[2]), (57, outer[3]), (48, WHITE)): p.line(path, c, q * w)
    p.gild(path, 41 * w);
    for q, c in ((37, WHITE), (33, inner[3]), (25, inner[2]), (16, inner[1]), (7, inner[0])): p.line(path, c, q * w)
def lobed(cx, cy, a, b, n=8, deep=.10):
    t = np.linspace(0, math.tau, 240)[:-1]; e = 1 - deep + deep * np.abs(np.sin(n * t / 2)) ** .6; return poly(np.c_[cx + np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .72 * a * e, cy + np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .82 * b * e])
def ground(p, x0, x1, c, spray=None):
    """the open ground between the fields: one colour with the brush still in it"""
    p.fill(box(x0, -20, x1, 300), c[1]); [p.fill(brush([(a, b), (a + l / 2, b + p.r.normal(0, 3)), (a + l, b + p.r.normal(0, 4))], [2, 13, 2]), c[0] if p.r.random() < .6 else c[2], .13) for a, b, l in zip(p.r.uniform(x0 - 60, x1, int((x1 - x0) / 5)), p.r.uniform(0, H, 999), p.r.uniform(60, 240, 999))]
def paper(p, path, sky=('d9d2b4', 'e9dfc4')): p.wash(path, [(0, sky[0], 1), (1, sky[1], 1)], (0, 20), (0, H - 20))
def main_piece(kind, L=1379.):
    """M: ground with a gilt scroll, the cloud rim, the long field with its picture"""
    G, inner, outer = ((GREENS, BLUES, REDS), (BLUES, GREENS, REDS), (GREENS, TEALS, REDS), (BLUES, TEALS, REDS))[kind]
    def draw(p):
        ground(p, -20, L + 40, G); rims(p); f = cartouche(196, L - 196, 40, H - 40, 74); cloud_rim(p, f, inner, outer)
        for s, x in ((1, 78), (-1, L - 78)):      # the scroll in the ground, flowers in ink colours
            [p.curl(x + s * a, H / 2 + b, r, t, w, 2.6) for a, b, r, t, w in ((0, -52, 32, .4, s), (0, 52, 32, -.4, -s), (-44, -20, 18, 2.4, -s), (-44, 20, 18, -2.4, s))]; p.fill(brush([(x - s * 66, H / 2), (x, H / 2 - 4), (x + s * 48, H / 2)], [1, 7, 1]), G[2]); p.blossom(x + s * 6, H / 2, 17, 'f0dcc8', 'c86a60', turn=.3)
        rims(p)
        with p.inside(f): (cranes, lotuses, plum, moonlit)[kind](p, 196, L - 196)
        p.gild(f, 2.6)
    return draw
def cranes(p, x0, x1):
    w = x1 - x0; p.wash(box(x0, 0, x1, H), [(0, '3f7f92', 1), (.55, '86b0ae', 1), (1, 'd9d8bd', 1)], (0, 30), (0, H - 30)); [p.cloud(x0 + a * w, y, k, f, ('9dbcb8', 'cfdccd', 'efe8d2'), l, False) for a, y, k, f, l in ((.12, 60, .62, 1, 1.0), (.55, 52, .5, -1, 1.1), (.90, 66, .6, -1, .9))]
    for a, y, k, f, t, u in ((.25, 168, .80, 1, -.05, True), (.53, 108, .70, 1, .03, False), (.79, 164, .80, 1, -.07, True)): p.crane(x0 + a * w, y, k, f, t, u)
    [p.cloud(x0 + a * w, y, k, f, ('8fb3b4', 'c6d8cb', 'f0e9d4'), l) for a, y, k, f, l in ((.06, 214, .95, 1, 1.0), (.40, 226, .85, 1, 1.0), (.68, 224, .85, -1, .8), (.95, 218, .95, -1, 1.0))]
def lotuses(p, x0, x1):
    w = x1 - x0; paper(p, box(x0, 0, x1, H), ('cfd6bd', 'e6dfc6')); p.wash(box(x0, 120, x1, H), [(0, '7fb0a6', 0.), (.4, '6ea59c', .55), (1, '3b7d7a', .9)], (0, 130), (0, H - 40)); p.water(x0, x1, 150, H - 40, 90, 'e9ecd8', .55, .9); p.water(x0, x1, 160, H - 40, 50, '1f5a5c', .5, .8)
    for a in (.05, .10, .48, .53, .93, .97): [p.reed(x0 + a * w + p.r.normal(0, 8), 236, p.r.uniform(60, 130), -math.pi / 2 + p.r.normal(0, .35), 5) for _ in range(5)]
    for a, y, r, q, t in ((.16, 196, 66, 25, .06), (.36, 214, 54, 19, -.05), (.60, 200, 72, 27, .05), (.84, 212, 60, 21, -.06), (.27, 158, 40, 16, .25), (.73, 156, 44, 17, -.22)): p.stem([(x0 + a * w + 6, 244), (x0 + a * w + 2, y + 10), (x0 + a * w, y)]); p.lotus_leaf(x0 + a * w, y, r, q, t, int(a * 100))
    for a, y, k, f in ((.23, 138, 1.02, 1), (.52, 158, .92, 1), (.79, 128, 1.02, 1)): p.stem([(x0 + a * w + 14, 244), (x0 + a * w + 6, y + 50), (x0 + a * w, y)], 3.6); p.lotus(x0 + a * w, y, k)
    for a, y in ((.42, 104), (.66, 92)): p.stem([(x0 + a * w - 8, 240), (x0 + a * w - 4, y + 60), (x0 + a * w, y)], 3); [p.petal(x0 + a * w, y, math.radians(d), 40, 17, 'c4506a', 'eed5c4', '8f2f40', 3) for d in (-104, -76, -90)]
def plum(p, x0, x1):
    w = x1 - x0; paper(p, box(x0, 0, x1, H), ('dcd2b2', 'ece2c8')); R_ = p.ridge(x0, x1, 210, [(x0 + .62 * w, 70, 190), (x0 + .86 * w, 96, 170), (x0 + .36 * w, 40, 150)], 1., 5); p.range_(R_, 214, '7fa3a0', 'e6dcc2', .55, 14); p.moon(x0 + .70 * w, 88, 27)
    f = p.bough([(x0 - 10, 226), (x0 + .10 * w, 190), (x0 + .19 * w, 196), (x0 + .30 * w, 142), (x0 + .44 * w, 136), (x0 + .55 * w, 92)], [22, 18, 15, 11, 7, 2]); tw = []
    for i, d, L in ((18, -1.0, 74), (30, -.5, 90), (40, -1.25, 66), (52, -.95, 80), (60, .22, 86), (70, -1.1, 56), (78, .05, 66), (24, .30, 70)): x, y = f[i]; e = (x + L * math.cos(d), y + L * math.sin(d)); m = (x + L * .5 * math.cos(d) + 6 * math.sin(d), y + L * .5 * math.sin(d) - 5); p.bough([(x, y), m, e], [5.5, 3.6, 1.2]); tw += [(m, 11.5), (e, 13)]; e2 = (m[0] + L * .36 * math.cos(d - .8), m[1] + L * .36 * math.sin(d - .8)); p.fill(brush([m, e2], [2.6, .8]), '3a2a22'); tw += [(e2, 9.5)]
    tw += [((f[i][0], f[i][1] - 7), 12.5) for i in (34, 46, 56, 66, 84)]
    for i, ((x, y), r) in enumerate(tw): c = (('f3e3d8', 'd07a80', '8f3443'), ('c9483f', '96261f', '5c1512'), ('f3ead9', 'e0b9a8', 'a06a5a'))[(i * 7) % 3 if i % 4 else 0]; p.blossom(x + p.r.normal(0, 3), y + p.r.normal(0, 3), r, *c, p.r.uniform(0, 6), p.r.uniform(.7, 1.))
    for x, y in ((x0 + .50 * w, 70), (x0 + .33 * w, 92), (x0 + .60 * w, 150)): p.fill(oval(x, y, 4, 5, .3), 'b23a34')
    jx, jy = x0 + .845 * w, 138      # a jade ring on a red cord, knot and tassel
    p.line(poly(flow([(jx - 2, 18), (jx + 1, 60), (jx, 88)], 20), False), 'a32a1e', 3.2); [p.line(oval(jx + s * 9, 82, 9, 5, s * .5), 'a32a1e', 3) for s in (-1, 1)]; ring = skia.Op(circle(jx, jy, 47), circle(jx, jy, 17), skia.kDifference_PathOp); p.wash(ring, [(0, 'cfe0bf', 1), (.55, '86b48f', 1), (1, '3f7d62', 1)], (jx - 14, jy - 16), 66., True); [p.line(circle(jx, jy, r), '2f6650', 1.1) for r in (47, 43, 21, 17)]; [p.fill(circle(jx + r * math.cos(a), jy + r * math.sin(a), 2.0), 'dcebd0') or p.line(circle(jx + r * math.cos(a), jy + r * math.sin(a), 2.0), '4c8669', .5) for r, n in ((27, 14), (36, 20)) for a in np.linspace(0, math.tau, n + 1)[:-1]]
    p.line(poly([(jx, jy + 46), (jx, jy + 62)], False), 'a32a1e', 3); p.fill(circle(jx, jy + 63, 5.5), 'b8352a'); [p.line(poly(flow([(jx, jy + 66), (jx + q * .7, jy + 82), (jx + q * 1.3, jy + 104)], 8), False), 'a32a1e', 1.2) for q in range(-7, 8, 1)]
def moonlit(p, x0, x1):
    w = x1 - x0; p.wash(box(x0, 0, x1, H), [(0, '4d8791', 1), (.42, 'a9c2ae', 1), (.75, 'e6dcbd', 1), (1, 'd9cfae', 1)], (0, 24), (0, H - 24)); p.moon(x0 + .56 * w, 82, 31)
    for peaks, base, t, l, a, cun, seed in (([(.10, 88, 210), (.32, 70, 190), (.74, 92, 230), (.93, 74, 180)], 196, '6f9d9f', 'dcd6b8', .75, 20, 1), ([(.03, 124, 180), (.21, 104, 150), (.86, 128, 190), (.98, 96, 130)], 214, '2f7a78', 'c9d2b2', .95, 50, 2), ([(.12, 78, 150), (.28, 46, 120), (.72, 52, 140), (.93, 96, 150)], 232, '1f5d4c', 'a9c09a', 1., 50, 3)): R_ = p.ridge(x0 - 20, x1 + 20, base, [(x0 + a_ * w, h, b) for a_, h, b in peaks], 1., seed); p.range_(R_, base + 4, t, l, a, cun, trees=26 if seed > 1 else 8)
    [p.wash(box(x0, y - 12, x1, y + 14), [(0, 'ece4ca', 0.), (.5, 'ece4ca', .62), (1, 'ece4ca', 0.)], (0, y - 12), (0, y + 14)) for y in (176, 205)]; p.wash(box(x0, 206, x1, H), [(0, '7fb0a8', .15), (.5, '6aa09a', .8), (1, '3f7f7e', 1)], (0, 206), (0, H - 40)); p.water(x0, x1, 214, H - 40, 70, 'edeed9', .6, .9); [p.line(poly([(x0 + .56 * w - q, 214 + 3.4 * i), (x0 + .56 * w + q, 214 + 3.4 * i)], False), 'f6ecca', 1.1, .8) for i, q in enumerate((26, 21, 24, 15, 19, 10))]
    p.pine(x0 + .085 * w, 208, 1.15); p.pine(x0 + .115 * w, 214, .8, -1); p.pine(x0 + .90 * w, 206, 1.2, -1); bx = x0 + .42 * w; p.fill(brush([(bx - 44, 212), (bx, 224), (bx + 46, 210)], [2, 11, 2]), '4a2f22'); p.fill(brush([(bx - 16, 206), (bx, 194), (bx + 18, 206)], [2, 8, 2]), '8a5a38'); p.fill(circle(bx + 28, 200, 3.4), 'd2452c'); [p.fill(brush([(x0 + a * w - 6, 60 + b), (x0 + a * w, 56 + b), (x0 + a * w + 6, 60 + b)], [.4, 1.7, .4]), INK) for a, b in ((.38, 0), (.395, 7), (.41, 3), (.66, 22), (.675, 29))]
def small_piece(kind, L=601.):
    """B: a lobed frame with a small picture on open ground, gilt scrolls beside it"""
    G = (BLUES, GREENS, BLUES, GREENS)[kind]
    def draw(p):
        ground(p, -20, L + 40, G); f = lobed(L / 2, H / 2, 214, 102); [p.line(f, c, q) for q, c in ((26, REDS[1]), (19, REDS[2]), (12, REDS[3]))]; p.gild(f, 7); p.line(f, (GREENS, BLUES, TEALS, BLUES)[kind][2], 3)
        for s in (-1, 1): [p.curl(L / 2 + s * 262, H / 2 + b, r, t, s * k, 2.5) for b, r, t, k in ((-48, 26, 1.2, 1), (48, 26, -1.2, -1))]; p.blossom(L / 2 + s * 256, H / 2, 12, 'f0dcc8', 'c86a60')
        rims(p); x0, x1 = L / 2 - 214, L / 2 + 214
        with p.inside(f): (tea, two_koi, bamboo_moon, butterflies)[kind](p, x0, x1)
        p.gild(f, 2.4)
    return draw
def tea(p, x0, x1):
    paper(p, box(x0, 0, x1, H)); m = (x0 + x1) / 2; p.fill(box(x0, 190, x1, H), '7a3f28'); p.fill(box(x0, 186, x1, 190), 'b98a4c'); [p.line(poly([(x0, y), (x1, y + p.r.normal(0, 1))], False), '4f2618', .8, .6) for y in range(194, 250, 7)]; [p.fill(oval(a, 193, b, 5), '3a1d13', .5, 2.) for a, b in ((m - 4, 62), (m - 104, 24), (m + 104, 24))]; p.teapot(m, 192, 1.28); p.cup(m - 104, 192, 1.12, 'c4606a', 'f1d2c8'); p.cup(m + 106, 192, 1.12, '6fa988', 'd9ecd2')
    f = p.bough([(x0 + 6, 60), (x0 + 60, 46), (x0 + 118, 58), (x0 + 156, 44)], [8, 6, 4, 1.2]); [p.blossom(x, y, r, *c, t) for x, y, r, c, t in ((x0 + 62, 42, 12, ('f3e3d8', 'd07a80', '8f3443'), .2), (x0 + 112, 58, 11, ('f3e3d8', 'd07a80', '8f3443'), 1.), (x0 + 152, 44, 9, ('c9483f', '96261f', '5c1512'), 2.))]; [p.line(poly(flow([(a, 150), (a + 7, 132), (a - 5, 112), (a + 4, 90)], 24), False), 'b9b295', 1.8, .7) for a in (m - 104, m + 106)]
def two_koi(p, x0, x1):
    m = (x0 + x1) / 2; p.wash(box(x0, 0, x1, H), [(0, '9cc3b4', 1), (1, '3d8480', 1)], (0, 30), (0, H - 30)); p.water(x0, x1, 40, H - 40, 60, 'e6eeda', .5, .9, 3.); p.koi(m - 62, 118, 1.15, 1, -.28); p.koi(m + 74, 166, 1.1, -1, -.22, '33383c', 'efe6d6'); [p.lotus_leaf(x, y, a, b, 0, s) for x, y, a, b, s in ((x0 + 52, 76, 40, 17, 1), (x1 - 56, 66, 46, 19, 2), (x0 + 70, 214, 38, 13, 3))]; p.lotus(x1 - 62, 56, .5)
def bamboo_moon(p, x0, x1): p.wash(box(x0, 0, x1, H), [(0, '86aeb0', 1), (.6, 'dcd9be', 1), (1, 'ece2c8', 1)], (0, 24), (0, H)); p.moon((x0 + x1) / 2 + 66, 106, 42); [p.bamboo(x0 + a, 246, L, t, c, k) for a, L, t, c, k in ((92, 215, -1.50, '7da08c', .9), (60, 230, -1.40, '2f5b41', 1.25), (136, 200, -1.62, '3d6b4e', 1.05), (300, 130, -1.75, '3d6b4e', .8))]; p.fill(brush([(x0, 240), (x0 + 120, 222), (x0 + 250, 236), (x1, 230)], [40, 46, 30, 40]), '4b7565')
def butterflies(p, x0, x1):
    paper(p, box(x0, 0, x1, H), ('d5d4b8', 'eae0c6')); f = p.bough([(x1 - 6, 232), (x1 - 92, 206), (x1 - 150, 160), (x1 - 214, 146)], [12, 9, 6, 2], '45382a'); [p.fill(brush([(x, y), (x + 20 * math.cos(a), y + 20 * math.sin(a)), (x + 42 * math.cos(a + .15), y + 42 * math.sin(a + .15))], [1, 17, .6]), c) for x, y, a, c in ((x1 - 92, 204, -2.4, '2f6b4c'), (x1 - 96, 206, 2.5, '3f7f57'), (x1 - 150, 160, 1.9, '2f6b4c'), (x1 - 146, 160, -.9, '4f8f63'), (x1 - 200, 148, 2.7, '3f7f57'), (x1 - 60, 214, -1.0, '3f7f57'))]
    for x, y, k, a in ((x1 - 126, 122, 1.06, 0), (x1 - 214, 132, .62, 0)): [p.petal(x, y, t, 38 * k, 34 * k, 'c4506a' if q % 2 else 'cf6d7a', 'f2dccb', '8a2c3c', 5) for q, t in enumerate(np.linspace(0, math.tau, 10)[:-1])]; [p.petal(x, y, t, 24 * k, 24 * k, 'c4506a', 'f4e4d2', '8a2c3c', 4) for t in np.linspace(.3, math.tau + .3, 7)[:-1]]; p.fill(circle(x, y, 6 * k), 'd0a13e')
    p.butterfly(x0 + 104, 104, 1.35, .5); p.butterfly(x0 + 176, 178, 1.0, -.5, '5f93a8')
def front(p, L=4800.):
    """F: the long front beam: over the lake two cranes come towards the moon, one from each side"""
    m = L / 2; rims(p); f = cartouche(30, L - 30, 40, H - 40, 90); cloud_rim(p, f, BLUES, REDS); rims(p)
    with p.inside(f):
        p.wash(box(0, 0, L, H), [(0, '4f93ab', 1), (.42, 'a3c9c6', 1), (.75, 'efe8cd', 1), (1, 'd9d9bb', 1)], (0, 24), (0, H - 30)); p.fill(circle(m, 122, 170), 'fbf3da', .45, 46.); p.moon(m, 118, 58)
        for peaks, base, t, l, a, cun, seed in (([(.05, 100, 300), (.13, 84, 280), (.22, 92, 300), (.31, 58, 250), (.70, 62, 260), (.79, 96, 300), (.88, 80, 280), (.96, 104, 300)], 196, '6b9ca2', 'd9d6b9', .8, 60, 11), ([(.02, 138, 260), (.09, 118, 210), (.17, 126, 240), (.26, 72, 200), (.76, 80, 220), (.84, 130, 250), (.92, 112, 210), (.985, 142, 260)], 214, '2a7376', 'cbd3b4', .95, 150, 12), ([(.04, 86, 210), (.11, 64, 160), (.20, 58, 170), (.82, 62, 170), (.90, 78, 190), (.97, 92, 200)], 232, '1c5746', 'a7bf98', 1., 120, 13)): R_ = p.ridge(-20, L + 20, base, [(a_ * L, h, b) for a_, h, b in peaks], 1., seed); p.range_(R_, base + 4, t, l, a, cun, trees=90 if seed > 11 else 30)
        [p.wash(box(0, y - 13, L, y + 15), [(0, 'ece4ca', 0.), (.5, 'ece4ca', .6), (1, 'ece4ca', 0.)], (0, y - 13), (0, y + 15)) for y in (172, 204)]; p.wash(box(0, 200, L, H), [(0, '8ab8ae', .1), (.45, '6aa29c', .85), (1, '37787a', 1)], (0, 200), (0, H - 40)); p.water(0, L, 212, H - 40, 330, 'eef0da', .6, .9); [p.line(poly([(m - q, 210 + 3.2 * i), (m + q, 210 + 3.2 * i)], False), 'f8eecb', 1.2, .85) for i, q in enumerate((50, 42, 47, 30, 37, 22, 26))]
        [p.pine(x, y, k, g) for x, y, k, g in ((250, 206, 1.4, 1), (320, 214, 1.0, -1), (900, 212, 1.1, 1), (L - 260, 206, 1.4, -1), (L - 340, 214, .95, 1), (L - 980, 212, 1.1, -1))]
        [p.cloud(m + a, y, k, g, ('8fb6b6', 'c7dacd', 'f1ead5'), l, True) for a, y, k, g, l in ((-1250, 84, .9, 1, 1.2), (1250, 84, .9, -1, 1.2), (-320, 208, .85, -1, 1.3), (330, 210, .85, 1, 1.3), (-1750, 180, .9, 1, 1.1), (1750, 180, .9, -1, 1.1))]
        p.crane(m - 430, 166, 1.0, 1, -.06); p.crane(m + 430, 166, 1.0, -1, -.06); p.crane(m - 900, 116, .78, 1, .05, False); p.crane(m + 900, 116, .78, -1, .05, False)
        for a in (-1420, -210, 220, 1430): p.stem([(m + a + 10, 246), (m + a + 4, 226), (m + a, 212)], 3); p.lotus_leaf(m + a + 58, 226, 50, 11, 0, abs(a)); p.lotus(m + a, 218, .66)
    p.gild(f, 2.6)
def under(kind):
    """U: the undersides, seen from below: a row of cloud heads on red, or a running square scroll"""
    def draw(p):
        p.fill(box(-20, -20, 1040, 200), REDS[1] if kind == 0 else GREENS[1]); [p.fill(box(-20, y - 7, 1040, y + 7), GREENS[0]) or p.gild(poly([(-20, y + g * 10), (1040, y + g * 10)], False), 2.4) for y, g in ((0, 1), (150, -1))]
        for i in range(-1, 6):
            x = 100 + 200 * i
            if kind == 0:
                for g in (-1, 1): q = union([circle(x, 75, 24), circle(x + g * 30, 75 - 16, 17), circle(x + g * 30, 75 + 16, 17)]); p.fill(q, TEALS[1]); p.bands(q, [(8, TEALS[2]), (4, TEALS[3])]); p.gild(q, 1.8)
                p.blossom(x, 75, 15, 'f0dcc8', 'c86a60', turn=.31); [p.curl(x + g * 78, 75, 20, 0 if g > 0 else math.pi, g, 2.4) for g in (-1, 1)]
            else: p.meander(x - 100, 25, x + 100, 125, 50, 2.6)
    return draw
def main():
    G = 21.; y = 10.; import concurrent.futures as C
    for i in range(4): lay(f'M{i}', 1379, H, y, 10, main_piece(i), seed=10 + i); lay(f'B{i}', 601, H, y, 1410, small_piece(i), seed=20 + i); i < 2 and lay(f'E{i}', 380, H, y, 2032, end_piece(i), seed=30 + i); i > 1 and lay(f'S{i - 2}', 112, H, y, 2032, band_piece(i - 2), seed=40 + i); y += H + G
    for q in range(2): lay(f'F{q}', 4800, H, y, 20, front, '2c6b54', 50, cut=(2400 * q, 2400 * (q + 1))); y += H + G
    for q in range(2): lay(f'U{q}', 1000, 150, y, 10 + 1040 * q, under(q), seed=60 + q)
    PLACES['side'] = SIDE; json.dump(PLACES, open(f'{OUT}/beams.json', 'w')); print('drawn', round(time.time() - T0, 1), 's', y + 150, flush=True); enc(srgb(SHEET)).save(f'{OUT}/beams_flat.jpg', quality=93)
    if 'flat' in sys.argv: return
    p = Page(SIDE, SIDE, N, N, 23); gold = np.clip(GILT, 0, 1); inside = gold > .5; d = nd.distance_transform_edt(inside) / K; z = np.sqrt(np.clip(1.5 ** 2 - (1.5 - np.minimum(d, 1.5)) ** 2, 0, None)) * .95; lum = SHEET.mean(-1); z += .14 * unit(p.blur(lum, .5) - p.blur(lum, 5)).clip(-2, 2) * (1 - gold) + .05 * p.f(24, 1.6) * (1 - gold)      # gilt lines stand up a millimetre and more; paint a hair
    wc, wd, g = timber(p, False, (140, 30), '7d6a55', .35); check = np.clip((-p.f(420, 1.3) - 2.45) * 2.2, 0, 1) * sm(-.4, .9, p.f(500, 120)); dc, dv = p.cells(58, 7, 5, .30, 40); fine = sm(.055, .012, dc) * sm(.1, 1.6, p.f(190, 60)); hurt = .06 + .54 * p.f(120, 46) + .50 * p.f(40, 16) + 1.6 * check - .55 * ((p.Y > PLACES['F0'][1] + 24) & (p.Y < PLACES['F1'][1] + 250)); off = sm(1.72, 1.86, hurt + .55 * (dv - .5) + .30 * peel(p, False, (400, 90))); bare = sm(2.12, 2.24, hurt + .55 * (dv - .5) + .30 * peel(p, False, (400, 90))) ; grd = np.clip(off - bare, 0, 1)
    rub = np.clip(.5 * p.f(90, 26) + .45 * p.f(9, 3) - .35, 0, 1); c = SHEET * (1 + .07 * p.f(130, 40) + .06 * p.f(26, 2.2) + .045 * p.f(3, 1))[..., None]; leaf = lin('b98c3c') * (1 + .10 * p.f(12))[..., None]; worn = np.clip(rub * 1.1 * gold, 0, 1); c = mix(c, leaf, gold); c = mix(c, lin('8a3a22'), worn * .75)      # where the leaf has gone the red bole shows
    fy = PLACES['F0'][1]; calm = 1 - .65 * ((p.Y > fy - 8) & (p.Y < PLACES['F1'][1] + 278)).astype(F4)      # the front beam hangs under the deepest eave: its story has kept its colours
    # where the sun came in the colours are bleached to grey; the dark grounds have lost their skin in black islands; the leaf is brown with smoke
    dull = sm(.2, 1.5, p.f(330, 130) + .35 * p.f(60, 30)) * (1 - .5 * gold); c = mix(c, c.mean(-1, keepdims=True) * np.array([1.22, 1.16, 1.10]) + np.array([.050, .044, .038]), dull * .52 * calm); isle = sm(1.02, 1.22, .62 * p.f(70, 26) + .42 * p.f(15, 6) + .45 * peel(p, False, (120, 700))) * sm(.20, .10, c.mean(-1)) * (1 - gold); c = mix(c, lin('1b1c19') * (1 + .15 * p.f(3))[..., None], isle * .78); c = mix(c, c * np.array([.58, .50, .44]), calm * gold * np.clip(.30 + .30 * p.f(110, 40) + .2 * p.f(20, 9), 0, .85))
    fade = np.clip(.21 + .11 * p.f(420, 90), 0, .48) * (1 - .6 * gold); c = mix(c, c.mean(-1, keepdims=True) * np.array([1.12, 1.06, .92]) + .018, fade); c = mix(c, c * .45, fine * .42); c = mix(c, lin('a99a80') * (1 + .10 * p.f(5))[..., None], grd * .92); c = mix(c, wc * .9, bare); z = z - .5 * off - .25 * bare + .05 * wd * (.3 + bare) - .8 * check - .05 * fine
    o = p.occ(z * 1.3); soot = np.clip(.17 + 1.25 * o + .17 * np.clip(p.f(200, 60), 0, 2) + .09 * np.clip(p.f(30, 14), 0, 2), 0, .8); c = mix(c, lin('2a2018'), soot * .62 * (.4 + .6 * calm)); ro = np.clip(.52 + .06 * p.f(60, 20) + .05 * p.f(4) + .22 * off, .2, .95); ro = ro * (1 - gold) + (.33 + .10 * worn + .05 * p.f(8)) * gold; ro = np.clip(ro + .25 * soot, .2, .96); me = gold * (1 - .75 * worn) * (1 - off) * (1 - .4 * soot); p.save('hbeams', c, ro, me, z)
main()
