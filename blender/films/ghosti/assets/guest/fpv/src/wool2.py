"""wool2.py: guest_coat/src/wool.py for a coat worn on both arms: it knows the shapes of two knitted cuffs.  heavy wool cloth, position based in small steps (XPBD), SI units. Triangles know their grain (warp and weft stiff, shear soft), edges resist bending as a 3 mm melton does,
the cloth has thickness against itself, round cones that move (arms, body), a dense field of points with normals (a knitted mitten, a blanket), a plane; wool holds on to wool (friction)."""
import numpy as np, numba as nb
from math import sqrt, floor
J = dict(fastmath=True, cache=True)
@nb.njit(**J)
def cone(x, y, z, C):
    dx, dy, dz = C[3] - C[0], C[4] - C[1], C[5] - C[2]; t = ((x - C[0]) * dx + (y - C[1]) * dy + (z - C[2]) * dz) / (dx * dx + dy * dy + dz * dz + 1e-12); t = min(1., max(0., t)); ex, ey, ez = x - C[0] - t * dx, y - C[1] - t * dy, z - C[2] - t * dz; return sqrt(ex * ex + ey * ey + ez * ez) - (C[6] + (C[7] - C[6]) * t)
@nb.njit(**J)
def cones(x, y, z, C, k):
    d = 1e9
    for i in range(C.shape[0]): e = cone(x, y, z, C[i]); h = max(k - abs(d - e), 0.) / k; d = min(d, e) - h * h * k * .25
    return d
@nb.njit(**J)
def cones_c(x, y, z, C, k, near):
    """the same for the few cones near this point"""
    d = 1e9
    for q in range(near.shape[0]):
        i = near[q]
        if i < 0: break
        e = cone(x, y, z, C[i]); h = max(k - abs(d - e), 0.) / k; d = min(d, e) - h * h * k * .25
    return d
@nb.njit(**J)
def tube(x, y, z, A, R, y0, dy, ya, yb):
    """distance outside a star-shaped tube given as radii over its own y and the angle round it (A: its place, local -> world)"""
    px, py, pz = x - A[0, 3], y - A[1, 3], z - A[2, 3]; lx, ly, lz = A[0, 0] * px + A[1, 0] * py + A[2, 0] * pz, A[0, 1] * px + A[1, 1] * py + A[2, 1] * pz, A[0, 2] * px + A[1, 2] * py + A[2, 2] * pz
    e = max(ya - ly, ly - yb); v = min(max((min(max(ly, ya), yb) - y0) / dy, 0.), R.shape[0] - 1.001); r = sqrt(lx * lx + lz * lz) + 1e-9; na = R.shape[1]; t = (np.arctan2(lz, lx) / 6.283185307179586 + 1.) * na; j = int(t); f = t - j; j0 = j % na; j1 = (j + 1) % na; i = int(v); g = v - i; q = (R[i, j0] * (1 - f) + R[i, j1] * f) * (1 - g) + (R[i + 1, j0] * (1 - f) + R[i + 1, j1] * f) * g; d = r - q
    return d if e <= 0 else sqrt(max(d, 0.) ** 2 + e * e) if d > 0 or e > .004 else max(d, -.004 + e)
@nb.njit(**J)
def tubes(x, y, z, A, R, y0, dy, yr):
    d = 1e9
    for i in range(A.shape[0]): d = min(d, tube(x, y, z, A[i], R[i], y0, dy, yr[i, 0], yr[i, 1]))
    return d
@nb.njit(**J)
def grid_build(P, n, ir, head, nxt, H):
    head[:] = -1
    for i in range(n):
        k = ((int(floor(P[i, 0] * ir)) * 73856093) ^ (int(floor(P[i, 1] * ir)) * 19349663) ^ (int(floor(P[i, 2] * ir)) * 83492791)) & (H - 1); nxt[i] = head[k]; head[k] = i
@nb.njit(**J)
def self_pairs(X, r, ring, rs, head, nxt, H, out):
    """pairs closer than r that are not neighbours in the cloth (ring: each point's own surroundings, sorted)"""
    ir = 1. / r; N = X.shape[0]; grid_build(X, N, ir, head, nxt, H); m = 0
    for n in range(N):
        a, b, c = int(floor(X[n, 0] * ir)), int(floor(X[n, 1] * ir)), int(floor(X[n, 2] * ir))
        for da in range(-1, 2):
            for db in range(-1, 2):
                for dc in range(-1, 2):
                    q = head[(((a + da) * 73856093) ^ ((b + db) * 19349663) ^ ((c + dc) * 83492791)) & (H - 1)]
                    while q >= 0:
                        if q > n:
                            d = (X[n, 0] - X[q, 0]) ** 2 + (X[n, 1] - X[q, 1]) ** 2 + (X[n, 2] - X[q, 2]) ** 2
                            if d < r * r:
                                near = False
                                for e in range(rs[n], rs[n + 1]):
                                    if ring[e] == q: near = True; break
                                if not near and m < out.shape[0]: out[m, 0] = n; out[m, 1] = q; m += 1
                        q = nxt[q]
    return m
@nb.njit(**J)
def step(X, V, w, T, Di, TA, E4, EK, EA, L2, LL, LK, pin, P0, P1, C0, C1, kc, Q0, Q1, QN0, QN1, qth, th, mu, gz, zbox, A0, A1, TR0, TR1, tY, tr, dt, nsub, damp, grav, ds, ring, rs, head, nxt, H, pairs, cnt, sfr, cand, W0, W1, bone, qm, muq):
    """one frame in nsub steps: the cones go from C0 to C1, the pins from P0 to P1, the point field from Q0 to Q1. bone: the cone each point's air moves with"""
    N = X.shape[0]; Xp = np.empty_like(X); C = C0.copy(); Cp = C0.copy(); nq = Q0.shape[0]; Q = Q0.copy(); QN = QN0.copy(); At = A0.copy(); Ap = A0.copy(); TR = TR0.copy(); Hq = head.shape[0]; HQ = 1 << (13 if nq < 9000 else 17); qh = np.full(HQ, -1, np.int64); qn = np.empty(max(nq, 1), np.int64); rq = .009; irq = 1 / rq; near = np.full(N, -1, np.int64)
    for it in range(nsub):
        u = (it + 1.) / nsub; Cp[:] = C; C[:] = C0 + (C1 - C0) * u; Ap[:] = At; At[:] = A0 + (A1 - A0) * u; TR[:] = TR0 + (TR1 - TR0) * u; dq = 1. / nsub
        for i in range(nq):
            for a in range(3): Q[i, a] = Q0[i, a] + (Q1[i, a] - Q0[i, a]) * u; QN[i, a] = QN0[i, a] + (QN1[i, a] - QN0[i, a]) * u
        for n in range(N):
            for a in range(3): Xp[n, a] = X[n, a]
            if w[n] > 0:
                c = bone[n]                                                                   # the air inside the sleeve moves with the arm: speed is damped against it
                for a in range(3):
                    vb = ((C1[c, a] - C0[c, a]) * (1 - W0[n]) + (C1[c, a + 3] - C0[c, a + 3]) * W0[n]) / (nsub * dt); V[n, a] = vb + (V[n, a] - vb) * damp
                V[n, 2] -= grav * dt; sp = sqrt(V[n, 0] ** 2 + V[n, 1] ** 2 + V[n, 2] ** 2); f = min(1., 3.0 / (sp + 1e-9))
                for a in range(3): X[n, a] += V[n, a] * f * dt
        for q in range(pin.shape[0]):
            for a in range(3): X[pin[q], a] = P0[q, a] + (P1[q, a] - P0[q, a]) * u
        M = T.shape[0]; fl = it % 2 == 1; i2 = 1. / (dt * dt)
        for q0 in range(M):
            q = M - 1 - q0 if fl else q0; i, j, k = T[q, 0], T[q, 1], T[q, 2]; a, b, c, d = Di[q, 0], Di[q, 1], Di[q, 2], Di[q, 3]; w0, w1, w2 = w[i], w[j], w[k]
            e1x, e1y, e1z, e2x, e2y, e2z = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2], X[k, 0] - X[i, 0], X[k, 1] - X[i, 1], X[k, 2] - X[i, 2]
            for s in range(2):                                                                # weft, then warp
                p, r = (a, c) if s == 0 else (b, d); fx, fy, fz = e1x * p + e2x * r, e1y * p + e2y * r, e1z * p + e2z * r; L = sqrt(fx * fx + fy * fy + fz * fz) + 1e-12; Cc = L - 1; al = TA[q, s] * i2 * (1. if Cc > 0 else 2.0); den = w1 * p * p + w2 * r * r + w0 * (p + r) ** 2 + al; lm = -Cc / den / L; g1, g2, g0 = lm * p * w1, lm * r * w2, -lm * (p + r) * w0
                X[j, 0] += g1 * fx; X[j, 1] += g1 * fy; X[j, 2] += g1 * fz; X[k, 0] += g2 * fx; X[k, 1] += g2 * fy; X[k, 2] += g2 * fz; X[i, 0] += g0 * fx; X[i, 1] += g0 * fy; X[i, 2] += g0 * fz; h1, h2 = g1 - g0, g2 - g0; e1x += h1 * fx; e1y += h1 * fy; e1z += h1 * fz; e2x += h2 * fx; e2y += h2 * fy; e2z += h2 * fz
            ux, uy, uz, vx, vy, vz = e1x * a + e2x * c, e1y * a + e2y * c, e1z * a + e2z * c, e1x * b + e2x * d, e1y * b + e2y * d, e1z * b + e2z * d; Cc = ux * vx + uy * vy + uz * vz
            x1, y1, z1, x2, y2, z2 = a * vx + b * ux, a * vy + b * uy, a * vz + b * uz, c * vx + d * ux, c * vy + d * uy, c * vz + d * uz; x0, y0, z0 = -x1 - x2, -y1 - y2, -z1 - z2; den = w1 * (x1 * x1 + y1 * y1 + z1 * z1) + w2 * (x2 * x2 + y2 * y2 + z2 * z2) + w0 * (x0 * x0 + y0 * y0 + z0 * z0) + TA[q, 2] * i2; lm = -Cc / den
            X[j, 0] += lm * w1 * x1; X[j, 1] += lm * w1 * y1; X[j, 2] += lm * w1 * z1; X[k, 0] += lm * w2 * x2; X[k, 1] += lm * w2 * y2; X[k, 2] += lm * w2 * z2; X[i, 0] += lm * w0 * x0; X[i, 1] += lm * w0 * y0; X[i, 2] += lm * w0 * z0
        M = E4.shape[0]
        for q0 in range(M):
            q = M - 1 - q0 if fl else q0; i, j, k, l = E4[q, 0], E4[q, 1], E4[q, 2], E4[q, 3]; a, b, c, d = EK[q, 0], EK[q, 1], EK[q, 2], EK[q, 3]; den = w[i] * a * a + w[j] * b * b + w[k] * c * c + w[l] * d * d
            if den == 0: continue
            den = 1. / (den + EA[q] * i2)
            for s in range(3): Cc = (X[i, s] * a + X[j, s] * b + X[k, s] * c + X[l, s] * d) * den; X[i, s] -= w[i] * a * Cc; X[j, s] -= w[j] * b * Cc; X[k, s] -= w[k] * c * Cc; X[l, s] -= w[l] * d * Cc
        for q in range(L2.shape[0]):                                                          # ties: long threads that must not stretch, or things sewn on
            i, j = L2[q, 0], L2[q, 1]; dx, dy, dz = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2]; d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; ws = w[i] + w[j]
            if ws == 0 or (d < LL[q] and LK[q, 1] == 0): continue
            c = LK[q, 0 if d > LL[q] else 1] * (d - LL[q]) / d / ws; X[i, 0] += w[i] * c * dx; X[i, 1] += w[i] * c * dy; X[i, 2] += w[i] * c * dz; X[j, 0] -= w[j] * c * dx; X[j, 1] -= w[j] * c * dy; X[j, 2] -= w[j] * c * dz
        if ds > 0:
            if it % 5 == 0: cnt[0] = self_pairs(X, ds * 1.5, ring, rs, head, nxt, H, pairs)
            for e in range(cnt[0]):
                i, j = pairs[e, 0], pairs[e, 1]; lim = ds * .5 + (th[i] + th[j]) * .5 if False else max(ds, th[i] + th[j]); dx, dy, dz = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2]; d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-12
                if d < lim:
                    ws = w[i] + w[j]
                    if ws == 0: continue
                    c = max(.6 * (d - lim), -.0006) / d / ws; X[i, 0] += w[i] * c * dx; X[i, 1] += w[i] * c * dy; X[i, 2] += w[i] * c * dz; X[j, 0] -= w[j] * c * dx; X[j, 1] -= w[j] * c * dy; X[j, 2] -= w[j] * c * dz
                    for a in range(3): r = ((X[j, a] - Xp[j, a]) - (X[i, a] - Xp[i, a])) * sfr; X[i, a] += r * w[i] / ws; X[j, a] -= r * w[j] / ws
        if nq > 0:
            if it % 5 == 0: grid_build(Q, nq, irq, qh, qn, HQ)
            for n in range(N):
                if w[n] == 0 or qm[n] == 0: continue
                x, y, z = X[n, 0], X[n, 1], X[n, 2]; a, b, c = int(floor(x * irq)), int(floor(y * irq)), int(floor(z * irq)); bd = 1e9; bi = -1
                for da in range(-1, 2):
                    for db in range(-1, 2):
                        for dc in range(-1, 2):
                            q = qh[(((a + da) * 73856093) ^ ((b + db) * 19349663) ^ ((c + dc) * 83492791)) & (HQ - 1)]
                            while q >= 0:
                                d = (x - Q[q, 0]) ** 2 + (y - Q[q, 1]) ** 2 + (z - Q[q, 2]) ** 2
                                if d < bd: bd = d; bi = q
                                q = qn[q]
                if bi >= 0 and bd < .012 ** 2:
                    nx, ny, nz = QN[bi, 0], QN[bi, 1], QN[bi, 2]; s = (x - Q[bi, 0]) * nx + (y - Q[bi, 1]) * ny + (z - Q[bi, 2]) * nz - (qth + th[n])
                    if s < 0:
                        mv = min(-s, .003 * qm[n]); x += nx * mv; y += ny * mv; z += nz * mv; tx, ty, tz = x - Xp[n, 0] - (Q1[bi, 0] - Q0[bi, 0]) * dq, y - Xp[n, 1] - (Q1[bi, 1] - Q0[bi, 1]) * dq, z - Xp[n, 2] - (Q1[bi, 2] - Q0[bi, 2]) * dq; nn = tx * nx + ty * ny + tz * nz; tx -= nn * nx; ty -= nn * ny; tz -= nn * nz; tl = sqrt(tx * tx + ty * ty + tz * tz) + 1e-12; f = min(1., muq * mv / tl); X[n, 0] = x - tx * f; X[n, 1] = y - ty * f; X[n, 2] = z - tz * f
        for i0 in range(A0.shape[0] and N):
            if w[i0] == 0: continue
            x, y, z = X[i0, 0], X[i0, 1], X[i0, 2]
            near_ = False
            for q in range(0, At.shape[0], 4):
                if (x - At[q, 0, 3]) ** 2 + (y - At[q, 1, 3]) ** 2 + (z - At[q, 2, 3]) ** 2 < .0225: near_ = True
            if not near_: continue
            d = tubes(x, y, z, At, TR, tY[0], tY[1], tr) - th[i0]
            if d < 0:
                e = .001; gx, gy, gzz = tubes(x + e, y, z, At, TR, tY[0], tY[1], tr) - tubes(x - e, y, z, At, TR, tY[0], tY[1], tr), tubes(x, y + e, z, At, TR, tY[0], tY[1], tr) - tubes(x, y - e, z, At, TR, tY[0], tY[1], tr), tubes(x, y, z + e, At, TR, tY[0], tY[1], tr) - tubes(x, y, z - e, At, TR, tY[0], tY[1], tr); g = sqrt(gx * gx + gy * gy + gzz * gzz) + 1e-12; gx /= g; gy /= g; gzz /= g; mv = min(-d, .004); x += gx * mv; y += gy * mv; z += gzz * mv
                b = 0; be = 1e9
                for q in range(At.shape[0]):
                    dq_ = tube(x, y, z, At[q], TR[q], tY[0], tY[1], tr[q, 0], tr[q, 1])
                    if dq_ < be: be = dq_; b = q
                B = At[b]; D = Ap[b]; px, py, pz = x - B[0, 3], y - B[1, 3], z - B[2, 3]; lx, ly, lz = B[0, 0] * px + B[1, 0] * py + B[2, 0] * pz, B[0, 1] * px + B[1, 1] * py + B[2, 1] * pz, B[0, 2] * px + B[1, 2] * py + B[2, 2] * pz
                tx, ty_, tz = x - Xp[i0, 0] - (B[0, 0] - D[0, 0]) * lx - (B[0, 1] - D[0, 1]) * ly - (B[0, 2] - D[0, 2]) * lz - (B[0, 3] - D[0, 3]), y - Xp[i0, 1] - (B[1, 0] - D[1, 0]) * lx - (B[1, 1] - D[1, 1]) * ly - (B[1, 2] - D[1, 2]) * lz - (B[1, 3] - D[1, 3]), z - Xp[i0, 2] - (B[2, 0] - D[2, 0]) * lx - (B[2, 1] - D[2, 1]) * ly - (B[2, 2] - D[2, 2]) * lz - (B[2, 3] - D[2, 3])
                nn = tx * gx + ty_ * gy + tz * gzz; tx -= nn * gx; ty_ -= nn * gy; tz -= nn * gzz; tl = sqrt(tx * tx + ty_ * ty_ + tz * tz) + 1e-12; f = min(1., (mu + .5) * mv / tl); X[i0, 0] = x - tx * f; X[i0, 1] = y - ty_ * f; X[i0, 2] = z - tz * f
        for n in range(N):
            if w[n] == 0: continue
            x, y, z = X[n, 0], X[n, 1], X[n, 2]; d = cones_c(x, y, z, C, kc, cand[n]) - th[n]
            if d < 0:
                e = .0015; gx, gy, gzz = cones_c(x + e, y, z, C, kc, cand[n]) - cones_c(x - e, y, z, C, kc, cand[n]), cones_c(x, y + e, z, C, kc, cand[n]) - cones_c(x, y - e, z, C, kc, cand[n]), cones_c(x, y, z + e, C, kc, cand[n]) - cones_c(x, y, z - e, C, kc, cand[n]); g = sqrt(gx * gx + gy * gy + gzz * gzz) + 1e-12; gx /= g; gy /= g; gzz /= g; mv = min(-d, .004); x += gx * mv; y += gy * mv; z += gzz * mv; best = 1e9; bi = 0
                for c0 in range(cand.shape[1]):
                    c = cand[n, c0]
                    if c < 0: break
                    e = cone(x, y, z, C[c])
                    if e < best: best = e; bi = c
                A, B = C[bi], Cp[bi]; q = ((x - A[0]) * (A[3] - A[0]) + (y - A[1]) * (A[4] - A[1]) + (z - A[2]) * (A[5] - A[2])) / ((A[3] - A[0]) ** 2 + (A[4] - A[1]) ** 2 + (A[5] - A[2]) ** 2 + 1e-12); q = min(1., max(0., q)); tx, ty, tz = x - Xp[n, 0] - ((A[0] - B[0]) * (1 - q) + (A[3] - B[3]) * q), y - Xp[n, 1] - ((A[1] - B[1]) * (1 - q) + (A[4] - B[4]) * q), z - Xp[n, 2] - ((A[2] - B[2]) * (1 - q) + (A[5] - B[5]) * q); nn = tx * gx + ty * gy + tz * gzz; tx -= nn * gx; ty -= nn * gy; tz -= nn * gzz; tl = sqrt(tx * tx + ty * ty + tz * tz) + 1e-12; f = min(1., mu * mv / tl); x -= tx * f; y -= ty * f; z -= tz * f
            if z < gz + th[n] and zbox[0] < x < zbox[1] and zbox[2] < y < zbox[3]:
                mv = min(gz + th[n] - z, .004); z += mv; tx, ty = x - Xp[n, 0], y - Xp[n, 1]; tl = sqrt(tx * tx + ty * ty) + 1e-12; f = min(1., .6 * mv / tl); x -= tx * f; y -= ty * f
            X[n, 0], X[n, 1], X[n, 2] = x, y, z
        for n in range(N):
            for a in range(3): V[n, a] = (X[n, a] - Xp[n, a]) / dt
def rings(T, n, uv_len, r):
    """each point's surroundings in the cloth out to the distance r along it: pairs that never repel each other"""
    from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import dijkstra
    e = np.concatenate([np.stack([T[:, i], T[:, (i + 1) % 3]], 1) for i in range(3)]); L = np.concatenate([uv_len[:, i] for i in range(3)]); G = csr_matrix((L, (e[:, 0], e[:, 1])), (n, n)); G = G.maximum(G.T); out, s = [], [0]
    for k in range(0, n, 2000):
        D = dijkstra(G, indices=np.arange(k, min(n, k + 2000)), limit=r)
        for i in range(len(D)): q = np.where(D[i] < r)[0]; out.append(q); s.append(s[-1] + len(q))
    return np.concatenate(out).astype(np.int64), np.array(s, np.int64)
class Wool:
    """T: triangles (welded points); uv: (m, 3, 2) each triangle's corners in the flat pattern, metres; stiff: a factor per triangle for bending (hems, seams); rho kg/m2; B bending N m"""
    def __init__(s, X, T, uv, th, rho=.60, B=5.5e-5, kw=(900., 1100., 60.), stiff=None, heavy=None, ds=.005, mu=.45, sfr=.25, sub=26, damp=.985, grav=9.81, kc=.02):
        s.X = np.array(X, float); s.V = np.zeros_like(s.X); s.T = T.astype(np.int64); n, m = len(X), len(T); d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; A = np.abs(det) * .5; s.Di = np.stack([d2[:, 1], -d2[:, 0], -d1[:, 1], d1[:, 0]], 1) / det[:, None]; s.TA = np.stack([1 / (k * A) for k in kw], 1); st = np.ones(m) if stiff is None else stiff; hv = np.ones(m) if heavy is None else heavy
        ms = np.zeros(n); [np.add.at(ms, T[:, i], rho * A * hv / 3) for i in range(3)]; s.w = 1 / np.maximum(ms, 1e-7); s.area = A
        S = {}                                                                                 # hinges
        for q, t in enumerate(s.T):
            for i in range(3): a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; S.setdefault((min(a, b), max(a, b)), []).append((q, i, c))
        E4, EK, EA = [], [], []
        def cot(u, v): return (u @ v) / (abs(u[0] * v[1] - u[1] * v[0]) + 1e-12)
        for (a, b), h in S.items():
            if len(h) != 2: continue
            K = np.zeros(4); Ar = 0; ks = []
            for z, (q, i, c) in enumerate(h):
                ids = [s.T[q, i], s.T[q, (i + 1) % 3]]; p = uv[q]; pa, pb, pc = (p[i], p[(i + 1) % 3], p[(i + 2) % 3]) if ids[0] == a else (p[(i + 1) % 3], p[i], p[(i + 2) % 3]); ca, cb = cot(pb - pa, pc - pa), cot(pa - pb, pc - pb); K[0] += cb; K[1] += ca; K[2 + z] = -(ca + cb); Ar += A[q]; ks.append(st[q])
            E4.append((a, b, h[0][2], h[1][2])); EK.append(K); EA.append(Ar / (3 * B * max(ks)))
        s.E4, s.EK, s.EA = np.array(E4, np.int64), np.array(EK), np.array(EA); L = np.stack([np.linalg.norm(uv[:, i] - uv[:, (i + 1) % 3], axis=1) for i in range(3)], 1); s.ring, s.rs = rings(s.T, n, L, ds * 2.2); s.th = np.broadcast_to(np.asarray(th, float), (n,)).copy(); s.ds, s.mu, s.sfr, s.sub, s.damp, s.g, s.kc = ds, mu, sfr, sub, damp, grav, kc
        s.H = 1 << 16; s.head = np.full(s.H, -1, np.int64); s.nxt = np.empty(n, np.int64); s.pairs = np.empty((n * 30, 2), np.int64); s.cnt = np.zeros(1, np.int64); s.L2, s.LL, s.LK = np.zeros((0, 2), np.int64), np.zeros(0), np.zeros((0, 2)); s.t = np.zeros(n); s.bone = np.zeros(n, np.int64); s.qm = np.ones(n); s.muq = mu
    def ties(s, pairs, L, k): s.L2 = np.concatenate([s.L2, np.asarray(pairs, np.int64).reshape(-1, 2)]); s.LL = np.concatenate([s.LL, np.broadcast_to(np.asarray(L, float), (len(pairs),))]); s.LK = np.concatenate([s.LK, np.broadcast_to(np.asarray(k, float), (len(pairs), 2))])
    def frame(s, C0, C1, pin=(), P0=None, P1=None, Q=None, gz=-9., zbox=(-9., 9., -9., 9.), sub=None, damp=None, dt=1 / 24, tube=None):
        n = sub or s.sub; z = np.zeros((0, 3)); pin = np.asarray(pin, np.int64); Q0, Q1, N0, N1, qt = Q if Q is not None else (z, z, z, z, 0.)
        d = np.stack([_near(s.X, C0[c]) for c in range(len(C0))]); s.bone = d[:, 0].argmin(0).astype(np.int64); s.t = d[s.bone, 1, np.arange(len(s.X))]; o = np.argsort(d[:, 0], axis=0)[:6].T; v = np.take_along_axis(d[:, 0].T, o, 1); cand = np.where(v < v[:, :1] + .035 + s.kc, o, -1).astype(np.int64)
        step(s.X, s.V, s.w, s.T, s.Di, s.TA, s.E4, s.EK, s.EA, s.L2, s.LL, s.LK, pin, z if P0 is None else P0, z if P1 is None else P1, C0, C1, s.kc, Q0, Q1, N0, N1, qt, s.th, s.mu, gz, np.array(zbox, float), *(tube if tube is not None else (np.zeros((0, 4, 4)), np.zeros((0, 4, 4)), np.zeros((0, 2, 2)), np.zeros((0, 2, 2)), np.zeros(2), np.zeros((0, 2)))), dt / n, n, damp or s.damp, s.g, s.ds, s.ring, s.rs, s.head, s.nxt, s.H, s.pairs, s.cnt, s.sfr, cand, s.t, s.t, s.bone, s.qm, float(s.muq))
def _near(X, C): d = C[3:6] - C[:3]; t = np.clip(((X - C[:3]) @ d) / (d @ d + 1e-12), 0, 1); return np.stack([np.linalg.norm(X - C[:3] - t[:, None] * d, axis=1) - (C[6] + (C[7] - C[6]) * t), t])
def normals(X, T): n = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); N = np.zeros_like(X); [np.add.at(N, T[:, i], n) for i in range(3)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
