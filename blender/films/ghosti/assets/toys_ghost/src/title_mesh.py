"""THE LAST SHOT'S SMALL THINGS: a twelve-pointed snowflake of clear ice and how it comes down, six plain letters, a little snow. World metres (the wooden bench's own)."""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import os, sys, numpy as np, cv2
sys.path.append(GH + '/film')                         # (behind this folder: it has a cams.py of its own)
from kit import *
import moves as M
from tx import fbm, soft_noise
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R0 = 22.5; LAND = 261.95; ROW = M.ROW
Z = lambda x, y: np.full(np.shape(x), M.TOP) if np.ndim(x) else M.TOP                      # the beam's top
# ------------------------------------------------------------------------------------------------ the crystal
def arm_maps(px=40):
    """half an arm lying along +x: how thick, how frosted, how far outside"""
    hexa = lambda x, y, r: Polygon([(x + r * np.cos(a), y + r * np.sin(a)) for a in np.radians(np.arange(6) * 60)]); r = 4.35; c = R0 - r; body = unary_union([hexa(c, 0, r), Polygon([(0, -1.55), (7, -1.10), (15.2, -.95), (15.2, .95), (7, 1.10), (0, 1.55)])] + [hexa(x, s * y, q) for s in (-1, 1) for x, y, q in ((12.9, 1.75, 1.55), (10.1, 1.45, 1.05), (7.9, 1.25, .75))]); W, H = int(25 * px), int(14 * px); m = np.zeros((H, W), np.uint8); q = lambda g: (((np.asarray(g) + [1, 7]) * px) * 16).astype(np.int32); cv2.fillPoly(m, [q(body.exterior.coords)], 255, cv2.LINE_8, 4); din = cv2.distanceTransform(m, cv2.DIST_L2, 5) / px; dout = cv2.distanceTransform(255 - m, cv2.DIST_L2, 5) / px
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); x = x / px - 1; y = y / px - 7; rib = lambda d, w: np.clip(1 - np.abs(d) / w, 0, 1); hx = lambda x0, r_: np.maximum(np.abs(y) / np.cos(np.pi / 6), np.abs(y) * .5 / np.cos(np.pi / 6) + np.abs(x - x0) ) / r_
    h = hx(c, r); plate_ = h < 1; rim = np.clip(1 - din / .75, 0, 1); t = .84 + .34 * rib(din - .42, .42); t = np.where(plate_, t - .20 * np.clip((din - .8) / .5, 0, 1), t); t += .62 * rib(y, .42) * (x < R0 - 1.2) + .16 * rib(np.abs(y) - .95, .16) * (x > 2) * (x < 14)
    a0 = np.arctan2(np.abs(y), x - (c - 1.9)); ra = np.hypot(x - (c - 1.9), y)
    for a in (28, 52, 78): t += .17 * rib(ra * np.sin(a0 - np.radians(a)), .30) * (ra > 1.0) * plate_ * (din > .7)
    for q_ in (1.6, 3.0): t += .10 * rib(ra - q_, .30) * plate_ * (din > .7)                        # nothing on it is finer than a pixel of the picture (0.29 mm), or it crawls
    d3 = np.hypot(x, y); t = np.where(d3 < 3.6, np.maximum(t, 1.55 - .16 * np.floor(d3 / .8)), t); lim = 2 * .42 * np.sqrt(np.clip(1 - (1 - np.clip(din / .42, 0, 1)) ** 2, 0, 1)); t = np.minimum(t, lim * 1.35 + np.clip(din - .42, 0, 9) * 3); t = np.where(m > 0, t, -2.0 * dout); t = cv2.GaussianBlur(t.astype(np.float32), (0, 0), .15 * px); fr = (m > 0) * np.clip(1.0 * np.clip(1 - din / .34, 0, 1) + .55 * rib(y, .26) + .30 * (d3 < 3) , 0, 1); return t.astype(np.float32), fr.astype(np.float32), px
def star(g=.140):
    from skimage.measure import marching_cubes
    t, fr, px = arm_maps(); n = int(R0 * 1.04 / g); ax = np.arange(-n, n + 1) * g; X, Y = np.meshgrid(ax, ax, indexing='ij'); rho, th = np.hypot(X, Y), np.degrees(np.arctan2(Y, X)); q = np.random.default_rng(12); zz = np.arange(-1.75, 1.76, g * .9); F = np.full((len(ax), len(ax), len(zz)), 9.0, np.float32); FR = np.zeros_like(X); S_ = np.full((*X.shape, 2), -9.0, np.float32)
    for c, z0 in ((0, -.50), (1, .50)):
        a = th - 15 - 30 * c; k = np.floor((a + 30) / 60).astype(int) % 6; f = (a + 30) % 60 - 30; gr = 1 + .018 * q.normal(size=6)[k]; r_ = rho / gr; u, v = r_ * np.cos(np.radians(f)), r_ * np.sin(np.radians(f)); mx, my = ((u + 1) * px).astype(np.float32), ((v + 7) * px).astype(np.float32); tt = cv2.remap(t, mx, my, cv2.INTER_LINEAR, borderValue=-4.0); FR = np.maximum(FR, cv2.remap(fr, mx, my, cv2.INTER_LINEAR, borderValue=0)); F = np.minimum(F, np.abs(zz[None, None] - z0) - tt[..., None] / 2)
    V, T, N, _ = marching_cubes(F, 0.0, spacing=(g, g, g * .9)); V = V + [ax[0], ax[0], zz[0]]; i, j = ((V[:, 0] - ax[0]) / g).round().astype(int).clip(0, len(ax) - 1), ((V[:, 1] - ax[0]) / g).round().astype(int).clip(0, len(ax) - 1); frost = FR[i, j]; fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); vn = np.zeros_like(V); [np.add.at(vn, T[:, q_], fn) for q_ in range(3)]; vn = norm(vn); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); dg = np.maximum(np.bincount(E.ravel(), minlength=len(V)), 1)[:, None]
    for _ in range(5): a = np.stack([np.bincount(E[:, 0], vn[E[:, 1], q_], len(V)) + np.bincount(E[:, 1], vn[E[:, 0], q_], len(V)) for q_ in range(3)], 1); vn = norm(.4 * vn + .6 * a / dg)
    N = -vn * np.sign((vn * N).sum(1, keepdims=True) + 1e-9); P = Part(); P.add(np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1), np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1), np.c_[T, T[:, 2]], np.stack([frost, np.abs(V[:, 2]) / 1.7], 1), 'ice'); return P
def rock(t):
    """after it lands it rolls from point to point and comes to rest: degrees, + to the right"""
    A = ((0, 13.5), (.17, -9.5), (.33, 6.2), (.46, -3.8), (.57, 2.2), (.66, -1.1), (.74, .5), (.81, 0)); s = t - LAND
    if s >= A[-1][0]: return 0.0
    for (a, u), (b, v) in zip(A, A[1:]):
        if s <= b: q = (s - a) / (b - a); return u + (v - u) * (.5 - .5 * np.cos(np.pi * q))
def star_matrix(t):
    rz = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1.0]]); ry = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); rx = lambda a: np.array([[1.0, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); xs, ys = M.STAR * .001, ROW * .001; r = R0 * .001; ph = np.radians(rock(max(t, LAND))); sg = 1 if ph >= 0 else -1; tip = np.array([xs + sg * r * np.sin(np.radians(15)), ys, Z(xs, ys) - .0002]); a = np.radians(15) - abs(ph); cen = tip - np.array([sg * r * np.sin(a), 0, -r * np.cos(a)]); yaw = np.radians(-9 + 5 * np.exp(-max(0, t - LAND) * 4) * np.cos(9 * max(0, t - LAND)) - 0)
    if t < LAND: s = LAND - t; h = .150 * s + .055 * s * s; sway = min(1, s / .5); cen = cen + [.016 * np.sin(2.3 * s) * sway + .02 * s, -.012 * s, h]; yaw += np.radians(150 * s + 26 * s * s); ph = ph + np.radians(9 * np.sin(2.6 * s) * sway); T_ = rx(np.radians(-11 * np.sin(1.9 * s) * sway))
    else: T_ = np.eye(3)
    Mx = np.eye(4); Mx[:3, :3] = rz(yaw) @ T_ @ ry(ph); Mx[:3, 3] = cen; return Mx
# ------------------------------------------------------------------------------------------------ the letters, a little snow
def letters():
    """where the letters stand: the middle of each foot on the beam's top, and their size (mm); the g's tail hangs in the mortise"""
    import press as PR
    out = {}
    for ch, x in PR.setting('ghosti', 60.0, M.XG, 0, 'l'): x0, y0, x1, y1 = PR.shp(PR.letter(ch, 60.0, 0, 0)).bounds; out[ch] = ((round((x + (x0 + x1) / 2) * .001, 4), ROW * .001, M.TOP), (x1 - x0, y1 - y0))
    return out
def snow():
    """what the night left on the beam before the g: a crust a few millimetres deep, round at the beam's edges, thinning out to the left, pressed where somebody has sat"""
    from scipy.ndimage import gaussian_filter as gf
    X0, X1, Y0, Y1 = -426.0, -349.0, M.BEAM[2] * 1000 + .3, M.BEAM[3] * 1000 - .3; nx, ny = 280, 176; X, Y = np.meshgrid(np.linspace(X0, X1, nx), np.linspace(Y0, Y1, ny), indexing='ij'); g = lambda s_, k: (lambda a: a / a.std())(gf(np.random.default_rng(k).normal(size=(nx, ny)), s_ / ((X1 - X0) / nx), mode='nearest')); q = g(6.5, 3), g(2.6, 4), g(1.1, 5)
    w = .55 * q[0] + .32 * q[1] + .12 * q[2]; d = np.minimum.reduce([Y - Y0 - 1.1 + .7 * w, Y1 - Y - 1.8 + 1.2 * w, X1 - X - 1.1 + .7 * w, (X - X0) * .34 - 5.6 + 2.0 * w, (X - X0) * .5 - 4 + .5 * w]); h = 2.3 * np.sqrt(1 - (1 - np.clip(d / 3.4, 0, 1)) ** 2) * (1 + .07 * q[0] + .05 * q[1]) - .25; h -= .95 * np.exp(-((X - M.SIT) ** 2 / 300 + (Y - M.GROW) ** 2 / 210)) * np.clip(h / 1.4, 0, 1); h = gf(h, .8) + .05 * q[2] * np.clip(h, 0, 1)
    P = np.stack([X * .001, Y * .001, M.TOP + h * .001], -1); N = norm(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); i, j = np.meshgrid(np.arange(nx - 1), np.arange(ny - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); f = np.stack([i * ny + j, (i + 1) * ny + j, (i + 1) * ny + j + 1, i * ny + j + 1], 1); keep = (h.ravel()[f] > -.2).any(1); S = Part(); S.add(P.reshape(-1, 3) * 1000, N.reshape(-1, 3), f[keep], np.stack([X.ravel(), Y.ravel()], 1) / 80, 'snow'); return S
def grains(fr, n=34):
    """a few crystals knocked up where it lands; they fall back and stay"""
    q = np.random.default_rng(77); o = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1.0], [0, 0, -1]]); f0 = np.array([(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]); V = []; F = np.concatenate([f0 + 6 * k for k in range(n)]); xs, ys = M.STAR * .001, ROW * .001; side = q.choice([-1, 1], n); x0 = side * q.uniform(3, 9, n) * .001; v = np.stack([side * abs(q.normal(size=n)) * .055 + .02 * q.normal(size=n), .045 * q.normal(size=n) - .01, q.uniform(.12, .34, n)], 1); sz = q.uniform(.16, .42, n) * .001; t0 = q.uniform(0, .035, n); sp = q.normal(size=(n, 3)) * 14; sh = q.uniform(.5, 1.3, (n, 6, 1)) * o
    for f in fr:
        s = np.maximum(0, (f - 1) / 24 - LAND - t0); G_ = 3.4; at = lambda u: np.stack([xs + x0 + v[:, 0] * u, ys + v[:, 1] * u, v[:, 2] * u - .5 * G_ * u * u], 1); T = 2 * v[:, 2] / G_ + .02; lo = M.land_z(*at(T)[:, :2].T) - M.TOP; T = np.where(lo < -.01, (v[:, 2] + np.sqrt(v[:, 2] ** 2 - 2 * G_ * np.minimum(lo, 0))) / G_, T); u = np.minimum(s, T); p = at(u); p[:, 2] = M.TOP + np.maximum(p[:, 2], lo) + np.where(lo < -.01, .0003, .0016); an = sp * u[:, None]; c, d = np.cos(an[:, 0]), np.sin(an[:, 0]); e, g = np.cos(an[:, 2]), np.sin(an[:, 2]); q3 = np.zeros((n, 3, 3)); q3[:, 0, 0] = e; q3[:, 0, 1] = -g * c; q3[:, 0, 2] = g * d; q3[:, 1, 0] = g; q3[:, 1, 1] = e * c; q3[:, 1, 2] = -e * d; q3[:, 2, 1] = d; q3[:, 2, 2] = c; V.append((np.einsum('nij,nkj->nki', q3, sh * sz[:, None, None]) + p[:, None]).reshape(-1, 3))
    return np.array(V, np.float32), np.c_[F, F[:, 2]].astype(np.int32)
class TShot:
    def __init__(s): s.name, s.f0, s.f1, s.l, s.n = 'cam_title', 6145, 6361, 85, 5.6
    def _k(s, t):
        import cams; return cams.path(t, ((256.0, (-.558, .484, .665)), (258.5, (-.541, .484, .62)), (260.5, (-.318, .492, .585)), (262.4, (-.250, .488, .565)), (266, (-.246, .487, .55))))
    def at(s, t): k = s._k(t); return np.array([k[0], ROW * .001, k[1]])
    def pos(s, t): k = s._k(t); return s.at(t) + np.array([.10, -1.0, 0]) / np.hypot(.10, 1) * k[2] * s.l / 36 + [0, 0, .022]
    def focus(s, t, g): return np.array([k for k in g(t)]) + [0, -.018, .008]
def shots(): return [TShot()]
def export(D, pack):
    pack(D, 'star', star()); pack(D, 'snow', snow()); L = letters(); D['letters'] = np.array(list(L))
    for ch, (at, size) in L.items(): D[f'at|{ch}'] = np.array(at); D[f'size|{ch}'] = np.array(size)
    fr = np.arange(6210, 6362); D['star|f'] = fr; D['star|M'] = np.array([star_matrix((f - 1) / 24) for f in fr]); g = np.arange(6288, 6308); V, F = grains(g); D['grains|f'], D['grains|V'], D['grains|F'] = g, V, F
    for ch in L: print('PLACE', ch, np.round(L[ch][0], 4), 'size mm', np.round(L[ch][1], 1))
    print('PLACE *', np.round(D['star|M'][-1][:3, 3], 4))
