"""cloth.py: thick wool on a grid of nu x nv points, position based in small steps, against round cones that move, a distance grid that stands, the ground, and itself"""
import numpy as np, numba as nb
from math import sqrt, floor
from ksolve import cone, hand_d
@nb.njit(fastmath=True, cache=True)
def gsample(D, lo, h, x, y, z):
    a, b, c = (x - lo[0]) / h, (y - lo[1]) / h, (z - lo[2]) / h; i, j, k = int(floor(a)), int(floor(b)), int(floor(c))
    if i < 0 or j < 0 or k < 0 or i >= D.shape[0] - 1 or j >= D.shape[1] - 1 or k >= D.shape[2] - 1: return 1.
    a -= i; b -= j; c -= k
    return ((D[i, j, k] * (1 - a) + D[i + 1, j, k] * a) * (1 - b) + (D[i, j + 1, k] * (1 - a) + D[i + 1, j + 1, k] * a) * b) * (1 - c) + ((D[i, j, k + 1] * (1 - a) + D[i + 1, j, k + 1] * a) * (1 - b) + (D[i, j + 1, k + 1] * (1 - a) + D[i + 1, j + 1, k + 1] * a) * b) * c
@nb.njit(fastmath=True, cache=True)
def pair(X, w, i, j, L, ks, kc):
    dx, dy, dz = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2]; d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; k = ks if d > L else kc
    if k == 0: return
    ws = w[i] + w[j]
    if ws == 0: return
    c = k * (d - L) / d / ws; a, b = w[i] * c, w[j] * c; X[i, 0] += a * dx; X[i, 1] += a * dy; X[i, 2] += a * dz; X[j, 0] -= b * dx; X[j, 1] -= b * dy; X[j, 2] -= b * dz
@nb.njit(fastmath=True, cache=True)
def grid_constraints(X, w, nu, nv, s, flip, kst, ksh, kb, shr, m, mr):
    N = nu * nv
    for q in range(N):
        n = N - 1 - q if flip else q; i, j = n % nu, n // nu
        if i + 1 < nu: pair(X, w, n, n + 1, s * shr, kst, kst * .55)
        if j + 1 < nv: pair(X, w, n, n + nu, s, kst, kst * .55)
        if i + 1 < nu and j + 1 < nv: pair(X, w, n, n + nu + 1, s * 1.41421, ksh, ksh); pair(X, w, n + 1, n + nu, s * 1.41421, ksh, ksh)
        if i + 2 < nu: pair(X, w, n, n + 2, s * 2 * .965, 0., kb)
        if j + 2 < nv: pair(X, w, n, n + 2 * nu, s * 2 * .965, 0., kb)
        if i + m < nu: pair(X, w, n, n + m, s * m * mr, 0., kb * .8)
        if j + m < nv: pair(X, w, n, n + m * nu, s * m * mr, 0., kb * .8)
@nb.njit(fastmath=True, cache=True)
def neighbours(X, nu, nv, r, out, cnt, ngrid):
    N = X.shape[0]; H = 1 << 17; head = np.full(H, -1, np.int64); nxt = np.empty(N, np.int64); ir = 1. / r
    for n in range(N):
        a, b, c = int(floor(X[n, 0] * ir)), int(floor(X[n, 1] * ir)), int(floor(X[n, 2] * ir)); k = ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & (H - 1); nxt[n] = head[k]; head[k] = n
    m = 0
    for n in range(N):
        a, b, c = int(floor(X[n, 0] * ir)), int(floor(X[n, 1] * ir)), int(floor(X[n, 2] * ir))
        for da in range(-1, 2):
            for db in range(-1, 2):
                for dc in range(-1, 2):
                    k = (((a + da) * 73856093) ^ ((b + db) * 19349663) ^ ((c + dc) * 83492791)) & (H - 1); q = head[k]
                    while q >= 0:
                        if q > n and (n >= ngrid or q >= ngrid or abs(n % nu - q % nu) > 2 or abs(n // nu - q // nu) > 2):
                            d = (X[n, 0] - X[q, 0]) ** 2 + (X[n, 1] - X[q, 1]) ** 2 + (X[n, 2] - X[q, 2]) ** 2
                            if d < r * r and m < out.shape[0]: out[m, 0] = n; out[m, 1] = q; m += 1
                        q = nxt[q]
    cnt[0] = m
@nb.njit(fastmath=True, cache=True)
def step(X, V, w, nu, nv, s, dt, nsub, C0, C1, bsk, thick, D, lo, h, gz, pins, P0, P1, xmin0, xmin1, xmax0, xmax1, dself, nb_, cnt, mu, damp, kst, ksh, kb, shr, m2, mr, extra, EL, EK, far):
    """nsub substeps while the body goes from cones C0 to C1 and the pins from P0 to P1"""
    N = X.shape[0]; Xp = np.empty_like(X); C = C0.copy(); Cp = C0.copy(); nc = C.shape[0]
    for it in range(nsub):
        u = (it + 1.) / nsub; Cp[:] = C; C[:] = C0 + (C1 - C0) * u; xmin = xmin0 + (xmin1 - xmin0) * u; xmax = xmax0 + (xmax1 - xmax0) * u
        for n in range(N):
            for a in range(3): Xp[n, a] = X[n, a]; V[n, a] *= damp
            if w[n] > 0:
                V[n, 2] -= 9.81 * dt; sp = sqrt(V[n, 0] ** 2 + V[n, 1] ** 2 + V[n, 2] ** 2); f = min(1., 1.6 / (sp + 1e-9))
                for a in range(3): V[n, a] *= f; X[n, a] += V[n, a] * dt
        for q in range(pins.shape[0]):
            for a in range(3): X[pins[q], a] = P0[q, a] + (P1[q, a] - P0[q, a]) * u
        grid_constraints(X, w, nu, nv, s, it % 2 == 1, kst, ksh, kb, shr, m2, mr)
        for e in range(extra.shape[0]): pair(X, w, extra[e, 0], extra[e, 1], EL[e], EK[e, 0], EK[e, 1])
        if dself > 0:
            if it % 6 == 0: neighbours(X, nu, nv, dself * 1.55, nb_, cnt, nu * nv)
            for e in range(cnt[0]):
                i, j = nb_[e, 0], nb_[e, 1]; dx, dy, dz = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2]; d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-12
                if d < dself:
                    ws = w[i] + w[j]
                    if ws == 0: continue
                    c = .8 * (d - dself) / d / ws; a, b = w[i] * c, w[j] * c; X[i, 0] += a * dx; X[i, 1] += a * dy; X[i, 2] += a * dz; X[j, 0] -= b * dx; X[j, 1] -= b * dy; X[j, 2] -= b * dz
                    for a_ in range(3):                                                                          # wool holds on to wool
                        r = ((X[j, a_] - Xp[j, a_]) - (X[i, a_] - Xp[i, a_])) * .12; X[i, a_] += r * w[i] / ws; X[j, a_] -= r * w[j] / ws
        bm = 0.
        for c in range(nc):
            for a in (0, 3): bm = max(bm, sqrt((C[c, a] - Cp[c, a]) ** 2 + (C[c, a + 1] - Cp[c, a + 1]) ** 2 + (C[c, a + 2] - Cp[c, a + 2]) ** 2))
        for n in range(N):
            if w[n] == 0: continue
            x, y, z = X[n, 0], X[n, 1], X[n, 2]
            best = 1e9; bi = 0; far[n] -= sqrt((x - Xp[n, 0]) ** 2 + (y - Xp[n, 1]) ** 2 + (z - Xp[n, 2]) ** 2) + bm
            if far[n] < 0:
                for c in range(nc):
                    d = cone(x, y, z, C[c])
                    if d < best: best = d; bi = c
                far[n] = best - thick - bsk * .5
            if best < thick + bsk * .5:
                d = hand_d(x, y, z, C, bsk, 1.0) - thick
                if d < 0:
                    e = .002; gx = hand_d(x + e, y, z, C, bsk, 1.) - hand_d(x - e, y, z, C, bsk, 1.); gy = hand_d(x, y + e, z, C, bsk, 1.) - hand_d(x, y - e, z, C, bsk, 1.); gzz = hand_d(x, y, z + e, C, bsk, 1.) - hand_d(x, y, z - e, C, bsk, 1.); g = sqrt(gx * gx + gy * gy + gzz * gzz) + 1e-12; mv = min(-d, .004); gx /= g; gy /= g; gzz /= g; x += gx * mv; y += gy * mv; z += gzz * mv
                    # friction against the part it lies on, which may itself be moving
                    A, B = C[bi], Cp[bi]; q = ((x - A[0]) * (A[3] - A[0]) + (y - A[1]) * (A[4] - A[1]) + (z - A[2]) * (A[5] - A[2])) / ((A[3] - A[0]) ** 2 + (A[4] - A[1]) ** 2 + (A[5] - A[2]) ** 2 + 1e-9); q = min(1., max(0., q)); bx = (A[0] - B[0]) * (1 - q) + (A[3] - B[3]) * q; by = (A[1] - B[1]) * (1 - q) + (A[4] - B[4]) * q; bz = (A[2] - B[2]) * (1 - q) + (A[5] - B[5]) * q
                    tx, ty, tz = x - Xp[n, 0] - bx, y - Xp[n, 1] - by, z - Xp[n, 2] - bz; nn = tx * gx + ty * gy + tz * gzz; tx -= nn * gx; ty -= nn * gy; tz -= nn * gzz; tl = sqrt(tx * tx + ty * ty + tz * tz) + 1e-12; f = min(1., mu * (-d) / tl + .02); x -= tx * f; y -= ty * f; z -= tz * f
            d = gsample(D, lo, h, x, y, z) - thick
            if d < 0:
                e = h * .5; gx = gsample(D, lo, h, x + e, y, z) - gsample(D, lo, h, x - e, y, z); gy = gsample(D, lo, h, x, y + e, z) - gsample(D, lo, h, x, y - e, z); gzz = gsample(D, lo, h, x, y, z + e) - gsample(D, lo, h, x, y, z - e); g = sqrt(gx * gx + gy * gy + gzz * gzz) + 1e-12; gx /= g; gy /= g; gzz /= g; mv = min(-d, .004); x += gx * mv; y += gy * mv; z += gzz * mv
                tx, ty, tz = x - Xp[n, 0], y - Xp[n, 1], z - Xp[n, 2]; nn = tx * gx + ty * gy + tz * gzz; tx -= nn * gx; ty -= nn * gy; tz -= nn * gzz; tl = sqrt(tx * tx + ty * ty + tz * tz) + 1e-12; f = min(1., mu * .8 * (-d) / tl + .02); x -= tx * f; y -= ty * f; z -= tz * f
            if z < gz + thick:
                dd = gz + thick - z; z = gz + thick; tx, ty = x - Xp[n, 0], y - Xp[n, 1]; tl = sqrt(tx * tx + ty * ty) + 1e-12; f = min(1., .9 * dd / tl + .05); x -= tx * f; y -= ty * f
            if x < xmin: x = xmin
            if x > xmax: x = xmax
            X[n, 0], X[n, 1], X[n, 2] = x, y, z
        for n in range(N):
            for a in range(3): V[n, a] = (X[n, a] - Xp[n, a]) / dt
class Cloth:
    def __init__(s, X, nu, nv, sp, bench, thick=.005, dself=None, extra=None, kst=.95, ksh=.22, kb=.35, shr=1.0, mu=.95, sub=22, ground=0.0, span=.066, mr=.91):
        s.X = X.copy(); s.V = np.zeros_like(X); s.w = np.ones(len(X)); s.nu, s.nv, s.s = nu, nv, sp; s.D, s.lo, s.h = bench['D'].astype(np.float32), bench['lo'].astype(float), float(bench['h']); s.thick = thick; s.dself = sp * .92 if dself is None else dself; s.nb = np.empty((len(X) * 24, 2), np.int64); s.cnt = np.zeros(1, np.int64); s.k = (kst, ksh, kb, shr, max(3, int(round(span / sp))), mr); s.mu, s.sub, s.g = mu, sub, ground; s.far = np.zeros(len(X))
        s.extra, s.EL, s.EK = extra if extra else (np.zeros((0, 2), np.int64), np.zeros(0), np.zeros((0, 2)))
    def frame(s, C0, C1, pins=(), P0=None, P1=None, xmin=(-9., -9.), damp=.995, sub=None, xmax=(9., 9.)):
        n = sub or s.sub; pins = np.asarray(pins, np.int64); z = np.zeros((0, 3)); step(s.X, s.V, s.w, s.nu, s.nv, s.s, 1 / 24 / n, n, C0, C1, .045, s.thick, s.D, s.lo, s.h, s.g, pins, z if P0 is None else P0, z if P1 is None else P1, xmin[0], xmin[1], xmax[0], xmax[1], s.dself, s.nb, s.cnt, s.mu, damp, *s.k, s.extra, s.EL, s.EK, s.far)
def quads(nu, nv):
    g = np.arange(nu * nv).reshape(nv, nu); return np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4)
