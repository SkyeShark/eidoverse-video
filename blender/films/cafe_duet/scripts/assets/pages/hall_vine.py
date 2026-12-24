"""hall_vine.py: the panels of the railings, 1000 x 1000 mm: four rows of 226 mm (at 2, 252, 502, 752), each a running branch with one flower every 250 mm, repeating after 500: lotus, plum, peony, chrysanthemum. Raised gilt lines, mineral colours on dark red, worn by a hundred and fifty years of knees and hands."""
import sys
from hallkit import *
from brush import *
N = 4096; K = N / 1000.; SS = 2; p = Picture(1000, 1000, K * SS, '5f1a12', 3)
def flower(kind, x, y, r, up):
    if kind == 0: p.lotus(x, y + r * .55, r / 52) if up else p.lotus(x, y + r * .55, r / 52)
    elif kind == 1: p.blossom(x, y, r * .92, 'f3e3d8', 'd07a80', '7c2536', .3 + up)
    elif kind == 2: [p.petal(x, y, t, r * 1.02, r * .92, 'c4506a' if q % 2 else 'd0707c', 'f2dccb', '7c2536', 5) for q, t in enumerate(np.linspace(0, math.tau, 10)[:-1])]; [p.petal(x, y, t, r * .66, r * .64, 'c4506a', 'f4e4d2', '7c2536', 4) for t in np.linspace(.3, math.tau + .3, 7)[:-1]]; p.fill(circle(x, y, r * .17), 'd0a13e'); p.gild(circle(x, y, r * .15))
    else: [p.petal(x, y, t, r * 1.05, r * .30, 'd9a24a', 'f3e2bd', '8a5a1f', 2) for t in np.linspace(0, math.tau, 19)[:-1]]; [p.petal(x, y, t + .17, r * .74, r * .27, 'cf8a35', 'f0dcae', '8a5a1f', 1) for t in np.linspace(0, math.tau, 15)[:-1]]; p.fill(circle(x, y, r * .22), 'a8642a'); p.gild(circle(x, y, r * .18))
for row in range(4):
    y0 = 2 + 250 * row; G = (REDS[0], '27405f', REDS[0], '1f4d3c')[row]; T_ = (TEALS, TEALS, GREENS, TEALS)[row]
    with p.inside(box(-5, y0 - 12, 1005, y0 + 238)):
        p.fill(box(-5, y0 - 12, 1005, y0 + 238), G); [p.fill(brush([(a, b), (a + l / 2, b + p.r.normal(0, 2)), (a + l, b + p.r.normal(0, 3))], [1, 8, 1]), blend(G, '000000' if p.r.random() < .5 else 'ffffff', .25), .14) for a, b, l in zip(p.r.uniform(-60, 1000, 160), p.r.uniform(y0, y0 + 226, 160), p.r.uniform(50, 180, 160))]
        for q, c, w in ((4, REDS[1], 16), (222, REDS[1], 16), (13, REDS[2], 3), (213, REDS[2], 3)): p.fill(box(-5, y0 + q - w / 2, 1005, y0 + q + w / 2), c)
        for q in (19, 207): p.gild(poly([(-5, y0 + q), (1005, y0 + q)], False), 3)
        for q in (26, 200): p.gild(poly([(-5, y0 + q), (1005, y0 + q)], False), 1.2)
        yc = y0 + 113; wave = lambda x: yc + 27 * np.sin(2 * math.pi * (x - 125) / 500 + math.pi / 2); X = np.linspace(-130, 1130, 300)
        for i in range(-1, 5):      # leaves and curls first, then the branch, then the flower
            x = 125 + 250 * i; up = i % 2 == 0; y = wave(x); g = 1 if up else -1; fy = yc - g * 14
            for s in (-1, 1):
                b = np.array([x + s * 118, wave(x + s * 118)]); c = b + np.array([-s * 26, -g * 34]); a0 = math.atan2(*(b - c)[::-1]); e = np.linspace(0, 1, 40); rr = np.linalg.norm(b - c) * (1 - .74 * e); tw = s * g; th = a0 + tw * 1.25 * math.tau * e; S = np.c_[c[0] + rr * np.cos(th), c[1] + rr * np.sin(th)]
                for m, L, wd, sp in ((.06, 40, 15, -.7), (.26, 34, 13, -.8)): z = S[int(m * 39)]; dd = S[int(m * 39) + 1] - z; q_ = math.atan2(dd[1], dd[0]) + tw * sp; P = [z, z + L * .5 * np.array([math.cos(q_), math.sin(q_)]), z + L * np.array([math.cos(q_ - tw * .4), math.sin(q_ - tw * .4)])]; p.fill(brush(P, [1.5, wd, .8]), T_[1]); p.line(poly(flow(P, 12), False), T_[3], 1.)
                p.gild(brush(S[::5], [3.4, 3.4, 3., 2.4, 1.8])); p.fill(circle(*S[-1], 5.2), RED if row != 0 else GOLD); p.gild(circle(*S[-1], 5.2), 1.4)
        p.gild(brush(np.c_[X, wave(X)][::12], [4.6, 4.6]))
        for i in range(-1, 5):
            x = 125 + 250 * i; up = i % 2 == 0; g = 1 if up else -1; y = wave(x)
            for a in (-2.5, -.64, 2.5, .64): q_ = a; P = [(x, y), (x + 34 * math.cos(q_), y + 34 * math.sin(q_)), (x + 66 * math.cos(q_ * .93), y + 60 * math.sin(q_ * .93))]; p.fill(brush(P, [3, 24, 1]), T_[1]); p.line(poly(flow(P, 12), False), T_[3], 1.2)
            flower(row, x, y, 43 if row != 0 else 46, up)
c, g = p.arrays(); q = lambda z: z[:N * SS, :N * SS].reshape(N, SS, N, SS, *z.shape[2:]).mean((1, 3)); c, g = q(c).astype(F4), q(g).astype(F4); enc(srgb(c)).resize((1600, 1600), Image.LANCZOS).save(f'{OUT}/vine_flat.jpg', quality=92); print('drawn', round(time.time() - T0, 1), flush=True)
if 'flat' not in sys.argv: pg = Page(1000, 1000, N, N, 61); v = (pg.Y - 2) % 250; d = np.minimum(v, np.abs(226 - v)); lum = pg.blur(np.abs(c - np.asarray(lin('5f1a12'))).sum(-1), 2.); painted_page(pg, 'vine', c, g, False, 1.2 * np.clip(lum * 2.2, 0, 1), hurt=.45 * np.exp(-d / 7.), low=.12 * np.exp(-d / 12.), fade0=.12, line=1.1)
