"""kiln.py <out> <pages> <film|game|vr> [size=4096] [only=a,b]: from the clay figures to light meshes and their glazed page.
The light mesh is drawn, not reduced: every stroke of the figure gets whole loops round its own axis (contours), slabs get rungs from edge to edge; the points are relaxed and snapped onto the finished clay, faces that lie buried inside other strokes are left out. Every stroke has its own patch of the page, laid out as it was drawn; the two
halves of a figure share theirs. The page is read from the clay itself: normals from the slope of the field, hollows and edges from its blurred copies, and the glaze runs accordingly. Writes <figure>_<level>.npz (v, f, uv) and roof_beasts[_game|_vr]_{colour,normal,orm}.png"""
import os, sys, time
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy import ndimage as nd
import figures
from clay import bent
FIG = dict(chiwen=(.0030, .62), chuishou=(.0019, .95), taoshou=(.0016, .95), rider=(.0013, 1.12), dragon=(.0012, 1.12), phoenix=(.0012, 1.12), lion=(.0012, 1.12), horse=(.0012, 1.05), seahorse=(.0012, 1.05))      # grain of the clay, share of texels
LV = dict(film=dict(max=2, step=.72, n=(16, 12, 9), m=7, keep=.40), game=dict(max=1, step=2.3, n=(7, 5, 4), m=2, keep=.38), vr=dict(max=0, step=4.2, n=(5, 4, 3), m=1, keep=.40))
def tri(F, P):
    """the field at points (index units)"""
    return nd.map_coordinates(F, P.T, order=1, mode='nearest')
def grad(F, P, e=1.): return np.stack([tri(F, P + d) - tri(F, P - d) for d in np.eye(3) * e], 1)
def snap(F, P, steps=14, lim=None):
    Q = P.copy()
    for _ in range(steps): v = tri(F, Q); g = grad(F, Q); g2 = (g ** 2).sum(1) + 1e-9; d = (v * 2 / g2)[:, None] * g; l = np.linalg.norm(d, axis=1); Q = Q - d * np.minimum(.9, 2. / np.maximum(l, 1e-9))[:, None]
    if lim is not None: d = Q - P; l = np.linalg.norm(d, axis=1); Q = P + d * np.minimum(1, lim / np.maximum(l, 1e-9))[:, None]
    return Q
def cast(F, P, N, D):
    """what one sees from outside: from D cells above the light mesh straight down onto the clay; where that finds nothing, the nearest clay"""
    n = max(4, int(np.ceil(2 * D / .6))); t = np.full(len(P), np.nan); a = tri(F, P + N * D); prev = a.copy(); free = a > 0
    for i in range(1, n + 1):
        s = D - 2 * D * i / n; v = tri(F, P + N * s); hit = np.isnan(t) & free & (v <= 0); t[hit] = s + (2 * D / n) * (v / np.minimum(v - prev, -1e-9))[hit]; prev = v
    ok = ~np.isnan(t); Q = np.where(ok[:, None], P + N * np.nan_to_num(t)[:, None], P); Q[~ok] = snap(F, P[~ok], 10, 6.) if (~ok).any() else Q[~ok]; return Q
def lod_of(e, H):
    if e.get('lod') is not None: return e['lod']
    q = e['size'] / H; return 0 if q > .058 else 1 if q > .040 else 2 if q > .019 else 3
def sheets(c, level):
    """the strokes as grids of points: (rows along, columns around) in metres, + which faces are closed; metres of the patch"""
    L = LV[level]; H = float(c.ax[2][-1]) if c.lo[2] > -.12 else .36; out = []
    for e in c.log:
        q = lod_of(e, H)
        if e['kind'] == 'fan':      # ribs and the furrows between them, front and back, from the root to the open tips
            if level == 'film': continue
            B_ = [bent(r, np.zeros(len(r)), 6)[0] for r in e['ribs']]; n_ = len(B_); ks = 5 if level == 'game' else 3; cols = [i / 2 for i in range(2 * n_ - 1)] if level == 'game' else [i * (n_ - 1) / 7 / 1. for i in range(8)]; G = []
            for a in range(ks + 1):
                t = a / ks; row = []
                for c_ in cols:
                    i = min(int(c_), n_ - 2); f = c_ - i; furrow = 1 - abs(2 * (c_ % 1) - 1) if level == 'game' else 0.; tt = t * (1 - .17 * furrow); p = lambda r: np.array([np.interp(tt * (len(r) - 1), range(len(r)), r[:, j]) for j in range(3)]); v = p(B_[i]) * (1 - f) + p(B_[i + 1]) * f; v[1] *= 1 - .25 * furrow; row.append(v)
                back = [v * [1, -1, 1] for v in row[::-1]]; G.append(row + back + [row[0]])
            G = np.array(G); G = np.r_[(G[0] - .42 * (G[1] - G[0]))[None], G]      # its root runs into the body
            out.append(dict(G=G, wrap=True, caps=(False, False), size=(.40, 2 * np.linalg.norm(np.diff(G[ks // 2 + 1][:len(cols)], axis=0), axis=1).sum() + .2), r=.045, mid=True, k=.01, slab=True, fan=True)); continue
        if q > L['max']: continue
        n = L['n'][min(q, 2)] if e.get('sides') is None else max(4, round(e['sides'] * L['n'][0] / 12)); central = e['mid']
        if e['kind'] == 'limb':
            P, S = bent(e['P'], e['r'], 8) if e['smooth'] and len(e['P']) > 2 else (np.array(e['P'], float), np.array(e['r'], float).reshape(len(e['P']), -1)); S = S[:, 0]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; k = int(np.clip(round(s[-1] / (max(S.mean(), .3 * S.max()) * 1.05 * L['step'])), 2, 40 if level == 'film' else 10 if level == 'game' else 6)); t = np.linspace(0, s[-1], k + 1); R = np.interp(t, s, S); C = np.stack([np.interp(t, s, P[:, i]) for i in range(3)], 1); g = np.array(e['side'], float); g /= np.linalg.norm(g)
            T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
            for end, sg in ((0, -1), (-1, 1)):      # rounded ends
                r0 = R[end]
                if r0 > .28 * S.max(): add = [(C[end] + T[end] * sg * r0 * .62, r0 * .76), (C[end] + T[end] * sg * r0 * .97, r0 * .20)] if level == 'film' else [(C[end] + T[end] * sg * r0 * .85, r0 * .45)]
                else: add = []
                for p, r in add: C = np.r_[p[None], C] if end == 0 else np.r_[C, p[None]]; R = np.r_[r, R] if end == 0 else np.r_[R, r]
            T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; W = g[None] - (T @ g)[:, None] * T; bad = np.linalg.norm(W, axis=1) < .15; W[bad] = np.cross(T[bad], [1., .3, 0]); W /= np.linalg.norm(W, axis=1, keepdims=True); U = np.cross(T, W); a = np.arange(n + 1) / n * 2 * np.pi - np.pi / 2; G = C[:, None] + R[:, None, None] * (np.cos(a)[None, :, None] * U[:, None] + np.sin(a)[None, :, None] * W[:, None] * e['flat']); out.append(dict(G=G, wrap=True, caps=(True, True), size=(np.linalg.norm(np.diff(C, axis=0), axis=1).sum(), 2 * np.pi * R.max() * (.5 + .5 * e['flat'])), r=S.max() * e['flat'], mid=central, k=e['k']))
        elif e['kind'] == 'ball':
            r, R = e['r'], e['R']; ax = int(np.argmax(r)); o = [i for i in range(3) if i != ax]; m = max(3, round(n * .55) + 1) if level != 'vr' else 3; b = np.linspace(0, np.pi, m + 1); b = np.r_[.16, b[1:-1], np.pi - .16]; a = np.arange(n + 1) / n * 2 * np.pi; G = np.zeros((len(b), n + 1, 3)); G[..., ax] = np.cos(b)[:, None] * r[ax]; G[..., o[0]] = np.sin(b)[:, None] * np.cos(a)[None] * r[o[0]]; G[..., o[1]] = np.sin(b)[:, None] * np.sin(a)[None] * r[o[1]] * (1 if (ax, o[0], o[1]) in ((0, 1, 2), (2, 0, 1)) else -1); G = G @ R.T + e['c']; out.append(dict(G=G[::-1], wrap=True, caps=(True, True), size=(np.pi * r.max() * .8, 2 * np.pi * np.sort(r)[1]), r=r.min(), mid=central, k=e['k']))
        else:
            A, B = [np.array([e['V'][i] for i in q_], float) for q_ in e['ladder']]; f = lambda V, k: (lambda P, s: np.stack([np.interp(np.linspace(0, s[-1], k + 1), s, P[:, i]) for i in (0, 1)], 1))(*(lambda P: (P, np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]))(bent(np.c_[V, V[:, :1] * 0], np.zeros(len(V)), 8)[0][:, :2] if len(V) > 2 and e['smooth'] else V)); w = np.linalg.norm(A - B[0], axis=1).min(); ln = max(np.linalg.norm(np.diff(A, axis=0), axis=1).sum(), np.linalg.norm(np.diff(B, axis=0), axis=1).sum()); m = L['m'] if q == 0 else max(1, L['m'] - 2); k = int(np.clip(round(ln / (.048 * H * L['step'])), 1 if ln < .2 * H else 2 if ln < .5 * H else 6, 22)) if e['smooth'] else max(1, min(3, round(ln / (.2 * H * L['step'])))); A, B = f(A, k), f(B, k); y0, y1 = e['y0'], e['y1']; ym = (y0 + y1) / 2; th = (y1 - y0) / 2; t = np.r_[0., np.linspace(.06, .94, m + 1), 1.]; ys = np.r_[0., np.ones(m + 1), 0.]; ring = [(u, z) for u, z in zip(t, ys)] + [(u, -z) for u, z in zip(t[-2:0:-1], ys[-2:0:-1])]; ring.append(ring[0]); G = np.array([[(a[0] + (b[0] - a[0]) * u, ym + th * z, a[1] + (b[1] - a[1]) * u) for u, z in ring] for a, b in zip(A, B)]); out.append(dict(G=G, wrap=True, caps=(True, True), size=(ln, 2 * (np.linalg.norm(A - B, axis=1).max() + 2 * th)), r=th, mid=central, k=e['k'], slab=True))
    return out
def build(n, level):
    t0 = time.time(); h, dens = FIG[n]; h = h * (1. if level == 'film' else 1.35 if level == 'game' else 1.7); c = getattr(figures, n)(h); f, lo, m = c.full(); ins = f < 0; d = np.where(ins, .5 - nd.distance_transform_edt(ins), nd.distance_transform_edt(~ins) - .5) * h; w = np.clip(2.2 - np.abs(f) / h, 0, 1); f = nd.gaussian_filter((np.clip(f, -4 * h, 4 * h) * w + d * (1 - w)).astype(np.float32), .7); L = LV[level]; V, F, G_, off = [], [], [], 0; parts = []; idx = lambda P: (P - lo) / h
    b1, b2 = nd.gaussian_filter(f, .0035 * (3 if n == 'chiwen' else 1.4 if n in ('chuishou', 'taoshou') else 1) / h * .6), nd.gaussian_filter(f, .010 * (3 if n == 'chiwen' else 1.4 if n in ('chuishou', 'taoshou') else 1) / h * .6)
    for q in sheets(c, level):
        G = q['G']; sh = G.shape; P = idx(G.reshape(-1, 3)); v0 = tri(f, P) / h; S = snap(f, P, lim=max(3., (q['r'] * .9 + q['k'] * .5) / h)).reshape(sh)
        for _ in range(3 if 'fan' not in q else 0):      # relax along the surface, then snap again
            A = S.copy(); R = np.concatenate([A[:, -2:-1], A, A[:, 1:2]], 1); lap = (R[:, :-2] + R[:, 2:]) / 2; ln = A.copy(); ln[1:-1] = (A[:-2] + A[2:]) / 2; B = A * .6 + lap * .2 + ln * .2; B[0], B[-1] = A[0] * .7 + lap[0] * .3, A[-1] * .7 + lap[-1] * .3; B[:, -1] = B[:, 0]; S = snap(f, B.reshape(-1, 3), 8, 4.).reshape(sh)
        S[:, -1] = S[:, 0]; R = np.concatenate([S[:, -2:-1], S, S[:, 1:2]], 1); nn = np.cross((R[:, 2:] - R[:, :-2]).reshape(-1, 3), np.gradient(S, axis=0).reshape(-1, 3)); turn = (nn * grad(f, S.reshape(-1, 3))).sum() < 0
        if turn: S, P, v0 = S[:, ::-1], P.reshape(sh)[:, ::-1].reshape(-1, 3), v0.reshape(sh[:2])[:, ::-1].reshape(-1)      # wound so that every patch looks outwards
        keepv = (v0.reshape(sh[:2]) > -L['keep'] * q['r'] / h - 1.2) | ((np.linalg.norm(S - P.reshape(sh), axis=2) < .45 * q['r'] / h + 1.)); keepv = keepv | ('fan' in q); parts.append(dict(q, S=S * h + lo, kv=keepv))
    return n, level, dict(parts=parts, f=f, lo=lo, h=h, m=m, b1=b1, b2=b2, dens=dens, t=time.time() - t0)
def faces(p):
    """quads of one grid (kept ones), the two caps as strips"""
    a, b = p['S'].shape[:2]; k = p['kv']; F = []; id_ = lambda i, j: i * b + j
    for i in range(a - 1):
        for j in range(b - 1):
            if k[i, j] or k[i + 1, j] or k[i, j + 1] or k[i + 1, j + 1]: F.append((id_(i, j), id_(i, j + 1), id_(i + 1, j + 1), id_(i + 1, j)))
    n = b - 1
    for i, fl in ((0, True), (a - 1, False)):
        if not k[i].any(): continue
        for j in range(n // 2):
            q = [id_(i, j), id_(i, j + 1), id_(i, n - j - 1), id_(i, n - j)]; q = [e for z, e in enumerate(q) if e not in q[:z]]
            if len(q) > 2: F.append(tuple(q[::-1] if fl else q))
    return F
class Noise:
    """soft noise in space, spread 1"""
    def __init__(s, seed): r = np.random.default_rng(seed); s.v = [nd.gaussian_filter(r.standard_normal((96,) * 3).astype(np.float32), 1.6, mode='wrap') for _ in range(4)]; s.v = [v / v.std() for v in s.v]
    def __call__(s, Q, size, i=0, stretch=(1, 1, 1)): return nd.map_coordinates(s.v[i % 4], ((Q / size * 3.2 / np.array(stretch)).T) % 96, order=1, mode='grid-wrap')
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); lin = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2; mix = lambda A, B, w: A * (1 - w[..., None]) + np.asarray(B, np.float32) * w[..., None]
def fire(args):
    """one patch of the page: where each texel lies on the clay, what the glaze does there"""
    n, d, p, w, h_, seed = args; f, lo, h, b1, b2, mt = d['f'], d['lo'], d['h'], d['b1'], d['b2'], d['m']; S = p['S']; a, b = S.shape[:2]; pad = 3; x, y = np.meshgrid((np.arange(-pad, w + pad) + .5) / w * (a - 1), (np.arange(-pad, h_ + pad) + .5) / h_ * (b - 1)); x = np.clip(x, 0, a - 1 - 1e-4); y = y % (b - 1); i, j = x.astype(int), np.minimum(y.astype(int), b - 2); u, v = (x - i)[..., None], (y - j)[..., None]
    N = np.zeros_like(S); e1, e2 = np.gradient(S, axis=0), np.zeros_like(S); R = np.concatenate([S[:, -2:-1], S, S[:, 1:2]], 1); e2 = (R[:, 2:] - R[:, :-2]) / 2; N = np.cross(e2, e1); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12; bl = lambda A: (A[i, j] * (1 - v) + A[i, j + 1] * v) * (1 - u) + (A[i + 1, j] * (1 - v) + A[i + 1, j + 1] * v) * u
    P = bl(S); nl = bl(N); nl /= np.linalg.norm(nl, axis=2, keepdims=True) + 1e-9; T = bl(e1); B = -bl(e2); T -= (T * nl).sum(2, keepdims=True) * nl; T /= np.linalg.norm(T, axis=2, keepdims=True) + 1e-12; B2 = np.cross(nl, T); B2 *= np.sign((B2 * B).sum(2, keepdims=True) + 1e-12); sh = x.shape; I = ((P - lo) / h).reshape(-1, 3); Q = cast(f, I, nl.reshape(-1, 3), float(np.clip(.34 * p['r'] / h, 2.5, 16.))); Q = snap(f, Q, 3, 1.); g = grad(f, Q, .8); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9; g = g.reshape(*sh, 3); nn = np.stack([(g * T).sum(2), (g * B2).sum(2), np.maximum((g * nl).sum(2), .08)], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
    s1 = .0035 * (3 if n == 'chiwen' else 1.4 if n in ('chuishou', 'taoshou') else 1); c1, c2 = (tri(b1, Q) / (s1 * .22)).reshape(sh), (tri(b2, Q) / (s1 * .9)).reshape(sh); ao = np.ones(sh); gi = g.reshape(-1, 3)
    for z in (1.5, 3., 5.5, 9., 15.): o = z * s1 / h * .55; ao -= .24 * np.clip(1 - tri(f, Q + gi * o).reshape(sh) * 1. / (o * h), 0, 1) / (1 + .12 * z)
    ao = np.clip(ao, .06, 1); tag = mt[tuple(np.clip(np.round(Q - gi * .6).astype(int), 0, np.array(mt.shape) - 1).T)].reshape(sh); X = Q * h + lo + seed * .37; nz = Noise(5); k = 2.2 if n == 'chiwen' else 1.
    q3 = lambda s, i_, st=(1, 1, 1): nz(X, s * k, i_, st).reshape(sh); up = g[..., 2]; th = np.clip(.64 - .42 * c1 - .40 * c2 + .07 * q3(.05, 0) + .06 * q3(.012, 1, (1, 1, 3.5)) - .10 * np.clip(up, 0, 1) + .08 * np.clip(-up, 0, 1), 0, 1)
    deep, mid, thin, clay = lin('0a3520'), lin('276a40'), lin('7c9a54'), lin('bd9871'); col = np.where(th[..., None] > .5, mid + (deep - mid) * ((th - .5) * 2)[..., None], thin + (mid - thin) * np.clip(th * 2, 0, 1)[..., None] ** .6); col = col * (1 + .09 * q3(.03, 2))[..., None]
    if n == 'rider':      # his face stays cream, his cap and hair are black; so it has always been done
        z = (Q * h + lo)[:, 2].reshape(sh); xx = (Q * h + lo)[:, 0].reshape(sh); col = np.where((tag == 2)[..., None], mix(np.broadcast_to(lin('d9c7a0'), (*sh, 3)), lin('8d6f48'), np.clip((1 - ao) * 1.1 + .25 * np.clip(-c1, 0, 1), 0, .8)), col); hair = (z > .288) & (tag != 2) & (xx > -.045) & (xx < .035); col = np.where(hair[..., None], lin('15120f') * (1 + .4 * (1 - th))[..., None], col)
    else: pale = (tag == 2) * 1.; col = mix(col, mix(np.broadcast_to(lin('c9b27c'), (*sh, 3)), lin('54401f'), np.clip((1 - ao) * 1.3 + .3 * np.clip(-c1, 0, 1), 0, .85)), pale * .72)
    chip = .95 * q3(.011, 3) + .5 * q3(.004, 0) + .7 * q3(.07, 1) + 1.0 * np.clip(c1, 0, 1.6) + .3 * np.clip(c2, 0, 1) - 3. * ((tag == 2) & (n == 'rider')); bare = sm(2.95, 3.12, chip); lip = np.clip(sm(2.6, 2.95, chip) - bare, 0, 1); cr = np.clip(1 - np.abs(q3(.006, 2)) * 9, 0, 1) * np.clip(1 - np.abs(q3(.0075, 3)) * 1.2, 0, 1) * sm(-.4, 1., q3(.06, 0)); col = mix(col, thin * .9, lip * .5); col = mix(col, col * .5, cr * .45 * (1 - bare)); cl = clay * (1 + .12 * q3(.008, 1))[..., None]; cl = mix(cl, lin('6d5a45'), np.clip(.35 + .25 * q3(.02, 2), 0, .8)); col = mix(col, cl, bare)
    ro = .155 + .05 * q3(.02, 1) + .03 * q3(.07, 2) + .10 * lip + .12 * cr; ro = ro * (1 - bare) + .82 * bare; soil = np.clip((1 - ao) * 1.25 - .10 + .60 * np.clip(up - .35, 0, 1) * sm(-.2, 1.2, q3(.03, 3) + .5 * q3(.008, 2)), 0, .85); soot = np.clip(sm(.55, 1.7, q3(.022, 1, (1, 1, 4.)) + .5 * q3(.09, 0)) * (.35 + .65 * np.clip(1 - np.abs(up), 0, 1)), 0, 1); col = mix(col, col * .30, soot * .62); ro = np.clip(ro + .22 * soot, 0, 1); col = mix(col, lin('2c271c') * (1 + .15 * q3(.004, 1))[..., None], soil * .80); lime = (tag == 4) * sm(.3, 1.2, q3(.02, 0) + 1.6 * np.clip(-up + .1, 0, 1)); col = mix(col, lin('a49a86') * (1 + .12 * q3(.004, 2))[..., None], lime * .85); ro = np.clip(ro * (1 - np.maximum(soil, lime)) + .88 * np.maximum(soil, lime), .08, .95)
    return np.clip(col, 0, 1).astype(np.float32), nn.astype(np.float32), ao.astype(np.float32), ro.astype(np.float32)
if __name__ == '__main__':
    out, pages, level = sys.argv[1:4]; kv = dict(a.split('=') for a in sys.argv[4:] if '=' in a); W = int(kv.get('size', dict(film=4096, game=2048, vr=1024)[level])); names = kv['only'].split(',') if 'only' in kv else list(FIG); T0 = time.time(); os.makedirs(out, exist_ok=True)
    with ProcessPoolExecutor(min(9, len(names))) as ex: D = {n: d for n, l, d in ex.map(build, names, [level] * len(names))}
    print('clay', round(time.time() - T0, 1), 's', flush=True); R = []      # patches: (figure, part, metres long, metres round)
    for n in names:
        for i, p in enumerate(D[n]['parts']): R.append((n, i, p['size'][0] * D[n]['dens'], p['size'][1] * D[n]['dens']))
    pad = 3; area = sum(a * b for _, _, a, b in R); s = (W * W * .80 / area) ** .5
    while True:      # shelves
        items = sorted(((max(6, int(min(a, b) * s)), max(6, int(max(a, b) * s)), n, i, a < b) for n, i, a, b in R), reverse=True); x = y = 0; sh = 0; pos = {}; ok = True
        for hh, ww, n, i, turned in items:
            ww = min(ww, W - 2 * pad)
            if x + ww + 2 * pad > W: x = 0; y += sh; sh = 0
            if y + hh + 2 * pad > W: ok = False; break
            sh = max(sh, hh + 2 * pad); pos[n, i] = (x + pad, y + pad, ww, hh, turned); x += ww + 2 * pad
        if ok: break
        s *= .975
    print(len(R), 'patches,', round(s), 'texels a metre', flush=True); C, N, O = np.zeros((W, W, 3), np.float32) + lin('2b7a47').astype(np.float32), np.zeros((W, W, 3), np.float32) + np.array([0, 0, 1], np.float32), np.zeros((W, W, 3), np.float32) + np.array([1., .3, 0], np.float32)
    jobs = [(n, D[n], D[n]['parts'][i], *((q[2], q[3]) if not q[4] else (q[3], q[2])), names.index(n) + 1) for (n, i), q in pos.items()]
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(40) as ex:
        for ((n, i), (px, py, ww, hh, turned)), (c, nn, ao, ro) in zip(pos.items(), ex.map(fire, jobs)):
            if turned: c, ao, ro = c.transpose(1, 0, 2), ao.T, ro.T; nn = nn.transpose(1, 0, 2); nn = np.stack([-nn[..., 1], -nn[..., 0], nn[..., 2]], 2)
            sl = (slice(py - pad, py + hh + pad), slice(px - pad, px + ww + pad)); C[sl] = c; N[sl] = nn; O[sl] = np.stack([ao, ro, np.zeros_like(ao)], 2)
    from PIL import Image; e = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); suf = '' if level == 'film' else '_2k' if level == 'game' else '_1k'; e(C ** (1 / 2.2)).save(f'{pages}/roof_beasts_colour{suf}.png'); e(N * .5 + .5).save(f'{pages}/roof_beasts_normal{suf}.png'); e(O).save(f'{pages}/roof_beasts_orm{suf}.png'); print('page', round(time.time() - T0, 1), 's', flush=True)
    for n in names:
        V, F, UV = [], [], []; off = 0
        for i, p in enumerate(D[n]['parts']):
            S = p['S']; a, b = S.shape[:2]; px, py, ww, hh, turned = pos[n, i]; w, h_ = (ww, hh) if not turned else (hh, ww); fs = faces(p)
            def uv(k): i_, j_ = divmod(k, b); u, v = i_ / (a - 1) * w, j_ / (b - 1) * h_; return ((px + u) / W, 1 - (py + v) / W) if not turned else ((px + v) / W, 1 - (py + u) / W)
            for mir in ((False,) if p['mid'] else (False, True)):
                X = S.reshape(-1, 3) * ([1, -1, 1] if mir else [1, 1, 1]); V.append(X)
                for q in fs: r = q if not mir else q[::-1]; F.append([off + k for k in r] + [-1] * (4 - len(r))); UV.extend(uv(k) for k in r)
                off += len(X)
        V = np.concatenate(V); np.savez_compressed(f'{out}/{n}_{level}.npz', v=V.astype('f4'), f=np.array(F, 'i4'), uv=np.array(UV, 'f4')); print(n, len(F), 'faces', sum(2 if q[3] >= 0 else 1 for q in F), 'triangles', len(D[n]['parts']), 'strokes', round(D[n]['t'], 1), 's', flush=True)
