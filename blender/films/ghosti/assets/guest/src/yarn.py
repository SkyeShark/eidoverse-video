"""yarn.py: a real loop of yarn for every stitch, bound to the four corners of its cell, so it goes wherever the cage goes.
loops(k, X) -> dict: V rest positions (mm), F quads, i0..i3 + w (the binding), h (height over the cage, mm), yuv (mm along the yarn, turn round it), col, rnd, wear"""
import numpy as np
def noise1(n, scale, rng):
    m = int(n / scale) + 4; g = rng.normal(size=m); x = np.arange(n) / scale; i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); return g[i] * (1 - f) + g[i + 1] * f
def cells(k):
    S = k.S; n = len(S); C = np.array([(s['bl'], s['br'], s['tl'], s['tr']) for s in S]); below = np.array([s['below'] for s in S]); above = np.array([s['above'] for s in S]); return C, below, above
def vnormals(X, F):
    from view import tri
    T, _ = tri(F); a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; n = np.cross(b - a, c - a); N = np.zeros_like(X)
    for q in range(3): np.add.at(N, T[:, q], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
HALF = np.array([.13, .22, .31, .395, .475, .555, .635, .715, .80, .90]); HALF_LOW = np.array([0, .14, .28, .42, .56, .70, .84, 1.0])
def loops(k, X, w=2.6, half=HALF, around=9, H=.80, a=1.40, d=.185, rw=.256, rh=.262, yc=.62, base=.55, seed=1, jit=1.0, wear=None, purl=None, spread=120, pitch=5.2, ply=.24):
    """seg points along the loop, `around` round its outer side"""
    rng = np.random.default_rng(seed); S = k.S; n = len(S); C, below, above = cells(k); W = np.array([s['w'] for s in S]); row = np.array([s['row'] for s in S]); r0 = row - row.min()
    legs = half[0] > 0; t = (np.concatenate([-half[::-1], half]) if legs else np.concatenate([-half[:0:-1], half])) * np.pi; seg = len(t); x = .5 + (t + a * np.sin(2 * t)) / (2 * np.pi); y = yc + H * np.cos(t); z = -d * np.cos(2 * t)
    x = np.clip(x, -.02, 1.02)
    # every stitch a little its own: a tension that wanders along the yarn, a lean, a size
    ten = noise1(n, 9, rng) * .035 + rng.normal(size=n) * .035 + (rng.normal(size=r0.max() + 1) * .025)[r0]; lean = rng.normal(size=n) * .035 + noise1(n, 5, rng) * .02; dx = rng.normal(size=n) * .022; dy = rng.normal(size=n) * .035; dz = rng.normal(size=n) * .022
    ten, lean, dx, dy, dz = (q * jit for q in (ten, lean, dx, dy, dz)); wr = np.zeros(n) if wear is None else wear
    Xs = (x - .5)[None] * (1 + ten[:, None]) + .5 + dx[:, None] + lean[:, None] * (y - yc)[None]; Ys = y[None] * np.ones((n, 1)) + dy[:, None]
    fat = 1 + ten * 1.1 + rng.normal(size=n) * .03 * jit; prof = .80 + .20 * np.exp(-((np.abs(np.abs(t) - np.pi / 2)) / .75) ** 2)
    hidden = above < -1                                                                                      # the loop that a decrease lies over
    Zs = z[None] * (1 - .35 * wr[:, None]) + dz[:, None]
    sgn = np.ones(n) if purl is None else np.where(purl, -1.0, 1.0); Zs = Zs * sgn[:, None]
    # the loop in the cell's own flat units (stitch widths), its frame, a flattened section on the outer side only
    hh = np.array([s['h'] for s in S]) / W; Px, Py, Pz = Xs, Ys * hh[:, None], Zs; T = np.stack([np.gradient(Px, t, axis=1), np.gradient(Py, t, axis=1), np.gradient(Pz, t, axis=1)], -1); T /= np.linalg.norm(T, axis=-1, keepdims=True)
    N = np.zeros_like(T); N[..., 2] = 1; N -= T * T[..., 2:3]; N /= np.linalg.norm(N, axis=-1, keepdims=True); Bn = np.cross(T, N)
    ph = np.radians(np.linspace(-spread, spread, around)); cs, sn = np.cos(ph), np.sin(ph); sq = .16
    RW = (rw * fat)[:, None] * prof[None] * (1 + .05 * wr[:, None]); RH = (rh * (1 + .5 * (fat - 1)))[:, None] * prof[None] * (1 - .08 * wr[:, None])
    # arc length along the yarn (mm), carried from stitch to stitch: the plies turn with it
    ds = np.linalg.norm(np.diff(np.stack([Px, Py, Pz], -1), axis=1), axis=-1) * W[:, None]; s = np.concatenate([np.zeros((n, 1)), np.cumsum(ds, 1)], 1); s0 = np.concatenate([[0], np.cumsum(s[:, -1])[:-1]]); s = s + s0[:, None]
    tw = 2 * np.pi * (s / pitch + noise1(n, 4, rng)[:, None] * .12); dep = ply * (1 - .20 * wr[:, None, None]); m = 1 - dep + dep * np.abs(np.cos(ph[None, None] - tw[:, :, None])) ** .75; m = m * (1 + dep * .35)
    off = Bn[:, :, None, :] * (RW[:, :, None] * m * sn[None, None] * (1 + sq * cs[None, None] ** 2))[..., None] + N[:, :, None, :] * (RH[:, :, None] * m * cs[None, None])[..., None]
    Q = np.stack([Px, Py, Pz], -1)[:, :, None, :] + off                                                       # (n, seg, around, 3) in stitch widths
    sx = Q[..., 0]; sy = Q[..., 1] / hh[:, None, None]; h = (Q[..., 2] + np.where(hidden, -.16, 0)[:, None, None]) * W[:, None, None] + base
    # which cell each point lies in: its own, the one below or the one above
    own = np.arange(n); fl = np.clip(np.floor(sy).astype(int), -1, 1); cell = np.broadcast_to(own[:, None, None], sy.shape).copy(); bb = np.broadcast_to(below[:, None, None], sy.shape); aa = np.broadcast_to(above[:, None, None], sy.shape)
    m = (fl == -1) & (bb >= 0); cell[m] = bb[m]; v = sy.copy(); v[m] += 1; m2 = (fl == 1) & (aa >= 0); cell[m2] = aa[m2]; v[m2] -= 1
    # a decrease's cell below may be shifted: keep the point's own column
    c = C[cell.reshape(-1)]; u = np.clip(sx.reshape(-1), -.6, 1.6); v = np.clip(v.reshape(-1), -.9, 1.9)
    wt = np.stack([(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], 1)
    g = np.arange(seg * around).reshape(seg, around); f = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], -1); f = (np.delete(f, seg // 2 - 1, 0) if legs else f).reshape(-1, 4); F = (f[None] + (np.arange(n) * seg * around)[:, None, None]).reshape(-1, 4)
    rep = lambda q: np.repeat(q, seg * around)
    yuv = np.stack([np.broadcast_to(s[:, :, None], sx.shape), (ph[None, None] - tw[:, :, None]) / (2 * np.pi)], -1).reshape(-1, 2)
    out = dict(cell=cell.reshape(-1), uvc=np.stack([u, v], 1), front=np.broadcast_to(cs[None, None], sx.shape).reshape(-1), F=F[:, ::-1], i=c, w=wt, h=h.reshape(-1), yuv=yuv, col=rep(np.array([q['col'] for q in S], float)), rnd=rep(rng.random(n)), wear=rep(wr), sid=rep(own)); out['V'] = place(out, X, vnormals(X, k.F)); return out
def place(y, X, N): return ((X[y['i']] + N[y['i']] * y['h'][:, None, None]) * y['w'][..., None]).sum(1)

def yarn_maps(path, L=16.0, circ=4.4, size=(2048, 512), seed=3, strands=420):
    """the unrolled surface of a soft two-ply woollen yarn, fibre by fibre. u: L mm along (tiles); v: once round, the plies' crests at v = 0 and .5, the grooves between. height (16 bit), tone (8 bit)"""
    from PIL import Image
    from scipy.ndimage import gaussian_filter
    rng = np.random.default_rng(seed); W, Hh = size; u = np.arange(W) / W; Hm = np.full((Hh, W), -1.); To = np.full((Hh, W), .8); col = np.arange(W); pv = Hh / circ                                       # pixels per mm round the yarn
    for i in range(strands):
        k_ = rng.choice([-2, -2, -3, -1, 1]); wv = sum(rng.normal(0, .10 / f) * np.sin(2 * np.pi * (f * u + rng.random())) for f in (1, 2, 3)); c = (rng.random() + k_ * u * .5 * (1 if k_ % 2 == 0 else 1)) % 1.
        if k_ % 2: c = (rng.random() + np.round(k_ / 2) * u) % 1.
        c = (c * Hh + wv * pv * .5); w = rng.uniform(.020, .038) * pv; z = rng.random() ** .7 * (.75 + .25 * np.sin(2 * np.pi * (rng.integers(1, 5) * u + rng.random()))); tn = rng.normal(1, .13); r = int(w) + 1
        for o in range(-r, r + 1):
            y = np.floor(c + o); q = np.clip(1 - ((y + .5 - c) / w) ** 2, 0, 1); h = z + .22 * np.sqrt(q); y = y.astype(int) % Hh; ok = (q > 0) & (h > Hm[y, col]); Hm[y[ok], col[ok]] = h[ok]; To[y[ok], col[ok]] = tn * (.78 + .22 * z[ok] if np.ndim(z) else 1)
    v = (np.arange(Hh) + .5) / Hh; gr = np.abs(np.cos(2 * np.pi * v))[:, None]; Hm = np.clip(Hm, 0, 1.3); Hm = .5 * Hm + .5 * gaussian_filter(Hm, .8, mode='wrap'); h = Hm / 1.3; tone = To * (.50 + .50 * np.clip(gr * 1.9, 0, 1) ** .8) * (.70 + .30 * h); tone = tone / np.percentile(tone, 97)
    Image.fromarray((np.clip(h, 0, 1) * 65535).astype(np.uint16)).save(path + '_h.png'); Image.fromarray((np.clip(tone, 0, 1) * 255).astype(np.uint8)).save(path + '_t.png')
def fibres(y, n, seed=5, lay=.66, short=1.5, long_=4.0, share_long=.05, pts=6, rad=.0118, wearboost=2.0, curl=1.25):
    """n single hairs rooted on the yarn's outer side: most lie curled over the stitches and bridge them, some stand out, a few are long. Bound to the cage by their root, shaped in its frame"""
    rng = np.random.default_rng(seed); ok = np.where(y['front'] > .15)[0]; p = 1 + wearboost * y['wear'][ok]; p /= p.sum(); r = rng.choice(ok, n, p=p); long = rng.random(n) < share_long; L = np.where(long, rng.gamma(5, long_ / 5, n), rng.gamma(4, short / 4, n)).clip(.45, 8.0)
    lying = rng.random(n) < lay; az = rng.random(n) * 2 * np.pi; el = np.where(lying, rng.normal(.22, .16, n), rng.normal(.85, .32, n)).clip(.02, 1.45); d = np.stack([np.cos(az) * np.cos(el), np.sin(az) * np.cos(el), np.sin(el)], 1); ax = rng.normal(size=(n, 3)) + np.array([0, 0, 1.2]) * lying[:, None]; ax -= d * (ax * d).sum(1, keepdims=True) * .75; ax /= np.linalg.norm(ax, axis=1, keepdims=True); turn = rng.normal(0, 1.9 * curl, n) + np.sign(rng.random(n) - .5) * .9 * curl; P = np.zeros((n, pts, 3)); cur = d.copy(); step = L / (pts - 1)
    for i in range(1, pts):
        P[:, i] = P[:, i - 1] + cur * step[:, None]; ang = turn / (pts - 1) * (1.0 + .5 * i / pts) + rng.normal(0, .16, n); cur = cur * np.cos(ang)[:, None] + np.cross(ax, cur) * np.sin(ang)[:, None] + ax * (ax * cur).sum(1)[:, None] * (1 - np.cos(ang))[:, None]; cur[:, 2] += np.where(lying, .22, .04) * (P[:, i, 2] < .08); cur[:, 2] -= np.where(lying, .26, .03) * (P[:, i, 2] > .50); cur /= np.linalg.norm(cur, axis=1, keepdims=True)
    P[..., 2] = np.maximum(P[..., 2], -.05); prof = np.interp(np.linspace(0, 1, pts), [0, .6, 1], [1, .9, .35]); R = (rad * rng.lognormal(0, .28, n) * np.where(long, 1.25, 1.))[:, None] * prof
    rep = lambda q: np.repeat(q, pts, 0); return dict(sizes=np.full(n, pts), pts=pts, off=P.reshape(-1, 3), rad=R.ravel(), i=rep(y['i'][r]), w=rep(y['w'][r]), h=rep(y['h'][r]), col=rep(y['col'][r]), root=r)
def place_fibres(f, X, N):
    i, w = f['i'], f['w'][..., None]; P = ((X[i] + N[i] * f['h'][:, None, None]) * w).sum(1); n = (N[i] * w).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True); e1 = X[i[:, 1]] + X[i[:, 3]] - X[i[:, 0]] - X[i[:, 2]]; e1 -= n * (e1 * n).sum(1, keepdims=True); e1 /= np.linalg.norm(e1, axis=1, keepdims=True) + 1e-9; e2 = np.cross(n, e1); o = f['off']; return P + e1 * o[:, :1] + e2 * o[:, 1:2] + n * o[:, 2:]
if __name__ == '__main__':
    import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
    import kgraph, time; k = kgraph.mitten(); X = np.load(G + '/data/mitten_rest.npz')['X']; t = time.time(); y = loops(k, X); print('yarn', len(y['V']), 'points', len(y['F']), 'faces', round(time.time() - t, 1), 's'); yarn_maps(G + '/textures/yarn')
    from view import view, sheet; T = np.concatenate([y['F'][:, [0, 1, 2]], y['F'][:, [0, 2, 3]]]); pal = np.array([(.80, .74, .62), (.10, .095, .10)]); C = pal[y['col'][y['F'][:, 0]].astype(int)]; C = np.concatenate([C, C]); c = np.array([0, 60, 15.]); ims = [view([(y['V'], T, C)], c + np.array((0, -.4, 1)) * 130, c, 70, (900, 700), up=(0, 1, 0), light=(.8, .3, .5)), view([(y['V'], T, C)], np.array([40, 70, 0]) + np.array((1, -.1, .3)) * 180, (40, 70, -4), 60, (900, 700), up=(0, 1, 0), light=(.3, .5, .8))]; sheet(ims, G + '/tmp/yarn.jpg', 2)
