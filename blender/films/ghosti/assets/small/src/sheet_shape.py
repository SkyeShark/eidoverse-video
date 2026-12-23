"""sheet_shape.py (plain Python): how a sheet of 160 g paper hangs on that very wall. A thin plate on four pins, resting on the boards and the
nail heads it covers (tmp/wall.npz, measured by measure.py), a little curled from having lain under a rubbing hand -> tex/sheet_shape.npz
   X, Y (m, the sheet's own frame), Z (m, the back of the paper), pins (x, y, z)"""
import math, os
import numpy as np
from scipy import sparse as sp
from scipy.sparse.linalg import spsolve
from scipy.interpolate import RegularGridInterpolator, RectBivariateSpline
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W, H = .64, .30
PLACE = (2.7012, -.52, 1.60); TURN = math.radians(-1.6)                          # world: where the lead hangs it (his y, z and turn; the x that touches this wall)
PINS = [(-.3055, .1372), (.3068, .1358), (-.3042, -.1366), (.2835, -.1105)]       # the last one stands back from its corner: that corner curls
CURL = dict(corner=(W / 2, -H / 2), lift=.0104, start=.012)                       # the corner's tip comes forward by this much; the bend starts this far behind the pin
def wall():
    z = np.load(os.path.join(ROOT, 'tmp', 'wall.npz')); D = z['D']; f = RegularGridInterpolator((z['zs'], z['ys']), np.where(np.isfinite(D), D, 2.71), bounds_error=False, fill_value=2.7019, method='nearest'); c, s = math.cos(TURN), math.sin(TURN)
    return lambda x, y: (PLACE[0] - f(np.stack([PLACE[2] + s * x + c * y, PLACE[1] - (c * x - s * y)], -1)))
def solve(h=.004):
    nx, ny = int(round(W / h)) + 1, int(round(H / h)) + 1; x, y = np.linspace(-W / 2, W / 2, nx), np.linspace(-H / 2, H / 2, ny); X, Y = np.meshgrid(x, y); obs = wall()(X, Y) + .00012; n = nx * ny; ix = np.arange(n).reshape(ny, nx)
    # nail heads are small: let a node feel the highest thing within half a cell
    w = wall(); obs = np.max([w(X + a * h, Y + b * h) for a in np.linspace(-.62, .62, 9) for b in np.linspace(-.62, .62, 9)], 0) + .00035; obs = np.maximum(obs, -.0022)
    def second(axis):                                                              # curvature along one axis (free edges: no equation there)
        r, c, v = [], [], []; k = 0; J = ix if axis else ix.T
        for a, b, d in zip(J[:, :-2].ravel(), J[:, 1:-1].ravel(), J[:, 2:].ravel()): r += [k] * 3; c += [a, b, d]; v += [1, -2, 1]; k += 1
        return sp.csr_matrix((v, (r, c)), (k, n)), J[:, 1:-1].ravel()
    Dxx, ixx = second(1); Dyy, iyy = second(0); r, c, v = [], [], []; k = 0
    for a, b, d, e in zip(ix[:-1, :-1].ravel(), ix[:-1, 1:].ravel(), ix[1:, :-1].ravel(), ix[1:, 1:].ravel()): r += [k] * 4; c += [a, b, d, e]; v += [1, -1, -1, 1]; k += 1
    Dxy = sp.csr_matrix((v, (r, c)), (k, n)); g = np.random.default_rng(4); xx, yy = X.ravel(), Y.ravel()
    kx = (.10 + .10 * np.sin(5.1 * xx + .6) + .16 * np.exp(-((W / 2 - np.abs(xx)) / .05) ** 2)); ky = (.10 + .30 * np.exp(-((yy + H / 2) / .05) ** 2) + .16 * np.exp(-((yy - H / 2) / .05) ** 2))      # 1/m: what the rolling and the hand left in it
    A = (Dxx.T @ Dxx + Dyy.T @ Dyy + 2 * Dxy.T @ Dxy) / h ** 4; b = (Dxx.T @ kx[ixx] + Dyy.T @ ky[iyy]) / h ** 2; K = 6e4; want = .0016 + .0007 * np.sin(8.5 * xx + 1.1 + 2.0 * yy) + .0004 * np.sin(17 * xx - 5 * yy + .4); A = A + sp.identity(n) * K; b = b + K * want                      # it would like to stand a millimetre or two off the wall, more here, less there
    fix = np.zeros(n, bool); val = obs.ravel().copy()
    for px, py in PINS: q = np.hypot(xx - px, yy - py); m = q < .0052; fix |= m; val[m] = w(np.array([px]), np.array([py]))[0] + .00010
    act = fix.copy(); z = np.zeros(n)
    for it in range(40):
        free = ~act; z[act] = val[act]; z[free] = spsolve(A[free][:, free].tocsc(), b[free] - A[free][:, act] @ z[act]); low = free & (z < obs.ravel() - 1e-7); res = A @ z - b; off = act & ~fix & (res < -1e-3)                  # rests where it would sink in; lets go where the wall would have to pull
        if not low.any() and not off.any(): break
        act = (act | low) & ~off if it < 30 else act | low
    print('steps', it, 'touching', int((act & ~fix).sum()), 'of', n, 'mm: min', (z.min() * 1000).round(2), 'max', (z.max() * 1000).round(2)); return x, y, z.reshape(ny, nx)
if __name__ == '__main__':
    x, y, Z = solve(); S = RectBivariateSpline(y, x, Z, kx=3, ky=3, s=0); X = np.unique(np.concatenate([np.linspace(-W / 2, W / 2, 257)] + [px + np.linspace(-.008, .008, 13) for px, _ in PINS])); Y = np.unique(np.concatenate([np.linspace(-H / 2, H / 2, 121)] + [py + np.linspace(-.008, .008, 13) for _, py in PINS]))
    keep = lambda a, m: a[np.concatenate([[True], np.diff(a) > m])]; X, Y = keep(X[(X >= -W / 2) & (X <= W / 2)], .0006), keep(Y[(Y >= -H / 2) & (Y <= H / 2)], .0006); X[0], X[-1], Y[0], Y[-1] = -W / 2, W / 2, -H / 2, H / 2; z = S(Y, X); XX, YY = np.meshgrid(X, Y); w = wall()(XX, YY); lowest = (z - w).min() * 1000; print('sunk before lifting (mm)', round(float((w - z).max()) * 1000, 3))
    # the free corner: a bend round a slanting line behind the pin, paper keeps its length
    cx, cy = CURL['corner']; d = np.array([cx - PINS[3][0], cy - PINS[3][1]]); L = np.hypot(*d); d /= L; s0 = CURL['start']; q = (XX - PINS[3][0]) * d[0] + (YY - PINS[3][1]) * d[1] - s0; q = np.maximum(q, 0); Lc = L - s0; R = Lc ** 2 / (2 * CURL['lift']); up = q ** 2 / (2 * R) * (1 + .10 * q / Lc); inn = q ** 3 / (6 * R * R)
    P = np.stack([XX - d[0] * inn, YY - d[1] * inn, z + up], -1); pins = [(px, py, float(S(py, px)[0, 0])) for px, py in PINS]; np.savez(os.path.join(ROOT, 'tex', 'sheet_shape.npz'), P=P, X=X, Y=Y, pins=np.array(pins), place=np.array(PLACE)); print('grid', P.shape, 'back of the paper over the wall, lowest (mm)', round(lowest, 3), 'corner', P[0, -1].round(4), 'pins', [tuple(round(v * 1000, 2) for v in p) for p in pins])
    import cv2; a = z * 1000; im = np.clip((a - a.min()) / (a.max() - a.min()) * 255, 0, 255).astype(np.uint8)[::-1]; cv2.imwrite(os.path.join(ROOT, 'tmp', 'sheet_z.png'), cv2.resize(im, (1280, 600))); print('bulge mm: median', np.median(a).round(2), '90 %', np.percentile(a, 90).round(2), 'max', a.max().round(2))
