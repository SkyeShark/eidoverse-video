"""clay.py: modelling in clay by hand, stroke by stroke. A figure is a field of distances to its surface (metres, < 0 inside) on a fine grid; every stroke is laid on with a soft joint (k), cut out, or pressed in.
Because the surface is a field, normals, hollows, thickness and the glaze that pools in them can be read exactly at any point: the light meshes get their pages from it, no rays needed. x forwards, y to the left, z up; most figures are made on one side and mirrored (y = |y|). Runs on processor cores only."""
import math
import numba as nb
import numpy as np

def bent(q, r, k=8):
    """a smooth line through a few points with a radius (or any numbers) at each"""
    q = np.array(q, float); r = np.array(r, float).reshape(len(q), -1); P, S = [], []
    for i in range(len(q) - 1):
        a, b, c, d = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]
        for e in range(k): t = e / k; P.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); S.append(r[i] * (1 - t) + r[i + 1] * t)
    return np.array(P + [q[-1]]), np.array(S + [r[-1]])
def spiral(c, r0, r1, a0, turns, k=26, y1=0.):
    """a flat spiral in the x-z plane round c = (x, y, z), from radius r0 to r1"""
    a = np.linspace(0, 1, k); q = r0 + (r1 - r0) * a ** .85; t = a0 + turns * 2 * np.pi * a; return np.c_[c[0] + q * np.cos(t), c[1] + y1 * a, c[2] + q * np.sin(t)]
def rot(ax, ay, az):
    cx, sx, cy, sy, cz, sz = math.cos(ax), math.sin(ax), math.cos(ay), math.sin(ay), math.cos(az), math.sin(az); return np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1.]]) @ np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])

@nb.njit(fastmath=True, inline='always')
def _smin(f, d, k):
    if k > 0:
        h = max(k - abs(f - d), 0.) / k; return min(f, d) - h * h * h * k / 6
    return min(f, d)
@nb.njit(parallel=True, fastmath=True, cache=True)
def _limb(f, m, x, y, z, P, S, T, sc, k, cut, tag):
    n = len(P) - 1
    for i in nb.prange(len(x)):
        for j in range(len(y)):
            for l in range(len(z)):
                a, b, c = x[i], y[j], z[l]; X = T[0, 0] * a + T[0, 1] * b + T[0, 2] * c; Y = T[1, 0] * a + T[1, 1] * b + T[1, 2] * c; Z = T[2, 0] * a + T[2, 1] * b + T[2, 2] * c; d = 9.
                for q in range(n):
                    ex, ey, ez = P[q + 1, 0] - P[q, 0], P[q + 1, 1] - P[q, 1], P[q + 1, 2] - P[q, 2]; wx, wy, wz = X - P[q, 0], Y - P[q, 1], Z - P[q, 2]; t = (wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez + 1e-14); t = min(max(t, 0.), 1.)
                    wx -= t * ex; wy -= t * ey; wz -= t * ez; d = min(d, math.sqrt(wx * wx + wy * wy + wz * wz) - S[q] - (S[q + 1] - S[q]) * t)
                d *= sc; g = f[i, j, l]
                if cut: f[i, j, l] = -_smin(-g, d, k)
                else:
                    if tag > 0 and d < g: m[i, j, l] = tag
                    f[i, j, l] = _smin(g, d, k)
@nb.njit(parallel=True, fastmath=True, cache=True)
def _ball(f, m, x, y, z, C, r, R, k, cut, tag):
    for i in nb.prange(len(x)):
        for j in range(len(y)):
            for l in range(len(z)):
                a, b, c = x[i] - C[0], y[j] - C[1], z[l] - C[2]; X = (R[0, 0] * a + R[1, 0] * b + R[2, 0] * c) / r[0]; Y = (R[0, 1] * a + R[1, 1] * b + R[2, 1] * c) / r[1]; Z = (R[0, 2] * a + R[1, 2] * b + R[2, 2] * c) / r[2]
                k0 = math.sqrt(X * X + Y * Y + Z * Z); k1 = math.sqrt((X / r[0]) ** 2 + (Y / r[1]) ** 2 + (Z / r[2]) ** 2) + 1e-9; d = k0 * (k0 - 1) / k1; g = f[i, j, l]
                if cut: f[i, j, l] = -_smin(-g, d, k)
                else:
                    if tag > 0 and d < g: m[i, j, l] = tag
                    f[i, j, l] = _smin(g, d, k)
@nb.njit(parallel=True, fastmath=True, cache=True)
def _plate(f, m, x, y, z, V, y0, y1, rnd, k, cut, tag, taper):
    n = len(V)
    for i in nb.prange(len(x)):
        for l in range(len(z)):
            d, ins = 1e9, False; px, pz = x[i], z[l]
            for q in range(n):
                ax, az = V[q, 0], V[q, 1]; bx, bz = V[(q + 1) % n, 0], V[(q + 1) % n, 1]; ex, ez = bx - ax, bz - az; wx, wz = px - ax, pz - az; t = min(max((wx * ex + wz * ez) / (ex * ex + ez * ez + 1e-14), 0.), 1.); d = min(d, (wx - t * ex) ** 2 + (wz - t * ez) ** 2)
                if (az <= pz) != (bz <= pz) and px < ax + (pz - az) * ex / (bz - az): ins = not ins
            d = math.sqrt(d); d = -d if ins else d; th = (y1 - y0) / 2
            if taper > 0: th = th * (1 - math.exp(-max(-d, 0.) / taper) * .82)      # the slab swells from its edge inwards like a cushion
            d += rnd
            for j in range(len(y)):
                e = abs(y[j] - (y0 + y1) / 2) - th + rnd; v = math.sqrt(max(d, 0.) ** 2 + max(e, 0.) ** 2) + min(max(d, e), 0.) - rnd; g = f[i, j, l]
                if cut: f[i, j, l] = -_smin(-g, v, k)
                else:
                    if tag > 0 and v < g: m[i, j, l] = tag
                    f[i, j, l] = _smin(g, v, k)

class Clay:
    def __init__(s, lo, hi, h, mirror=True):
        """lo, hi: corners of the block (metres); h: size of a grid cell"""
        s.h, s.mirror = h, mirror; lo, hi = np.array(lo, float), np.array(hi, float)
        if mirror: lo[1] = -3 * h
        s.lo = lo; s.n = np.ceil((hi - lo) / h).astype(int) + 1; s.f = np.full(tuple(s.n), 9., np.float32); s.m = np.zeros(tuple(s.n), np.uint8); s.ax = [(lo[i] + h * np.arange(s.n[i])).astype(np.float32) for i in range(3)]; s.log = []
    def _box(s, lo, hi, pad):
        a = np.clip(np.floor((np.array(lo) - pad - s.lo) / s.h).astype(int), 0, s.n); b = np.clip(np.ceil((np.array(hi) + pad - s.lo) / s.h).astype(int) + 1, 0, s.n); return None if (b <= a).any() else tuple(slice(int(p), int(q)) for p, q in zip(a, b))
    def _pts(s, V):
        V = np.array(V, float); return V
    def ball(s, c, r, k=.01, turn=(0, 0, 0), op='add', tag=0, lod=None):
        """an ellipsoid with half axes r (one number or three), turned"""
        r = np.array([r] * 3 if np.isscalar(r) else r, float); q = r.max(); sl = s._box(np.array(c) - q, np.array(c) + q, k + 2 * s.h + .3 * q)
        if op == 'add': s.log.append(dict(kind='ball', c=np.array(c, float), r=r, R=np.array(rot(*turn), float), k=k, size=float(np.sort(r)[1]), mid=abs(c[1]) < 1e-4, lod=lod))
        if sl is not None: _ball(s.f[sl], s.m[sl], *[s.ax[i][sl[i]] for i in range(3)], np.array(c, float), r, np.array(rot(*turn), float), float(k), op == 'cut', tag)
        return s
    def limb(s, pts, r, k=.01, flat=1., side=(0, 1, 0), op='add', smooth=True, tag=0, n=8, lod=None):
        """a bar through pts with radius r at each; flat < 1: pressed flat across `side` (a direction): a ribbon, a lock of hair, a fin"""
        r = [r] * len(pts) if np.isscalar(r) else r; op == 'add' and s.log.append(dict(kind='limb', P=[tuple(p) for p in pts], r=[float(q) for q in r], k=k, flat=flat, side=side, smooth=smooth, size=float(max(r)), mid=max(abs(p[1]) for p in pts) < 1e-4, lod=lod)); P, S = bent(pts, r, n if max(r) < .02 else 2 * n) if smooth and len(pts) > 2 else (np.array(pts, float), np.array(r, float).reshape(len(pts), -1)); S = S[:, 0]; T = np.eye(3); sl = s._box(P.min(0) - S.max(), P.max(0) + S.max(), k + 2 * s.h)
        if sl is None: return s
        if flat != 1.: g = np.array(side, float); g /= np.linalg.norm(g); T = np.eye(3) + (1 / flat - 1) * np.outer(g, g); P = P @ T
        _limb(s.f[sl], s.m[sl], *[s.ax[i][sl[i]] for i in range(3)], P, S.astype(float), T, 1. if flat == 1. else min(1., .45 + .55 * flat), float(k), op == 'cut', tag); return s
    def plate(s, V, y0, y1, k=.004, rnd=.004, op='add', tag=0, smooth=0, taper=0., ladder=None, lod=None):
        """a flat shape cut out of a slab: outline V in x, z between y0 and y1, edges rounded by rnd; taper: swells from its edge inwards"""
        V = np.array(V, float); ladder = ladder or ([[0, 3], [1, 2]] if len(V) == 4 else None); op == 'add' and ladder and s.log.append(dict(kind='plate', V=V.copy(), y0=y0, y1=y1, k=k, ladder=ladder, smooth=bool(smooth), size=float(min(y1 - y0, np.ptp(V, 0).max()) * .5), mid=abs(y0 + y1) < 1e-4, lod=lod)); V = smooth_loop(V, smooth) if smooth else V; sl = s._box((V[:, 0].min(), y0, V[:, 1].min()), (V[:, 0].max(), y1, V[:, 1].max()), k + rnd + 2 * s.h)
        if sl is not None: _plate(s.f[sl], s.m[sl], *[s.ax[i][sl[i]] for i in range(3)], V, float(y0), float(y1), float(rnd), float(k), op == 'cut', tag, float(taper))
        return s
    def cut(s, how, *a, **k): return getattr(s, how)(*a, op='cut', **k)
    def groove(s, pts, r, k=.002, **q): return s.limb(pts, r, k, op='cut', **q)
    def press(s, fun, lo, hi, amp, reach=None, only=0):
        """raises a pattern on the surface inside a box (amp < 0: presses it in): fun(X, Y, Z) -> height 0..1, amp metres"""
        sl = s._box(lo, hi, 0.)
        if sl is None: return s
        X, Y, Z = np.meshgrid(*[s.ax[i][sl[i]] for i in range(3)], indexing='ij', sparse=True); f = s.f[sl]; near = np.clip(1.4 - np.abs(f) / (reach or (4 * abs(amp) + 3 * s.h)), 0, 1); near = near * (s.m[sl] == only) if only else near; s.f[sl] = f - amp * fun(X, Y, Z) * near; return s
    def soften(s, r):
        from scipy import ndimage as nd
        s.f = nd.gaussian_filter(np.clip(s.f, -.05, .05), r / s.h, mode='nearest'); return s
    def full(s):
        """both halves"""
        if not s.mirror: return s.f, s.lo.copy(), s.m
        j0 = 3; a, m = s.f[:, j0:, :], s.m[:, j0:, :]; lo = s.lo.copy(); lo[1] = -(a.shape[1] - 1) * s.h; return np.concatenate([a[:, :0:-1, :], a], 1), lo, np.concatenate([m[:, :0:-1, :], m], 1)
def smooth_loop(V, k): n = len(V); W = np.array([V[i % n] for i in range(-1, n + 2)]); P, _ = bent(W, np.zeros(len(W)), k); return P[k:-k - 1]
def scales(U, V, w, h, power=.8):
    """overlapping scales: U runs from the root to the free edge (tail to head reversed as needed), V across; one is w wide and h long. 0 under its neighbour, 1 at the free round edge"""
    best = np.zeros(np.broadcast(U, V).shape, np.float32); r = np.floor(U / h)
    for j in (0, 1, 2):      # the scale rooted j rows further back may still cover this place
        rr = r - j; v = V / w - .5 * np.mod(rr, 2); v = v - np.round(v); u = U / h - rr; tip = .85 + .75 * np.sqrt(np.maximum(0, 1 - (2 * v) ** 2)); t = u / tip; z = np.where((t <= 1) & (np.abs(v) < .5), np.maximum(t, 0) ** power * (.55 + .45 * (1 - (2 * v) ** 2)), 0); best = np.where((best == 0) & (z > 0) if j == 0 else z > best, z, best)
    return best
def mesh(f, lo, h):
    from skimage.measure import marching_cubes
    v, t, _, _ = marching_cubes(f, 0.); return v * h + lo, t[:, ::-1]

# ================================================================================================ looking at it: a small camera of its own
@nb.njit(fastmath=True, inline='always')
def _tri(f, x, y, z):
    nx, ny, nz = f.shape; x = min(max(x, 0.), nx - 1.001); y = min(max(y, 0.), ny - 1.001); z = min(max(z, 0.), nz - 1.001); i, j, k = int(x), int(y), int(z); a, b, c = x - i, y - j, z - k
    return (((f[i, j, k] * (1 - c) + f[i, j, k + 1] * c) * (1 - b) + (f[i, j + 1, k] * (1 - c) + f[i, j + 1, k + 1] * c) * b) * (1 - a) + ((f[i + 1, j, k] * (1 - c) + f[i + 1, j, k + 1] * c) * (1 - b) + (f[i + 1, j + 1, k] * (1 - c) + f[i + 1, j + 1, k + 1] * c) * b) * a)
@nb.njit(fastmath=True, inline='always')
def _at(f, lo, h, x, y, z): return _tri(f, (x - lo[0]) / h, (y - lo[1]) / h, (z - lo[2]) / h)
@nb.njit(parallel=True, fastmath=True, cache=True)
def _march(f, lo, h, O, D, R, U, W, H, half, L):
    N, A, M, Q = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32), np.zeros((H, W), nb.boolean), np.zeros((H, W), np.float32); hx, hy, hz = lo[0] + h * (f.shape[0] - 1), lo[1] + h * (f.shape[1] - 1), lo[2] + h * (f.shape[2] - 1)
    for r in nb.prange(H):
        for c in range(W):
            u, v = (c + .5) / W * 2 - 1, (1 - (r + .5) / H * 2) * H / W; o = O + R * (u * half) + U * (v * half); t0, t1 = -1e9, 1e9
            for a in range(3):
                l_ = lo[a]; q_ = hx if a == 0 else hy if a == 1 else hz
                if abs(D[a]) < 1e-9:
                    if o[a] < l_ or o[a] > q_: t0 = 1e9
                else:
                    ta = (l_ - o[a]) / D[a]; tb = (q_ - o[a]) / D[a]; t0 = max(t0, min(ta, tb)); t1 = min(t1, max(ta, tb))
            t = t0 + 1e-6
            if t0 >= t1: continue
            hit = False
            for _ in range(1500):
                p = o + D * t; d = _tri(f, (p[0] - lo[0]) / h, (p[1] - lo[1]) / h, (p[2] - lo[2]) / h)
                if d < .15 * h: hit = True; break
                t += min(max(d * .7, .3 * h), 1.7 * h)
                if t > t1: break
            if not hit: continue
            px = p[0]; py = p[1]; pz = p[2]; n0 = _at(f, lo, h, px + h, py, pz) - _at(f, lo, h, px - h, py, pz); n1 = _at(f, lo, h, px, py + h, pz) - _at(f, lo, h, px, py - h, pz); n2 = _at(f, lo, h, px, py, pz + h) - _at(f, lo, h, px, py, pz - h); ln = math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) + 1e-9; n0 /= ln; n1 /= ln; n2 /= ln; ao = 1.
            for q in range(1, 7): s_ = h * 1.6 * q * q ** .35; ao -= max(0., s_ - _at(f, lo, h, px + n0 * s_, py + n1 * s_, pz + n2 * s_)) / s_ * .30 / q ** .5
            sh = 1.; s_ = 3 * h
            for _ in range(110):
                d = _at(f, lo, h, px + n0 * h * 2 + L[0] * s_, py + n1 * h * 2 + L[1] * s_, pz + n2 * h * 2 + L[2] * s_); sh = min(sh, .5 + .5 * d / (.06 * s_ + 1e-9))
                if sh < 0: break
                s_ += min(max(abs(d) * .8, h), 2.2 * h)
                if s_ > .8: break
            M[r, c] = True; N[r, c, 0] = n0; N[r, c, 1] = n1; N[r, c, 2] = n2; A[r, c] = max(0., ao); Q[r, c] = max(0., sh)
    return N, A, M, Q
def look(f, lo, h, views, size=700, half=None, centre=None):
    """grey glazed clay from several sides: views = [(turn, height), ...] in degrees, 0 = seen from its left side (y+), 90 = from the front (x+). Returns one row of pictures"""
    c = np.array(centre if centre is not None else lo + h * (np.array(f.shape) - 1) / 2, float); half = half or .54 * h * max(f.shape[0], f.shape[2]); out = []
    for az, el in views:
        a, e = math.radians(az), math.radians(el); d = -np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)]); r = np.cross(d, [0, 0, 1.]); r /= np.linalg.norm(r); u = np.cross(r, d); L = -d * .55 + u * .75 - r * .55; L /= np.linalg.norm(L); N, A, M, Q = _march(f, lo.astype(float), h, c - d * 5., d, r, u, size, size, half, L); hv = L - d; hv /= np.linalg.norm(hv); df = np.clip(N @ L, 0, 1) * Q; sp = np.clip(N @ hv, 0, 1) ** 60 * Q; fr = (1 - np.clip(N @ -d, 0, 1)) ** 4; sky = .5 + .5 * N[..., 2]
        im = (np.array([.42, .40, .37]) * (df * .95)[..., None] + np.array([.16, .18, .21]) * (A * sky)[..., None] + np.array([.10, .08, .07]) * A[..., None]) + (sp * .5 + fr * .10 * A)[..., None]; im = np.where(M[..., None], im, [.045, .050, .060]); out.append(np.clip(im, 0, 1) ** (1 / 2.2))
    return (np.concatenate(out, 1) * 255).astype(np.uint8)
