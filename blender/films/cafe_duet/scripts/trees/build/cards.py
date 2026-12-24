"""System Python: modelled parts -> one card page: textures/<page>_a.png (albedo with the part's own shade, alpha), _n.png (normal, y up), _m.png (half size: R openness, G roughness, B light let through) and data/<page>.json:
for every part its cards: the place on the page, the window in metres, the frame, and the outline (stations along the part, fitted to the alpha).      cards.py pine|cherry|willow|broad|low [--px N]"""
import sys, os, json, math, time, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy.optimize import linprog
from rast import *
import fine
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); TEX = os.path.join(ROOT, 'textures'); DATA = os.path.join(ROOT, 'data')
AX = dict(top=((1, 0, 0), (0, 1, 0), (0, 0, 1)), side=((1, 0, 0), (0, 0, 1), (0, -1, 0)), end=((0, 1, 0), (0, 0, 1), (1, 0, 0)), face=((0, 1, 0), (0, 0, 1), (1, 0, 0)), under=((1, 0, 0), (0, -1, 0), (0, 0, -1)))
SS = 4
def shoot(f, soup, axes, ppm, shade=(0.30, 0.55, 0.7), rough=0.55, pad=3, trim=None):
    """one card: the picture of a part from one side"""
    r, u, d = [np.array(q, float) for q in axes]; P = f.V[np.unique(f.F)]; a, b = P @ r, P @ u; w = trim or (a.min(), a.max(), b.min(), b.max()); W, H = max(8, math.ceil((w[1] - w[0]) * ppm) + 2 * pad), max(8, math.ceil((w[3] - w[2]) * ppm) + 2 * pad); cx, cy = (w[0] + w[1]) / 2, (w[2] + w[3]) / 2; x0, x1, y0, y1 = cx - W / ppm / 2, cx + W / ppm / 2, cy - H / ppm / 2, cy + H / ppm / 2
    zb, ib, ub, vb, _ = soup.look(None, W * SS, H * SS, x0, x1, y0, y1, dither=0, cull=0, c=(0, 0, 0), ru=(r, u, d)); j, i = np.nonzero(ib >= 0); t = ib[j, i]; q, v = ub[j, i], vb[j, i]; P = at(soup, f.V, t, q, v); N = fine.nrm(at(soup, f.N, t, q, v)); back = (N @ d) < 0; N[back & (f.two[t] == 1)] *= -1; low = N @ d; m = low < 0.05; N[m] += d * (0.05 - low[m])[:, None]; N = fine.nrm(N); C = at(soup, f.C, t, q, v); T = at(soup, f.T, t, q, v)
    o = soup.open_at(P + N * 0.0025, 0.0015)[:, 0]; k = shade[0] + (1 - shade[0]) * np.clip(o / shade[1], 0, 1) ** shade[2]; ix = (j // SS) * W + i // SS; n = np.bincount(ix, minlength=W * H).astype(np.float32); acc = lambda q: np.bincount(ix, q, W * H).astype(np.float32); X = np.stack([acc(C[:, 0] * k), acc(C[:, 1] * k), acc(C[:, 2] * k), acc(N @ r), acc(N @ u), acc(N @ d), acc(o), acc(T)], 1) / np.maximum(n, 1)[:, None]
    return dict(W=W, H=H, win=(x0, x1, y0, y1), cov=(n / SS / SS).reshape(H, W), X=X.reshape(H, W, 8), rough=rough)
def outline(A, win, K=3, along='x'):
    """the narrowest piecewise straight outline (K stations along the part) that holds the picture. -> [(s, lo, hi)] in metres"""
    c = A if along == 'x' else A.T; m = c > 0.06; ok = m.any(0); s = np.nonzero(ok)[0]; lo, hi = np.argmax(m, 0)[s], c.shape[0] - np.argmax(m[::-1], 0)[s]; n = c.shape[1]; s0, s1 = s[0], s[-1] + 1; x = (np.r_[s, s + 1] - s0) / max(s1 - s0, 1) * (K - 1); lo, hi = np.r_[lo, lo], np.r_[hi, hi]; k = np.clip(np.floor(x).astype(int), 0, K - 2); f = x - k; B = np.zeros((len(x), K)); B[np.arange(len(x)), k] = 1 - f; B[np.arange(len(x)), k + 1] += f; w = B.sum(0); a = linprog(w, A_ub=-B, b_ub=-hi, bounds=[(0, c.shape[0])] * K).x; b = linprog(-w, A_ub=B, b_ub=lo, bounds=[(0, c.shape[0])] * K).x
    x0, x1, y0, y1 = win if along == 'x' else (win[2], win[3], win[0], win[1]); g = lambda p: x0 + p / n * (x1 - x0); h = lambda p: y0 + p / c.shape[0] * (y1 - y0); return [(float(g(s0 + (s1 - s0) * i / (K - 1))), float(h(b[i])), float(h(a[i]))) for i in range(K)]
def pack(S, size, gap=4):
    """shelves: the tallest first"""
    x = y = gap; row = 0; out = {}
    for k in sorted(S, key=lambda k: -S[k]['H']):
        w, h = S[k]['W'], S[k]['H']
        if x + w + gap > size: x = gap; y += row + gap; row = 0
        if y + h + gap > size: return None, 0
        out[k] = (x, y); x += w + gap; row = max(row, h)
    return out, (y + row) / size
def page(name, parts, size=2048, ppm=1200, rough=0.55, jobs=6):
    """parts: {part: (Fine, {card: axes name, ...}, options)}"""
    t0 = time.time(); S = {}
    def measure(q): return {(pn, vn): (lambda P, r, u, k: dict(W=math.ceil((np.ptp(P @ r) if not (o and 'trim' in o[0]) else o[0]['trim'][1] - o[0]['trim'][0]) * k) + 6, H=math.ceil((np.ptp(P @ u) if not (o and 'trim' in o[0]) else o[0]['trim'][3] - o[0]['trim'][2]) * k) + 6))(f.V[np.unique(f.F)], *[np.array(v, float) for v in (AX[ax] if isinstance(ax, str) else ax)[:2]], q * (o[0] if o else {}).get('scale', 1.0)) for pn, (f, views, *o) in parts.items() for vn, ax in views.items()}
    while pack(measure(ppm), size)[0] is None: ppm *= .985                                  # as large as the page takes
    for pn, (f, views, *o) in parts.items():
        o = o[0] if o else {}; soup = Soup(f.V, f.F, mid=(0, 0, 0)).light(72, o.get('map', 768))
        for vn, ax in views.items(): S[(pn, vn)] = shoot(f, soup, AX[ax] if isinstance(ax, str) else ax, ppm * o.get('scale', 1.0), o.get('shade', (0.30, 0.55, 0.7)), o.get('rough', rough), trim=o.get('trim'))
        print('%-12s %7d triangles modelled  %.0fs' % (pn, len(f.F), time.time() - t0), flush=True)
    at_, full = pack(S, size); C, A, N, M = np.zeros((size, size, 3), np.float32), np.zeros((size, size), np.float32), np.zeros((size, size, 3), np.float32), np.zeros((size, size, 3), np.float32); J = dict(page=name, size=size, parts={})
    for k, s in S.items():
        x, y = at_[k]; sl = np.s_[y:y + s['H'], x:x + s['W']]; A[sl] = s['cov']; C[sl] = s['X'][..., :3]; N[sl] = s['X'][..., 3:6]; M[sl] = np.stack([s['X'][..., 6], np.full((s['H'], s['W']), s['rough']), s['X'][..., 7]], -1); a = 'y' if parts[k[0]][1][k[1]] in ('end', 'face') else 'x'; K = 2 if a == 'y' else 3
        J['parts'].setdefault(k[0], {})[k[1]] = dict(at=[x, y, s['W'], s['H']], win=s['win'], axes=[list(map(float, q)) for q in (AX[parts[k[0]][1][k[1]]] if isinstance(parts[k[0]][1][k[1]], str) else parts[k[0]][1][k[1]])], along=a, outline=outline(s['cov'], s['win'], (parts[k[0]][2] if len(parts[k[0]]) > 2 else {}).get('stations', K), a))
    G = fill(np.concatenate([C, N, M], -1), A); C, N, M = G[..., :3], G[..., 3:6], G[..., 6:]; N = N / (np.linalg.norm(N, axis=-1, keepdims=True) + 1e-6); q8 = lambda v: (np.clip(v, 0, 1) * 255 + 0.5).astype(np.uint8); fl = lambda v: v[::-1]
    Image.fromarray(fl(np.dstack([q8(srgb(C)), q8(A)]))).save(os.path.join(TEX, name + '_a.png')); Image.fromarray(fl(q8(N * 0.5 + 0.5))).save(os.path.join(TEX, name + '_n.png')); h = size // 2; Image.fromarray(fl(q8(M.reshape(h, 2, h, 2, 3).mean((1, 3))))).save(os.path.join(TEX, name + '_m.png')); json.dump(J, open(os.path.join(DATA, name + '.json'), 'w'), indent=0)
    bg = np.array([0.30, 0.36, 0.45]); Image.fromarray(fl(q8(srgb(C * A[..., None] * 1.6 + bg * (1 - A[..., None]))))).save(os.path.join(ROOT, 'out', 'page_%s.jpg' % name), quality=92); print('PAGE %s %d cards, %.0f %% of the height, %.0fs' % (name, len(S), full * 100, time.time() - t0), flush=True)
def pine():
    V = dict(top='top', side='side', end='end'); P = {'a': fine.pine_spray(3, cones=1), 'b': fine.pine_spray(11, cones=0), 'c': fine.pine_spray(24, cones=2), 'd': fine.pine_spray(37, cones=0, upright=0.5)}; page('pine', {**{k: (f, V, dict(shade=(0.12, 0.50, 1.0))) for k, f in P.items()}, 'dry': (fine.pine_spray(5, bare=True, cones=0), dict(top='top', side='side'), dict(shade=(0.6, 0.6, 0.7), rough=0.9, scale=0.8))}, 2048, 1430)
def low():
    """shrubs, azalea, grass of the ledges on one page"""
    V = dict(top='top', side='side', end='end'); S = dict(shade=(0.15, 0.50, 0.95)); G = dict(shade=(0.25, 0.45, 0.8), rough=0.6); P = {'az%d' % i: (fine.azalea(40 + i), V, S) for i in range(3)}; P['azf'] = (fine.azalea(51, 0.75), V, S); P.update({'la%d' % i: (fine.laurel(60 + i), V, dict(S, rough=0.42, scale=0.75)) for i in range(2)})
    P['gr0'] = (fine.tuft(1, 300, .46, .45), dict(face='face'), dict(G, stations=3, scale=.62)); P['gr1'] = (fine.tuft(2, 270, .62, .15, .95, .16), dict(face='face'), dict(G, stations=3, scale=.52)); P['gr2'] = (fine.tuft(3, 230, .52, .38, .8, .60, plume=4), dict(face='face'), dict(G, stations=3, scale=.52)); page('low', P, 2048, 2600)
def willow():
    """pieces of curtain that join end to end, and leafy ends of boughs"""
    G = dict(shade=(0.22, 0.50, 0.9), rough=0.45, trim=(-fine.CUR_W / 2, fine.CUR_W / 2, -fine.CUR_H, 0.0), stations=2); P = {'mid0': (fine.curtain(5), dict(face='face'), G), 'mid1': (fine.curtain(9), dict(face='face'), G), 'tip0': (fine.curtain(14, True), dict(face='face'), G), 'tip1': (fine.curtain(21, True), dict(face='face'), G)}; S = dict(shade=(0.20, 0.50, 0.9), rough=0.45)
    P.update({'top%d' % i: (fine.willow_top(31 + i), dict(top='top', side='side'), S) for i in range(2)}); page('willow', P, 2048, 1500)
def broad():
    """leafy twig ends of hackberry and camphor on one page"""
    V = dict(top='top', side='side', end='end'); S = dict(shade=(0.15, 0.50, 0.95), rough=0.48); P = {'ha%d' % i: (fine.hackberry(80 + i), V, S) for i in range(3)}; P.update({'ca%d' % i: (fine.camphor(90 + i), V, dict(S, rough=0.40)) for i in range(3)}); page('broad', P, 2048, 1900)
if __name__ == '__main__':
    set_num_threads(int(os.environ.get('CARD_THREADS', 10)))
    for a in sys.argv[1:]: globals()[a]()
