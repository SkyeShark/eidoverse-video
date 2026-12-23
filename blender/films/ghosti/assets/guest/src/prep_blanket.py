"""prep_blanket.py (system Python): the simulated cloth -> a two-sided wool mesh, its fringe, its nap, for every shape; and the cloth's textures -> data/blanket_mesh.npz, textures/weave_*.png, border.png"""
import os, sys, numpy as np
from scipy import ndimage as nd
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
SRC = sys.argv[sys.argv.index('--src') + 1] if '--src' in sys.argv else 'blanket'
def cloth(Z, up=2, half=.0026):
    nu, nv, NT, NP = (int(Z[q]) for q in ('nu', 'nv', 'NT', 'NP')); s = float(Z['s']); names = ['base'] + [q for q in ('breath', 'lean_1', 'lean_2', 'lean_3', 'sip_1', 'sip_2', 'sip_3') if q in Z.files]; mu, mv = (nu - 1) * up + 1, (nv - 1) * up + 1; out = {}; a, b = np.meshgrid(np.arange(mv) / up, np.arange(mu) / up, indexing='ij')
    def layer(X):
        Q = X[:nu * nv].reshape(nv, nu, 3); P = np.stack([nd.map_coordinates(nd.gaussian_filter(Q[..., c], .75, mode='nearest'), [a, b], order=3, mode='nearest') for c in range(3)], -1); du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0); n = np.cross(dv, du); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12; return P, n
    g = np.arange(mu * mv).reshape(mv, mu); F0 = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); m = mu * mv; rim = np.concatenate([g[0, :], g[1:, -1], g[-1, -2::-1], g[-2:0:-1, 0]]); r2 = np.roll(rim, -1); nr = len(rim); R = np.arange(nr) + 2 * m; Rn = np.roll(R, -1)
    F = np.concatenate([F0, F0[:, ::-1] + m, np.stack([rim, r2, Rn, R], 1)[:, ::-1], np.stack([R, Rn, r2 + m, rim + m], 1)[:, ::-1]])
    # the seen side is the one whose normal looks away from the body
    P0, n0 = layer(Z['base']); sgn = np.sign((n0[mv // 2:, mu // 3:2 * mu // 3] @ np.array([0, 1., 0])).mean()); edge = np.clip(np.minimum(np.minimum(np.indices((mv, mu))[0], mv - 1 - np.indices((mv, mu))[0]), np.minimum(np.indices((mv, mu))[1], mu - 1 - np.indices((mv, mu))[1])) / 2., 0, 1)
    if sgn < 0: F[:2 * len(F0)] = F[:2 * len(F0), ::-1].copy()          # both faces and the rim wound the same way, outward: otherwise the smooth shading goes black along the edge
    for nm in names:
        P, n = layer(Z[nm]); n = n * sgn; h = (half * (.62 + .38 * edge))[..., None]; O, I = P + n * h, P - n * h; c = P.reshape(-1, 3)[rim]; cen = nd.uniform_filter(P, (3, 3, 0)).reshape(-1, 3)[rim]; o = c - cen; o /= np.linalg.norm(o, axis=1, keepdims=True) + 1e-9; out[nm] = np.concatenate([O.reshape(-1, 3), I.reshape(-1, 3), c + o * half * .75]).astype(np.float32)
    F = F if sgn > 0 else F
    uv = np.stack([b * s * 1000, a * s * 1000], -1).reshape(-1, 2); uv = np.concatenate([uv, uv, uv[rim]]); return names, out, F, uv, (mu, mv), sgn
def fringe(Z, names, V, dims, up=2, seed=4):
    """two-strand twisted tassels along the lower edge, their ends open"""
    nu, nv, NT, NP = (int(Z[q]) for q in ('nu', 'nv', 'NT', 'NP')); mu, mv = dims; rng = np.random.default_rng(seed); K, RA = 15, 6; th = np.arange(RA) / RA * 2 * np.pi; out = {}; ph0 = rng.random(NT) * 6.28; rad = rng.uniform(.0014, .0018, NT); root = Z['root'] - (nv - 1) * nu; m = mu * mv; tw = rng.uniform(3.2, 4.2, NT)
    for nm in names:
        X = Z[nm][nu * nv:].reshape(NT, NP, 3); hem = (V[nm][:m].reshape(mv, mu, 3)[-1] + V[nm][m:2 * m].reshape(mv, mu, 3)[-1]) / 2; up_ = (V[nm][:m].reshape(mv, mu, 3)[-5] + V[nm][m:2 * m].reshape(mv, mu, 3)[-5]) / 2; q0 = hem[root * up]; q_ = up_[root * up]; C = np.concatenate([(q_ * .5 + q0 * .5)[:, None], q0[:, None], X], 1); t = np.linspace(0, C.shape[1] - 1, K); i = np.clip(t.astype(int), 0, C.shape[1] - 2); f = (t - i)[None, :, None]; p0, p1, p2, p3 = C[:, np.maximum(i - 1, 0)], C[:, i], C[:, i + 1], C[:, np.minimum(i + 2, C.shape[1] - 1)]
        P = .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3); T = np.gradient(P, axis=1); T /= np.linalg.norm(T, axis=-1, keepdims=True) + 1e-9; a = np.cross(T, np.array([.3, .2, 1.])); a /= np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9; b = np.cross(T, a); u = np.linspace(0, 1, K); vs = []
        for st in (0, 1):
            an = ph0[:, None] + st * np.pi + 2 * np.pi * tw[:, None] * u[None]; cen = P + (a * np.cos(an)[..., None] + b * np.sin(an)[..., None]) * (rad[:, None, None] * .72); r = rad[:, None] * (.92 - .25 * u ** 4)[None]; vs.append(cen[:, :, None] + (a[:, :, None] * np.cos(th)[None, None, :, None] + b[:, :, None] * np.sin(th)[None, None, :, None]) * r[:, :, None, None])
        out[nm] = np.stack(vs, 1).reshape(-1, 3).astype(np.float32)
    n = NT * 2; g = np.arange(n * K * RA).reshape(n, K, RA); j = np.roll(g, -1, 2); F = np.stack([g[:, :-1], j[:, :-1], j[:, 1:], g[:, 1:]], -1).reshape(-1, 4); yuv = np.stack([np.broadcast_to((np.linspace(0, 80, K)[None, :, None] + np.arange(n)[:, None, None] * 7.3), (n, K, RA)), np.broadcast_to((th / 6.283 * 1)[None, None], (n, K, RA))], -1).reshape(-1, 2); return out, F, yuv, np.repeat(rng.random(NT), 2 * K * RA), g
def nap(V, F, uv, m, n, seed=9, rows=None):
    """short hairs of the nap, seated on the faces of the seen side and the rim"""
    rng = np.random.default_rng(seed); a = V[F]; ar = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 3] - a[:, 0]), axis=1); w = ar.copy(); nf = (len(F) - 2 * (len(uv) - 2 * m)) // 2; w[nf:2 * nf] *= .15; w[2 * nf:] *= 2.0; w /= w.sum(); f = rng.choice(len(F), n, p=w); u, v = rng.random((2, n)); wt = np.stack([(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v], 1); idx = F[f]
    # the seat group reads its corners as (0 0), (1 0), (0 1), (1 1)
    idx, wt = idx[:, [0, 1, 3, 2]], wt[:, [0, 1, 3, 2]]; P = 6; L = rng.gamma(4, 3.9 / 4, n).clip(.9, 12.0); lay = rng.random(n) < .50; az = rng.random(n) * 6.283; el = np.where(lay, rng.normal(.28, .15, n), rng.normal(.95, .3, n)).clip(.04, 1.45); d = np.stack([np.cos(az) * np.cos(el), np.sin(az) * np.cos(el), np.sin(el)], 1); ax = rng.normal(size=(n, 3)); ax /= np.linalg.norm(ax, axis=1, keepdims=True); turn = rng.normal(0, 1.7, n); O = np.zeros((n, P, 3)); cur = d.copy()
    for i in range(1, P): O[:, i] = O[:, i - 1] + cur * (L / (P - 1))[:, None]; an = turn / (P - 1); cur = cur * np.cos(an)[:, None] + np.cross(ax, cur) * np.sin(an)[:, None] + ax * (ax * cur).sum(1)[:, None] * (1 - np.cos(an))[:, None]
    O[..., 2] = np.maximum(O[..., 2], -.1); uvh = (uv[idx] * wt[..., None]).sum(1); return dict(sizes=np.full(n, P), off=(O.reshape(-1, 3) * .001).astype(np.float32), rad=(np.repeat(rng.lognormal(0, .25, n) * .000058, P) * np.tile([1, 1, .95, .85, .65, .35], n)).astype(np.float32), i=np.repeat(idx, P, 0), w=np.repeat(wt, P, 0).astype(np.float32), uvm=np.repeat(uvh, P, 0).astype(np.float32))
def weave(path, seed=5, th=16, px=1024):
    """heavily fulled 2/2 twill, 3.2 mm threads: height and tone, tiling"""
    rng = np.random.default_rng(seed); y, x = np.mgrid[0:px, 0:px] / px * th; i, j = x.astype(int), y.astype(int); fx, fy = x - i - .5, y - j - .5; over = ((i - j) % 4) < 2; jw = nd.zoom(rng.normal(0, 1, (th, th)), px / th, order=1, mode='grid-wrap', grid_mode=True); wa = np.sqrt(np.clip(1 - (fx * 1.75) ** 2, 0, 1)); we = np.sqrt(np.clip(1 - (fy * 1.75) ** 2, 0, 1)); d = np.where(over, (i - j) % 4, (i - j) % 4 - 2) + np.where(over, .5 + 0 * fy, .5 + 0 * fx); H = np.where(over, wa * (.72 + .28 * np.cos(fy * np.pi * .9)), we * (.72 + .28 * np.cos(fx * np.pi * .9))); H = nd.gaussian_filter(H, 5.5, mode='wrap'); f = np.zeros((px, px))
    for sg, am in (((1.2, 9), .30), ((9, 1.2), .30), ((3, 3), .35), ((1.0, 1.0), .15)): q = nd.gaussian_filter(rng.normal(size=(px, px)), sg, mode='wrap'); f += am * q / q.std()
    H = H / H.max() + .10 * f + .04 * jw; H = (H - np.percentile(H, .5)) / (np.percentile(H, 99.5) - np.percentile(H, .5)); T = .68 + .32 * np.clip(H, 0, 1) + .035 * f; Image.fromarray((np.clip(H, 0, 1) * 65535).astype(np.uint16)).save(path + '_h.png'); Image.fromarray((np.clip(T, 0, 1) * 255).astype(np.uint8)).save(path + '_t.png')
def border(path):
    """the woven band near the edge, one pixel a thread, 30 across x 64 up: 0 ground, 1 old rose, 2 ochre, 3 grey-blue"""
    n, m = 30, 64; A = np.zeros((m, n), int)
    for r in (4, 5, 6, 42, 43, 44): A[r] = 3
    for r in (9, 10, 11, 37, 38, 39): A[r] = 2
    A[60] = 1; A[58] = 3
    for r in range(14, 35):
        for c in range(n):
            u, v = abs((c % 30) - 14.5) - .5, abs(r - 24); d = max(0, int(u) // 2 * 2) + v
            if 8 <= d + 0 <= 10 and u <= 10: A[r, c] = 1
            elif d <= 5: A[r, c] = 1 if d >= 3 else 2
            x = min(c % 30, 30 - c % 30); e = x + abs(v - 0)
            if u > 10.5 and v <= 1: A[r, c] = 3
            if u >= 12 and v <= 3: A[r, c] = 3
    im = Image.fromarray((A * 60).astype(np.uint8)); im.save(path); pal = np.array([(188, 174, 150), (150, 98, 92), (166, 128, 70), (104, 118, 132)], np.uint8); Image.fromarray(pal[A][::-1]).resize((n * 12, m * 12), 0).save(G + '/tmp/border.png'); return A
if __name__ == '__main__':
    weave(G + '/textures/weave'); border(G + '/textures/border.png'); Z = np.load(f'{G}/data/{SRC}.npz'); names, V, F, uv, dims, sg = cloth(Z); fr, FF, yuv, rnd, _ = fringe(Z, names, V, dims); N = nap(V['base'], F, uv, dims[0] * dims[1], int(sys.argv[sys.argv.index('--nap') + 1]) if '--nap' in sys.argv else 260000)
    d = dict(names=names, F=F, uvm=uv, FF=FF, fyuv=yuv, frnd=rnd, dims=dims, **{'V_' + n: V[n] for n in names}, **{'R_' + n: fr[n] for n in names}, **{'n_' + q: v for q, v in N.items()}); np.savez(G + f'/data/blanket_mesh{os.environ.get("GUEST_TAG", "")}.npz', **d); print('blanket', len(V['base']), 'points', len(F), 'faces; fringe', len(fr['base']), '; seen side', sg)
    from view import view, sheet; b = np.load(G + '/data/prop_bench.npz'); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); T2 = np.concatenate([FF[:, [0, 1, 2]], FF[:, [0, 2, 3]]]); A = np.array(Image.open(G + '/textures/border.png')) // 60; pal = np.array([(.45, .39, .30), (.30, .13, .11), (.36, .22, .08), (.14, .18, .23)]); vy = (uv[:, 1].max() - uv[:, 1]) / 3.2; ci = np.where(vy < 64, A[np.clip(vy, 0, 63).astype(int), (uv[:, 0] / 3.2).astype(int) % 30], 0); C = pal[ci[T[:, 0]]]; shots = []
    for nm in names: ms = [(b['V'], b['T'], (.36, .25, .15)), (V[nm], T, C), (fr[nm], T2, (.45, .39, .30))]; shots += [view(ms, (0, 3.4, 1.35), (0, 0, .75), 35, (960, 540))]
    shots.append(view(ms[:1] + [(V['base'], T, C), (fr['base'], T2, (.45, .39, .30))], (1.0, 1.9, .9), (.38, .3, .45), 50, (960, 540))); sheet(shots, G + '/tmp/blanket_mesh.jpg', 3)
