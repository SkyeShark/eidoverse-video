"""hall_floor.py boards | map: the floor they danced on.
boards -> hfloor_*.png, 8192 x 4096 for 2400 x 1200 mm: four fir boards, each cut from its own log: the rings are computed as a sawn trunk shows them (arches where the saw ran flat through them, knots that push them aside), soft wood walked out between the hard lines, checks along the grain, a red-brown stain left in the hollows, dents.
          The blue channel of _orm holds the HEIGHT (0..1), so that paint and wear laid over it later break along the grain.
map    -> hfloor_map.png, 4096 square for the whole stage (hfloor_map.json: its corner and size in metres): red = where feet went (0 never, 1 bare), green = distance to the edge of the golden dance figure (0.5 = edge, 1 = 40 mm inside), blue = dark stains and damp."""
import sys
from hallkit import *
def boards():
    p = Page(2400, 1200, 8192, 4096, 101); r = p.r; X, Y = p.X, p.Y; wave = lambda a, seed: sum(q * np.sin(2 * math.pi * k * X / 2400 + ph) for k, q, ph in zip((1, 2, 3, 5), a, np.random.default_rng(seed).uniform(0, 6.28, 4))); C = np.zeros((p.H, p.W, 3), F4); LATE = np.zeros_like(X); T = np.zeros_like(X); KN = np.zeros_like(X); wob = 2.6 * p.f(260, 34) + .55 * p.f(70, 7) + .18 * p.f(22, 2.2)
    for b in range(4):
        q = (Y // 300).astype(int) == b; v = Y % 300 - 150; z0 = r.uniform(18, 120); vc = r.uniform(-70, 70); w = r.uniform(3.4, 6.4); rr = np.sqrt((v - vc - wave((26, 12, 7, 3), 10 + b)) ** 2 + (z0 + wave((15, 9, 5, 2), 20 + b)) ** 2) + wob; k = np.zeros_like(X)
        for _ in range((2, 1, 3, 0)[b]):
            x0, v0, s = r.uniform(150, 2250), r.uniform(-105, 105), r.uniform(9, 17); dx = (X - x0 + 1200) % 2400 - 1200; rr = rr + s * 1.5 * np.exp(-(dx / (s * 5.5)) ** 2 - ((v - v0) / (s * 1.35)) ** 2); d = np.sqrt((dx / 1.25) ** 2 + (v - v0) ** 2) / s; k = np.maximum(k, sm(1.05, .82, d + .05 * p.f(9))); rr = np.where(d < .92, 400 + d * s * 1.05, rr)
        t = (rr / w + .30 * np.sin(rr / w * .73 + b)) % 1.; late = sm(.42, .93, t) * (1 - sm(.955, 1., t)); sc = take('wood_table_worn', 'diff', X, Y, b % 2 == 0, (r.uniform(0, 1900), r.uniform(0, 1900))); sc = (sc / sc.mean((0, 1))).mean(-1); base = lin(('8f6244', '7e5237', '976a4b', '86583c')[b]) * r.uniform(.88, 1.12); c = base * ((1.16 - .62 * late) * (.55 + .45 * sc))[..., None]; c = mix(c, lin('4a2718') * (1.1 - .4 * late)[..., None], k * .75); C[q] = c[q]; LATE[q] = late[q]; T[q] = t[q]; KN[q] = k[q]
    fibre = .75 * p.f(26, .32) + .45 * p.f(70, .55) + .25 * p.f(7, .30); pore = np.clip(-p.f(11, .30) - 1.35, 0, 1.6); v = Y % 300; d = np.minimum(v, 300 - v); check = sm(.055, .012, np.abs((T + .5) % 1 - .47)) * sm(1.15, 1.75, p.f(330, 14)) * (1 - KN); wide = sm(.10, .02, np.abs((T + .5) % 1 - .47)) * sm(2.1, 2.5, p.f(420, 18))
    z = .13 * LATE * (.75 + .35 * p.f(160, 40)) + .055 * fibre - .16 * pore - .8 * check - 1.6 * wide + .22 * KN + .45 * p.f(900, 260) - .7 * np.exp(-d / 5.) + .05 * p.f(5, 3); C = C * (1 + .15 * fibre - .30 * pore)[..., None]
    red = np.clip(.62 - .55 * LATE + .22 * p.f(180, 60) - .25 * fibre, 0, 1) * (1 - .6 * KN); C = mix(C, C * np.array([1.05, .60, .46]), red * .85)      # what is left of the old red stain lies in the soft wood
    dent, light = np.zeros_like(X), np.zeros_like(X)
    def spot(A, x, y, a, b, turn, h):
        m = max(a, b) * 2.6; i0, i1, j0, j1 = (int(np.clip(q, 0, n)) for q, n in (((y - m) * p.ky, p.H), ((y + m) * p.ky, p.H), ((x - m) * p.kx, p.W), ((x + m) * p.kx, p.W)))
        if i1 > i0 and j1 > j0: dx, dy = X[i0:i1, j0:j1] - x, Y[i0:i1, j0:j1] - y; u, w_ = dx * math.cos(turn) + dy * math.sin(turn), -dx * math.sin(turn) + dy * math.cos(turn); A[i0:i1, j0:j1] = np.maximum(A[i0:i1, j0:j1], h * np.exp(-(u / a) ** 2 - (w_ / b) ** 2))
    for _ in range(150): a = r.uniform(1.5, 6.5); spot(dent, r.uniform(0, 2400), r.uniform(0, 1200), a, a * r.uniform(.5, 1), r.uniform(0, 3.2), r.uniform(.12, .6))
    for _ in range(110): spot(light, r.uniform(0, 2400), r.uniform(0, 1200), r.uniform(8, 60), r.uniform(.22, .5), r.normal(0, .9), r.uniform(.3, 1.))      # scratches: chairs, heels, a dance
    z = z - dent - .10 * light; C = mix(C, C * .62, np.clip(dent * 1.1, 0, .7)); C = mix(C, C * 1.5 + .02, light * .45); C = C * (1 + .10 * p.f(420, 120) + .06 * p.f(60, 30))[..., None]; o = p.occ(z * 1.5); dirt = np.clip(1.7 * o + 1.05 * np.exp(-(d / 6.) ** 2) + .30 * np.exp(-d / 16) * (.6 + .4 * p.f(90, 20)) + .8 * (check + wide), 0, .95); C = mix(C, lin('1e140d'), dirt * .72)
    ro = np.clip(.40 + .10 * LATE * -1 + .05 * fibre + .045 * p.f(30, 12) + .05 * p.f(170, 60) + .42 * dirt, .2, .95); h = np.clip(.5 + .75 * (z - p.blur(z, 26)), 0, 1); p.save('hfloor', C, ro, h, z, light=4096)
def map_():
    """the whole stage from above. Places as in venue/dims.py (metres)"""
    x0, y0, W, H = -7.7, -10.5, 15.4, 17.8; N = 4096; r = np.random.default_rng(5); p = Page(W * 1000, H * 1000, N, N, 77); X, Y = p.X / 1000 + x0, y0 + H - p.Y / 1000; tx, ty, SX, foot = -.45, -8.15, 5.975, -5.75; cx, cy = 0., -2.6; g = lambda d, s: np.exp(-(d / s) ** 2); R_ = np.hypot(X - cx, Y - cy); Rt = np.hypot(X - tx, Y - ty)
    def way(P, s):
        d = np.full_like(X, 9.)
        for (ax, ay), (bx, by) in zip(P, P[1:]): t = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); d = np.minimum(d, np.hypot(X - ax - t * (bx - ax), Y - ay - t * (by - ay)))
        return g(d, s)
    walk = .95 * g(R_ - 2.35, .62) + .35 * g(R_, 1.3) + .75 * g(Rt - 1.05, .42) + .60 * way([(tx, -10.4), (tx + .7, -8.9), (.6, -6.4), (0, -5.6)], .55) + sum(.80 * way([(s * SX, foot + .1), (s * 5.2, foot - .8), (s * 3.2, -5.0), (s * 1.7, -4.2)], .50) + .45 * way([(s * 5.9, -5.6), (s * 6.0, 1.0), (s * 6.0, 5.4), (0, 5.5)], .55) + .35 * way([(s * SX, foot), (s * 2.6, -8.4), (tx, -9.6)], .45) for s in (-1, 1)) + .45 * way([(0, 1.0), (0, 4.0)], .7)
    walk = walk * (.82 + .16 * p.f(700) + .10 * p.f(160)) + .10 * p.f(380) - .02
    arc = np.zeros_like(X)      # scuffs that turn with the dancers
    A = np.arctan2(Y - cy, X - cx)
    for _ in range(420): q, a, l = r.uniform(.5, 3.1), r.uniform(0, 6.28), r.uniform(.05, .30); d = np.abs((A - a + math.pi) % (2 * math.pi) - math.pi); arc = np.maximum(arc, sm(l, l * .5, d) * sm(.010, .003, np.abs(R_ - q - .35 * (d / l - .5) * l)) * r.uniform(.2, .7))
    L = lambda d, w: np.abs(d) - w / 2      # the golden figure: two rings, a lotus of eight, the three commas in its heart
    D = np.minimum(L(R_ - 3.30, .034), L(R_ - 3.215, .011)); fold = np.abs((A + math.pi / 8) % (math.pi / 4) - math.pi / 8); u, v = R_ * np.cos(fold), R_ * np.sin(fold)
    for r0, r1, k, w in ((1.02, 3.10, .52, .020), (1.30, 2.72, .34, .011)): t = np.clip((u - r0) / (r1 - r0), 0, 1); half = k * np.clip(np.sin(math.pi * t ** .80), 0, 1) ** .85 * (1 - .10 * t); on = (u > r0 - .02) & (u < r1 + .02); D = np.minimum(D, np.where(on, L((v - half) * .80, w), 9.))
    fold2 = np.abs(A % (math.pi / 4) - math.pi / 8); u2, v2 = R_ * np.cos(fold2), R_ * np.sin(fold2); t = np.clip((u2 - 2.05) / 1.02, 0, 1); D = np.minimum(D, np.where((u2 > 2.03) & (u2 < 3.09), L((v2 - .30 * np.clip(np.sin(math.pi * t ** .8), 0, 1) ** .9) * .85, .012), 9.)); D = np.minimum(D, np.minimum(L(R_ - .93, .022), L(R_ - .86, .009)))
    for q in range(3): a = (A - q * 2 * math.pi / 3 - .4) % (2 * math.pi); s = np.clip(a / (.62 * 2 * math.pi), 0, 1); mid = .18 + .50 * s; wd = .30 * np.interp(s, (0, .3, .65, 1), (.45, 1., .62, .04)); D = np.minimum(D, np.where(a < .62 * 2 * math.pi, np.abs(np.abs(R_ - mid) - wd / 2) - .006, 9.))
    D = np.minimum(D, R_ - .075); G = np.clip(.5 - D / .08, 0, 1)
    dark = .25 * p.f(900) + .22 * p.f(240) + .8 * np.exp(-(7.6 - np.abs(X)) / .28) + .8 * np.exp(-(Y + 10.4) / .22) + .5 * np.exp(-np.abs(Y - 4.1) / .16) * (Y < 4.3)
    for s in (-1, 1):
        for q in (4.25, 1.575, -1.1): dark += .9 * g(np.maximum(np.abs(X - s * 4.75), np.abs(Y - q)) - .37, .07) + .6 * g(np.maximum(np.abs(X - s * 7.2), np.abs(Y - q)) - .37, .07)
        dark += .9 * g(np.maximum(np.abs(X - s * 2.05), np.abs(Y - 4.25)) - .37, .07)
    for _ in range(26): x, y, q = r.uniform(-7, 7), r.uniform(-10, 4), r.uniform(.05, .28); d = np.hypot(X - x, (Y - y) * r.uniform(.8, 1.2)) + .02 * p.f(120); dark += r.uniform(.2, .5) * sm(q, q * .8, d) * (.4 + .6 * sm(q * .6, q * .95, d))      # water that stood, tea that ran
    walk = np.clip(walk + .55 * arc, 0, 1); dark = np.clip(.18 + dark * .6, 0, 1); im = np.stack([walk, G, dark], -1); im = enc(im); im.save(f'{OUT}/hfloor_map.png'); im.resize((2048, 2048), Image.LANCZOS).save(f'{OUT}/hfloor_map_2k.png'); json.dump([x0, y0, W, H], open(f'{OUT}/hfloor_map.json', 'w')); im.resize((1000, 1156)).save(f'{OUT}/hfloor_map_look.jpg', quality=90); print('MAP', round(time.time() - T0, 1), 's', flush=True)
import math
for a in sys.argv[1:] or ['boards', 'map']: map_() if a == 'map' else boards()
