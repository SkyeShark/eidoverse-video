"""Waves on the beach: shallow water equations on the sea floor of ground.py (second order, wetting and drying), swell coming in, one loop of LOOP seconds.
With it travel the foam (made where the water breaks, slowly dying, left on the sand) and two sets of 'where was this water' offsets, so that the foam's lace moves with the water.
-> tex/swash/a_####.png (depth, foam, wet) and b_####.png (offsets, small). python swash.py"""
import os, sys, time
import numpy as np, numba as nb, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import ground as G
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(HERE, 'tex', 'swash'); os.makedirs(OUT, exist_ok=True)
FPS = 24; LOOP = 16.0; DX = .16; NX = int(round(G.LX / DX)); U0, U1 = G.SIM; NY = int(round((U1 - U0) / DX)); g = 9.81
x = G.X0 + (np.arange(NX) + .5) * DX; u = U0 + (np.arange(NY) + .5) * DX; X, U = np.meshgrid(x, u); B = G.beach(X, U).astype(np.float32)
# the swell: (periods in one loop, height / 2, waves along x in LX, phase)
from swash_waves import WAVES
D1 = G.SEA - G.profile(np.array([U1]))[0]; C1 = np.sqrt(g * D1)
def swell(X, dist, t):
    """height of the coming wave at a place `dist` metres before the edge of the pool (dist > 0: still outside)"""
    e = 0
    for n, a, m, p in WAVES: e = e + a * np.cos(2 * np.pi * n * (t / LOOP + dist / (C1 * LOOP)) * 1.0 + 2 * np.pi * m * (X - G.X0) / G.LX + p)
    return e + .10 * e * e / .15
R = np.clip((U - (U1 - 9)) / 9, 0, 1) ** 2 * .5; R[R < 1e-6] = 0
from swe import step
f32 = np.float32
@nb.njit(parallel=True, fastmath=True)
def carry(F, U, V, dt, dx, out):
    """what drifts with the water (semi-Lagrangian)"""
    ny, nx, n = F.shape
    for j in nb.prange(ny):
        for i in range(nx):
            y = min(max(j - V[j, i] * dt / dx, 0.0), ny - 1.001); xx = (i - U[j, i] * dt / dx) % nx; a = int(y); b = int(xx); fy = y - a; fx = xx - b; b1 = b + 1 if b < nx - 1 else 0
            for k in range(n): out[j, i, k] = (F[a, b % nx, k] * (1 - fx) + F[a, b1, k] * fx) * (1 - fy) + (F[a + 1, b % nx, k] * (1 - fx) + F[a + 1, b1, k] * fx) * fy
def run():
    h = np.maximum(G.SEA - B, 0).astype(f32); W = np.zeros((10, NY, NX), f32); p = np.zeros_like(h); q = np.zeros_like(h); T = [np.zeros_like(h) for _ in range(6)]; dist = U1 - U; dist = -(U1 - U)
    F = np.zeros((NY, NX, 6), f32); F2 = np.zeros_like(F); t = 0.0; SPIN = 2.5 * LOOP; nout = 0; N = int(LOOP * FPS); t0 = time.time(); dt = .0080; tf = .0; sub = 3; per = LOOP / 3; keep = []
    wet = np.zeros_like(h); k = 0; nxt = SPIN; end = SPIN + LOOP + 1.0
    while t < end - 1e-6:
        step(h, p, q, B, f32(dt / DX), f32(g * .020 ** 2), W, T[0], T[1], T[2], h, p, q, f32(0), f32(1), f32(dt)); step(T[0], T[1], T[2], B, f32(dt / DX), f32(g * .020 ** 2), W, T[3], T[4], T[5], h, p, q, f32(.5), f32(.5), f32(dt))
        h, T[3] = T[3], h; p, T[4] = T[4], p; q, T[5] = T[5], q; t += dt; k += 1
        e = swell(X[-70:], dist[-70:], t).astype(f32); D = G.SEA - B[-70:]; r = R[-70:].astype(f32); h[-70:] += r * (D + e - h[-70:]); q[-70:] += r * (-e * np.sqrt(g * D) * (1 + .5 * e / D) - q[-70:]); p[-70:] *= 1 - r
        if k % sub == 0:
            dts = dt * sub; m = h > 2e-3; Uu = np.where(m, p / np.maximum(h, 2e-3), 0); Vv = np.where(m, q / np.maximum(h, 2e-3), 0); carry(F, Uu.astype(f32), Vv.astype(f32), f32(dts), f32(DX), F2); F, F2 = F2, F
            dv = (np.roll(Uu, -1, 1) - np.roll(Uu, 1, 1)) / (2 * DX); dv[1:-1] += (Vv[2:] - Vv[:-2]) / (2 * DX); br = np.clip(-dv / np.sqrt(g / np.maximum(h, .06)) - .16, 0, 1.2) * (h > .012)
            f = F[..., 0]; f += dts * br * 13 * (1.25 - f); f *= np.exp(-dts / np.where(h > .05, 5.5, 4.2)); np.clip(f, 0, 1.2, out=f)
            F[..., 1] = np.maximum(F[..., 1] * np.exp(-dts / 1.1), np.clip(br * 3, 0, 1))                                        # the rolling front itself, fresh and thick
            F[..., 2] += dts * Uu; F[..., 3] += dts * Vv; F[..., 4] += dts * Uu; F[..., 5] += dts * Vv
            wet = np.maximum(wet * np.exp(-dts / 14.0), ss_(h, 5e-4, 3e-3))
            tl = (t - SPIN) % LOOP
            if (tl % per) < dts: F[..., 2:4] = 0
            if ((tl + per / 2) % per) < dts: F[..., 4:6] = 0
        if t >= nxt - 1e-9:
            n = int(round((t - SPIN) * FPS)); keep.append((h.astype(np.float32), F.astype(np.float32).copy(), wet.astype(np.float32))); nxt = SPIN + (n + 1) / FPS
            if n % 48 == 0: print('NOTE frame', n, 'max depth', round(float(h.max()), 2), 'run-up to u =', round(float(u[np.argmax((h > .002).any(1))]), 2), 'foam', round(float(F[..., 0].mean()), 3), 'time', round(time.time() - t0, 1), flush=True)
    return keep, N
def ss_(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
if __name__ == '__main__':
    K, N = run(); W = 24; hi = 0
    for n in range(N):
        h, F, w = K[n]
        if n < W and N + n < len(K): s = (n + .5) / W; h2, F2, w2 = K[N + n]; h = h * s + h2 * (1 - s); F = F.copy(); F[..., :2] = F[..., :2] * s + F2[..., :2] * (1 - s); w = w * s + w2 * (1 - s)       # the seam of the loop
        hi = max(hi, float(h.max())); a = np.zeros((NY, NX, 4), np.uint16); q8 = lambda v: np.round(np.clip(v, 0, 1) * 255) * 257
        a[..., 2] = np.round(np.sqrt(np.clip(h / 4, 0, 1)) * 16383) * 4; a[..., 1] = q8(F[..., 0] / 1.2); a[..., 0] = q8(w); a[..., 3] = q8(F[..., 1])                                                          # written blue, green, red: R depth, G foam, B wet, A front
        cv2.imwrite(f'{OUT}/a_{n + 1:04d}.png', a[::-1], [cv2.IMWRITE_PNG_COMPRESSION, 7])
        d = cv2.resize(F[..., 2:6], (NX // 3, NY // 3), interpolation=cv2.INTER_AREA); b = np.round(np.clip(d / 24 + .5, 0, 1) * 4095).astype(np.uint16) * 16; cv2.imwrite(f'{OUT}/b_{n + 1:04d}.png', b[::-1][..., [2, 1, 0, 3]], [cv2.IMWRITE_PNG_COMPRESSION, 7])      # R G = first pair, B A = second
    np.savez_compressed(os.path.join(HERE, 'data', 'swash_meta.npz'), nx=NX, ny=NY, dx=DX, u0=U0, u1=U1, loop=LOOP, fps=FPS, n=N); print('BUILT', N, 'frames', NX, 'x', NY, 'deepest', round(hi, 2)); print('DONE', round(sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) / 1e6, 1), 'MB')
