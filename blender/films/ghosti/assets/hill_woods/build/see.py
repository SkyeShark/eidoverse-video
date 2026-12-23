"""System Python: a plain lit picture of one or more source trees, side by side (my eyes while the GPU is busy).  see.py out.png name name ... [--px 700] [--el 6] [--az 30] [--sun night|sunrise|side]"""
import sys, numpy as np, math, time
from rast import *
from PIL import Image
A = sys.argv[1:]
def opt(k, d): return type(d)(A[A.index(k) + 1]) if k in A else d
def shade(t, d, S, E, L, key, sky, up, ss=2, dark=None):
    """the truth as this film's light makes it: one far lamp with its shadow, a sky, a little light inside the snow"""
    ok, P, N, W, m, zb = t.surface(d, S * ss, E); c = t.see(P); r, u, l = frame(L); Sm = 2048; X = (((t.V - t.mid) @ r / t.E3 * .5 + .5) * Sm).astype(np.float32); Y = (((t.V - t.mid) @ u / t.E3 * .5 + .5) * Sm).astype(np.float32); Z = ((t.V - t.mid) @ l).astype(np.float32); sm = np.full((Sm, Sm), -1e9, np.float32)
    from rast import _depth_only
    _depth_only(X, Y, Z, t.F, t.M, t.T, t.A, Sm, sm); i = np.clip(((P @ r / t.E3 * .5 + .5) * Sm).astype(int), 0, Sm - 1); j = np.clip(((P @ u / t.E3 * .5 + .5) * Sm).astype(int), 0, Sm - 1); sh = (sm[j, i] <= P @ l + .05) * 1.0
    dk = np.array(dark if dark is not None else ((.034, .045, .034) if (t.M == 1).any() else (.105, .088, .075))); base = np.where(m[:, None] == 1, (.034, .045, .034), (.105, .088, .075)); base = base * (1 - W[:, None]) + np.array((.80, .835, .89)) * W[:, None]; nl = N @ l; s = np.clip(c[:, 0] + .5 * c[:, 3], 0, 1); col = base * (np.maximum(nl, 0)[:, None] * sh[:, None] + (np.maximum(-nl, 0) * W * .22)[:, None] * sh[:, None]) * np.array(key) + base * (np.array(sky) * (.5 + .5 * N[:, 2:3]) + np.array(up) * (.5 - .5 * N[:, 2:3])) * s[:, None]
    I = np.zeros((S * ss, S * ss, 4)); I[ok, :3] = col; I[ok, 3] = 1; I = I.reshape(S, ss, S, ss, 4).mean((1, 3)); return I
if __name__ == '__main__':
    names = [a for a in A[1:] if not a.startswith('--') and A[A.index(a) - 1][:2] != '--']; S = opt('--px', 700); el, az = math.radians(opt('--el', 6.0)), math.radians(opt('--az', 0.0)); lk = opt('--sun', 'night'); set_num_threads(2); out = []
    for n in names:
        t0 = time.time(); t = load(n); t.light(48, 384); rime(t); E = float(np.abs(t.V[t.F] - t.mid).max((0, 1))[2]) * 1.03; E = max(E, float(np.abs(t.V[:, :2]).max()) * 1.02); L = dict(night=(.42, -.726 * -1, .545), sunrise=(-.34, -.94, .012), side=(.9, -.2, .4))[lk]; key, sky, up, bg = dict(night=((.9, 1.05, 1.25), (.10, .13, .18), (.08, .10, .13), (.10, .13, .17)), sunrise=((1.7, .85, .34), (.34, .36, .44), (.22, .22, .25), (.62, .42, .28)), side=((1.4, 1.35, 1.3), (.25, .3, .38), (.2, .2, .22), (.3, .35, .4)))[lk]
        d = np.array([math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)]); I = shade(t, d, S, E, np.array(L), key, sky, up); I = I[::-1]; c = I[..., :3] + np.array(bg) * (1 - I[..., 3:]); out.append((srgb(c) * 255).astype(np.uint8)); print(n, 'tris', len(t.F), 'h %.1f w %.1f' % (t.hi[2] - t.lo[2], t.hi[0] - t.lo[0]), 'mid %.2f E %.2f' % (t.mid[2], E), '%.1fs' % (time.time() - t0), flush=True)
    k = opt('--cols', len(out)); rows = [np.concatenate(out[i:i + k] + [np.zeros_like(out[0])] * (k - len(out[i:i + k])), 1) for i in range(0, len(out), k)]; Image.fromarray(np.concatenate(rows, 0)).save(A[0])
