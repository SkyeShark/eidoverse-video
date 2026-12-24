"""System Python: a grown tree -> its octahedral impostor. N x N orthographic views; the middle of the sheet looks from above, its rim from LOW degrees below the horizon (cliff trees are seen from the lake).
textures/imp_<name>_a.png  RGB colour x how much light reaches it, A coverage          textures/imp_<name>_n.png (half size)  R G the lit slope (right and up in its own view), B depth, A light that comes through from behind
data/imp_<name>.json  what the shader needs.
The light: for every sample, 128 directions round the sphere, its own slope and the boughs in the way (depth maps) -> one lobe t with answer(L) ~ max(t.L, 0). Colour x |t| and the slope t/|t| go on the sheet: a plain Diffuse then answers every lamp and the sky as the tree does.
capture.py kind i [px] [N]      capture.py check kind i"""
import sys, os, json, math, time, numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from scipy.ndimage import gaussian_filter
from rast import *
from tree import Tree, DATA, TEX, ROOT, nrm
CLIFF = (5 / 17, 34.0, -40.0); SHORE = (5 / 15, 40.0, -14.0)                          # the knee: rings from straight above to the knee's slope, then evenly to the lowest; trees on cliffs, trees at the water
SKY = .75                                                                                # how much of the lobe is the near material's own openness (its answer to sky light) beside the solved one (its answer to a lamp)
def decode(e, low):
    """a place on the square (-1..1) -> the direction it is seen from"""
    k, ek, lo = low; e = np.asarray(e, float); X, Y = e[..., 0] + e[..., 1], e[..., 0] - e[..., 1]; r = np.abs(e).max(-1); el = np.radians(np.where(r < k, 90 - (90 - ek) * r / k, ek - (ek - lo) * (r - k) / (1 - k))); z, h = np.sin(el), np.cos(el); n = np.maximum(np.hypot(X, Y), 1e-9); return np.stack([X / n * h, Y / n * h, z], -1)
def encode(d, low):
    k, ek, lo = low; d = np.asarray(d, float); el = np.degrees(np.arcsin(np.clip(d[..., 2], -1, 1))); r = np.clip((90 - el) / (90 - ek), 0, 1) * k + np.clip((ek - el) / (ek - lo), 0, 1) * (1 - k); s = np.maximum(np.abs(d[..., 0]) + np.abs(d[..., 1]), 1e-9); X, Y = d[..., 0] / s * 2 * r, d[..., 1] / s * 2 * r; return np.stack([(X + Y) / 2, (X - Y) / 2], -1)
def views(N, low): k = np.arange(N) / (N - 1) * 2 - 1; X, Y = np.meshgrid(k, k); return decode(np.stack([X, Y], -1), low)          # [row = y, column = x]
SMALL = dict(shrub=dict(px=112, N=12, floor=-.10), grass=dict(px=96, N=12, floor=-.06), willow=dict(px=208, N=16, low=SHORE, floor=-.35, soft=1.0), pine=dict(soft=1.0), broad=dict(soft=1.5))
def capture(name, i=0, px=184, N=18, low=CLIFF, ss=4, floor=-.55, jobs=8, soft=0.0, pad=.95):
    t0 = time.time(); t = Tree(name, i); keep = t.V[t.F][..., 2].max(1) > floor; t.F, t.M = t.F[keep], t.M[keep]; t.fb = int(keep[:t.fb].sum()); t.TU, t.TV, t.FN = t.TU[keep], t.TV[keep], t.FN[keep]; u = t.V[np.unique(t.F)]; z0, z1 = max(u[:, 2].min(), floor), u[:, 2].max(); w = u[u[:, 2] > floor]; t.mid = np.array([(w[:, 0].min() + w[:, 0].max()) / 2, (w[:, 1].min() + w[:, 1].max()) / 2, (z0 + z1) / 2], np.float32); t.soup = Soup(t.V, t.F, t.UV, t.M, t.page.alpha(3), mid=t.mid); sp = t.soup.light(128, 512); D = views(N, low); Q = u - t.mid; Q = Q[u[:, 2] > floor]; E = 0.0
    for d in D.reshape(-1, 3): r, w, d = frame(d); E = max(E, np.abs(Q @ r).max(), np.abs(Q @ w).max())
    E = float(E / pad); h = px // 2; S = px * ss; A = np.zeros((N * px, N * px, 4), np.uint8); B = np.zeros((N * h, N * h, 4), np.uint8); q8 = lambda v: np.clip(v * 255 + .5, 0, 255).astype(np.uint8); mip = int(np.clip(round(math.log2(max(1.0, 2 * E / S * t.page.size / (2 * 1.43)))), 0, 4)); al = {k: t.page.alpha(k) for k in (mip, 3)}; print('%s %d ready %.0fs, half width %.2f, page level %d' % (name, i, time.time() - t0, E, mip), flush=True); bias = .05 * min(1.0, E / 4)
    maps, Dm, Rm, Um, E3 = sp.maps, sp.D, sp.R, sp.U, sp.E3; from looks import floor as deep; dark = deep(name)
    def one(ji):
        j, i_ = ji; (y, x), P, Nn, C, ao, T, (r, u, d), zb, leaf = t.seen(D[j, i_], S, S, (-E, E, -E, E), mip); ok = (P[:, 2] + t.mid[2]) > floor; y, x, P, Nn, C, T, ao = y[ok], x[ok], P[ok], Nn[ok], C[ok], T[ok], ao[ok]; o = np.empty((len(P), 4), np.float32); answer(P.astype(np.float32), Nn.astype(np.float32), T.astype(np.float32), Dm, Rm, Um, maps, E3, bias, 2, o); o[:, :3] = o[:, :3] * (1 - SKY) + Nn * ((dark + (1 - dark) * ao) * SKY)[:, None]
        k = (y // ss) * px + x // ss; n = np.bincount(k, minlength=px * px).astype(np.float32); sm = lambda q: np.bincount(k, q, px * px); M = np.stack([sm(C[:, c] * o[:, a]) for c in range(3) for a in range(3)], 1).reshape(-1, 3, 3) / np.maximum(n, 1)[:, None, None]; L = np.einsum('ncv,c->nv', M, [.2126, .7152, .0722]); dr = nrm(L); col = np.clip(np.einsum('ncv,nv->nc', M, dr), 0, 1); lum = (C @ [.2126, .7152, .0722]); th = sm(lum * o[:, 3]) / np.maximum(sm(lum), 1e-5); cov = np.clip(n / ss / ss, 0, 1).reshape(px, px)
        col = fill(col.reshape(px, px, 3).astype(np.float32), cov); tile = A[j * px:(j + 1) * px, i_ * px:(i_ + 1) * px]; tile[..., :3] = q8(srgb(col)); tile[..., 3] = q8(cov)
        k2 = (y // (2 * ss)) * h + x // (2 * ss); n2 = np.bincount(k2, minlength=h * h).astype(np.float32); s2 = lambda q: np.bincount(k2, q, h * h) / np.maximum(n2, 1); W = o[:, :3] * lum[:, None] + 1e-4 * Nn; v = nrm(np.stack([s2(W[:, a]) for a in range(3)], 1)); G = np.stack([v @ r, v @ u, s2(P @ d / E), sm2(lum * o[:, 3], k2, h) / np.maximum(sm2(lum, k2, h), 1e-5)], 1).reshape(h, h, 4).astype(np.float32); G = fill(G, np.clip(n2 / (4 * ss * ss), 0, 1).reshape(h, h)); tb = B[j * h:(j + 1) * h, i_ * h:(i_ + 1) * h]; tb[..., :2] = q8(G[..., :2] * .5 + .5); tb[..., 2] = q8((gaussian_filter(G[..., 2], soft) if soft else G[..., 2]) * .5 + .5); tb[..., 3] = q8(G[..., 3])
        a = np.nonzero(cov.max(0) > .02)[0]; b = np.nonzero(cov.max(1) > .02)[0]; return (max(abs(a[0] / px * 2 - 1), abs((a[-1] + 1) / px * 2 - 1)), b[0] / px * 2 - 1, (b[-1] + 1) / px * 2 - 1) if abs(D[j, i_, 2]) < .2 else None
    sm2 = lambda q, k, h: np.bincount(k, q, h * h)
    with ThreadPoolExecutor(jobs) as ex: ext = [q for q in ex.map(one, [(j, i_) for j in range(N) for i_ in range(N)]) if q]
    n = '%s_%d' % (name, i); Image.fromarray(A[::-1]).save(os.path.join(TEX, 'imp_%s_a.png' % n), compress_level=4); Image.fromarray(B[::-1]).save(os.path.join(TEX, 'imp_%s_n.png' % n), compress_level=4); W = np.hypot(Q[:, 0], Q[:, 1]).max() / E
    lm = linear(A[..., :3][A[..., 3] > 200] / 255.0) @ [.2126, .7152, .0722]; J = dict(name=n, kind=name, pale=float(np.percentile(lm, 85)), i=i, N=N, low=low, px=px, E=E, mid=[float(q) for q in t.mid], top=float(z1), foot=float(z0), wide=float(max(q[0] for q in ext)), lo=float(min(q[1] for q in ext)), hi=float(max(q[2] for q in ext)), round=float(W), tris=int(t.d['b_F'].shape[0] + t.d['l_F'].shape[0]), trans=t.trans); json.dump(J, open(os.path.join(DATA, 'imp_%s.json' % n), 'w')); print('IMPOSTOR %s  E %.2f  mid %.2f  wide %.2f  lo %.2f hi %.2f  sheet %d + %d  cover %.2f  %.0fs' % (n, E, t.mid[2], J['wide'], J['lo'], J['hi'], N * px, N * h, (A[..., 3] > 0).mean(), time.time() - t0), flush=True)
# ---- the shader's own arithmetic, to look at it without the graphics card
def tex2(A, x, y): h, w = A.shape[:2]; x = x * w - .5; y = y * h - .5; i, j = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]; g = lambda a, b: A[np.clip(b, 0, h - 1), np.clip(a, 0, w - 1)]; return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy
def pick(d, N, low, sharp=1.6):
    e = encode(np.asarray(d), low); g = np.clip(e * .5 + .5, 0, 1) * (N - 1); c = np.minimum(np.floor(g), N - 2).astype(int); fx, fy = g - c; r = 1 if fx > fy else 0; w = np.array([1 - max(fx, fy), abs(fx - fy), min(fx, fy)]) ** sharp; return [(c[0], c[1]), (c[0] + r, c[1] + 1 - r), (c[0] + 1, c[1] + 1)], w / w.sum()
def impostor(J, A, B, v, S, sharp=4.0, how='step', n=2):
    """from the direction v, far off, +-E: coverage, colour x light, slope, through.   how: 'step' n times the depth found, 'march' n steps from the front to the back"""
    N = J['N']; r, u, v = frame(v); c = (np.arange(S) + .5) / S * 2 - 1; X, Y = np.meshgrid(c, c); P = X[..., None] * r + Y[..., None] * u; gs, w = pick(v, N, J['low'], sharp); ta = tc = tn = tt = 0
    for g, wk in zip(gs, w):
        R, U, d = frame(decode(np.array(g) / (N - 1) * 2 - 1, J['low'])); a = v @ d; Q = P - v * ((P @ d) / a)[..., None]; uv = np.stack([Q @ R, Q @ U], -1); sl = np.array([v @ R, v @ U]) / a; at_ = lambda q: ((g[0] + .5 + .5 * q[..., 0]) / N, (g[1] + .5 + .5 * q[..., 1]) / N); dep = lambda q: tex2(B, *at_(np.clip(q, -.99, .99)))[..., 2] / 127.5 - 1; h = dep(uv) if n else 0 * X
        if how == 'step':
            for _ in range(n - 1): h = dep(uv + sl * h[..., None])
        else:
            H = np.linspace(.92, -.92, n); found = np.zeros(X.shape, bool); best = 0 * X; near = np.full(X.shape, 9.0); st_ = (H[0] - H[1]) * .75
            for hk_ in H: dk = dep(uv + sl * hk_); cv = tex2(A, *at_(np.clip(uv + sl * hk_, -.99, .99)))[..., 3] > 90; ok = cv & (np.abs(dk - hk_) < st_) & ~found; best = np.where(ok, dk, best); found |= ok; g_ = np.abs(dk - hk_); m_ = ~found & (g_ < near); near = np.where(m_, g_, near); best = np.where(m_, dk, best)
            h = dep(uv + sl * best[..., None]) if False else best
        q = uv + sl * h[..., None]; ins = np.abs(q).max(-1) < .995; a4 = tex2(A, *at_(q)) / 255; b4 = tex2(B, *at_(q)) / 255; f = a4[..., 3] * ins * wk; nr, nu = b4[..., 0] * 2 - 1, b4[..., 1] * 2 - 1; nd = np.sqrt(np.maximum(1 - nr ** 2 - nu ** 2, 0)); ta = ta + f; tc = tc + linear(a4[..., :3]) * f[..., None]; tn = tn + (nr[..., None] * R + nu[..., None] * U + nd[..., None] * d) * f[..., None]; tt = tt + b4[..., 3] * f
    i = 1 / np.maximum(ta, 1e-4); return ta, tc * i[..., None], nrm(tn), tt * i
def check(name, i, S=420):
    """tree | impostor from directions between the captured ones, by day and at blue hour"""
    from tree import picture, LIGHT
    n = '%s_%d' % (name, i); J = json.load(open(os.path.join(DATA, 'imp_%s.json' % n))); A, B = [np.array(Image.open(os.path.join(TEX, 'imp_%s_%s.png' % (n, k))))[::-1].astype(np.float32) for k in 'an']; t = Tree(name, i); t.mid = np.array(J['mid'], np.float32); t.soup = Soup(t.V, t.F, t.UV, t.M, t.page.alpha(3), mid=t.mid); E = J['E']; rows = []
    for az, el in ((95, 2), (23, -14), (-41, -32), (140, 30)):
        row = []
        for lk in ('day', 'blue'):
            q = LIGHT[lk]; row.append(picture(t, az, el, S, lk, 3, (-E, E, -E, E), 64)); a_, e_ = math.radians(az), math.radians(el); v = np.array([math.sin(a_) * math.cos(e_), -math.cos(a_) * math.cos(e_), math.sin(e_)]); a, C, Nn, T = impostor(J, A, B, v, S); L = nrm(np.array(q['L'], float)); nl = Nn @ L; I = C * np.maximum(nl, 0)[..., None] * q['key'] + C * [1.15, 1.35, .55] * (np.maximum(-nl, 0) * T)[..., None] * q['key'] + C * (np.array(q['sky']) * (.5 + .5 * Nn[..., 2:]) + np.array(q['low']) * (.5 - .5 * Nn[..., 2:])); im = (I * a[..., None] + np.array(q['bg']) * (1 - a[..., None])) * q['ex'] * 1.7; row.append((srgb(im / (1 + im * .35))[::-1] * 255).astype(np.uint8))
        rows.append(np.hstack(row))
    Image.fromarray(np.vstack(rows)).save(os.path.join(ROOT, 'out', 'check_%s.jpg' % n), quality=92)
def trial(name, i, S=300):
    """which lookup comes nearest to the tree itself"""
    n = '%s_%d' % (name, i); J = json.load(open(os.path.join(DATA, 'imp_%s.json' % n))); A, B = [np.array(Image.open(os.path.join(TEX, 'imp_%s_%s.png' % (n, k))))[::-1].astype(np.float32) for k in 'an']; t = Tree(name, i); t.mid = np.array(J['mid'], np.float32); t.soup = Soup(t.V, t.F, t.UV, t.M, t.page.alpha(3), mid=t.mid); E = J['E']; R = np.random.RandomState(4); D = []
    for _ in range(10): a, e = R.rand() * 6.28, math.radians(R.uniform(-34, 12)); D.append(np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)]))
    T = []
    for v in D: (j, i_), *_r = t.seen(v, S * 3, S * 3, (-E, E, -E, E), 2); T.append(np.bincount((j // 3) * S + i_ // 3, minlength=S * S).reshape(S, S) / 9.0)
    for sharp in (1.6, 4.0, 9.0):
        for how, n_ in (('step', 0), ('step', 1), ('step', 2), ('step', 4), ('march', 8), ('march', 16), ('march', 28)):
            e1 = [np.abs(impostor(J, A, B, v, S, sharp, how, n_)[0] - q) for v, q in zip(D, T)]; g = lambda q: gaussian_filter(q, 1.2); print('sharp %.1f %-5s %2d   mean error %.4f of cover %.4f   softened %.4f' % (sharp, how, n_, np.mean(e1), np.mean(T), np.mean([np.abs(g(impostor(J, A, B, v, S, sharp, how, n_)[0]) - g(q)) for v, q in zip(D, T)])), flush=True)
def softness(name, i, S=300, sigmas=(0, 1, 2, 3.5, 6)):
    """how smooth the depth sheet should be: cover error against the tree itself, and a picture from -30 degrees"""
    n = '%s_%d' % (name, i); J = json.load(open(os.path.join(DATA, 'imp_%s.json' % n))); A, B = [np.array(Image.open(os.path.join(TEX, 'imp_%s_%s.png' % (n, k))))[::-1].astype(np.float32) for k in 'an']; t = Tree(name, i); t.mid = np.array(J['mid'], np.float32); t.soup = Soup(t.V, t.F, t.UV, t.M, t.page.alpha(3), mid=t.mid); E = J['E']; R = np.random.RandomState(4); D = [np.array([math.cos(.7) * math.cos(-.52), math.sin(.7) * math.cos(-.52), math.sin(-.52)])]
    for _ in range(11): a, e = R.rand() * 6.28, math.radians(R.uniform(-34, 12)); D.append(np.array([math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)]))
    T = []
    for v in D: (j, i_), *_r = t.seen(v, S * 3, S * 3, (-E, E, -E, E), 2); T.append(np.bincount((j // 3) * S + i_ // 3, minlength=S * S).reshape(S, S) / 9.0)
    h = J['px'] // 2; Z = B[..., 2].reshape(J['N'], h, J['N'], h); pics = [T[0]]
    for q in sigmas:
        if q: B[..., 2] = gaussian_filter(Z, (0, q, 0, q)).reshape(B.shape[:2])
        r = [impostor(J, A, B, v, S)[0] for v in D]; pics.append(r[0]); g = lambda x: gaussian_filter(x, 1.2); f = lambda x: np.abs(x - g(x)).mean(); print('SOFT %s %.1f  cover error %.4f  softened %.4f  fine grain %.4f (the tree itself %.4f)' % (n, q, np.mean([np.abs(a - b).mean() for a, b in zip(r, T)]), np.mean([np.abs(g(a) - g(b)).mean() for a, b in zip(r, T)]), np.mean([f(a) for a in r]), np.mean([f(b) for b in T])), flush=True)
    Image.fromarray(np.clip(255 - np.hstack(pics)[::-1] * 235, 0, 255).astype(np.uint8)).save(os.path.join(ROOT, 'out', 'soft_%s.jpg' % n), quality=92)
if __name__ == '__main__':
    A_ = sys.argv[1:]; set_num_threads(int(os.environ.get('CARD_THREADS', 10)))
    if A_[0] in ('check', 'trial', 'softness'): globals()[A_[0]](A_[1], int(A_[2]))
    elif A_[0] in SMALL: capture(A_[0], int(A_[1]), **SMALL[A_[0]])
    else: k = dict(px=int(A_[2])) if len(A_) > 2 else {}; len(A_) > 3 and k.update(N=int(A_[3])); capture(A_[0], int(A_[1]), **k)
