"""System Python: the herm, sculpted as one signed distance field (centimetres; z up; +y the old face that looks back, -y the young one that looks on).
mk_herm.py preview | mesh.   data/herm.npz (v, f, cav, up) and data/herm_snow.npz"""
import numpy as np, sys, os, math, time
from scipy.ndimage import gaussian_filter as gf, map_coordinates
import hk
f4 = np.float32
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
def smax(a, b, k): return -smin(-a, -b, k)
def ell(x, y, z, c, r, rx=0.0):
    x, y, z = x - c[0], y - c[1], z - c[2]
    if rx: ca, sa = math.cos(rx), math.sin(rx); y, z = ca * y + sa * z, -sa * y + ca * z
    k0 = np.sqrt((x / r[0]) ** 2 + (y / r[1]) ** 2 + (z / r[2]) ** 2); k1 = np.sqrt((x / r[0] ** 2) ** 2 + (y / r[1] ** 2) ** 2 + (z / r[2] ** 2) ** 2); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cap(x, y, z, a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); d = b - a; h = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d @ d), 0, 1); return np.sqrt((x - a[0] - h * d[0]) ** 2 + (y - a[1] - h * d[1]) ** 2 + (z - a[2] - h * d[2]) ** 2) - (ra + (rb - ra) * h)
def chain(x, y, z, P, R, k=0.5):
    d = None
    for i in range(len(P) - 1): c = cap(x, y, z, P[i], P[i + 1], R[i], R[i + 1]); d = c if d is None else smin(d, c, k)
    return d
def n3(x, y, z, s=0): return hk.noise(x + 0.71 * z, y - 0.53 * z, s) * 0.62 + hk.noise(y * 0.93 + 0.37 * x + 17, z * 1.07 - 0.21 * x, s + 5) * 0.62
def face(x, y, z, old):
    s = np.sign(x) * 1.0; ax = np.abs(x + 0.0)
    asym = 0.10 * s; d = ell(x, y, z, (0, 3.0, 36.9), (7.45, 9.3, 9.2)); d = smin(d, ell(x, y, z, (0, 5.5, 29.6), (5.75 if old else 5.55, 6.6, 6.6)), 2.6); d = smin(d, ell(x, y, z, (0, 10.2, 24.9), (2.6, 2.3, 2.1)), 2.0); d = smin(d, ell(x, y, z, (0, 7.2, 38.9), (5.7, 5.1, 3.8)), 1.6)
    d = smin(d, ell(ax, y, z, (4.55, 8.5, 32.0), (2.2, 2.5, 1.75)), 1.8)                                                                                   # cheekbones
    br = 1.12 if old else 0.86; d = smin(d, chain(ax, y, z + asym, [(0.7, 12.15, 36.35 if not old else 36.05), (2.9, 12.1, 36.95 if not old else 36.75), (5.7, 9.7, 35.9)], [br * 0.9, br, br * 0.7]), 1.1)
    d = smax(d, -ell(ax, y, z, (3.15, 13.05, 34.55), (2.45, 2.35, 1.42)), 0.9)
    # the eye: a ball, two lids, a drilled pupil that gives it somewhere to look
    ec = (3.12, 9.95, 34.5); u = np.clip((ax - ec[0]) / 1.85, -1.2, 1.2); drop = 0.12 * (ax - 3.1) * (1 if old else -0.4); zu = ec[2] + 0.02 + (0.36 if old else 0.50) * (1 - u * u) - drop; zl = ec[2] - 0.10 - (0.34 if old else 0.38) * (1 - u * u) - drop; ball = np.sqrt((ax - ec[0]) ** 2 + (y - ec[1]) ** 2 + (z - ec[2]) ** 2); op = np.minimum(z - zl, zu - z); lid = np.maximum(ball - (1.92 if old else 1.86), op * 0.8); ey = smin(ball - 1.62, lid, 0.10); ey = np.maximum(ey, -(np.sqrt((ax - ec[0] + 0.02) ** 2 + (y - 11.76) ** 2 + (z - ec[2] - 0.02) ** 2) - 0.30)); ey = np.maximum(ey, -(np.abs(np.sqrt((ax - ec[0] + 0.02) ** 2 + (z - ec[2] - 0.02) ** 2) - 0.70) - 0.028) - 0.25 * (np.abs(y - 11.5) > 0.6)); d = smin(d, ey, 0.28)
    # nose
    ns = chain(x, y, z, [(0.0, 12.0, 36.1), (0.05, 13.35, 34.0), (0.0, 14.75, 31.75)], [0.80, 0.86 if not old else 1.0, 1.06]); ns = smin(ns, ell(x, y, z, (0, 11.9, 33.9), (1.15, 2.1, 3.3)), 0.7); ns = smin(ns, ell(x, y, z, (0, 14.65, 31.3), (1.22, 1.15, 1.02)), 0.7); ns = smin(ns, ell(ax, y, z, (1.38, 13.0, 30.95), (0.92, 1.25, 0.86)), 0.55); d = smin(d, ns, 0.85); d = smax(d, -ell(ax, y, z, (0.62, 13.65, 30.15), (0.36, 0.75, 0.46)), 0.25)
    # mouth
    d = smin(d, ell(x, y, z, (0, 10.9, 28.4), (3.3, 2.15, 2.5)), 1.4); up = 0.0 if old else 0.16
    d = smin(d, chain(ax, y, z, [(0.0, 13.02, 28.60), (0.95, 12.95, 28.78), (2.65 if old else 2.25, 11.75 if old else 12.05, 28.20 + up)], [0.44, 0.44, 0.16]), 0.35); d = smin(d, chain(ax, y, z, [(0.0, 12.98, 27.42), (1.1, 12.78, 27.45), (2.35 if old else 1.95, 11.75 if old else 12.15, 28.0 + up)], [0.60, 0.54, 0.18]), 0.35); d = smax(d, -chain(ax, y, z, [(0.0, 13.62, 28.03), (1.1, 13.35, 28.12), (2.85 if old else 2.35, 11.95 if old else 12.2, 28.16 + up)], [0.17, 0.16, 0.12]), 0.18); d = smax(d, -ell(x, y, z, (0, 13.6, 26.35), (1.5, 0.85, 0.42)), 0.6); d = smax(d, -ell(x, y, z, (0, 13.95, 29.65), (0.30, 0.45, 0.55)), 0.4)
    if old:
        d = smax(d, -chain(ax, y, z, [(1.95, 13.0, 31.2), (3.0, 12.2, 29.7), (3.6, 11.2, 28.2)], [0.22, 0.26, 0.14]), 0.7)
        for zz, a in ((38.0, 0.10), (39.0, 0.08)): d = d + a * np.exp(-((z - zz - 0.10 * np.cos(ax * 1.1)) / 0.17) ** 2) * (ax < 5) * (y > 9)
        d = d + 0.10 * np.exp(-((ax - 5.6 - 0.35 * (z - 34.4)) / 0.16) ** 2) * (np.abs(z - 34.3) < 1.1) * (y > 6)
    # ear
    e = ell(ax, y, z, (7.35, 3.05, 33.6), (1.05, 1.75, 2.95), 0.18); e = smax(e, -ell(ax, y, z, (8.35, 3.25, 33.9), (0.75, 1.0, 1.75), 0.18), 0.4); e = smin(e, ell(ax, y, z, (7.75, 3.9, 33.1), (0.5, 0.45, 0.7)), 0.3); d = smin(d, e, 0.6)
    if old:                                                                                                                                                  # beard and moustache, combed in long waves
        b = smin(ell(x, y, z, (0, 7.6, 25.6), (6.1, 5.6, 5.2)), ell(x, y, z, (0.15, 9.3, 20.2), (4.3, 3.9, 5.6)), 2.4); b = smin(b, cap(ax, y, z, (6.75, 4.9, 33.0), (5.7, 7.0, 27.0), 1.0, 1.7), 1.4); b = smax(b, -ell(x, y, z, (0, 14.4, 28.05), (2.75, 2.5, 1.35)), 0.7); q = np.arctan2(x, np.maximum(y - 4.2, 0.35)) * 6.6 * np.clip(0.55 + (z - 14) / 22, 0.5, 1.1) + 0.62 * np.sin(z * 0.80 + 1.3 * s + 0.35 * ax) * np.clip((32 - z) / 6, 0, 1) + 0.25 * n3(x * 0.3, y * 0.3, z * 0.3, 51); w = np.abs(np.mod(q / 1.38 + 0.25 * np.sin(z * 0.31), 1.0) - 0.5) * 2; fine = np.abs(np.mod(q / 0.41 + 0.3 * np.sin(z * 0.7), 1.0) - 0.5) * 2; b = b + (0.40 + 0.25 * n3(x * 0.4, y * 0.4, z * 0.4, 52)) * (w ** 1.6 - 0.45) + 0.10 * (fine - 0.5); d = smin(d, b, 0.45)
        m = chain(ax, y, z, [(0.35, 13.75, 29.75), (1.9, 13.3, 29.15), (3.35, 11.95, 27.7), (4.35, 10.9, 25.9)], [0.62, 0.78, 0.66, 0.25]); m = m + 0.09 * np.sin((ax * 0.75 + z * 1.0) * 5.2); d = smin(d, m, 0.30)
    return d
def hair(x, y, z):
    ay = np.abs(y); ax = np.abs(x); c = ell(x, y, z, (0, 0, 38.0), (8.25, 12.35, 8.9)); line = z - (39.9 - 0.55 * np.maximum(0, 9.8 - ay) ** 1.32); ph = np.arctan2(x, y * 0.72); rho = np.sqrt(x * x + (y * 0.7) ** 2)
    above = hk.ss(41.9, 42.4, z).astype(f4); hw = n3(x * 0.24, y * 0.24, z * 0.24, 61); w1 = np.abs(np.mod(ph * 19 / (2 * math.pi) + 0.55 * np.sin(rho * 0.95 + 1.0 + 2.2 * hw) + 0.9 * hw, 1) - 0.5) * 2; arc = np.arctan2(x, ay) * 10.5; w2 = np.abs(np.mod(arc / 1.75 + 0.50 * np.sin(z * 0.95 + np.sign(y) + 2.5 * hw) + 0.8 * hw, 1) - 0.5) * 2; fine = np.abs(np.mod(arc / 0.48 + 0.4 * np.sin(z * 1.4), 1) - 0.5) * 2
    disp = above * (0.24 * (w1 ** 1.3 - 0.4) + 0.22 * hw) + (1 - above) * (0.40 * (w2 ** 1.3 - 0.42) + 0.25 * hw + 0.09 * (fine - 0.5)); lock = smax(c + disp - (1 - above) * 0.45, -line, 0.9); band = np.maximum(c - 0.26, np.abs(z - 41.55 - 0.10 * np.sin(ph * 2)) - 0.42) - 0.09; return smin(lock, band, 0.35)
def herm(x, y, z):
    x, y, z = [np.asarray(v, f4) for v in (x, y, z)]; wx = x + 0.12 * np.sin(z * 0.21 + 1.0); d = smin(face(wx, y, z, True), face(-wx, -y, z, False), 2.2); d = smin(d, hair(wx, y, z), 0.35)
    ay = np.abs(y); neck = cap(x, ay, z, (0, 3.4, 10), (0, 3.3, 27), 6.1, 5.0); q = [np.abs(x) - 7.7, np.abs(y) - 7.7, np.abs(z - 5.5) - 7.0]; box = np.sqrt(sum(np.maximum(k, 0) ** 2 for k in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - 1.0; d = smin(d, smin(neck, box, 3.4), 0.9)
    # three hundred winters: frost pits, a chipped nose, a lost corner, a long crack
    d = d + 0.16 * n3(x * 0.33, y * 0.33, z * 0.33, 3) + 0.075 * n3(x * 1.05, y * 1.05, z * 1.05, 7) + 0.035 * n3(x * 3.1, y * 3.1, z * 3.1, 9); pit = n3(x * 1.7, y * 1.7, z * 1.7, 21); d = d + 0.22 * np.maximum(pit - 0.24, 0) ** 0.8 * 1.6
    for c, m, k in (((0, 15.25, 31.3), (0.10, 0.93, -0.34), 0.9), ((8.3, 8.3, 11.9), (0.62, 0.55, 0.56), 1.6), ((-8.5, -8.6, 1.2), (-0.60, -0.70, -0.38), 1.6), ((-7.6, 9.3, 41.9), (-0.55, 0.72, 0.42), 1.0), ((8.6, -8.0, 7.4), (0.80, -0.59, 0.08), 1.6)):
        m = np.array(m) / np.linalg.norm(m); r = np.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2); e = (x - c[0]) * m[0] + (y - c[1]) * m[1] + (z - c[2]) * m[2] + 0.42 * n3(x * 0.55, y * 0.55, z * 0.55, 31) * k + 0.10 * n3(x * 2.2, y * 2.2, z * 2.2, 33); d = smax(d, np.minimum(e, 4.6 * k - r), 0.18)
    ck = np.abs(x * 0.80 + 0.25 * y + 0.52 * (z - 20) - 1.2 + 1.1 * n3(x * 0.4, y * 0.4, z * 0.4, 41)); d = d + 0.16 * np.exp(-(ck / 0.10) ** 2) * hk.ss(27, 12, z); return d
def field(vx, band=1.15):
    lo = np.array([-10.6, -17.0, -1.6]); hi = np.array([10.6, 17.0, 48.6]); n = np.ceil((hi - lo) / vx).astype(int); st = max(1, int(round(0.55 / vx))); cn = n // st + 2; g = [(lo[i] + np.arange(cn[i]) * vx * st).astype(f4) for i in range(3)]; C = herm(*np.meshgrid(*g, indexing='ij')).astype(f4)
    from scipy.ndimage import zoom
    ix = [np.arange(n[i]) / st for i in range(3)]; D = np.empty(n, f4)
    for k in range(0, n[2], 32):
        q = np.meshgrid(ix[0], ix[1], ix[2][k:k + 32], indexing='ij'); c = map_coordinates(C, [v.ravel() for v in q], order=1).reshape(q[0].shape); m = np.abs(c) < band; o = c.astype(f4); P = [(lo[i] + q[i][m] * st * vx).astype(f4) for i in range(3)]; o[m] = herm(*P); D[:, :, k:k + 32] = o
    return D, lo, n
def view(D, lo, vx, az, el, W=430, H=620, cz=25.0, s=54.0):
    a, e = math.radians(az), math.radians(el); f = -np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)]); r = np.cross(f, [0, 0, 1.0]); r /= np.linalg.norm(r); u = np.cross(r, f); gx, gy = np.meshgrid((np.arange(W) + .5 - W / 2) / H * s, (H / 2 - np.arange(H) - .5) / H * s); o = np.array([0, 0, cz]) - f * 26; P = np.stack([o[i] + r[i] * gx + u[i] * gy for i in range(3)]).reshape(3, -1); t = np.zeros(P.shape[1]); S = lambda q: map_coordinates(D, (q - lo[:, None]) / vx, order=1, mode='nearest')
    for _ in range(70): q = P + f[:, None] * t; d = S(q); out = np.any((q < lo[:, None] - 1) | (q > lo[:, None] + np.array(D.shape)[:, None] * vx + 1), 0); t = t + np.where(out, 0.8, np.clip(d * 0.7, -1, 1.2))
    q = P + f[:, None] * t; ok = (t < 48) & (np.abs(S(q)) < 0.2); h = vx * 0.8; n = np.stack([S(q + np.eye(3)[i][:, None] * h) - S(q - np.eye(3)[i][:, None] * h) for i in range(3)], -1); n /= np.linalg.norm(n, axis=-1)[:, None] + 1e-9; L = -f * 0.35 + u * 0.75 - r * 0.62; L /= np.linalg.norm(L); return np.where(ok, np.clip(n @ L, 0, 1) * 0.85 + 0.15 * (0.5 + 0.5 * n[:, 2]) + 0.05, 0.12).reshape(H, W)
if __name__ == '__main__':
    t0 = time.time(); what = sys.argv[1]
    if what == 'preview':
        from PIL import Image
        vx = 0.17; D, lo, n = field(vx); print('field %.0fs' % (time.time() - t0), n); im = np.concatenate([view(D, lo, vx, a, e) for a, e in ((0, 0), (38, 4), (90, 0), (145, 4), (180, 0))], 1); Image.fromarray((np.clip(im, 0, 1) ** 0.8 * 255).astype(np.uint8)).save(sys.argv[2]); print('%.0fs' % (time.time() - t0))
    else:
        from skimage.measure import marching_cubes
        vx = float(sys.argv[2]) if len(sys.argv) > 2 else 0.12; fc = os.path.join(hk.DATA, 'herm_field.npy'); lo = np.array([-10.6, -17.0, -1.6])
        if 'cached' in sys.argv and os.path.exists(fc): D = np.load(fc).astype(f4); n = np.array(D.shape)
        else: D, lo, n = field(vx); np.save(fc, np.clip(D, -8, 8).astype(np.float16))
        print('field %.0fs' % (time.time() - t0), n); V, F, _, _ = marching_cubes(D, 0.0, spacing=(vx,) * 3); from mk_treesnow import parts; V, F = parts(V, F[:, ::-1], 4000); G = gf(D, 0.42 / vx) - gf(D, 0.10 / vx); G2 = gf(D, 1.1 / vx) - gf(D, 0.3 / vx); c = map_coordinates(G, (V / vx).T, order=1); c2 = map_coordinates(G2, (V / vx).T, order=1); cav = np.clip(-c / 0.055, 0, 1) * 0.7 + np.clip(-c2 / 0.16, 0, 1) * 0.6; edge = np.clip(c / 0.06, 0, 1)
        np.savez(os.path.join(hk.DATA, 'herm.npz'), v=((V + lo) / 100).astype(f4), f=F.astype(np.int32), cav=np.clip(cav, 0, 1).astype(f4), edge=edge.astype(f4)); print('mesh', len(V), len(F), '%.0fs' % (time.time() - t0))
        # the snow on its crown, brow, shoulders
        st = max(1, int(round(0.24 / vx))); S = D[::st, ::st, ::st]; v2 = vx * st; m = S.shape; W = np.zeros(m, f4); av = np.ones(m[:2], f4); nz = 0.95 + 0.35 * gf(np.random.RandomState(2).normal(size=m[:2]), 1.3 / v2) * (1.3 / v2) * 3.2
        gx_, gy_, gz_ = np.gradient(S); up = gz_ / (np.sqrt(gx_ ** 2 + gy_ ** 2 + gz_ ** 2) + 1e-6)
        for k in range(m[2] - 2, 0, -1):
            top = (S[:, :, k] < 0) & (S[:, :, k + 1] >= 0); hz_ = k * v2 + lo[2]; crown = 1.0 if hz_ > 40.8 or hz_ < 17.5 else 0.0; dep = np.where(top, crown * np.clip((up[:, :, k] - 0.45) / 0.35, 0, 1) * av * (2.5 if k * v2 > 30 else 1.5) * np.clip(nz, 0.5, 1.35), 0) / v2
            for q in range(int(dep.max()) + 1 if top.any() else 0): zz = min(k + 1 + q, m[2] - 1); W[:, :, zz] = np.maximum(W[:, :, zz], np.clip(dep - q, 0, 1))
            av = np.where(S[:, :, k] < 0, av * 0.55, np.minimum(1, av + 0.004))
        W = np.pad(W, 6); W = np.maximum(gf(np.maximum(W, 0), (0.75 / v2, 0.75 / v2, 0.45 / v2)) * 1.25, gf(np.maximum(W, 0), 0.38 / v2)); V, F, _, _ = marching_cubes(W, 0.40, spacing=(v2,) * 3); V, F = parts(V - 6 * v2, F[:, ::-1], 160); np.savez(os.path.join(hk.DATA, 'herm_snow.npz'), v=((V + lo) / 100).astype(f4), f=F.astype(np.int32)); print('snow', len(F), '%.0fs' % (time.time() - t0))
