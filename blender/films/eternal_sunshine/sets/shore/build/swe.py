"""one step of the shallow water equations (MUSCL, HLL, Audusse's well-balanced faces), 32 bit, faces once"""
import numpy as np, numba as nb
F = np.float32; g = F(9.81); EPS = F(1e-4); H = F(.5); Z = F(0); ONE = F(1)
@nb.njit(fastmath=True, inline='always')
def lim(a, b): return Z if a * b <= Z else (F(2) * a * b / (a + b))
@nb.njit(fastmath=True, inline='always')
def face(hLL, hL, hR, hRR, bLL, bL, bR, bRR, uL, vL, uR, vR):
    """-> mass, momentum along for the left cell, for the right cell, momentum across, and the water depths and floors just inside each cell (for the slope term)"""
    if hL < EPS and hR < EPS: return Z, H * g * hL * hL, H * g * hR * hR, Z, hL, bL, hR, bR
    eL = hL + bL; eR = hR + bR; sL = Z; tL = Z; sR = Z; tR = Z
    if hLL > EPS and hL > F(8) * EPS and hR > EPS: sL = H * lim(eL - hLL - bLL, eR - eL); tL = H * lim(hL - hLL, hR - hL)
    if hRR > EPS and hR > F(8) * EPS and hL > EPS: sR = H * lim(eR - eL, hRR + bRR - eR); tR = H * lim(hR - hL, hRR - hR)
    a1 = max(hL + tL, Z); a2 = max(hR - tR, Z); e1 = eL + sL; e2 = eR - sR; b1 = e1 - a1; b2 = e2 - a2; bs = max(b1, b2); h1 = max(e1 - bs, Z); h2 = max(e2 - bs, Z)
    c1 = np.sqrt(g * h1); c2 = np.sqrt(g * h2); a = min(min(uL - c1, uR - c2), Z); b = max(max(uL + c1, uR + c2), Z)
    if b - a < F(1e-6): fh = Z; fn = Z; ft = Z
    else:
        i = ONE / (b - a); q1 = h1 * uL; q2 = h2 * uR; fh = (b * q1 - a * q2 + a * b * (h2 - h1)) * i; fn = (b * (q1 * uL + H * g * h1 * h1) - a * (q2 * uR + H * g * h2 * h2) + a * b * (q2 - q1)) * i; ft = fh * (vL if fh > Z else vR)
    return fh, fn + H * g * (a1 * a1 - h1 * h1), fn + H * g * (a2 * a2 - h2 * h2), ft, a1, b1, a2, b2
@nb.njit(parallel=True, fastmath=True)
def step(h, p, q, B, k, n2, W, h2, p2, q2, h0, p0, q0, w0, w1, dt):
    """k = dt/dx, n2 = g * manning^2, W = work (10, ny, nx)"""
    ny, nx = h.shape
    for j in nb.prange(ny):
        for i in range(nx):
            a = h[j, i]
            if a > EPS: r = F(1.41421356) / np.sqrt(a * a * a * a + max(a * a * a * a, F(1e-12))) * a; W[0, j, i] = p[j, i] * r; W[1, j, i] = q[j, i] * r
            else: W[0, j, i] = Z; W[1, j, i] = Z
    for j in nb.prange(1, ny):                                      # faces between row j-1 and j
        jm = max(j - 2, 0); jp = min(j + 1, ny - 1)
        for i in range(nx):
            r = face(h[jm, i], h[j - 1, i], h[j, i], h[jp, i], B[jm, i], B[j - 1, i], B[j, i], B[jp, i], W[1, j - 1, i], W[0, j - 1, i], W[1, j, i], W[0, j, i])
            W[2, j, i] = r[0]; W[3, j, i] = r[1]; W[4, j, i] = r[2]; W[5, j, i] = r[3]; W[6, j, i] = r[4]; W[7, j, i] = r[5]; W[8, j, i] = r[6]; W[9, j, i] = r[7]
    for j in nb.prange(1, ny - 1):
        R = np.empty((nx + 1, 8), F)
        for i in range(nx):                                         # face between column i-1 and i
            a, b, c = (i - 2) % nx, (i - 1) % nx, (i + 1) % nx
            r = face(h[j, a], h[j, b], h[j, i], h[j, c], B[j, a], B[j, b], B[j, i], B[j, c], W[0, j, b], W[1, j, b], W[0, j, i], W[1, j, i])
            for m in range(8): R[i, m] = r[m]
        for m in range(8): R[nx, m] = R[0, m]
        for i in range(nx):
            rh = R[i, 0] - R[i + 1, 0] + W[2, j, i] - W[2, j + 1, i]
            rp = R[i, 2] - R[i + 1, 1] + H * g * (R[i, 6] + R[i + 1, 4]) * (R[i, 7] - R[i + 1, 5]) + W[5, j, i] - W[5, j + 1, i]
            rq = R[i, 3] - R[i + 1, 3] + W[4, j, i] - W[3, j + 1, i] + H * g * (W[8, j, i] + W[6, j + 1, i]) * (W[9, j, i] - W[7, j + 1, i])
            hn = w0 * h0[j, i] + w1 * (h[j, i] + k * rh); pn = w0 * p0[j, i] + w1 * (p[j, i] + k * rp); qn = w0 * q0[j, i] + w1 * (q[j, i] + k * rq)
            if hn < EPS: h2[j, i] = max(hn, Z); p2[j, i] = Z; q2[j, i] = Z
            else:
                s = np.sqrt(pn * pn + qn * qn) / hn; m_ = max(hn, F(.004)); f = ONE / (ONE + dt * w1 * n2 * s / (m_ * np.sqrt(np.sqrt(m_))))
                if s > F(7): f *= F(7) / s
                h2[j, i] = hn; p2[j, i] = pn * f; q2[j, i] = qn * f
    for i in range(nx):
        h2[0, i] = h2[1, i]; p2[0, i] = Z; q2[0, i] = Z; h2[ny - 1, i] = h2[ny - 2, i]; p2[ny - 1, i] = p2[ny - 2, i]; q2[ny - 1, i] = q2[ny - 2, i]
