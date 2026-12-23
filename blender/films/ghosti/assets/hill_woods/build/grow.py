"""System Python: the trees of the far woods. Grown with SeedThree's own generator (skeletons and needle sprays), meshed here, snowed on the way the hill's trees are.
grow.py [name ...]  ->  data/src_<name>.npz (triangles of bark, needles, snow)"""
import sys, os, math, time, numpy as np
sys.path.insert(0, os.path.join(os.environ.get('SEEDTHREE_DIR', 'SeedThree-blender'), 'blender'))
from seedthree.api import shaped_species
from seedthree.core.weber_penn import generate_skeleton
from seedthree.core.leaf_cards import build_foliage
from seedthree.core.rng import tree_rng
from scipy.ndimage import gaussian_filter as gf, map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); DATA = os.path.join(ROOT, 'data'); T0 = time.time()
def log(*a): print('%.0fs' % (time.time() - T0), *a, flush=True)
bl = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)                         # the generator's y-up to z-up
def tubes(stems, sides=(14, 8, 6, 4, 3), least=0.0):
    """every stem a closed tube along its own points"""
    V, F, L, n = [], [], [], 0
    for s in stems:
        P = np.array([(p.x, p.y, p.z) for p in s['points']]); R = np.maximum(np.array(s['radii']), least); m = sides[min(s['level'], len(sides) - 1)]; T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; a = np.array([1.0, 0, 0]) if abs(T[0, 0]) < 0.8 else np.array([0, 0, 1.0]); X = np.empty_like(T); x = a - T[0] * (a @ T[0]); X[0] = x / np.linalg.norm(x)
        for i in range(1, len(T)): x = X[i - 1] - T[i] * (X[i - 1] @ T[i]); X[i] = x / (np.linalg.norm(x) + 1e-12)
        Y = np.cross(T, X); t = np.arange(m) / m * 2 * math.pi; ring = P[:, None] + (X[:, None] * np.cos(t)[None, :, None] + Y[:, None] * np.sin(t)[None, :, None]) * R[:, None, None]; k = len(P); i, j = np.meshgrid(np.arange(k - 1), np.arange(m), indexing='ij'); q = i * m + j; r = i * m + (j + 1) % m; f = np.stack([np.stack([q, r, r + m], -1), np.stack([q, r + m, q + m], -1)], 2).reshape(-1, 3); V.append(ring.reshape(-1, 3)); F.append(f + n); L.append(np.full(k * m, s['level'])); n += k * m
    V, F = np.concatenate(V), np.concatenate(F); return bl(V).astype(np.float32), F, np.concatenate(L)
def twigs(stems, R, per_m, ln, rad, up=0.25, spread=1.0, from_level=2, sub=2):
    """the fine wood a winter crown is made of: twigs along every thin branch, each with a few of its own; three-sided, a hand or an arm long"""
    P0, D0, B = [], [], []
    for s in stems:
        if s['level'] < from_level: continue
        P = np.array([(p.x, p.y, p.z) for p in s['points']]); d = np.linalg.norm(np.diff(P, axis=0), axis=1); c = np.r_[0, np.cumsum(d)]; n = R.poisson(per_m * c[-1])
        if not n: continue
        t = c[-1] * (0.12 + 0.88 * R.rand(n) ** 0.8); i = np.clip(np.searchsorted(c, t) - 1, 0, len(d) - 1); f = (t - c[i]) / (d[i] + 1e-9); P0.append(P[i] + (P[i + 1] - P[i]) * f[:, None]); D0.append((P[i + 1] - P[i]) / (d[i][:, None] + 1e-9)); B.append(np.full(n, 1.0))
    P0, D0, B = np.concatenate(P0), np.concatenate(D0), np.concatenate(B); V, F, n = [], [], 0
    for g in range(sub):
        k = len(P0); q = R.normal(size=(k, 3)); q -= D0 * (q * D0).sum(1)[:, None]; q /= np.linalg.norm(q, axis=1)[:, None] + 1e-9; D = D0 + q * spread * R.uniform(0.5, 1.2, k)[:, None] + np.array([0, up, 0]); D /= np.linalg.norm(D, axis=1)[:, None]; L = ln * R.uniform(0.45, 1.3, k) * B; S = 4; pts = [P0]; d = D
        for _ in range(S - 1): d = d + R.normal(size=(k, 3)) * 0.16 + np.array([0, up * 0.35, 0]); d /= np.linalg.norm(d, axis=1)[:, None]; pts.append(pts[-1] + d * (L / (S - 1))[:, None])
        pts = np.stack(pts, 1); T = np.gradient(pts, axis=1); T /= np.linalg.norm(T, axis=2)[..., None] + 1e-9; a = R.normal(size=(k, 1, 3)); X = a - T * (a * T).sum(2)[..., None]; X /= np.linalg.norm(X, axis=2)[..., None] + 1e-9; Y = np.cross(T, X); r = (rad * B)[:, None] * np.linspace(1, 0.45, S)[None] * R.uniform(0.75, 1.3, k)[:, None]; an = np.arange(3) / 3 * 2 * math.pi
        ring = pts[:, :, None] + (X[:, :, None] * np.cos(an)[None, None, :, None] + Y[:, :, None] * np.sin(an)[None, None, :, None]) * r[..., None, None]; i, s_, j = np.meshgrid(np.arange(k), np.arange(S - 1), np.arange(3), indexing='ij'); b = (i * S + s_) * 3; q0 = b + j; q1 = b + (j + 1) % 3; f = np.stack([np.stack([q0, q1, q1 + 3], -1), np.stack([q0, q1 + 3, q0 + 3], -1)], 3).reshape(-1, 3); V.append(ring.reshape(-1, 3)); F.append(f + n); n += k * S * 3
        if g < sub - 1: m = 3; w = R.randint(1, S, (k, m)); P0 = pts[np.arange(k)[:, None], w].reshape(-1, 3); D0 = T[np.arange(k)[:, None], w].reshape(-1, 3); B = np.repeat(B * 0.62, m)
    return bl(np.concatenate(V)).astype(np.float32), np.concatenate(F)
def parts(V, F, least):
    g = coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), shape=(len(V),) * 2); n, l = connected_components(g, False); cnt = np.bincount(l, minlength=n); ok = cnt[l] >= least; F = F[ok[F[:, 0]]]; m = np.full(len(V), -1); u = np.unique(F); m[u] = np.arange(len(u)); return V[u], m[F]
def sample(V, F, n, R):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; ar = np.linalg.norm(np.cross(b - a, c - a), axis=1); i = R.choice(len(F), n, p=ar / ar.sum()); u, v = R.rand(n), R.rand(n); f = u + v > 1; u[f], v[f] = 1 - u[f], 1 - v[f]; return a[i] + (b[i] - a[i]) * u[:, None] + (c[i] - a[i]) * v[:, None]
def snowfall(LV, LF, BV, BF, vx, depth, R, load=1.0, fine=1.0, shed=0.0, peak=0.0):
    """the hill's snowfall on a voxel grid: each bough catches, what is under it gets less, it slumps, it is contoured. fine < 1: smaller pads; shed: how much has slid off already; peak: a slim top holds little"""
    from skimage.measure import marching_cubes
    P = sample(LV, LF, 1100000, R); B = sample(BV, BF, 160000, R); lo = LV.min(0) - 0.4; hi = LV.max(0) + 0.6; lo[2] = max(lo[2], -0.6); n = np.ceil((hi - lo) / vx).astype(int)
    def q(X, w): X = X[X[:, 2] > lo[2]]; return np.bincount(np.ravel_multi_index(np.clip(((X - lo) / vx).astype(int), 0, n - 1).T, n), weights=np.full(len(X), w), minlength=int(np.prod(n))).reshape(n)
    occ = q(P, 1.0) + q(B, 2.2); sup = gf(occ.astype(np.float32), (0.075 / vx, 0.075 / vx, 0.032 / vx)); th = np.percentile(sup[sup > 1e-3], 52); S = np.clip(sup / th, 0, 2)
    noi = gf(R.normal(size=n).astype(np.float32), 0.20 / vx); noi /= noi.std(); nof = gf(R.normal(size=n).astype(np.float32), 0.075 / vx); nof /= nof.std(); big = gf(R.normal(size=n).astype(np.float32), 0.7 / vx); big /= big.std(); av = np.ones(n[:2], np.float32); W = np.zeros(n, np.float32); top_z = LV[:, 2].max()
    for z in range(n[2] - 2, 0, -1):
        s0, s1 = S[:, :, z], S[:, :, z + 1]; top = np.clip((s0 - s1) * 1.6, 0, 1) * (s0 > 0.62); zz_ = lo[2] + z * vx; hold = 1.0 - peak * math.exp(-max(0.0, top_z - zz_) / 0.9); dep = depth * load * hold * av ** 0.8 * np.clip(0.85 + 0.42 * noi[:, :, z] - shed * np.clip(big[:, :, z] + 0.4, 0, 2), 0, 1.6) * top / vx; m = dep > 0.3
        if m.any():
            for k in range(int(dep.max()) + 1): zz = min(z + 1 + k, n[2] - 1); W[:, :, zz] = np.maximum(W[:, :, zz], np.clip(dep - k, 0, 1) * m)
        av = av * (1 - 0.26 * np.clip(s0, 0, 1)); av = np.clip(gf(av, 0.09 / vx) + 0.016, 0, 1)
    ii = np.nonzero(gf(W, 0.10 / vx) > 0.01); cx, cy = (0 - lo[0]) / vx, (0 - lo[1]) / vx; rx, ry = ii[0] - cx, ii[1] - cy; rr = np.hypot(rx, ry) + 1e-6; rx, ry = rx / rr, ry / rr; acc = W[ii] * 1.0; wt = 1.0
    for s_ in (-0.26, -0.13, 0.13, 0.26): s_ = s_ * fine; q_ = np.stack([ii[0] + rx * s_ / vx, ii[1] + ry * s_ / vx, ii[2] - s_ / vx * 0.16]); acc = acc + 0.8 * map_coordinates(W, q_, order=1); wt += 0.8
    W2 = np.zeros_like(W); W2[ii] = acc / wt * 1.25; W = np.maximum(W * 0.80, np.minimum(W2, 1.0)); f = fine
    G = gf(W, (max(0.060 * f, vx * .6) / vx, max(0.060 * f, vx * .6) / vx, max(0.040 * f, vx * .5) / vx)) * 1.25; G = np.maximum(G, 0.8 * gf(W, (0.034 * f / vx,) * 3)); G = G - 0.034 * nof - 0.035 * np.clip(-noi, 0, 2); V, F, _, _ = marching_cubes(G, 0.40, spacing=(vx,) * 3); V = V + lo + vx * 0.5; F = F[:, ::-1]; V, F = parts(V, F, 24); c = np.zeros(len(V)); s = np.zeros_like(V)
    np.add.at(s, F[:, 0], V[F[:, 1]] + V[F[:, 2]]); np.add.at(s, F[:, 1], V[F[:, 0]] + V[F[:, 2]]); np.add.at(s, F[:, 2], V[F[:, 0]] + V[F[:, 1]]); np.add.at(c, F.ravel(), 2); V = V * 0.5 + 0.5 * s / c[:, None]; return V.astype(np.float32), F.astype(np.int32)
def caps(V, F, k, R):
    """a cap grown up from the upper side of every limb (the hill's bare trees)"""
    from rast import smooth_normals
    V = V.astype(np.float64); N = smooth_normals(V, F).astype(np.float64); Ed = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); dp = np.linalg.norm(V[Ed[:, 0]] - V[Ed[:, 1]], axis=1); dn = np.linalg.norm(N[Ed[:, 0]] - N[Ed[:, 1]], axis=1); r = np.where(dn > 0.25, dp / np.maximum(dn, 0.25), 9.0); rad = np.full(len(V), 9.0); [np.minimum.at(rad, Ed[:, i], r) for i in (0, 1)]; rad = np.minimum(rad, 0.4)
    ph = R.rand(6) * 6.28; nz_ = np.sin(V[:, 0] * 5.1 + ph[0] + 2 * np.sin(V[:, 2] * 3.1 + ph[1])) * np.sin(V[:, 1] * 4.7 + ph[2]) * 0.4 + 0.25 * np.sin(V[:, 0] * 17 + ph[3]) * np.sin(V[:, 1] * 19 + ph[4]); u = np.clip((N[:, 2] - 0.18) / 0.82, 0, 1); t = k * np.clip(0.012 + 0.95 * rad, 0.010, 0.105) * np.clip(0.95 + 1.2 * nz_, 0, 1.5) * u ** 0.75; t = t * np.where((V[:, 2] < 1.6) & (np.hypot(V[:, 0], V[:, 1]) < 1.1), 0.0, 1.0); K = F[(t[F] > 1e-4).any(1)]; T = V + np.array([0, 0, 1.0]) * t[:, None] + N * (0.0025 + 0.10 * t[:, None]) * (t[:, None] > 1e-4) - N * 0.002 * (t[:, None] <= 1e-4); uq = np.unique(K); m = np.full(len(V), -1); m[uq] = np.arange(len(uq)); return T[uq].astype(np.float32), m[K].astype(np.int32)
def skeleton(sp, seed, dials, over):
    shaped, _ = shaped_species(sp, dials, seed); p = shaped['params']; p.update(over); return generate_skeleton(p, tree_rng(shaped['name'], seed)), shaped
def save(name, **k): np.savez(os.path.join(DATA, 'src_%s.npz' % name), **k)
def needles(stems, cfg, seed, h=None, slim=2.6):
    """the sprays on the outermost twigs; toward the leader they get as small as the shoots they sit on"""
    f = build_foliage([s for s in stems if s['level'] == s['maxLevel']], cfg, tree_rng('needles', seed)); t = f['template']; M = f['matrices'].reshape(-1, 4, 4).copy(); M[:, :3, :3] *= (np.clip((h - M[:, 3, 1]) / slim, 0.0, 1.0) * 0.72 + 0.28)[:, None, None] if h else 1.0; P = t['position']; P4 = np.c_[P, np.ones(len(P))]; W = np.einsum('nji,kj->nki', M, P4)[..., :3]; n = len(M); k = len(P); F = (t['index'].reshape(-1, 3)[None] + (np.arange(n) * k)[:, None, None]).reshape(-1, 3); uv = np.broadcast_to(t['uv'][t['index'].reshape(-1, 3)][None], (n, len(t['index']) // 3, 3, 2)).reshape(-1, 3, 2); return bl(W.reshape(-1, 3)).astype(np.float32), F.astype(np.int32), uv.astype(np.float32)
def conifer(name, seed, h, w, boughs=95, side=15, bare=0.10, tip=0.30, droop=106, rise=-52, spray=0.46, per=8, snow=dict(), species='douglasFir', shape=0, lift=(14, -34), hang=-0.55, pic='pic_douglas_fir_needle_albedo.npy', thick=0.9, whorl=5, scatter=9, jitter=0.010, start=0.0, slim=2.6):
    """a forest conifer: whorls of boughs that hang below and rise at the top, side sprays that hang from them, a slim leader"""
    R = np.random.RandomState(seed); sk, sh = skeleton(species, seed, {'height': h, 'trunkThickness': thick}, dict(scale=h, scaleV=0.0, levels=3, shape=shape, baseSize=bare, attractionUp=hang, attractionUpMinLevel=2, length=[1.0, w / h, 0.36, 0.3], lengthV=[0.0, (0.16 + 0.012 * max(0, scatter - 9)) * w / h, 0.08, 0.1], lengthScaleBase=[1, 1, 1, 1], lengthScaleTip=[1, tip, 0.35, 1], branches=[0, boughs, side, 0], whorlSize=[1, whorl, 2, 1], curve=[1.5, lift[0], 16, 0], curveBack=[0, lift[1], 0, 0], curveV=[3, 16, 26, 24], downAngle=[0, droop, 62, 78], downAngleV=[0, scatter, 12, 12], downAngleProgress=[0, rise, 0, 0], rotate=[0, 37, 8, 137], rotateV=[0, 24, 22, 22], branchJitter=[0, jitter, 0.02, 0], radialSegments=[12, 6, 4, 3], curveRes=[16, 7, 4, 3]))
    st = sk['stems']; bv, bf, _ = tubes(st); lv, lf, uv = needles(st, dict(sh['foliage'], leavesPerBranch=per, size=spray, startFrac=start, downAngle=48, droop=34, droopV=14, widthRatio=0.66, trunkClearRadius=0), seed, h if slim else None, slim or 1.0); top = max(bv[:, 2].max(), lv[:, 2].max())
    k = dict(vx=0.045, depth=0.13, load=1.0, fine=0.62, shed=0.22, peak=0.9); k.update(snow); sv, sf = snowfall(lv, lf, bv, bf, R=R, **k); save(name, bark_v=bv, bark_f=bf, leaf_v=lv, leaf_f=lf, leaf_uv=uv, leaf_pic=pic, snow_v=sv, snow_f=sf, ground=0.0); log(name, 'h %.1f' % top, 'w %.1f' % (lv[:, 0].max() - lv[:, 0].min()), 'boughs', len(st), 'needles', len(lf), 'snow', len(sf))
def crown(name, species, seed, h, dials=dict(), over=dict(), tw=dict(per_m=9, ln=0.42, rad=0.0055), snow=1.5, rime=0.24, white=None, least=0.0):
    """a bare crown: limbs from the generator, the fine wood added, snow along every limb and a rim of it on each twig"""
    from rast import smooth_normals
    R = np.random.RandomState(seed); sk, sh = skeleton(species, seed, dict({'height': h}, **dials), dict(dict(flare=0.16), **over)); st = sk['stems']; bv, bf, lvl = tubes(st, least=least); low = (lvl[bf[:, 0]] == 0) & (bv[bf[:, 0], 2] < 0.45 * h); cv, cf = caps(bv, bf[~low], snow, R); tv, tf = twigs(st, R, **tw); n1, n2 = smooth_normals(bv, bf), smooth_normals(tv, tf); wb = np.clip((n1[:, 2] - 0.30) / 0.5, 0, 1) * 0.5; side = np.clip((n1 @ np.array([0.5, -0.85, 0.15]) - 0.25) / 0.6, 0, 1) * np.clip(0.55 + 0.6 * np.sin(bv[:, 2] * 2.7 + 3 * np.sin(bv[:, 2] * 0.9 + bv[:, 0] * 2)), 0, 1); wb = np.maximum(wb, side * 0.55); wt = np.clip(rime * (0.45 + 0.9 * np.clip(n2[:, 2] + 0.25, 0, 1)), 0, 1)
    if white is not None: z = bv[:, 2]; ring = np.sin(z * 9 + 3 * np.sin(z * 2.3 + np.arctan2(bv[:, 1], bv[:, 0]))) ; wb = np.where(lvl <= 1, np.clip(white * (0.92 + 0.12 * ring) - 0.55 * (ring > 0.86) - 0.4 * np.clip(1.2 - z, 0, 1), 0.05, 0.9), wb)
    v = np.concatenate([bv, tv]); f = np.concatenate([bf, tf + len(bv)]); save(name, bark_v=v, bark_f=f, bark_n=np.concatenate([n1, n2]), bark_w=np.concatenate([wb, wt]).astype(np.float32), snow_v=cv, snow_f=cf, ground=0.0); log(name, 'h %.1f' % v[:, 2].max(), 'w %.1f' % (v[:, 0].max() - v[:, 0].min()), 'limbs', len(st), 'tris', len(f), 'snow', len(cf))
def hill_fir(name, of, seed, **snow):
    """one of the conifers that stand about the knoll (its own boughs and needles, dumped by b_dump.py), the snow on it as it looks from far off"""
    d = np.load(os.path.join(DATA, 'src_%s.npz' % of)); R = np.random.RandomState(seed); k = dict(vx=0.045, depth=0.15, load=1.0, fine=0.64, shed=0.20, peak=0.9); k.update(snow); top = float(d['leaf_v'][:, 2].max())
    def slim(v): v = v.copy(); t = np.clip((v[:, 2] - 0.50 * top) / (0.50 * top), 0, 1); v[:, :2] *= (1 - 0.86 * t ** 1.15)[:, None]; v[:, 2] += 1.1 * t ** 2; return v
    bv, lv = slim(d['bark_v']), slim(d['leaf_v']); sv, sf = snowfall(lv, d['leaf_f'], bv, d['bark_f'], R=R, **k); save(name, bark_v=bv, bark_f=d['bark_f'], leaf_v=lv, leaf_f=d['leaf_f'], leaf_uv=d['leaf_uv'], leaf_pic=str(d['leaf_pic']), snow_v=sv, snow_f=sf, ground=0.0); log(name, 'snow', len(sf))
B4 = lambda **k: dict(levels=4, **k)
LOOSE = dict(whorl=3, scatter=17, jitter=0.026, hang=-0.85)                                         # no two boughs at one height
ALL = {
 'spruce_a': lambda n: conifer(n, 11, 21.0, 4.1, boughs=150, side=18, bare=0.07, droop=113, tip=0.10, snow=dict(load=1.05, shed=0.40, fine=0.55), **dict(LOOSE, jitter=0.012, whorl=4)),
 'spruce_b': lambda n: conifer(n, 29, 17.5, 3.2, boughs=124, side=16, bare=0.13, droop=114, tip=0.12, snow=dict(load=0.95, shed=0.58, fine=0.55), **LOOSE),
 'spruce_c': lambda n: conifer(n, 43, 13.5, 3.2, boughs=108, side=17, bare=0.03, droop=108, tip=0.08, snow=dict(load=1.2, shed=0.32, fine=0.60), **LOOSE),
 'spruce_d': lambda n: conifer(n, 57, 7.6, 2.3, boughs=80, side=14, bare=0.0, droop=100, rise=-45, tip=0.08, spray=0.34, slim=1.8, snow=dict(vx=0.035, depth=0.12)),
 'pine_a': lambda n: conifer(n, 5, 15.5, 4.6, boughs=34, side=13, bare=0.52, tip=0.75, shape=2, droop=82, rise=-34, spray=0.50, per=11, hang=0.25, lift=(10, -26), thick=1.25, whorl=3, slim=None, snow=dict(depth=0.16, load=1.0, fine=1.0, shed=0.2, peak=0.3)),
 'near_a': lambda n: hill_fir(n, 'fir_a', 3),
 'near_c': lambda n: hill_fir(n, 'fir_c', 4),
 'oak': lambda n: crown(n, 'whiteOak', 1737, 9.0, dict(levels=4, trunks=1, trunkThickness=1.3, crownShape=2, branchDensity=22, branchAngle=66, gnarliness=88, leavesPerBranch=0, paramOverrides={'length': {1: 0.60, 2: 0.46, 3: 0.42}, 'branches': {2: 17, 3: 13}, 'downAngle': {3: 46}, 'curveV': {3: 66}, 'curveRes': {0: 22, 1: 16, 2: 11, 3: 7}, 'radialSegments': {0: 24, 1: 14, 2: 8, 3: 5}}), tw=dict(per_m=4.2, ln=0.36, rad=0.0052, from_level=3)),
 'oak_b': lambda n: crown(n, 'whiteOak', 7, 13.0, B4(trunks=1, trunkThickness=0.92, crownShape=2, branchDensity=24, branchAngle=58, gnarliness=60, leavesPerBranch=0, paramOverrides={'length': {1: 0.48, 2: 0.44, 3: 0.42}, 'branches': {2: 16, 3: 10}, 'downAngle': {3: 45}}), tw=dict(per_m=4.6, ln=0.44, rad=0.0055, from_level=3)),
 'beech': lambda n: crown(n, 'americanBeech', 21, 17.0, B4(trunks=1, trunkThickness=0.78, branchDensity=40, branchAngle=48, gnarliness=40, crownShape=1, leavesPerBranch=0, paramOverrides={'branches': {2: 15, 3: 8}, 'length': {1: 0.36, 2: 0.40, 3: 0.44}, 'downAngle': {2: 42, 3: 40}}), tw=dict(per_m=4.6, ln=0.50, rad=0.0056, from_level=2, up=0.35)),
 'ash': lambda n: crown(n, 'redMaple', 9, 14.5, B4(trunks=1, trunkThickness=0.85, branchDensity=30, branchAngle=46, gnarliness=46, crownShape=1, leavesPerBranch=0, paramOverrides={'branches': {2: 14, 3: 8}, 'length': {1: 0.42, 2: 0.38, 3: 0.42}, 'downAngle': {2: 44, 3: 42}}), tw=dict(per_m=4.2, ln=0.46, rad=0.0058, from_level=2, up=0.30)),
 'birch_a': lambda n: crown(n, 'paperBirch', 3, 14.0, dict(levels=3, trunks=1, trunkThickness=0.75, crownShape=4, branchDensity=38, branchAngle=44, gnarliness=34, leavesPerBranch=0, paramOverrides={'branches': {2: 16}, 'length': {1: 0.27, 2: 0.36}, 'downAngle': {2: 40}}), dict(attractionUp=-0.35), tw=dict(per_m=11, ln=0.55, rad=0.0045, from_level=1, up=-0.28, spread=0.75), white=0.62, rime=0.34),
 'birch_b': lambda n: crown(n, 'paperBirch', 8, 11.0, dict(levels=3, trunks=2, trunkThickness=0.7, crownShape=4, branchDensity=30, branchAngle=42, gnarliness=38, leavesPerBranch=0, paramOverrides={'branches': {2: 14}, 'length': {1: 0.28, 2: 0.36}, 'downAngle': {2: 40}}), dict(attractionUp=-0.35), tw=dict(per_m=11, ln=0.50, rad=0.0045, from_level=1, up=-0.30, spread=0.75), white=0.62, rime=0.34),
 'alder': lambda n: crown(n, 'sweetgum', 14, 10.5, B4(trunks=2, trunkThickness=0.7, branchDensity=30, branchAngle=58, gnarliness=48, leavesPerBranch=0, paramOverrides={'branches': {2: 13, 3: 6}, 'length': {1: 0.34, 2: 0.40, 3: 0.4}, 'downAngle': {2: 46, 3: 44}}), tw=dict(per_m=4.6, ln=0.42, rad=0.0056, from_level=2, up=0.2)),
 'thorn_a': lambda n: crown(n, 'floweringDogwood', 4, 4.0, B4(trunks=4, trunkThickness=0.9, branchDensity=16, branchAngle=56, gnarliness=80, leavesPerBranch=0, paramOverrides={'branches': {2: 9, 3: 6}, 'length': {1: 0.55, 2: 0.48, 3: 0.45}, 'downAngle': {3: 46}}), dict(baseSize=0.03, baseSplitAngle=34), tw=dict(per_m=14, ln=0.26, rad=0.0070, from_level=2, up=0.15), rime=0.50, snow=2.4),
 'thorn_b': lambda n: crown(n, 'floweringDogwood', 12, 4.0, dict(levels=3, trunks=4, trunkThickness=0.7, branchDensity=22, branchAngle=34, gnarliness=50, leavesPerBranch=0, paramOverrides={'branches': {2: 12}, 'length': {1: 0.42, 2: 0.40}, 'downAngle': {2: 36}}), dict(baseSize=0.02, baseSplitAngle=26), tw=dict(per_m=16, ln=0.34, rad=0.0070, from_level=1, up=0.35), rime=0.45, snow=2.4),
 'thorn_c': lambda n: crown(n, 'apple', 6, 4.6, dict(leavesPerBranch=0, trunkThickness=1.0, gnarliness=70), dict(baseSize=0.10), tw=dict(per_m=12, ln=0.26, rad=0.0070, from_level=2, up=0.1), rime=0.45, snow=2.2),
}
if __name__ == '__main__':
    for n in (sys.argv[1:] or list(ALL)):
        try: ALL[n](n)
        except Exception as e: import traceback; print('FAILED', n); traceback.print_exc()
