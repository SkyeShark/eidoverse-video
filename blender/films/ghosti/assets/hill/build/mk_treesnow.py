"""System Python: snow lying on the trees. Firs: a snowfall on a voxel grid (each bough catches, what is under it gets less),
smoothed as snow slumps, then contoured. Bare trees: a cap grown up from the upper side of every limb. data/snow_<tree>.npz"""
import numpy as np, os, sys, time
from scipy.ndimage import gaussian_filter as gf, map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from skimage.measure import marching_cubes
import hk
T0 = time.time(); R = np.random.RandomState(3)
def sample(V, F, n):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; ar = np.linalg.norm(np.cross(b - a, c - a), axis=1); i = R.choice(len(F), n, p=ar / ar.sum()); u, v = R.rand(n), R.rand(n); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]
    return a[i] + (b[i] - a[i]) * u[:, None] + (c[i] - a[i]) * v[:, None], ar.sum() / 2
def parts(V, F, least):
    g = coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(V),) * 2); n, l = connected_components(g, False); cnt = np.bincount(l, minlength=n); ok = cnt[l] >= least; F = F[ok[F[:, 0]]]; m = np.full(len(V), -1); u = np.unique(F); m[u] = np.arange(len(u)); return V[u], m[F]
def fir(name, vx, depth, load=1.0, out=None):
    d = np.load(os.path.join(hk.DATA, 'tree_%s.npz' % name)); LV, LF, BV, BF = d['leaf_v'], d['leaf_f'], d['bark_v'], d['bark_f']; h = max(LV[:, 2].max(), BV[:, 2].max())
    P, A = sample(LV, LF, 900000); C = (LV[LF[:, 0]] + LV[LF[:, 2]]) / 2; B, _ = sample(BV, BF, 160000); lo = np.r_[LV.min(0) - 0.4]; hi = LV.max(0) + 0.6; n = np.ceil((hi - lo) / vx).astype(int)
    q = lambda X, w: np.bincount(np.ravel_multi_index(np.clip(((X - lo) / vx).astype(int), 0, n - 1).T, n), weights=np.full(len(X), w), minlength=int(np.prod(n))).reshape(n)
    occ = q(P, 1.0) + q(B, 2.2); sup = gf(occ.astype(np.float32), (0.075 / vx, 0.075 / vx, 0.032 / vx)); th = np.percentile(sup[sup > 1e-3], 52); S = np.clip(sup / th, 0, 2)
    noi = gf(R.normal(size=n).astype(np.float32), 0.20 / vx); noi /= noi.std(); nof = gf(R.normal(size=n).astype(np.float32), 0.075 / vx); nof /= nof.std()
    av = np.ones(n[:2], np.float32); W = np.zeros(n, np.float32); col = np.zeros(n[:2], np.float32)
    for z in range(n[2] - 2, 0, -1):
        s0, s1 = S[:, :, z], S[:, :, z + 1]; top = np.clip((s0 - s1) * 1.6, 0, 1) * (s0 > 0.62); dep = depth * load * av ** 0.8 * np.clip(0.85 + 0.42 * noi[:, :, z], 0, 1.6) * top / vx
        m = dep > 0.3
        if m.any():
            for k in range(int(dep.max()) + 1): zz = min(z + 1 + k, n[2] - 1); W[:, :, zz] = np.maximum(W[:, :, zz], np.clip(dep - k, 0, 1) * m)
        av = av * (1 - 0.26 * np.clip(s0, 0, 1)); av = np.clip(gf(av, 0.09 / vx) + 0.016, 0, 1)
    # a bough carries its snow along its length: smear it outward from the trunk before it slumps
    ii = np.nonzero(gf(W, 0.10 / vx) > 0.01); cx, cy = (0 - lo[0]) / vx, (0 - lo[1]) / vx; rx, ry = ii[0] - cx, ii[1] - cy; rr = np.hypot(rx, ry) + 1e-6; rx, ry = rx / rr, ry / rr; acc = W[ii] * 1.0; wt = 1.0
    for s_ in (-0.26, -0.13, 0.13, 0.26): q_ = np.stack([ii[0] + rx * s_ / vx, ii[1] + ry * s_ / vx, ii[2] - s_ / vx * 0.16]); acc = acc + 0.8 * map_coordinates(W, q_, order=1); wt += 0.8
    W2 = np.zeros_like(W); W2[ii] = acc / wt * 1.25; W = np.maximum(W * 0.80, np.minimum(W2, 1.0))
    G = gf(W, (0.060 / vx, 0.060 / vx, 0.040 / vx)) * 1.25; G = np.maximum(G, 0.8 * gf(W, (0.034 / vx,) * 3)); G = G - 0.034 * nof - 0.035 * np.clip(-noi, 0, 2)
    V, F, N_, _ = marching_cubes(G, 0.40, spacing=(vx,) * 3); V = V + lo + vx * 0.5; F = F[:, ::-1]; V, F = parts(V, F, 60)
    for _ in range(2):                                                          # settle the voxel steps
        s = np.zeros_like(V); c = np.zeros(len(V)); np.add.at(s, F[:, 0], V[F[:, 1]] + V[F[:, 2]]); np.add.at(s, F[:, 1], V[F[:, 0]] + V[F[:, 2]]); np.add.at(s, F[:, 2], V[F[:, 0]] + V[F[:, 1]]); np.add.at(c, F.ravel(), 2); V = V * 0.5 + 0.5 * s / c[:, None]
    e = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); print('%.0fs %s h %.1f grid %s snow %d tris, up %.2f' % (time.time() - T0, out or name, h, n, len(F), (e[:, 2] > 0).mean()), flush=True); np.savez(os.path.join(hk.DATA, 'snow_%s.npz' % (out or name)), v=V.astype(np.float32), f=F.astype(np.int32))
def limbs(name, k=1.0):
    d = np.load(os.path.join(hk.DATA, 'tree_%s.npz' % name)); V, F = d['bark_v'].astype(np.float64), d['bark_f']; key = np.round(V * 2e4).astype(np.int64); _, ui, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); V = V[ui]; F = inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], fn) for i in range(3)]; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12
    Ed = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); dp = np.linalg.norm(V[Ed[:, 0]] - V[Ed[:, 1]], axis=1); dn = np.linalg.norm(N[Ed[:, 0]] - N[Ed[:, 1]], axis=1); r = np.where(dn > 0.25, dp / np.maximum(dn, 0.25), 9.0); rad = np.full(len(V), 9.0); [np.minimum.at(rad, Ed[:, i], r) for i in (0, 1)]; rad = np.minimum(rad, 0.4)
    out = (N[:, 2] < 0).mean(); from_n = hk.noise(V[:, 0] / 0.55 + V[:, 2] * 0.7, V[:, 1] / 0.55, 101) + 0.5 * hk.noise(V[:, 0] / 0.17, V[:, 1] / 0.17 + V[:, 2] * 3, 102); u = np.clip((N[:, 2] - 0.18) / 0.82, 0, 1)
    t = k * np.clip(0.012 + 0.95 * rad, 0.010, 0.105) * np.clip(0.95 + 1.5 * from_n, 0, 1.5) * u ** 0.75; t = t * (from_n > -0.30) * np.where((V[:, 2] < 1.6) & (np.hypot(V[:, 0], V[:, 1]) < 1.1), 0.0, 1.0); keep = (t[F] > 1e-4).any(1); K = F[keep]
    # the cap's top skin; its rim lies on the bark
    T = V + np.array([0, 0, 1.0]) * t[:, None] + N * (0.0025 + 0.10 * t[:, None]) * (t[:, None] > 1e-4) - N * 0.002 * (t[:, None] <= 1e-4); uq = np.unique(K); m = np.full(len(V), -1); m[uq] = np.arange(len(uq)); print('%.0fs %s limbs %d tris (normals down %.2f) radii %.3f..%.3f' % (time.time() - T0, name, len(K), out, rad.min(), rad.max()), flush=True); np.savez(os.path.join(hk.DATA, 'snow_%s.npz' % name), v=T[uq].astype(np.float32), f=m[K].astype(np.int32))
if __name__ == '__main__':
    want = sys.argv[1:]
    for a in (('fir_a', 0.045, 0.21), ('fir_b', 0.045, 0.22), ('fir_c', 0.045, 0.20), ('fir_d', 0.045, 0.22), ('fir_s', 0.022, 0.12)):
        if not want or a[0] in want:
            fir(*a)
            if a[0] != 'fir_s': fir(a[0], 0.085, a[2] * 1.02, out=a[0] + '_far')
    for a in (('oak', 1.0), ('bare_a', 1.3), ('bare_b', 1.3), ('bare_c', 1.3)):
        if not want or a[0] in want: limbs(*a)
