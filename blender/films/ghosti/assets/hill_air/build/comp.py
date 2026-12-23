"""System Python: the air laid over a picture of the clear valley exactly as the shader does it: the same lookup (cubic B-spline over direction, linear over distance), the same colours."""
import os, sys, math, numpy as np
from view import *
import looks, fog as FG
from scipy.ndimage import map_coordinates
def dirs(c, D, cen):
    """every pixel's surface as seen from the marching centre: angle from -Y toward +X, height, distance"""
    d = rays(c); P = c['p'].astype(np.float32) + d * np.minimum(D, 2e4)[..., None] - np.array(cen, np.float32); r = np.linalg.norm(P, axis=-1); return np.arctan2(P[..., 0], -P[..., 1]), np.arcsin(np.clip(P[..., 2] / r, -1, 1)), r
def look_up(F, win, nn, az, el, r, m):
    """F [slice, row, column, 4] at the masked pixels -> (n, 4)"""
    na, ne, ns, d0, d1 = nn; u = (np.degrees(az[m]) - win[0]) / (win[1] - win[0]) * na - .5; s = 1 - (np.clip(np.degrees(el[m]) / win[2], 0, 1)) ** (2 / 3); v = s * ne - .5; k = np.clip(np.log(np.maximum(r[m], d0) / d0) / math.log(d1 / d0) * (ns - 1), 0, ns - 1.001); i = k.astype(int); f = (k - i)[:, None]
    u = np.clip(u, 1, na - 2); v = np.clip(v, 1, ne - 2); iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = (u - iu), (v - iv); w = lambda t: ((1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t ** 2 + 4) / 6, (-3 * t ** 3 + 3 * t ** 2 + 3 * t + 1) / 6, t ** 3 / 6); wu, wv = w(fu), w(fv); out = 0
    for a in range(4):
        jv = np.clip(iv + a - 1, 0, ne - 1)
        for b in range(4): ju = np.clip(iu + b - 1, 0, na - 1); W = (wv[a] * wu[b])[:, None].astype(np.float32); out = out + W * (F[i, jv, ju] * (1 - f) + F[i + 1, jv, ju] * f)
    return out
sys.path.insert(0, ROOT); import air
def fog_light(p, d, S, C, r=0.0):
    """(T, A, K1, K2) and the look's colours -> light added (what AIR Fog does)"""
    h = np.stack([d[..., 0], d[..., 1], np.full(d.shape[:-1], .06, np.float32)], -1); w = np.ones(d.shape[:-1]) * r; w = (C['air_wv'] + (1 - C['air_wv']) * (1 - np.exp(-w / 5600)) ** 1.5)[..., None]; amb = air.sky(p, h) * w + np.array(C['air_mean']) * (1 - w); c = S[..., 1:2] * amb * C['air_ga'] + S[..., 2:3] * np.array(C['air_k1']) + S[..., 3:4] * np.array(C['air_k2']); return (c / (1 + (c @ air.LUM)[..., None] / C['air_knee'])).astype(np.float32)
def over(base, c, D, F, win, nn, cen, p, rows=None, **kw):
    """the clear picture (scene light) with this fog in it"""
    az, el, r = dirs(c, D, cen); m = (D > 120) & (D < 1e8) & (np.degrees(el) < 0)
    if rows: m[:rows[0]] = False; m[rows[1]:] = False
    d = rays(c); S = look_up(F, win, nn, az, el, r, m); out = base.copy(); out[m] = base[m] * S[:, :1] + fog_light(p, d[m], S, {**air.colours(p, p['_k']['key'] == 'moon'), **kw}, r[m]); return out
def r5(n, W=1920):
    fn = os.path.join(TMP, 'lin_%s_%d.npy' % (n, W))
    if os.path.exists(fn): return np.load(fn)
    im = cv2.imread(os.path.join(HILL, 'looks', 'r5', n + '.png'))[..., ::-1].astype(np.float32) / 255; im = cv2.resize(im, (W, W * 9 // 16), interpolation=cv2.INTER_AREA) if W != 1920 else im; x = unagx(im); np.save(fn, x.astype(np.float32)); return x
