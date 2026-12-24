"""petals_clock.py <out> [size of a big tile]: the silk of Turing's flower clock, painted petal by petal.
Every petal is painted in its OWN space: across = from flank to flank (0..1), up = from the foot to the tip (0..1); the mesh (venue/parts/_petals.py) has the petal's outline and fans the threads out by itself, so nothing is ever stretched.
Pages (4 tiles of 2048): rose, jade = three torn outer petals A B C + a tile with four small ones (inner A, inner B, inner C, sepal); leaf = grey A, grey B, olive A, olive B. For each: _colour (RGB + alpha: the open weave, the torn rim, loose threads),
_normal, _orm (R how much light comes through, G roughness, B dew). CC0, everything drawn here, no photographs."""
import os, sys, concurrent.futures as cf
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
O = sys.argv[1]; BIG = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; os.makedirs(O, exist_ok=True)
hexl = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def tile(N, seed, shape, palette, torn, L=.29, W=.25, olive=False):
    """one petal, N x N. shape: list of (height, half width 0..1) as the mesh has it; torn 0..1 how ragged its rim is"""
    R = np.random.default_rng(seed); k = N / 2048.; y = 1 - (np.arange(N) + .5) / N; x = (np.arange(N) + .5) / N * 2 - 1; X, T = np.meshgrid(x, y); w = np.interp(y, *zip(*shape))[:, None] * W / 2      # half width in metres at every height
    def f(sx, sy, s): q = nd.gaussian_filter(np.random.default_rng(seed * 977 + s).standard_normal((N, N)).astype('f4'), (sy * k, sx * k), mode='wrap'); return q / q.std()
    def line(sig, s, n=N): q = nd.gaussian_filter1d(np.random.default_rng(seed * 977 + s).standard_normal(n), sig * k, mode='wrap'); return q / q.std()
    # ---- the rim: a round shoulder, slow swings, tears that run down along the threads, teeth, single loose threads
    top = 1 - .016 - (.115 if torn > .1 else .16) * np.abs(x) ** 2.6 - torn * (.018 * np.clip(line(120, 1), -2, 2) + .0100 * np.clip(line(30, 2), -2, 2.5) + .0050 * np.abs(line(6, 3)) * (1 + .8 * line(90, 4)).clip(0, 2.4) + .0035 * np.abs(line(1.5, 9)))
    for i in range(int(round(torn * R.uniform(1.6, 3.4)))): c, d, b = R.uniform(-.72, .72), R.uniform(.05, .15) * torn, R.uniform(.030, .085); q = (x - c - .010 * line(9, 20 + i)) / b; top -= d * np.clip(1 - np.abs(q), 0, 1) ** R.uniform(.7, 1.3)
    ragged = lambda a: 1 - .014 - torn * sm(.36, .74, y) * (.009 * np.abs(line(1.6, a)) + .010 * np.abs(line(5, a + 1)) * (1 + line(70, a + 2)).clip(0, 2.5) + .030 * np.clip(line(52, a + 3), 0, 2.4) + .012 * np.clip(line(16, a + 4), 0, 2.4)); side, side2 = ragged(40), ragged(50)
    d_top = (top[None] - T) * L; d_side = np.where(X > 0, side[:, None] - X, side2[:, None] + X) * w; d = np.minimum(d_top, d_side); px = L / N; body = np.clip(d / (1.1 * px) + .5, 0, 1)
    loose = np.where(R.random(N) < .34 * torn, R.exponential(.0115, N), 0.); loose = np.maximum(loose, np.where(R.random(N) < .05 * torn, R.exponential(.028, N), 0.)); sway = (T - top[None]) * 34 * k * np.interp(np.arange(N), np.arange(0, N, max(1, int(40 * k))), R.normal(0, 1, len(np.arange(0, N, max(1, int(40 * k))))))
    xi = np.clip((np.arange(N)[None] + sway).astype(int), 0, N - 1); thr = ((T > top[xi]) & (T < top[xi] + loose[xi]) & (np.abs(X) < .93)) * np.clip(1 - (T - top[xi]) / np.maximum(loose[xi], 1e-6), 0, 1) ** .5
    ls = [np.where(R.random(N) < .40 * torn * sm(.38, .74, y), R.exponential(.016, N), 0.)[:, None] for _ in (0, 1)]; thr = np.maximum(thr, ((X > side[:, None]) & (X < side[:, None] + ls[0]) | (-X > side2[:, None]) & (-X < side2[:, None] + ls[1])) * (T < top[None]) * .85)      # and out of the flanks
    # ---- threads and veins. The veins fork twice or three times on their way out, as in a poppy or a hibiscus
    S = 2; big = Image.new('L', (N * S, N * S), 0); dr = ImageDraw.Draw(big); V = []
    def vein(u, t, du, gap, wide, depth):
        P = [(u, t)]; end = R.uniform(.90, 1.02) if depth == 0 else t + R.uniform(.20, .30)
        while t < end and t < 1.02: st = .02; t += st; u += du * st + R.normal(0, .0011); P.append((u, t))
        for a, b in zip(P, P[1:]): q = wide * (1 - .62 * a[1]); dr.line([((a[0] + 1) / 2 * N * S, (1 - a[1]) * N * S), ((b[0] + 1) / 2 * N * S, (1 - b[1]) * N * S)], fill=int(255 * min(1., .35 + q / 9.)), width=max(1, int(round(q * k * S))))
        if depth > 0 and t < .97: g = gap / 2; [vein(u, t, sg * g / .30 * R.uniform(.7, 1.2), g, wide * .74, depth - 1) for sg in (-1, 1)]
        elif depth > 0: pass
    n0 = 5 if olive else 7
    for i in range(n0): c = (i - (n0 - 1) / 2) / ((n0 - 1) / 2) * .80; vein(c * .86 + R.normal(0, .015), -.01, c * .10, .80 / ((n0 - 1) / 2) * .52, 6.5 if abs(c) > .02 else 9., 3)
    if olive:      # a leaf has a rib and side veins
        for i in range(17):
            t0 = .06 + .052 * i
            for sg in (-1, 1):
                P = [(sg * (q * .98), t0 + .24 * q ** 1.25 + R.normal(0, .002)) for q in np.linspace(0, 1, 22)]; [dr.line([((a[0] + 1) / 2 * N * S, (1 - a[1]) * N * S), ((b[0] + 1) / 2 * N * S, (1 - b[1]) * N * S)], fill=150, width=max(1, int(4.2 * k * S * (1 - .6 * abs(a[0]))))) for a, b in zip(P, P[1:])]
        dr.line([(N * S / 2, N * S), (N * S / 2, N * S * .03)], fill=255, width=int(12 * k * S))
    v = nd.gaussian_filter(np.asarray(big.resize((N, N), Image.LANCZOS)).astype('f4') / 255, .8 * k); vs = nd.gaussian_filter(v, 5 * k)
    f1, f2, f3 = f(1.1, 70, 11), f(3.2, 190, 12), f(11, 330, 13); crepe = f(16, 120, 14); cloud = f(150, 210, 15); mott = f(26, 60, 16)
    cr = .62 * line(30, 60) + .50 * line(13, 61); cr = np.clip(cr[None] + .30 * f3, -2, 2); crease = cr * sm(.05, .26, T) * (1 - .45 * sm(.55, 1., T))      # the long folds that run from the heart to the rim, as in a hibiscus
    h = .00100 * crease + .00042 * vs * (1.4 - .5 * T) + .00075 * crepe * sm(.10, .75, T) * .5 + .00030 * f3 + .000050 * f2 + .000016 * f1      # metres
    # ---- colour: dark throat, full middle, pale and thin towards the rim; the dye has run a little along the threads
    q = np.clip(T + .035 * cloud + .030 * f3 + .012 * f2 + .02 * mott, 0, 1); C = np.stack([np.interp(q, [p[0] for p in palette], [hexl(p[1])[i] for p in palette]) for i in range(3)], -1).astype('f4')
    C *= (1 + .085 * f2 + .060 * f1 + .050 * f3 + .05 * mott + .10 * crease)[..., None]; C *= (1 - .60 * np.clip(v * 1.3, 0, 1) * (1 - .35 * T))[..., None]
    rim_c = hexl(palette[-1][1]); dd = np.clip(d, 0, 1); rim = np.exp(-dd / .0075) * sm(.35, .75, T) * torn; C = C * (1 - .72 * rim[..., None]) + rim_c * .72 * rim[..., None]
    if torn <= .1: e = np.exp(-(dd / .0011) ** 2) * sm(.05, .3, T); C = C * (1 - .70 * e[..., None]) + rim_c * .70 * e[..., None]; h += .00030 * np.exp(-(dd / .0012) ** 2)      # a smooth petal has a fine rolled hem
    else: e = np.exp(-(np.clip(d_side, 0, 1) / .0009) ** 2) * (1 - sm(.35, .62, T)) * sm(.03, .15, T); C = C * (1 - .45 * e[..., None]) + rim_c * .45 * e[..., None]
    # ---- dew: hundreds of tiny drops caught by the torn threads
    dew = np.zeros((N, N), 'f4'); n = int(2100 if torn > .1 else 150); cx, cy = R.integers(4, N - 4, n * 14), R.integers(4, N - 4, n * 14); p = np.exp(-np.clip(d[cy, cx], 0, 1) / .013) * (d[cy, cx] > .0006) + .020 * (d[cy, cx] > .001); keep = R.random(n * 14) < p; cx, cy = cx[keep][:n], cy[keep][:n]
    for a, b, r in zip(cx, cy, np.clip(R.lognormal(.62, .42, len(cx)), 1.1, 5.2) * k):
        i = int(r + 2); y0, y1, x0, x1 = max(b - i, 0), min(b + i + 1, N), max(a - i, 0), min(a + i + 1, N); yy, xx = np.mgrid[y0:y1, x0:x1]; g = np.clip(1 - ((yy - b) ** 2 + (xx - a) ** 2) / r ** 2, 0, 1); dew[y0:y1, x0:x1] = np.maximum(dew[y0:y1, x0:x1], np.sqrt(g))
    h = h + dew * .00050 * (2.0 * k) * .5; dm = np.clip(dew * 1.6, 0, 1); C = C * (1 - .38 * dm[..., None]) + (rim_c * .55 + .45) * .38 * dm[..., None]
    # ---- how open the weave is
    al = np.clip(.97 - .17 * sm(.45, .98, T) - .045 * f2 - .04 * f1 - .025 * f3 + .16 * np.clip(v, 0, 1), .45, .985); al = np.maximum(al, .92 * sm(.22, .05, T)); al = np.maximum(al, .95 * dm); A = np.maximum(al * body, thr * .80 * (torn > .1))
    # ---- light through it, roughness, relief
    thin = np.clip(.80 - .50 * np.clip(v, 0, 1) - .06 * f2 + .16 * sm(.3, .95, T) - .55 * sm(.20, .02, T), .05, 1); rough = np.clip(.52 + .05 * f2 - .04 * f1 - .06 * np.clip(v, 0, 1), .28, .8) * (1 - dm) + .06 * dm
    gy, gx = np.gradient(h.astype('f4')); nx, ny = -gx / (np.maximum(w, .012) * 2 / N), gy / (L / N); n_ = np.stack([nx, ny, np.ones_like(nx)], -1); n_ /= np.linalg.norm(n_, axis=-1, keepdims=True)
    ed = A < .30; i = nd.distance_transform_edt(ed, return_distances=False, return_indices=True); C = np.where(ed[..., None], C[i[0], i[1]] * .97 + rim_c * .03, C); i8 = lambda q: (np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)      # colour runs on past the rim, so no dark fringe shows
    return np.dstack([i8(np.clip(C, 0, 1) ** (1 / 2.2)), i8(A)]), i8(n_ * .5 + .5), np.dstack([i8(thin), i8(rough), i8(dm)])


OUTER = [(0, .10), (.10, .20), (.25, .50), (.42, .80), (.60, .97), (.74, 1.), (.88, .93), (1, .78)]; INNER = [(0, .12), (.12, .30), (.30, .68), (.50, .95), (.66, 1.), (.82, .86), (.93, .60), (1, .36)]; LEAF = [(0, .08), (.10, .24), (.28, .66), (.46, .94), (.60, 1.), (.76, .86), (.90, .58), (1, .34)]
ROSE = [(0, '0b0208'), (.18, '17040f'), (.35, '55142f'), (.54, 'a4445f'), (.73, 'c67480'), (.88, 'dca38f'), (1, 'fbeadb')]; ROSE2 = [(0, '0b0208'), (.18, '1c0513'), (.38, '6c1a38'), (.62, 'b04865'), (.83, 'cc7486'), (1, 'f3cbb8')]
JADE = [(0, '02090b'), (.18, '041619'), (.35, '0e494c'), (.54, '2f8886'), (.73, '5da89f'), (.88, '95c8bb'), (1, 'eef8ee')]; JADE2 = [(0, '02090b'), (.18, '051d20'), (.38, '125e60'), (.62, '37938e'), (.83, '66b0a6'), (1, 'cdece0')]
GREY = [(0, '1c262e'), (.15, '3b4e5a'), (.45, '6a848f'), (.75, '93a9ad'), (1, 'd6e0dc')]; MIST = [(0, '1e2030'), (.15, '404466'), (.45, '6d749a'), (.75, '98a2bd'), (1, 'd6dce8')]; OLIVE = [(0, '171503'), (.15, '3d3a0c'), (.45, '7a7220'), (.75, 'a39436'), (1, 'e2d08a')]
JOBS = {'rose': [((OUTER, ROSE, 1.0), 31), ((OUTER, ROSE, .85), 32), ((OUTER, ROSE, 1.15), 33), [((INNER, ROSE2, .0), 34), ((INNER, ROSE2, .0), 35), ((INNER, ROSE, .55), 36), ((LEAF, OLIVE, .25, 1), 37)]],
        'jade': [((OUTER, JADE, 1.0), 41), ((OUTER, JADE, .85), 42), ((OUTER, JADE, 1.15), 43), [((INNER, JADE2, .0), 44), ((INNER, JADE2, .0), 45), ((INNER, JADE, .55), 46), ((LEAF, OLIVE, .25, 1), 47)]],
        'leaf': [((LEAF, GREY, 1.0), 51), ((LEAF, MIST, .8), 52), ((LEAF, OLIVE, .9, 1), 53), ((LEAF, OLIVE, 1.1, 1), 54)]}
def run(a): (shape, pal, torn, *ol), seed, n = a; return tile(n, seed, shape, pal, torn, olive=bool(ol))
if __name__ == '__main__':
    only = os.environ.get('PAGE'); todo = []; H = BIG // 2
    for pg, js in JOBS.items():
        for j, q in enumerate(js):
            if only and pg not in only.split(','): continue
            x, y = j % 2 * BIG, j // 2 * BIG
            if isinstance(q, list): todo += [(pg, x + i % 2 * H, y + i // 2 * H, (s[0], s[1], H)) for i, s in enumerate(q)]
            else: todo.append((pg, x, y, (q[0], q[1], BIG)))
    pages = {pg: [np.zeros((BIG * 2, BIG * 2, c), 'u1') for c in (4, 3, 3)] for pg in {t[0] for t in todo}}
    with cf.ProcessPoolExecutor(14) as ex:
        for (pg, x, y, job), res in zip(todo, ex.map(run, [t[3] for t in todo])):
            for p, r in zip(pages[pg], res): p[y:y + r.shape[0], x:x + r.shape[1]] = r
    def save(a): pg, k, i = a; im = Image.fromarray(pages[pg][i]); im.save(f'{O}/{pg}_page_{k}.png', compress_level=6); im.resize((BIG, BIG), Image.LANCZOS).save(f'{O}/{pg}_page_{k}_2k.png', compress_level=6)
    [save((pg, k, i)) for pg in pages for i, k in enumerate(('colour', 'normal', 'orm'))]; print('petal pages ok', sorted(pages))
