"""System Python: a software camera over the set's own far geometry (depth and what is seen at every pixel), AgX, and the colours of the hill's looks. Everything the air is judged with before it costs a GPU minute."""
import os, sys, math, numpy as np, numba as nb, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); G = os.path.dirname(os.path.dirname(ROOT)); HILL = os.path.join(G, 'assets', 'hill'); DATA = os.path.join(ROOT, 'data'); TMP = os.path.join(ROOT, 'tmp')
nb.set_num_threads(int(os.environ.get('NT', '4')))
MEX = -.38
CAMS = dict(r5behind=((0, 3.4, 1.35), (0, 0, .75), 35), behind=((0, 3.36, 1.345), (0, 0, .75), 35), alone=((0, 3.36, 1.345), (0, 0, .75), 35), stories=((0, 3.9, .92), (0, 0, 1.62), 24), wheel=((0, 3.9, .92), (0, 0, 1.62), 24), sun=((0, 3.5, 1.37), (0, 0, .77), 35), ridge=((-38, 6, 5.2), (0, 10.5, 2.3), 50), steps=((1.36, 1.10, 1.62), (MEX + .02, -.02, 1.16), 34), steps0=((2.0, 3.0, 1.62), (MEX + .06, 0, 1.14), 34),
            door=((11.9, 27.6, -.31), (9.9, 23.4, -.6), 28), gate=((2.10, 5.48, .83), (4.0, 8.55, 1.09), 42), setdown=((-2.95, -2.15, 1.02), (-.10, .15, .755), 28.5), setdown1=((-2.75, -2.30, 1.02), (-.22, .02, .73), 28.5), snowface=((-.04, -1.95, 1.13), (MEX, -.02, 1.245), 82), blue=((1.17, -1.69, 1.025), (-.09, .10, 1.03), 48), sing=((.52, -1.27, 1.12), (-.135, .06, 1.11), 58), pulls=((.59, -1.03, 1.12), (-.125, .10, 1.09), 52), tea=((.24, -.10, 1.18), (-.455, -.245, 1.035), 27), hold=((.40, -.40, 1.185), (-.455, -.215, 1.05), 34), title=((-.17, -1.44, .51), (-.27, -.44, .495), 85)); CAMS['main192'] = CAMS['main220'] = CAMS['alone']
def camera(name, W=1920, H=1080):
    p, a, l = CAMS[name] if isinstance(name, str) else name; p = np.array(p, float); f = np.array(a, float) - p; f /= np.linalg.norm(f); r = np.cross(f, [0, 0, 1.0]); r /= np.linalg.norm(r); u = np.cross(r, f); return dict(p=p, r=r, u=u, f=f, fx=l / 36 * W, W=W, H=H)
def rays(c):
    """unit directions of every pixel's centre"""
    x = (np.arange(c['W']) + .5 - c['W'] / 2) / c['fx']; y = -(np.arange(c['H']) + .5 - c['H'] / 2) / c['fx']; X, Y = np.meshgrid(x, y); d = c['f'] + X[..., None] * c['r'] + Y[..., None] * c['u']; return (d / np.linalg.norm(d, axis=-1, keepdims=True)).astype(np.float32)
@nb.njit(cache=True, fastmath=True)
def _raster(V, F, M, U, AL, p, r, u, f, fx, W, H, near):
    zb = np.full((H, W), 1e9, np.float32); kd = np.full((H, W), 255, np.uint8); nr = np.zeros((H, W, 3), np.float32); X = np.empty((4, 3), np.float64); P = np.empty((4, 2), np.float64)
    for i in range(F.shape[0]):
        ok = True
        for k in range(4):
            v = V[F[i, k]]; dx, dy, dz = v[0] - p[0], v[1] - p[1], v[2] - p[2]; z = dx * f[0] + dy * f[1] + dz * f[2]
            if z < near: ok = False; break
            X[k, 0] = dx * r[0] + dy * r[1] + dz * r[2]; X[k, 1] = dx * u[0] + dy * u[1] + dz * u[2]; X[k, 2] = z; P[k, 0] = W * .5 + fx * X[k, 0] / z; P[k, 1] = H * .5 - fx * X[k, 1] / z
        if not ok: continue
        x0 = min(P[0, 0], P[1, 0], P[2, 0], P[3, 0]); x1 = max(P[0, 0], P[1, 0], P[2, 0], P[3, 0]); y0 = min(P[0, 1], P[1, 1], P[2, 1], P[3, 1]); y1 = max(P[0, 1], P[1, 1], P[2, 1], P[3, 1])
        if x1 < 0 or y1 < 0 or x0 >= W or y0 >= H: continue
        a, b, c = V[F[i, 0]], V[F[i, 1]], V[F[i, 2]]; e1x, e1y, e1z = b[0] - a[0], b[1] - a[1], b[2] - a[2]; e2x, e2y, e2z = c[0] - a[0], c[1] - a[1], c[2] - a[2]; nx, ny, nz = e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x; nl = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-20
        if nx * (a[0] - p[0]) + ny * (a[1] - p[1]) + nz * (a[2] - p[2]) > 0: nl = -nl
        for t in range(2):
            i0, i1, i2 = 0, 1 + t, 2 + t; ax, ay, bx, by, cx, cy = P[i0, 0], P[i0, 1], P[i1, 0], P[i1, 1], P[i2, 0], P[i2, 1]; ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
            if abs(ar) < 1e-9: continue
            xa = max(0, int(math.floor(min(ax, bx, cx) - .5))); xb = min(W - 1, int(math.ceil(max(ax, bx, cx) - .5))); ya = max(0, int(math.floor(min(ay, by, cy) - .5))); yb = min(H - 1, int(math.ceil(max(ay, by, cy) - .5)))
            for y in range(ya, yb + 1):
                for x in range(xa, xb + 1):
                    px, py = x + .5, y + .5; w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / ar; w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / ar; w2 = 1 - w0 - w1
                    if w0 < 0 or w1 < 0 or w2 < 0: continue
                    q0, q1, q2 = w0 / X[i0, 2], w1 / X[i1, 2], w2 / X[i2, 2]; z = 1. / (q0 + q1 + q2)
                    if z >= zb[y, x]: continue
                    if M[i] >= 10:
                        uu = (q0 * U[i, i0, 0] + q1 * U[i, i1, 0] + q2 * U[i, i2, 0]) * z; vv = (q0 * U[i, i0, 1] + q1 * U[i, i1, 1] + q2 * U[i, i2, 1]) * z; T = AL[M[i] - 10]; s = T.shape[0]; ix = min(s - 1, max(0, int(uu * s))); iy = min(s - 1, max(0, int((1 - vv) * s)))
                        if T[iy, ix] < 80: continue
                    zb[y, x] = z; kd[y, x] = M[i]; nr[y, x, 0] = nx / nl; nr[y, x, 1] = ny / nl; nr[y, x, 2] = nz / nl
    return zb, kd, nr
def depth(name, W=1920, H=None, near=2.0):
    """distance along the ray (1e9: sky), what is seen (0 land 1 ice 2 village 3 hedge 4 near snow 10+ trees 255 sky), its normal"""
    H = H or W * 9 // 16; c = camera(name, W, H); fn = os.path.join(TMP, 'depth_%s_%d.npz' % (name, W))
    if os.path.exists(fn): d = np.load(fn); return c, d['D'], d['K'], d['N']
    g = np.load(os.path.join(DATA, 'geo.npz')); AL = np.stack([cv2.imread(os.path.join(HILL, 'textures', 'card_%s_albedo.png' % n), cv2.IMREAD_UNCHANGED)[..., 3] for n in ('bare_a', 'bare_b', 'bare_c', 'fir_a', 'clump_b', 'clump_f')]); z, k, n = _raster(g['V'], g['F'], g['M'], g['U'].astype(np.float32), AL, c['p'], c['r'], c['u'], c['f'], c['fx'], W, H, near); d = rays(c); D = np.where(z < 1e8, z / (d @ c['f'].astype(np.float32)), 1e9).astype(np.float32); np.savez(fn, D=D, K=k, N=n.astype(np.float16)); return c, D, k, n
# ---------------------------------------------------------------- AgX as Blender does it (data/agx.png), forward and back
_L = None
def _lut():
    global _L
    if _L is None: _L = cv2.imread(os.path.join(DATA, 'agx.png'), cv2.IMREAD_UNCHANGED)[::-1, :, ::-1].astype(np.float32).reshape(64, 64, 64, 3) / 65535.0
    return _L
def agx(x):
    """scene light -> what the film's PNG shows (0..1)"""
    from scipy.ndimage import map_coordinates
    L = _lut(); s = x.shape; q = (np.log2(np.maximum(x.reshape(-1, 3), 2.0 ** -14)) + 14) / 20 * 63; q = np.clip(q, 0, 63).T; return np.stack([map_coordinates(L[..., i], q, order=1, mode='nearest') for i in range(3)], -1).reshape(s)
def unagx(p, it=60):
    """a film PNG (0..1) back to scene light, by looking for it"""
    s = p.shape; q = p.reshape(-1, 3).astype(np.float32); u, inv = np.unique((q * 255 + .5).astype(np.uint8), axis=0, return_inverse=True); t = u.astype(np.float32) / 255; x = np.log2(np.maximum(t ** 2.2 * .8, 1e-4))
    for _ in range(it): x = x + np.clip((t - agx(2.0 ** x)) * 9.0, -1, 1); x = np.clip(x, -13.9, 5.9)
    return (2.0 ** x)[inv.ravel()].reshape(s)
def save(p, im): cv2.imwrite(p, (np.clip(im, 0, 1)[..., ::-1] * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93] if p.endswith('jpg') else [])
if __name__ == '__main__':
    import time
    for n in sys.argv[1:] or ['behind']: t = time.time(); c, D, K, N = depth(n); print(n, 'depth %.1fs' % (time.time() - t), 'sky %.3f' % (K == 255).mean(), np.bincount(K.ravel())[:16]); v = np.where(D < 1e8, np.clip(np.log(np.maximum(D, 1)) / np.log(18000), 0, 1), 1); cv2.imwrite(os.path.join(TMP, 'depth_%s.png' % n), (v * 255).astype(np.uint8))
