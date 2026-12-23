"""System Python: a tree -> its octahedral impostor. N x N orthographic views over the upper half of the sphere, the rings drawn toward the horizon (the film sees the woods from 0 to 9 degrees above, the moon from 33).
textures/imp_<name>_a.png  R coverage, G whiteness (snow over the dark of the tree), BA the normal's right and up in its own view
textures/imp_<name>_b.png  (half size) the light each point can see from any side of the sky: c0 + c.L
textures/imp_<name>_d.png  (half size) depth from the middle plane, toward the viewer
data/imp_<name>.json  what the shader needs.      capture.py name ... [--jobs 4]"""
import sys, os, json, time, math, numpy as np
from rast import *
from PIL import Image
from scipy.ndimage import gaussian_filter
N, WARP, PAD = 12, 0.35, 0.90                                                            # views a side; how the rings lean to the horizon; the part of a tile the tree may fill
def decode(e):
    """a place on the square -> the direction it was seen from"""
    e = np.asarray(e, float); r = np.abs(e).max(-1); u = 1 - r; q = u * (WARP + (1 - WARP) * u); k = np.where(r > 1e-9, (1 - q) / np.maximum(r, 1e-9), 1.0); x, y = e[..., 0] * k, e[..., 1] * k; d = np.stack([(x + y) / 2, (x - y) / 2, q], -1); return d / np.linalg.norm(d, axis=-1, keepdims=True)
def encode(d):
    d = np.asarray(d, float); z = np.maximum(d[..., 2], 0.0); s = np.abs(d[..., 0]) + np.abs(d[..., 1]) + z; px, py, q = d[..., 0] / s, d[..., 1] / s, z / s; u = (-WARP + np.sqrt(WARP ** 2 + 4 * (1 - WARP) * q)) / (2 * (1 - WARP)); k = (1 - u) / np.maximum(1 - q, 1e-9); return np.stack([(px + py) * k, (px - py) * k], -1)
def views(): k = np.arange(N) / (N - 1) * 2 - 1; X, Y = np.meshgrid(k, k); return decode(np.stack([X, Y], -1))          # [row = y, column = x]
def fill(C, A):
    """colour past the edge: holes take the mean of what lies about them, from near to far"""
    P = [(C * A[..., None], A)]
    while P[-1][1].shape[0] > 1: c, a = P[-1]; h = a.shape[0] // 2; P.append((c.reshape(h, 2, h, 2, -1).sum((1, 3)), a.reshape(h, 2, h, 2).sum((1, 3))))
    c, a = P[-1]; g = c / np.maximum(a, 1e-6)[..., None]
    for c, a in P[-2::-1]: g = np.repeat(np.repeat(g, 2, 0), 2, 1); k = np.clip(a / 0.05, 0, 1)[..., None]; g = g * (1 - k) + k * c / np.maximum(a, 1e-6)[..., None]
    return g
def capture(name, px=256, ss=4, soft=2.5, threads=2):
    t0 = time.time(); set_num_threads(threads); t = load(name); t.light(72, 512, 0.07 if (t.M == 1).any() else 0.04); rime(t); D = views(); used = np.unique(t.F); Q = t.V[used] - t.mid; E = 0.0
    for d in D.reshape(-1, 3):
        r, u, d = frame(d)
        if d[2] < 0.75: E = max(E, np.abs(Q @ r).max(), np.abs(Q @ u).max())
    E = float(E * 1.01 / PAD); h = px // 2; A = np.zeros((N * px, N * px, 4), np.uint8); B = np.zeros((N * h, N * h, 4), np.uint8); Z = np.zeros((N * h, N * h), np.uint8); S = px * ss; q8 = lambda v: np.clip(v * 255 + 0.5, 0, 255).astype(np.uint8)
    FN = face_normals(t.V, t.F); top = float(t.hi[2]); mid = np.asarray(t.mid, np.float32); st = ss; G_ = S // st; f = G_ // h; print('%s ready %.0fs' % (name, time.time() - t0), flush=True)
    def one_view(ji):
        j, i = ji; zb, ib, ub, vb, (r, u, d) = t.look(D[j, i], S, E); a = np.zeros((px, px), np.float32); c = np.zeros((px, px, 3), np.float32); Pp, Np, Pt = np.empty((G_ * G_, 3), np.float32), np.empty((G_ * G_, 3), np.float32), np.empty((G_ * G_, 2), np.int32); n = resolve(t.V, t.F, t.N, t.M, t.W, FN, mid, top, r.astype(np.float32), u.astype(np.float32), d.astype(np.float32), zb, ib, ub, vb, ss, a, c, st, Pp, Np, Pt)
        c = fill(c / np.maximum(a, 1e-6)[..., None], a); T = A[j * px:(j + 1) * px, i * px:(i + 1) * px]; T[..., 0] = q8(a); T[..., 1] = q8(c[..., 0]); T[..., 2:] = q8(c[..., 1:] * 0.5 + 0.5)
        p = Pp[:n]; sh = t.see1(p + Np[:n] * 0.05); ix = (Pt[:n, 0] // f) * h + Pt[:n, 1] // f; a2 = np.bincount(ix, minlength=h * h).astype(np.float32).reshape(h, h); X = np.column_stack([sh, p @ d / E]); g = np.stack([np.bincount(ix, X[:, q], h * h) for q in range(5)], 1).reshape(h, h, 5).astype(np.float32)
        g = fill(g / np.maximum(a2, 1)[..., None], a2 / f / f); T = B[j * h:(j + 1) * h, i * h:(i + 1) * h]; T[..., 0] = q8((g[..., 0] + 0.5) / 2); T[..., 1:] = q8((g[..., 1:4] + 1.5) / 3); Z[j * h:(j + 1) * h, i * h:(i + 1) * h] = q8(gaussian_filter(g[..., 4], soft) * 0.5 + 0.5)
        if D[j, i, 2] > 0.2: return None
        x = np.nonzero(a.max(0) > 0.02)[0]; y = np.nonzero(a.max(1) > 0.02)[0]; return max(abs(x[0] / px * 2 - 1), abs((x[-1] + 1.0) / px * 2 - 1)), y[0] / px * 2 - 1, (y[-1] + 1.0) / px * 2 - 1
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(threads) as ex: ext = [q for q in ex.map(one_view, [(j, i) for j in range(N) for i in range(N)]) if q]
    wide, lo, hi = max(q[0] for q in ext), min(q[1] for q in ext), max(q[2] for q in ext)
    for s_, M in (('a', A), ('b', B), ('d', Z)): Image.fromarray(M[::-1]).save(os.path.join(TEX, 'imp_%s_%s.png' % (name, s_)), compress_level=3)
    json.dump(dict(name=name, N=N, warp=WARP, px=px, E=E, mid=float(t.mid[2]), top=float(t.V[t.F][..., 2].max()), wide=float(wide), lo=float(lo), hi=float(hi), needles=bool((t.M == 1).any())), open(os.path.join(DATA, 'imp_%s.json' % name), 'w')); print('%s E %.2f mid %.2f wide %.2f lo %.2f hi %.2f cover %.2f  %.0fs' % (name, E, t.mid[2], wide, lo, hi, (A[..., 0] > 0).mean(), time.time() - t0), flush=True)
HOW = {k: dict(px=128, ss=6, soft=2.0) for k in ('thorn_a', 'thorn_b', 'thorn_c')}; BARE = ('oak', 'oak_b', 'beech', 'ash', 'birch_a', 'birch_b', 'alder')
def one(n): capture(n, **HOW.get(n, dict(ss=6, soft=5.0) if n in BARE else dict(ss=4, soft=2.5)))
if __name__ == '__main__':
    A_ = sys.argv[1:]; jobs = int(A_[A_.index('--jobs') + 1]) if '--jobs' in A_ else 1; names = [a for i, a in enumerate(A_) if not a.startswith('--') and (i == 0 or A_[i - 1] != '--jobs')]
    if jobs == 1: [one(n) for n in names]
    else:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(jobs) as ex: list(ex.map(one, names))
    print('CAPTURE OK', len(names))
