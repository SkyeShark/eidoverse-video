"""petals_letters.py <font.ttf> <out> [grid]: the eleven characters of the flower clock as brush-written metal.
Font: Yuji Boku (Kinuta Font Factory, SIL Open Font Licence 1.1). It lacks two of them: 你 is set together from its own 仁 (the person on the left) and 弥 (the right half), 嗎 from 呼 (its mouth) and 媽 (its horse); the traditional forms are the ones Turing painted.
Makes letters.json (outlines, 1 = the height of the letter, y up, middle at 0; where each thin stay meets a stroke) and the pages letters_page_normal / _orm (4 x 3 tiles; R when a spot is written 0..1, G roughness, B dirt in the hollows 0 .. .5, gaps of the dry brush and everything outside the letter 1) with the hairs of the brush engraved along every stroke."""
import json, sys, os
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from PIL import Image, ImageDraw, ImageFont
F, O = sys.argv[1:3]; TT = TTFont(F); GS, CM = TT.getGlyphSet(), TT.getBestCmap(); EM = TT['head'].unitsPerEm; T = '花我愛你玉還來嗎月寒暖'
def contours(c, k=14):
    """outlines of a letter as closed lines of points, in em, y up"""
    pen = DecomposingRecordingPen(GS); GS[CM[ord(c)]].draw(pen); R, P = [], []
    for op, a in pen.value:
        if op == 'moveTo': P = [np.array(a[0], float)]
        elif op == 'lineTo': P.append(np.array(a[0], float))
        elif op == 'qCurveTo':
            q = [np.array(p, float) for p in a]; on = []
            for i, p in enumerate(q[:-1]): on.append((p, q[i + 1] if i == len(q) - 2 else (p + q[i + 1]) / 2))
            for p, e in on: s = P[-1]; P += [(1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e for t in np.linspace(0, 1, 7)[1:]]
        elif op == 'curveTo': s = P[-1]; b, c_, e = [np.array(p, float) for p in a]; P += [(1 - t) ** 3 * s + 3 * t * (1 - t) ** 2 * b + 3 * t * t * (1 - t) * c_ + t ** 3 * e for t in np.linspace(0, 1, 9)[1:]]
        elif op in ('closePath', 'endPath'): R.append(np.array(P) / EM)
    return R
box = lambda R: (np.min([r.min(0) for r in R], 0), np.max([r.max(0) for r in R], 0))
def part(c, side, cut):
    """the left or right half of a letter: the outlines whose middle lies on that side"""
    R = contours(c); lo, hi = box(R); x = lo[0] + (hi[0] - lo[0]) * cut; return [r for r in R if ((r[:, 0].min() + r[:, 0].max()) / 2 < x) == (side == 'l')]
def fit(R, lo, hi): a, b = box(R); k = (np.array(hi) - lo) / (b - a); return [(r - a) * k + lo for r in R]
def letter(c):
    if c == '你' and ord(c) not in CM: L, R = part('仁', 'l', .42), part('弥', 'r', .45); return fit(L, (.03, -.08), (.33, .82)) + fit(R, (.30, -.07), (.97, .82))
    if c == '嗎' and ord(c) not in CM: mx = lambda r: (r[:, 0].min() + r[:, 0].max()) / 2; L, R = [r for r in contours('呼') if mx(r) < .30], [r for r in contours('媽') if mx(r) > .42]; return fit(L, (.02, .30), (.37, .68)) + R
    return contours(c)
def norm(R): a, b = box(R); m = (a + b) / 2; h = b[1] - a[1]; return [(r - m) / h for r in R]
if __name__ == '__main__' and 'grid' in sys.argv:
    S = 640; im = Image.new('RGB', (S * 4, S * 3), (24, 26, 30)); f = ImageFont.load_default(15)
    for i, c in enumerate(T):
        R = norm(letter(c)); t = Image.new('L', (S * 2, S * 2)); d = ImageDraw.Draw(t); a = sorted(R, key=lambda r: -abs(np.sum(r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1])))
        A = np.zeros((S * 2, S * 2), int)
        for r in a: q = Image.new('L', (S * 2, S * 2)); ImageDraw.Draw(q).polygon([((x / 1.1 + .5) * S * 2, (.5 - y / 1.1) * S * 2) for x, y in r], fill=1); s = np.sign(np.sum(r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1])); A += np.asarray(q).astype(int) * int(-s)
        g = Image.fromarray(((A > 0) * 235).astype('u1')).resize((S, S), Image.LANCZOS).convert('RGB'); d = ImageDraw.Draw(g)
        for k in range(0, 101, 10): p = int(S * (.5 + (k - 50) / 110)); col = (255, 90, 60) if k % 50 == 0 else (90, 120, 160); d.line([(p, 0), (p, S)], fill=col); d.line([(0, p), (S, p)], fill=col); d.text((p + 1, 0), str(k), font=f, fill=(255, 220, 0)); d.text((0, p + 1), str(k), font=f, fill=(255, 220, 0))
        im.paste(g, (i % 4 * S, i // 4 * S))
    im.save(O + '/letters_grid.png'); print('grid', im.size)

# the way the brush goes, stroke after stroke, in the grid of the test sheet (0..100, y down)
WAY = {'花': '8,22 50,21 97,22|27,7 33,15 35,33|65,2 70,12 64,33|32,37 36,43 20,65 0,83|31,52 31,75 31,99|78,41 84,47 72,56 60,61|53,34 56,50 57,80 66,93 85,95 97,92 92,80 88,68',
       '我': '30,10 40,15 25,25 6,31|2,43 12,46 45,39 75,34 88,37|32,24 32,50 32,85 28,92 12,84|0,66 10,73 30,60 50,53|46,3 55,12 60,45 70,72 88,95 98,95 92,80 89,69|72,45 77,52 62,72 44,79|72,13 80,20 86,28',
       '愛': '58,3 66,6 45,12 25,17|24,20 30,25 34,30|44,17 49,23 51,29|67,13 73,16 66,25 62,30|8,36 12,42 6,52 14,60|8,35 35,31 70,30 88,30 92,42 85,52|28,41 29,50 30,56|36,40 42,50 55,55 70,54 68,48 57,42|45,38 50,43 52,45|60,36 68,39 73,44|32,60 36,66 25,85 10,97|40,62 60,60 70,61 60,78 40,93 23,97|42,66 60,83 80,94 92,97',
       '你': '23,3 26,12 15,38 0,67|17,48 18,75 18,98|45,3 50,8 44,25 30,43|47,27 70,24 94,25|66,31 66,60 66,93 55,93 40,84|45,50 46,58 36,74|80,50 90,60 98,72',
       '玉': '3,4 15,12 50,9 80,5 95,10|7,46 20,51 50,46 75,43 90,49|48,12 49,50 49,85|0,90 12,95 50,87 80,84 105,93|63,58 75,68 81,76',
       '還': '30,8 38,12 38,28|32,7 60,4 90,5 84,15 82,25|51,10 52,21|66,8 65,20|40,25 60,22 80,21|32,34 60,31 88,31|42,41 46,50 48,57|42,41 65,38 81,41 75,55|50,54 74,52|58,57 50,66 37,73|60,60 59,72 61,81|83,53 86,56 75,63|66,57 74,66 82,78|6,12 14,17 21,25|0,35 10,41 25,36 28,40 18,53 26,64 28,75|2,80 14,84 30,79 60,88 80,94 104,91',
       '來': '13,20 22,24 50,20 72,16 85,20|30,28 34,31 24,43 9,52|31,41 36,45 41,48|66,25 69,28 62,38 54,46|68,34 76,40 86,48|43,2 50,10 49,50 48,90 45,96 24,87|45,50 30,68 3,83|52,50 66,68 80,80 97,84',
       '嗎': '-4,16 2,30 2,52|-3,16 15,14 30,14 24,30 22,44|6,46 22,43|46,5 53,20 52,50|46,5 70,3 96,5|75,6 75,47|55,21 75,19 90,20|55,36 75,35 92,35|50,52 75,50 90,51 97,55 91,70 88,90 82,95 61,84|41,62 46,70 47,76|53,61 58,68 59,73|64,60 70,66 74,71|75,59 80,65 84,70',
       '月': '14,8 26,14 27,50 22,75 12,96|16,7 50,4 80,5 74,20 71,60 73,88 66,94 42,87|33,31 50,29 63,31|32,53 50,52 64,54',
       '寒': '39,5 50,4 53,14|9,20 16,24 8,38 17,48|10,19 50,16 92,15 96,28 90,40 82,34|28,31 50,33 75,33|27,44 50,44 76,45|40,22 40,50|62,20 62,52|18,58 50,56 86,55|38,60 22,77 0,93|62,58 75,78 88,92 101,92|44,64 52,70 58,78|41,83 52,89 60,99',
       '暖': '4,18 6,50 5,78|3,19 20,16 38,16 33,40 32,83|11,46 27,45|10,72 27,71|71,2 80,8 60,17 42,22|44,25 50,30 55,36|61,20 66,26 71,34|84,16 89,22 82,32|42,39 60,38 90,39|39,52 60,51 93,51|56,42 58,55 45,78 27,97|60,60 80,58 88,62 72,80 50,94 31,97|54,68 68,83 85,96 102,94'}


def tile(a):
    """one letter, N x N, its height is .86 of the tile: relief of the metal, the time each spot is written, roughness, where the dry brush left gaps"""
    from scipy import ndimage as nd; from scipy.spatial import cKDTree
    i, c, N = a; R = norm(letter(c)); K = .86; S = 2; A = np.zeros((N * S, N * S), int)
    for r in R: q = Image.new('L', (N * S, N * S)); ImageDraw.Draw(q).polygon([((x * K + .5) * N * S, (.5 - y * K) * N * S) for x, y in r], fill=1); A += np.asarray(q).astype(int) * int(-np.sign(np.sum(r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1])))
    M = (A > 0).reshape(N, S, N, S).mean((1, 3)); m = nd.binary_dilation(M > .02, iterations=6); py, px = np.where(m); P = np.stack([((px + .5) / N - .5) / K, (.5 - (py + .5) / N) / K], -1); Rn = np.random.default_rng(1000 + i); tex = nd.gaussian_filter1d(Rn.standard_normal((2048, 2048)), 26, axis=0, mode='wrap'); tex = nd.gaussian_filter1d(tex, 1.0, axis=1, mode='wrap'); tex /= tex.std()
    E_ = nd.distance_transform_edt(M > .5) / N / K; best = np.full(len(P), 9.); T_ = np.full(len(P), 1.); H = np.zeros(len(P)); over = np.zeros(len(P), bool); cut = np.zeros(len(P)); rough = np.zeros(len(P)); st = [np.array([[float(v) for v in q.split(',')] for q in w.split()]) for w in WAY[c].split('|')]; dur = [np.sum(np.linalg.norm(np.diff(q, axis=0), axis=1)) ** .75 + 7 for q in st]; t0 = np.r_[0, np.cumsum(dur)] / sum(dur)
    for j, q in enumerate(st):
        k = max(2, len(q)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = max(24, int(s[-1] * 3)); u = np.linspace(0, s[-1], n); L = np.stack([np.interp(u, s, q[:, 0]), np.interp(u, s, q[:, 1])], -1); L = np.stack([nd.gaussian_filter1d(L[:, e], 5, mode='nearest') for e in (0, 1)], -1); L = np.stack([(L[:, 0] - 50) / 100, (50 - L[:, 1]) / 100], -1)
        d, near = cKDTree(L).query(P); g = np.gradient(L, axis=0); g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9); v = P - L[near]; across = g[near, 0] * v[:, 1] - g[near, 1] * v[:, 0]; along = near / (n - 1) + (v * g[near]).sum(1) / max(s[-1] / 100, .05) * ((near == 0) | (near == n - 1)); al = np.clip(along, 0, 1); w = t0[j] + (t0[j + 1] - t0[j]) * (.06 + .82 * al)
        hair = nd.map_coordinates(tex, [(near * .9 + j * 311) % 2048, (across * 2600 + j * 677) % 2048], order=1, mode='wrap'); dry = np.clip((al - .42) / .55, 0, 1) ** 1.6 * Rn.uniform(.35, 1.); mine = d < np.minimum(best, .9) - 1e-9
        half = E_[np.clip(((.5 - L[:, 1] * K) * N).astype(int), 0, N - 1), np.clip(((L[:, 0] * K + .5) * N).astype(int), 0, N - 1)]; half = nd.gaussian_filter1d(nd.percentile_filter(half, 35, size=max(3, n // 3) | 1, mode='nearest'), 3)[near]      # how broad this stroke is here, not misled by the strokes that cross it
        first = (d < half * 1.10 + .002) & (T_ > w); T_ = np.where(first | (mine & ~over), w, T_); over |= first
        H = np.where(mine, hair * (.45 + .9 * dry), H); cut = np.where(mine, (hair * dry > 1.12) * (al > .5), cut); rough = np.where(mine, hair, rough); best = np.minimum(best, d)
    g = lambda v, f=0.: (lambda z: (z.__setitem__((py, px), v), z)[1])(np.full((N, N), f, 'f4')); e = nd.distance_transform_edt(M > .5) / N / K; h = .0170 * nd.gaussian_filter(np.sqrt(np.clip(1 - (1 - np.clip(e / .046, 0, 1)) ** 2, 0, 1)), 2.2) + .00150 * nd.gaussian_filter(g(H), .8) * np.clip(e / .008, 0, 1); ham = nd.gaussian_filter(Rn.standard_normal((N, N)), 13 * N / 1024); h += .0006 * ham / ham.std()
    C = nd.gaussian_filter(g(cut) * (e > .004), .7) > .5; h -= .003 * nd.gaussian_filter(C.astype('f4'), 1.2); gy, gx = np.gradient(h * N * K); n_ = np.stack([-gx, gy, np.ones_like(gx)], -1); n_ /= np.linalg.norm(n_, axis=-1, keepdims=True); i8 = lambda q: (np.clip(q, 0, 1) * 255 + .5).astype('u1')
    # five places well inside the strokes, spread round the middle, where the thin stays from the flower's heart take hold
    yy, xx = np.mgrid[0:N, 0:N]; X, Y = ((xx + .5) / N - .5) / K, (.5 - (yy + .5) / N) / K; ang, rad = np.arctan2(Y, X), np.hypot(X, Y); stay = []
    for z in range(5): q = np.abs((ang - (z + .5) * 2 * np.pi / 5 - np.pi / 2 + np.pi) % (2 * np.pi) - np.pi) < .55; sc_ = np.where(q & (rad < .36) & (rad > .10) & ~C, np.minimum(e, .035), 0); y_, x_ = np.unravel_index(np.argmax(sc_), sc_.shape); sc_[y_, x_] > .012 and stay.append([round(float(X[y_, x_]), 4), round(float(Y[y_, x_]), 4)])
    return i, i8(n_ * .5 + .5), np.dstack([i8(g(np.clip(T_, 0, 1) * .94 + .03, 1.)), i8(np.clip(.34 + .10 * nd.gaussian_filter(g(rough), 1.), .15, .8)), np.where(C | (nd.distance_transform_edt(M < .5) / N / K > .0015), 255, i8(np.clip(.22 - .16 * nd.gaussian_filter(g(H), 1.0) + .25 * np.clip(1 - e / .010, 0, 1), 0, 1) * .5))]), stay
if __name__ == '__main__' and 'grid' not in sys.argv:
    import concurrent.futures as cf; from shapely.geometry import Polygon; from shapely.ops import unary_union
    N = 1024; W = 4; NM = np.full((N * 3, N * W, 3), (128, 128, 255), 'u1'); OR = np.zeros((N * 3, N * W, 3), 'u1'); OR[..., 1] = 90; J = {}
    with cf.ProcessPoolExecutor(11) as ex:
        for i, n_, o, stay in ex.map(tile, [(i, c, N) for i, c in enumerate(T)]):
            y, x = i // W * N, i % W * N; NM[y:y + N, x:x + N], OR[y:y + N, x:x + N] = n_, o; R = norm(letter(T[i])); z = []
            ar = lambda r: float(np.sum(r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1])); sg = np.sign(ar(max(R, key=lambda r: abs(ar(r))))); solid = unary_union([Polygon(r).buffer(0) for r in R if np.sign(ar(r)) == sg]).difference(unary_union([Polygon(r).buffer(0) for r in R if np.sign(ar(r)) != sg]))
            thin = solid.buffer(-.0125, join_style='mitre', mitre_limit=2.).simplify(.0009)      # the plate's face; its rounded edge (bevel .0085) comes on top
            for p in getattr(thin, 'geoms', [thin]):
                if p.area > 2e-5: z += [[[round(a, 5), round(b, 5)] for a, b in q.coords[:-1]] for q in (p.exterior, *p.interiors)]
            low = [[[round(a, 5), round(b, 5)] for a, b in q.coords[:-1]] for p in getattr(solid.buffer(-.0040, join_style='mitre', mitre_limit=2.).simplify(.0072), 'geoms', []) or [solid.buffer(-.0040).simplify(.0072)] if p.area > 2e-4 for q in (p.exterior, *[i for i in p.interiors if Polygon(i).area > 3e-4])]
            J[T[i]] = dict(tile=i, lines=z, low=low, stay=stay); print(T[i], sum(map(len, z)), 'points,', sum(map(len, low)), 'in the light level,', len(stay), 'stays', flush=True)
    json.dump(J, open(O + '/letters.json', 'w', encoding='utf-8'), ensure_ascii=False)
    for a, k in ((NM, 'normal'), (OR, 'orm')): im = Image.fromarray(a); im.save(f'{O}/letters_page_{k}.png'); im.resize((N * W // 2, N * 3 // 2), Image.LANCZOS).save(f'{O}/letters_page_{k}_2k.png')
    print('letters ok')
