"""System Python: the shader's own arithmetic in numpy, beside the tree itself, from directions between the captured ones.  check_views.py name [--px 300]"""
import sys, json, numpy as np, math
from rast import *
from capture import WARP
from PIL import Image
def tex(A, x, y):
    """bilinear, row 0 at the bottom; x y in 0..1"""
    h, w = A.shape[:2]; x = x * w - .5; y = y * h - .5; i, j = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]; g = lambda a, b: A[np.clip(b, 0, h - 1), np.clip(a, 0, w - 1)].reshape(*x.shape, -1); return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy
def pick(d, N, sharp=1.6):
    x, y, z = d; z = max(z, 0); s = abs(x) + abs(y) + z; q = z / s; u = (math.sqrt(q * 4 * (1 - WARP) + WARP * WARP) - WARP) / (2 * (1 - WARP)); k = (1 - u) / (max(1 - q, 1e-5) * s); gx = np.clip((x + y) * k * .5 + .5, 0, 1) * (N - 1); gy = np.clip((x - y) * k * .5 + .5, 0, 1) * (N - 1); cx, cy = min(math.floor(gx), N - 2), min(math.floor(gy), N - 2); fx, fy = gx - cx, gy - cy; r = 1 if fx > fy else 0; w = np.array([1 - max(fx, fy), abs(fx - fy), min(fx, fy)]) ** sharp; return [(cx, cy), (cx + r, cy + 1 - r), (cx + 1, cy + 1)], w / w.sum()
def view(g, N):
    ex, ey = g[0] * 2 / (N - 1) - 1, g[1] * 2 / (N - 1) - 1; r = max(abs(ex), abs(ey)); u = 1 - r; q = u * (u * (1 - WARP) + WARP); k = (1 - q) / max(r, 1e-5) * .5; d = np.array([(ex + ey) * k, (ex - ey) * k, q]); d /= np.linalg.norm(d); R = np.array([-d[1], d[0], 0]); R /= np.linalg.norm(R); return R, np.cross(d, R), d
def impostor(info, ims, v, S, shift=True, sharp=1.6):
    """the tree from the direction v (far off), +-E, S pixels -> coverage, whiteness, normal, light coefficients"""
    N = info['N']; r, u, v = frame(v); c = (np.arange(S) + .5) / S * 2 - 1; X, Y = np.meshgrid(c, c); P = X[..., None] * r + Y[..., None] * u; gs, w = pick(v, N, sharp); ta = 0; tw = 0; tn = 0; tb = 0
    for g, wk in zip(gs, w):
        R, U, d = view(g, N); a = v @ d; t = -(P @ d) / a; Q = P + v * t[..., None]; uv = np.stack([Q @ R, Q @ U], -1); sl = np.array([v @ R, v @ U]) / a; at = lambda q: ((g[0] + .5 + .5 * q[..., 0]) / N, (g[1] + .5 + .5 * q[..., 1]) / N); h = tex(ims['d'], *at(uv))[..., 0] / 255 * 2 - 1 if shift else 0 * X; q = uv + sl * h[..., None]; ins = np.abs(q).max(-1) < .995; A = tex(ims['a'], *at(q)) / 255; f = A[..., 0] * ins * wk; nr, nu = A[..., 2] * 2 - 1, A[..., 3] * 2 - 1; nd = np.sqrt(np.maximum(1 - nr ** 2 - nu ** 2, 0)); ta = ta + f; tw = tw + A[..., 1] * f; tn = tn + (nr[..., None] * R + nu[..., None] * U + nd[..., None] * d) * f[..., None]; tb = tb + tex(ims['b'], *at(q)) / 255 * f[..., None]
    i = 1 / np.maximum(ta, 1e-4); sh = tb * i[..., None]; return ta, tw * i, tn / (np.linalg.norm(tn, axis=-1)[..., None] + 1e-9), np.concatenate([sh[..., :1] * 2 - .5, sh[..., 1:] * 3 - 1.5], -1)
def sheets(name): return json.load(open(os.path.join(DATA, 'imp_%s.json' % name))), {k: np.array(Image.open(os.path.join(TEX, 'imp_%s_%s.png' % (name, k))))[::-1].astype(np.float32) for k in 'abd'}
def light(a, W, N, C, L, dark, key, skyc, up):
    s = np.clip(C[..., 0] + .5 * C[..., 3], 0, 1); V = np.clip(C[..., 0] + C[..., 1:] @ L, 0, 1); base = np.array(dark) * (1 - W[..., None]) + np.array(SN) * W[..., None]; nl = N @ L; return base * ((np.maximum(nl, 0) + np.maximum(-nl, 0) * .22 * W) * V)[..., None] * np.array(key) + base * (np.array(skyc) * (.5 + .5 * N[..., 2:]) + np.array(up) * (.5 - .5 * N[..., 2:])) * s[..., None]
SN = (.80, .835, .89)
if __name__ == '__main__':
    name = sys.argv[1]; S = int(sys.argv[sys.argv.index('--px') + 1]) if '--px' in sys.argv else 300; info, ims = sheets(name); t = load(name); t.light(48, 384); rime(t); import see
    dark = (.034, .045, .034) if info['needles'] else (.105, .088, .075); rows = []; LK = [((.42, .726, .545), (.9, 1.05, 1.25), (.10, .13, .18), (.08, .10, .13), (.10, .13, .17)), ((-.34, -.94, .012), (1.7, .85, .34), (.34, .36, .44), (.22, .22, .25), (.62, .42, .28))]; err = []
    for el, az in ((2.0, 11.3), (7.0, 47.0), (33.0, 100.0)):
        v = np.array([math.sin(math.radians(az)) * math.cos(math.radians(el)), math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el))]); row = []
        for L, key, sk, up, bg in LK[:1 if el > 20 else 2]:
            L = np.array(L) / np.linalg.norm(L); T = see.shade(t, v, S, info['E'], L, key, sk, up, ss=3); row.append(T[..., :3] + np.array(bg) * (1 - T[..., 3:]))
            for sh in (True, False): a, W, Nn, C = impostor(info, ims, v, S, sh); row.append(light(a, W, Nn, C, L, dark, key, sk, up) * a[..., None] + np.array(bg) * (1 - a[..., None])); err.append((el, sh, float(np.abs(a - T[..., 3]).mean())))
        rows.append(np.concatenate(row + [np.zeros((S, S * (6 - len(row)), 3))], 1)[::-1])
    print(err); Image.fromarray((srgb(np.concatenate(rows, 0)) * 255).astype(np.uint8)).save('../tmp/views_%s.png' % name)
