"""ware.py <out> [pot] [rose] [jade]: the tea things, form and glaze from one source. Millimetres, z up, foot at z = 0.
FORM: every piece is a grid of points (rows along its outline, columns round it); spout and handle are drawn out of the body with a soft join, as clay is. Saved as <out>/ware.npz (points, normals, uv, a few masks);
parts/table.py takes as many rows and columns of it as a level needs, so film, game and vr share one form, one set of normals and one page.
GLAZE: every texel knows its place in space, so crackle, pooled glaze, tea in the cracks and throwing lines follow the form and run on over every join. Pages: <out>/<piece>_colour / _normal / _orm.png (occlusion, roughness, thin places)."""
import math, os, sys, time
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
try: import cupy as xp; from cupyx.scipy import ndimage as xnd
except Exception: xp, xnd = np, nd
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); T0 = time.time(); lin = lambda h: (np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.) ** 2.2; host = lambda a: a.get() if hasattr(a, 'get') else np.asarray(a)


# ------------------------------------------------------------------------------------------------ lines
def spline(P, step=.1):
    """a flowing line through points (centripetal), sampled every step"""
    P = np.asarray(P, float)
    if len(P) == 2: n = max(2, int(np.linalg.norm(P[1] - P[0]) / step)); return P[0] + (P[1] - P[0]) * np.linspace(0, 1, n)[:, None]
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        p = Q[i - 1:i + 3]; t = np.r_[0, np.cumsum(np.maximum(np.linalg.norm(np.diff(p, axis=0), axis=1), 1e-9) ** .5)]; n = max(2, int(np.linalg.norm(p[2] - p[1]) / step)); u = np.linspace(t[1], t[2], n, endpoint=False)[:, None]
        L = lambda a, b, A, B: ((b - u) * A + (u - a) * B) / (b - a); a1, a2, a3 = L(t[0], t[1], p[0], p[1]), L(t[1], t[2], p[1], p[2]), L(t[2], t[3], p[2], p[3]); b1, b2 = L(t[0], t[2], a1, a2), L(t[1], t[3], a2, a3); out.append(L(t[1], t[2], b1, b2))
    return np.vstack(out + [P[-1:]])
def outline(segs, soft=.45, step=.1):
    """a turned profile: smooth pieces that meet in edges; every edge is then rounded as a wet sponge leaves it (soft, mm)"""
    q = np.vstack([spline(s, step)[(1 if i else 0):] for i, s in enumerate(segs)]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; u = np.linspace(0, s[-1], int(s[-1] / step)); q = np.c_[np.interp(u, s, q[:, 0]), np.interp(u, s, q[:, 1])]
    k = np.pad(q, ((60, 60), (0, 0)), mode='reflect', reflect_type='odd'); return nd.gaussian_filter1d(k, soft / step, axis=0)[60:-60]
def rows(q, n, c=6.):
    """picks n rows of a dense line: close together where it bends. Returns (points, arc length 0..1)"""
    d = np.gradient(q, axis=0); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; a = np.unwrap(np.arctan2(d[:, -1], d[:, 0])); w = 1 + c * nd.gaussian_filter1d(np.abs(np.gradient(a, s)), 8); w = np.r_[0, np.cumsum((w[1:] + w[:-1]) / 2 * np.diff(s))]; u = np.interp(np.linspace(0, w[-1], n), w, s); return np.stack([np.interp(u, s, q[:, i]) for i in range(q.shape[1])], 1), u / s[-1], s[-1]
def normals(P, closed=True):
    """normals of a grid (rows, columns, 3); the first and last column are the same line"""
    G = np.concatenate([P[:, -2:-1], P, P[:, 1:2]], 1) if closed else P; du = np.gradient(G, axis=1); du = du[:, 1:-1] if closed else du; dv = np.gradient(P, axis=0); n = np.cross(du, dv); l = np.linalg.norm(n, axis=-1, keepdims=True); bad = l[..., 0] < 1e-9; n = n / np.maximum(l, 1e-12)
    if bad.any(): i = np.where(~bad.any(1))[0]; [n.__setitem__(r, n[i[np.argmin(abs(i - r))]].mean(0)) for r in np.where(bad.any(1))[0]]; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)
    return n
def turned(q, n_rows, n_cols, shape=None):
    """a grid from a turned profile; shape(theta, r, z, v) may move points out of the round"""
    p, v, L = rows(q, n_rows); th = np.linspace(0, math.tau, n_cols + 1); r, z = np.repeat(p[:, :1], n_cols + 1, 1), np.repeat(p[:, 1:], n_cols + 1, 1); t = np.repeat(th[None], n_rows, 0)
    if shape is not None: r, z = shape(t, r, z, v[:, None])
    return np.stack([r * np.cos(t), r * np.sin(t), z], -1), v, L


# ------------------------------------------------------------------------------------------------ the pot
class Lathe:
    """signed distance to a turned body, outside positive"""
    def __init__(s, q): s.q = q; d = np.gradient(q, axis=0); s.n = np.c_[d[:, 1], -d[:, 0]] / np.linalg.norm(d, axis=1, keepdims=True); s.t = cKDTree(q)
    def __call__(s, p): a = np.c_[np.hypot(p[:, 0], p[:, 1]), p[:, 2]]; d, i = s.t.query(a, workers=-1); e = a - s.q[i]; g = (e * s.n[i]).sum(1); return np.where(d < .6, g, np.sign(g) * d)
class Bar:
    """signed distance to a bar bent in the plane y = 0, oval in section: a across the bend, b sideways"""
    def __init__(s, pts, a, b, dent=None):
        s.c = spline([(x, 0., z) for x, z in pts], .25); k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.array(pts, float), axis=0), axis=1))]; u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s.c, axis=0), axis=1))]; s.u = u / u[-1]; f = lambda w: nd.gaussian_filter1d(np.interp(s.u, k / k[-1], w), 12, mode='nearest'); s.a, s.b = f(a), f(b); t = np.gradient(s.c, axis=0); s.t = t / np.linalg.norm(t, axis=1, keepdims=True); s.m = np.c_[s.t[:, 2], np.zeros(len(t)), -s.t[:, 0]]; s.k = cKDTree(s.c); s.dent = dent; s.L = u[-1]
    def __call__(s, p):
        _, i = s.k.query(p, workers=-1); e = p - s.c[i]; h = (e * s.t[i]).sum(1); x, y = (e * s.m[i]).sum(1), e[:, 1]; a, b = s.a[i], s.b[i]
        if s.dent is not None: a, b = s.dent(s.u[i], x, y, a, b)
        k0 = np.sqrt((x / a) ** 2 + (y / b) ** 2) + 1e-9; k1 = np.sqrt((x / a ** 2) ** 2 + (y / b ** 2) ** 2) + 1e-9; d = k0 * (k0 - 1) / k1; d = np.where(k0 < .05, -np.minimum(a, b), d); over = np.maximum(np.abs(h) - .3, 0) * ((i == 0) | (i == len(s.c) - 1)); return np.where(over > 0, np.hypot(np.maximum(d, 0), over) + np.minimum(d, 0) * (over < 1), d)
def join(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4, h
def settle(F, p, it=9):
    """moves points along the slope of a distance field until they lie on the surface; gives the normals too"""
    e = .05; E = np.eye(3) * e
    for _ in range(it): g = np.stack([(F(p + E[i]) - F(p - E[i])) / (2 * e) for i in range(3)], 1); g /= np.maximum((g * g).sum(1, keepdims=True), .05); p = p - g * np.clip(F(p), -3, 3)[:, None]
    g = np.stack([(F(p + E[i]) - F(p - E[i])) / (2 * e) for i in range(3)], 1); return p, g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
def limb(body, bar, k, n_s, n_a, skirt=(9., 8), s0=None, s1=None):
    """a spout or handle as a grid that begins ON the body: skirt = how far its foot spreads over the body (mm, rows). s0, s1: does the bar leave the body at its start, at its end"""
    F = lambda p: join(body(p), bar(p), k)[0]; m = len(bar.c); an = np.linspace(0, math.tau, n_a + 1); c = bar.c; ring = lambda i: c[i][:, None] + bar.m[i][:, None] * (bar.a[i][:, None] * np.cos(an)[None])[..., None] + np.array([0, 1., 0]) * (bar.b[i][:, None] * np.sin(an)[None])[..., None]
    all_ = ring(np.arange(m)); d = body(all_.reshape(-1, 3)).reshape(m, -1); out = []
    first = np.array([np.argmax(d[:, j] > .3) for j in range(n_a + 1)]) if s0 else np.zeros(n_a + 1, int); last = np.array([m - 1 - np.argmax(d[::-1, j] > .3) for j in range(n_a + 1)]) if s1 else np.full(n_a + 1, m - 1); t = np.linspace(0, 1, n_s)[:, None]; idx = first[None] * (1 - t) + last[None] * t; J = np.repeat(np.arange(n_a + 1)[None], n_s, 0); lo = np.floor(idx).astype(int).clip(0, m - 2); fr = (idx - lo)[..., None]; core = all_[lo, J] * (1 - fr) + all_[lo + 1, J] * fr
    def foot(edge, nxt):      # rows that run out over the body
        w = edge - edge[:-1].mean(0); g = settle(body, edge.reshape(-1, 3), 3)[1]; w -= (w * g).sum(1, keepdims=True) * g; w /= np.linalg.norm(w, axis=1, keepdims=True); return [edge + w * skirt[0] * q for q in (np.linspace(1, 0, skirt[1] + 1)[:-1] ** 1.0)]
    R = (foot(core[0], core[1]) if s0 else []) + list(core) + (foot(core[-1], core[-2])[::-1] if s1 else []); P = np.array(R); sh = P.shape; p, n = settle(F, P.reshape(-1, 3)); P, N = p.reshape(sh), n.reshape(sh)
    for q in ([0] if s0 else []) + ([-1] if s1 else []): P[q] -= N[q] * .12      # the outermost row dips under the body's skin
    P[:, -1], N[:, -1] = P[:, 0], N[:, 0]; h = join(body(P.reshape(-1, 3)), bar(P.reshape(-1, 3)), k)[1].reshape(sh[:2]); return P, N, h
BODY = outline([[(0, 2.4), (20, 2.2), (28.6, 1.9)], [(28.6, 1.9), (29.6, .5), (31.4, 0), (33.2, .05)], [(33.2, .05), (34.7, 1.0), (34.9, 3.2), (34.2, 6.2)], [(34.2, 6.2), (37.5, 7.9), (46.5, 12.4), (57, 21.5), (64.8, 34), (67.9, 48), (66.2, 61.2), (59.6, 72.6), (50.5, 80.2), (44.4, 83.6)], [(44.4, 83.6), (43.3, 85.2), (42.9, 87.2), (41.6, 88.5), (39.6, 88.6)], [(39.6, 88.6), (38.1, 87.6), (37.7, 84), (37.6, 79)]], .40)
LID = outline([[(0, 91.6), (30, 90.9), (37.4, 90.0)], [(37.4, 90.0), (39.6, 88.95), (42.0, 88.95)], [(42.0, 88.95), (43.9, 89.6), (44.5, 91.0), (43.7, 92.6)], [(43.7, 92.6), (40.4, 94.9), (33.6, 98.9), (24.5, 102.6), (15.5, 105.0), (9.2, 106.1)], [(9.2, 106.1), (6.7, 107.3), (5.9, 109.6), (6.7, 112.3), (9.6, 115.3), (11.3, 118.9), (10.4, 122.6), (7.0, 125.2), (3.0, 126.3), (0, 126.5)]], .38)
def pot_grids(k=1):
    C = {}; P, v, L = turned(BODY, 300 * k, 384 * k); C['body'] = dict(P=P, N=normals(P), v=v, mm=(math.tau * 67.9, L)); P, v, L = turned(LID, 260 * k, 320 * k); C['lid'] = dict(P=P, N=normals(P), v=v, mm=(math.tau * 44.5, L)); body = Lathe(BODY[int(len(BODY) * .16):int(len(BODY) * .86)])
    sp = Bar([(46, 30), (61, 35.5), (75, 44.5), (85.5, 57), (92.5, 71), (100.5, 84.5), (106.5, 92)], (18.5, 16.8, 13.4, 10.6, 8.7, 7.5, 7.1), (17.5, 15.8, 12.8, 10.4, 8.7, 7.6, 7.2)); P, N, h = limb(body, sp, 8.5, 150 * k, 192 * k, (12., 26), True, False)
    # the mouth of the spout: cut with a wire, a little forward, the edge drawn round; then down inside
    c, t = sp.c[-1], sp.t[-1]; cut = np.array([.50, 0, .866]); keep_ = P.shape[0] - 40 * k; D = ((c - P[keep_:]) @ cut) / (t @ cut); D = D[-1][None] * (np.linspace(0, 1, 40 * k)[:, None] ** 1.6); P[keep_:] += D[..., None] * t; rim = P[-1]; mid = rim[:-1].mean(0); out_ = rim - mid; r_ = np.linalg.norm(out_, axis=1, keepdims=True); o_ = out_ / r_; w = 1.15; extra = [mid + o_ * (r_ - w + w * math.cos(a)) + t * w * math.sin(a) for a in np.linspace(0, math.pi, 22 * k)[1:]]; q = np.linspace(0, 1, 40 * k)[1:]; ic = np.array([np.interp(1 - .30 * x, sp.u, sp.c[:, i]) for x in q for i in range(3)]).reshape(-1, 3); extra += [ic[i] + o_ * (r_ - 2 * w) * (1 + .30 * x) + (mid - c) * (1 - x) for i, x in enumerate(q)]; extra.append(np.repeat(ic[-1:], P.shape[1], 0)); P = np.concatenate([P, np.array(extra)]); N2 = normals(P); N2[:keep_] = N[:keep_]
    f = 1 if (N2[keep_ + 5] * N[keep_ + 5]).sum() > 0 else -1; N2[keep_:] *= f; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, ::16], axis=0), axis=2).mean(1))]; C['spout'] = dict(P=P, N=N2, v=s / s[-1], mm=(math.tau * 14, s[-1]), h=np.r_[h, np.zeros((len(P) - len(h), P.shape[1]))], inside=np.r_[np.zeros(P.shape[0] - len(extra) + 14 * k), np.ones(len(extra) - 14 * k)])
    def dent(u, x, y, a, b):      # where the potter's thumb pressed the ends on
        d = 1.7 * np.exp(-((u - .905) / .030) ** 2 - (y / 5.2) ** 2) + 1.0 * np.exp(-((u - .125) / .035) ** 2 - (y / 5.) ** 2); return np.where(x > 0, a - d, a), b
    hd = Bar([(-42, 65.5), (-56, 74.6), (-71, 81.8), (-87, 81.2), (-98.5, 72.2), (-101.5, 59.5), (-95, 47), (-82, 38.6), (-68, 33.6), (-50, 29.5)], (7.0, 5.9, 4.9, 4.5, 4.35, 4.3, 4.4, 5.0, 6.4, 7.8), (10.4, 9.0, 7.1, 6.3, 6.0, 5.9, 6.0, 7.0, 9.2, 11.2), dent); P, N, h = limb(body, hd, 5.0, 260 * k, 128 * k, (6.2, 18), True, True); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, ::16], axis=0), axis=2).mean(1))]; C['handle'] = dict(P=P, N=N, v=s / s[-1], mm=(math.tau * 6.2, s[-1]), h=h); return C


# ------------------------------------------------------------------------------------------------ the cups. A wall is one line: under the foot, up outside, over the lip, down inside
def cup_line(outer, wall, lip):
    """outer: (r, z) from the foot's inner edge up to the lip; wall(z) its thickness; the lip is a half round"""
    o = outline(outer, .35); top = o[-1]; n = np.gradient(o, axis=0); n = np.c_[-n[:, 1], n[:, 0]] / np.linalg.norm(n, axis=1, keepdims=True); up = np.where(o[:, 1] > o[:, 1].max() * .16)[0][0]; i = o[up:] + n[up:] * wall(o[up:, 1:])[:]; a = np.linspace(0, math.pi, 24)[1:-1]; c = (o[-1] + i[-1]) / 2; u = (o[-1] - i[-1]) / 2; r = np.linalg.norm(u); u /= r; w = np.array([-u[1], u[0]]); w = w if w[1] > 0 else -w; lipc = np.array([c + r * (u * math.cos(x) + w * math.sin(x) * lip) for x in a]); fl = i[0]; bottom = spline([tuple(fl), (fl[0] * .80, fl[1] - 1.9), (fl[0] * .45, fl[1] - 3.0), (0, fl[1] - 3.3)], .1); q = np.vstack([o, lipc, i[::-1], bottom[1:]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; u_ = np.linspace(0, s[-1], int(s[-1] / .1)); q = np.c_[np.interp(u_, s, q[:, 0]), np.interp(u_, s, q[:, 1])]; q = nd.gaussian_filter1d(np.pad(q, ((40, 40), (0, 0)), mode='reflect', reflect_type='odd'), 2.2, axis=0)[40:-40]; return q
ROSE = cup_line([[(0, 2.6), (14, 2.4), (17.2, 2.0)], [(17.2, 2.0), (17.9, .4), (19.2, 0), (20.4, .1)], [(20.4, .1), (21.3, 1.0), (21.0, 4.8), (21.4, 6.4)], [(21.4, 6.4), (25.5, 9.4), (33.4, 17.0), (39.4, 27.5), (42.7, 39.5), (44.9, 50.5), (47.6, 59.6), (49.4, 63.2)]], lambda z: np.interp(z, (0, 12, 40, 58, 64), (3.4, 2.9, 1.9, 1.45, 1.25)), 1.0)
JADE = cup_line([[(0, 2.8), (15, 2.6), (18.4, 2.2)], [(18.4, 2.2), (19.2, .5), (20.8, 0), (22.4, .1)], [(22.4, .1), (23.5, 1.2), (23.3, 4.6), (24.2, 6.4)], [(24.2, 6.4), (30.5, 9.6), (38.8, 17.6), (43.6, 28.6), (44.5, 39.5), (42.6, 49.5), (40.2, 56.0), (39.6, 58.6)]], lambda z: np.interp(z, (0, 12, 40, 55, 60), (4.4, 3.7, 3.0, 2.4, 2.1)), 1.0)
def rose_shape(t, r, z, v):
    """six petals: the lip is nipped in at six places, a soft groove runs down from each; no two petals quite alike"""
    a = ((t * 6 / math.tau) % 1.) * 2 - 1; k = np.abs(a); up = np.clip((z - 9) / 54., 0, 1); wob = 1 + .16 * np.sin(np.floor((t % math.tau) * 6 / math.tau + 1e-9) * 2.4 + 1.1); nip = np.exp(-((1 - k) / .17) ** 1.5); d = (3.3 * nip - 1.0 * (1 - k ** 2)) * up ** 1.7 * wob; out = r - d; wt = np.where(z > 3, 1., 0.); return r * (1 - wt) + out * wt + .25 * np.sin(2 * t + .6) * up, z - (1.35 * nip * up ** 5) + .35 * np.sin(t + .4) * up ** 3
def jade_shape(t, r, z, v):
    """round, a little uneven from the hands, and one hollow where a thumb lies"""
    up = np.clip((z - 5) / 40., 0, 1); d = (t - math.radians(248) + math.pi) % math.tau - math.pi; hol = 2.6 * np.exp(-(d * 42 / 12.5) ** 2 - ((z - 38) / 13.) ** 2); w = np.where(r > 20, 1., 0.); return r - hol * w + (.38 * np.sin(2 * t + 1.9) + .16 * np.sin(5 * t + .3)) * up * w, z + .30 * np.sin(2 * t + .8) * up ** 3
def dish_line(R, foot, h, rim, well):
    """a saucer: foot ring, low wide wall, raised rim, a hollow where the cup stands"""
    return outline([[(0, 2.0), (foot - 6, 1.9), (foot - 3.2, 1.5)], [(foot - 3.2, 1.5), (foot - 2.2, .2), (foot - .3, 0)], [(foot - .3, 0), (foot + .9, .8), (foot + 1.0, 2.2)], [(foot + 1.0, 2.2), (foot + 12, 3.2), (R - 12, h - 4.4), (R - 3, h - 1.6), (R, h)], [(R, h), (R - .7, h + 1.1), (R - 2.2, h + .9)], [(R - 2.2, h + .9), (R - 11, h - 1.9), (foot + 13, 5.9), (well + 2.5, 5.0)], [(well + 2.5, 5.0), (well + .3, 4.5), (well - 1, 4.0), (0, 3.9)]], .35)
SR, SJ = dish_line(68, 33, 12.4, 1.2, 23.4), dish_line(66, 34, 10.2, 1.2, 26.)
def sr_shape(t, r, z, v): a = ((t * 6 / math.tau) % 1.) * 2 - 1; k = np.abs(a); up = np.clip((r - 36) / 32., 0, 1); nip = np.exp(-((1 - k) / .15) ** 1.5); return r - (4.2 * nip - 1.2 * (1 - k ** 2)) * up ** 1.8, z + (.9 * (1 - k ** 2) - .6 * nip) * up ** 2.2
def sj_shape(t, r, z, v): up = np.clip((r - 36) / 30., 0, 1); return r + .35 * np.sin(2 * t + .5) * up, z + .45 * np.sin(2 * t + 2.) * up ** 2
def cup_grids(q, shape, s, sshape, k=1):
    P, v, L = turned(q, 330 * k, 384 * k, shape); i = int(np.argmax(P[:, ::8, 2].mean(1))); side = np.r_[np.zeros(i), np.ones(len(P) - i)]; C = {'cup': dict(P=P, N=normals(P), v=v, mm=(math.tau * 46, L), side=side, lip=np.abs(v - v[i]) * L)}; P, v, L = turned(s, 200 * k, 384 * k, sshape); i = int(np.argmax(P[:, ::8, 2].mean(1))); C['saucer'] = dict(P=P, N=normals(P), v=v, mm=(math.tau * 67, L), side=np.r_[np.zeros(i), np.ones(len(P) - i)], lip=np.abs(v - v[i]) * L); return C


# ------------------------------------------------------------------------------------------------ patterns in space
_lat = {}
def noise(p, l, seed=0, oct=3, gain=.5):
    """soft noise with features of l mm at points p (n, 3); mean 0, spread about 1"""
    if seed not in _lat: a = np.random.default_rng(seed + 100).standard_normal((48, 48, 48)).astype('f4'); _lat[seed] = xp.asarray(a)
    o, g, tot = 0, 1., 0.
    for k in range(oct): q = p.T / (l / 2 ** k) + 7.3 * k + 11; i = xp.floor(q); f = q - i; q = i + f * f * (3 - 2 * f); o = o + g * xnd.map_coordinates(_lat[seed], q, order=1, mode='grid-wrap'); tot += g * g; g *= gain
    return o * (1.9 / math.sqrt(tot))
def crackle(p, sizes, bend, seed, spiral=.35):
    """a net of cracks as glaze really breaks: every field is torn across its longest way, again and again, so later cracks end at older ones. sizes: fields longer than this (mm) go on tearing at each step. Gives for every step the distance (mm) to its cracks"""
    r = np.random.default_rng(seed); lab = xp.zeros(len(p), dtype=xp.int64); out = []; b1, b2 = noise(p, 26., seed + 1, 2), noise(p, 7., seed + 2, 2)
    for s in sizes:
        m = int(lab.max()) + 1; n = xp.maximum(xp.bincount(lab, minlength=m), 1); c = xp.stack([xp.bincount(lab, weights=p[:, i], minlength=m) / n for i in range(3)], 1); e = p - c[lab]; cov = xp.zeros((m, 3, 3))
        for i in range(3):
            for j in range(i, 3): cov[:, i, j] = cov[:, j, i] = xp.bincount(lab, weights=e[:, i] * e[:, j], minlength=m) / n
        w, v = np.linalg.eigh(host(cov)); ax = v[:, :, 2] + .42 * r.standard_normal((m, 3)) * [1, 1, .8]; ax /= np.linalg.norm(ax, axis=1, keepdims=True); L = np.sqrt(np.maximum(w[:, 2], 0)) * 3.4; sh = r.normal(0, .10, m) * L; go = L > s * r.uniform(.8, 1.25, m); f = xp.asarray(np.clip(L / 26., .25, 1.)); g = (e * xp.asarray(ax)[lab]).sum(1) - xp.asarray(sh)[lab] + bend * (.80 * b1 * f[lab] + .13 * b2 * f[lab]); ok = xp.asarray(go)[lab]; out.append(xp.where(ok, xp.abs(g), 99.).astype('f4')); new = lab * 2 + ((g > 0) & ok); u = xp.zeros(int(new.max()) + 1, dtype=xp.int64); u[new] = 1; lab = (xp.cumsum(u) - 1)[new]
    return out


# ------------------------------------------------------------------------------------------------ pages
class Page:
    """charts laid side by side on a page of W x H texels at k texels a millimetre; every texel gets its place, normal and masks from the grids"""
    def __init__(s, W, H, k): s.W, s.H, s.k = W, H, k; s.x = s.y = 6; s.row = 0; s.ch = []
    def lay(s, name, g, k=None):
        k = k or s.k; w, h = int(min(g['mm'][0] * k, s.W - 12)), int(g['mm'][1] * k)
        if s.x + w > s.W - 5: s.x = 6; s.y += s.row + 12; s.row = 0
        assert s.y + h <= s.H - 5, (name, s.y + h, s.H); x, y = s.x, s.y; s.x += w + 12; s.row = max(s.row, h); g['uv'] = (x, y, w, h); n = g['P'].shape[1]; g['UV'] = np.stack(np.broadcast_arrays((x + np.linspace(0, 1, n)[None] * w) / s.W, 1 - (y + g['v'][:, None] * h) / s.H), -1); s.ch.append((name, g))
    def flat(s, get):
        """a value of the grids (rows x columns[, 3]) for every texel of every chart, one long list"""
        o = []
        for name, g in s.ch:
            x, y, w, h = g['uv']; a = np.asarray(get(name, g), 'f4'); a = np.broadcast_to(a[:, None], g['P'].shape[:2]) if a.ndim == 1 else a; r = np.interp((np.arange(-4, h + 4) + .5) / h, g['v'], np.arange(len(g['v']))); c = (np.arange(-4, w + 4) + .5) / w * (a.shape[1] - 1); c = np.where(c < 0, c + a.shape[1] - 1, np.where(c > a.shape[1] - 1, c - a.shape[1] + 1, c)); q = xp.asarray(np.stack(np.meshgrid(r, c, indexing='ij')).astype('f4')); A = xp.asarray(np.ascontiguousarray(a))
            f = (lambda z: xnd.map_coordinates(z, q, order=1, mode='nearest').reshape(-1)); o.append(xp.stack([f(A[..., i]) for i in range(a.shape[2])], 1) if a.ndim == 3 else f(A))
        return xp.concatenate(o)
    def back(s, a, fill):
        """the long list as a picture again"""
        im = np.empty((s.H, s.W) + a.shape[1:], 'f4'); im[:] = fill; a = host(a); i = 0
        for name, g in s.ch: x, y, w, h = g['uv']; n = (h + 8) * (w + 8); im[y - 4:y + h + 4, x - 4:x + w + 4] = a[i:i + n].reshape((h + 8, w + 8) + a.shape[1:]); i += n
        return im
    def slope(s, z):
        """tangent normals from a height list in mm; each chart knows how many millimetres a texel is, also where the piece is narrower"""
        o = []; i = 0; z = host(z)
        for name, g in s.ch:
            x, y, w, h = g['uv']; n = (h + 8) * (w + 8); a = z[i:i + n].reshape(h + 8, w + 8); i += n; P = g['P']; du = np.linalg.norm(np.diff(P, axis=1), axis=2).sum(1) / w; du = np.interp((np.arange(-4, h + 4) + .5) / h, g['v'], du); dv = g['mm'][1] / h; gy, gx = np.gradient(a); nrm = np.stack([-gx / np.maximum(du, .02)[:, None], gy / dv, np.ones_like(a)], -1); o.append((nrm / np.linalg.norm(nrm, axis=-1, keepdims=True)).reshape(-1, 3))
        return np.concatenate(o)
    def save(s, name, col, orm, nrm):
        e = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); c = host(col); m = c.mean(0); e(np.clip(s.back(col, m), 0, 1) ** (1 / 2.2)).save(f'{OUT}/{name}_colour.png'); e(s.back(orm, (1, .3, 0))).save(f'{OUT}/{name}_orm.png'); e(s.back(nrm * .5 + .5, (.5, .5, 1.))).save(f'{OUT}/{name}_normal.png'); print(name, s.W, s.H, round(time.time() - T0, 1), 's', flush=True)
mix = lambda a, b, w: a * (1 - w[:, None]) + xp.asarray(np.asarray(b, 'f4') if not hasattr(b, 'get') else b) * w[:, None]
def sm(a, b, x): t = xp.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hollow(g, l):
    """where a grid is hollow (+) or proud (-) at the scale of l rows: glaze runs from the proud places into the hollows"""
    P, N = g['P'], g['N']; Q = nd.gaussian_filter(np.concatenate([P[:, -31:-1], P, P[:, 1:31]], 1), (l, l, 0), mode='nearest')[:, 30:-30]; return ((Q - P) * N).sum(-1)
STORE = {}
def keep(piece, C):
    for k, g in C.items(): STORE.update({f'{piece}_{k}_P': (g['P'] / 1000).astype('f4'), f'{piece}_{k}_N': g['N'].astype('f4'), f'{piece}_{k}_UV': g['UV'].astype('f4'), f'{piece}_{k}_v': g['v'].astype('f4')})
def rings(p, r, seed, a=.05):
    """throwing lines: a shallow spiral left by the fingers on the wheel, never quite even"""
    z = p[:, 2] + xp.arctan2(p[:, 1], p[:, 0]) / math.tau * 2.7; w = xp.sin(z * math.tau / 2.7 + 1.3 * noise(p * xp.asarray([.05, .05, 1.]), 9., seed, 2)); return a * w * (.55 + .45 * noise(p, 30., seed + 1, 2)) + .6 * a * noise(p * xp.asarray([.06, .06, 1.]), 1.5, seed + 2, 2)
def pot():
    """crackle ware after the Ge kiln: rice-yellow grey glaze, dark iron lines and finer golden threads, lips where the clay shows through, a bare iron-brown foot"""
    C = pot_grids(); pg = Page(4096, 4096, 8.6); [pg.lay(k, C[k], q) for k, q in (('body', 9.4), ('lid', 8.6), ('spout', 12.5), ('handle', 11.5))]; keep('pot', C); p = pg.flat(lambda n, g: g['P']); N = pg.flat(lambda n, g: g['N']); hol = pg.flat(lambda n, g: hollow(g, 5)); j = pg.flat(lambda n, g: g.get('h', np.zeros(len(g['P'])))); is_ = {k: pg.flat(lambda n, g, k=k: np.full(len(g['P']), float(n == k))) > .5 for k in C}; ins = pg.flat(lambda n, g: g.get('inside', np.zeros(len(g['P'])))); z, r = p[:, 2], xp.hypot(p[:, 0], p[:, 1])
    q = p + xp.where(is_['lid'], 300., 0.)[:, None]; cr = crackle(q, [1e-3, 1e-3] + [30] * 7 + [13.5] * 3 + [8.5] * 3, 3.6, 5); iron = xp.min(xp.stack(cr[1:9]), 0); gold = xp.min(xp.stack(cr[9:]), 0); run = noise(p, 34., 3, 3); fine = noise(p, 3.2, 4, 3); tone = noise(p, 60., 6, 3)
    iw = .17 * (1 + .45 * noise(p, 18., 8, 2)).clip(.35, 1.9); gw = .085 * (1 + .4 * noise(p, 14., 9, 2)).clip(.3, 1.8); I = xp.exp(-(iron / iw) ** 2) * (.80 + .2 * run).clip(.35, 1); G = xp.exp(-(gold / gw) ** 2) * (.62 + .3 * tone).clip(.12, .95); halo = .16 * xp.exp(-iron / .9) + .10 * xp.exp(-gold / .6)
    pool = xp.clip(.5 + 2.6 * hol + .55 * j + .30 * sm(16, 7, z) * is_['body'] + .10 * run, 0, 1); thin = xp.clip(-3.2 * hol - .55 + .12 * fine, 0, 1); lipz = is_['lid'] * xp.exp(-((z - 91.2) / 1.3) ** 2) * (r > 41); thin = xp.maximum(thin, .55 * lipz)
    col = xp.asarray(lin('bdb59d').astype('f4'))[None] * (1 + .050 * tone + .030 * run + .012 * fine)[:, None]; col = mix(col, lin('cfcbb8'), .55 * pool); col = mix(col, lin('a9a58e'), .30 * sm(.2, 1.6, tone)); col = mix(col, lin('8b6d56'), .70 * thin); col = mix(col, lin('9a7a52'), halo); col = mix(col, lin('8d6236'), .78 * G); col = mix(col, lin('2f2622'), .86 * I)
    spec = sm(2.75, 3.1, noise(p, .62, 12, 1)) * sm(.1, 1.5, noise(p, 40., 13, 2)); col = mix(col, lin('4a3526'), .75 * spec)
    a = (r * 0 + 1); stain = xp.clip(is_['spout'] * (sm(86, 97, z) * .55 + .85 * xp.exp(-((p[:, 1] + 1.2 * noise(p, 9., 14, 2)) / 2.3) ** 2) * sm(30, 92, z) * (N[:, 2] < .25)) * (.75 + .4 * noise(p, 6., 15, 3)) + .55 * is_['body'] * sm(84.4, 87.8, z) * (.7 + .4 * noise(p, 8., 16, 3)) + .42 * lipz * (N[:, 2] < .4), 0, .92); col = mix(col, col * xp.asarray(np.array([.60, .36, .19], 'f4')), stain)
    foot = is_['body'] * sm(6.6 + .7, 6.6 - .5, z + .55 * noise(p, 11., 17, 3)); clay = xp.asarray(lin('5a3a28').astype('f4'))[None] * (1 + .16 * noise(p, 2.2, 18, 4) + .10 * noise(p, 16., 19, 2))[:, None]; col = mix(col, clay, foot); hole = is_['lid'] * xp.hypot(p[:, 0] - 14.6, p[:, 1] - 3.2); hole = xp.where(is_['lid'] & (N[:, 2] > .3), hole, 99.); hl = sm(1.75, 1.35, hole); col = mix(col, lin('120c08'), hl); col = mix(col, lin('1a100a'), ins)
    h = xp.where(is_['body'] | is_['lid'], rings(p, r, 21, .019) * (1 - foot * .4), .05 * noise(p, 6.5, 22, 2)) * (1 - j) + .0045 * noise(p, 1.6, 24, 2) - .030 * I - .014 * G - .9 * hl + .16 * xp.exp(-((hole - 2.0) / .45) ** 2) - .12 * spec + .10 * foot * noise(p, 1.1, 25, 3) - .16 * xp.exp(-((z - 6.7) / .5) ** 2) * is_['body']; ro = xp.clip(.150 + .030 * run + .05 * thin + .35 * I + .20 * G + .16 * stain + .05 * sm(0, 1.6, noise(p, 22., 26, 3)), .06, .9); ro = xp.maximum(ro, .78 * foot); ao = xp.clip(1 - .35 * j ** 1.5 - .9 * hl - .85 * ins, 0, 1); pg.save('pot', col, xp.stack([ao, ro, thin * (1 - foot)], 1), pg.slope(h))
def rose():
    """peach-bloom: a copper red that comes out of the fire mottled, rose and flesh, with a breath of moss green; it runs thin and white at the lip, inside it is white"""
    C = cup_grids(ROSE, rose_shape, SR, sr_shape); pg = Page(4096, 3072, 9.); [pg.lay(k, C[k]) for k in ('cup', 'saucer')]; keep('rose', C); p = pg.flat(lambda n, g: g['P']); N = pg.flat(lambda n, g: g['N']); hol = pg.flat(lambda n, g: hollow(g, 5)); cup = pg.flat(lambda n, g: np.full(len(g['P']), float(n == 'cup'))) > .5; ins = pg.flat(lambda n, g: g['side']); z, r = p[:, 2], xp.hypot(p[:, 0], p[:, 1]); q = p + xp.where(cup, 0., 200.)[:, None]
    big, mid, fine, tone = noise(q, 21., 31, 3), noise(q, 7., 32, 3), noise(q, 2.1, 33, 3), noise(q, 55., 34, 2); red = ((1 - ins) * cup + (~cup) * 1.).clip(0, 1); top = xp.where(cup, 62.5, 11.4); ld = pg.flat(lambda n, g: g['lip']); edge = sm(xp.where(cup, 4.6, 2.8), .3, ld + .75 * mid + .25 * fine); pool = xp.clip(3.4 * hol + .35 * sm(17, 7, z) * cup + .12 * big, 0, 1)
    base = xp.asarray(lin('b8584f').astype('f4'))[None] * (1 + .05 * tone)[:, None]; col = mix(base, lin('c98577'), .42 * sm(-1.2, 2.6, big + .12 * mid + .06 * fine)); col = mix(col, lin('983a34'), .45 * sm(-1.0, 2.6, -big + .14 * mid + .08 * fine)); col = mix(col, lin('8c2a2a'), .50 * pool); col = mix(col, lin('8f8a62'), .34 * sm(1.1, 3.4, mid + .6 * big + .06 * fine) * sm(-.2, 1.4, tone)); col = mix(col, lin('7d2524'), .26 * sm(1.2, 3.0, fine)); col = mix(col, lin('ece3d4'), xp.clip(edge * 1.05, 0, 1) * .93)
    white = xp.asarray(lin('e6e0d0').astype('f4'))[None] * (1 + .012 * tone + .01 * big)[:, None]; thinr = xp.clip(-2.4 * hol - .75 + .1 * fine, 0, 1); col = mix(col, lin('e6cdbd'), .55 * thinr); inside = cup * ins * sm(.8, 2.2, ld); lvl = 52.0; tide = xp.exp(-((z - lvl - 1.5 - .35 * noise(p, 13., 35, 3)) / .55) ** 2) * .50 + .20 * sm(lvl + 5.5, lvl + .5, z + 1.1 * noise(p, 9., 36, 3)); white = mix(white, lin('9a6a35'), xp.clip(tide, 0, .85)); wet = sm(lvl + .6, lvl - .6, z); white = mix(white, white * xp.asarray(np.array([.72, .42, .16], 'f4')), wet * .8); col = mix(col, white, inside)
    ring = (~cup) * ins * xp.exp(-((r - 24.4 - .5 * noise(p, 12., 37, 2)) / .8) ** 2) * (.35 + .3 * noise(p, 10., 38, 2)).clip(0, .7); col = mix(col, lin('a06a40'), ring * .6); foot = sm(5.6, 4.9, z + .3 * mid) * cup * (1 - ins) + (~cup) * (1 - ins) * sm(2.6, 2.2, z); col = mix(col, xp.asarray(lin('b89a80').astype('f4'))[None] * (1 + .12 * noise(p, 1.6, 39, 4))[:, None], foot)
    h = rings(p, r, 41, .010) + .0035 * noise(q, 1.8, 44, 2) + .012 * mid * red + .08 * foot * noise(p, 1.0, 45, 3) - .10 * xp.exp(-((z - 5.3) / .45) ** 2) * cup * (1 - ins); ro = xp.clip(.105 + .035 * sm(0, 1.5, big) * red + .02 * fine * red + .10 * tide * inside + .05 * sm(.2, 1.7, noise(q, 19., 46, 3)), .05, .9); ro = xp.maximum(ro, .74 * foot); thin = xp.clip((.10 + .16 * sm(36, 51, z) + .74 * sm(50.2, 53.4, z)) * sm(8, 30, z) * cup + .25 * (~cup) * sm(50, 66, r), 0, 1); pg.save('rose', col, xp.stack([1 - .25 * pool, ro, thin], 1), pg.slope(h))
def jade():
    """plum-green celadon, thick as jade: deep where it gathers, pale over the edges, a wide quiet crackle, an iron-red foot and a brown breath at the lip"""
    C = cup_grids(JADE, jade_shape, SJ, sj_shape); pg = Page(4096, 3072, 9.); [pg.lay(k, C[k]) for k in ('cup', 'saucer')]; keep('jade', C); p = pg.flat(lambda n, g: g['P']); hol = pg.flat(lambda n, g: hollow(g, 5)); cup = pg.flat(lambda n, g: np.full(len(g['P']), float(n == 'cup'))) > .5; ins = pg.flat(lambda n, g: g['side']); z, r = p[:, 2], xp.hypot(p[:, 0], p[:, 1]); q = p + xp.where(cup, 0., 200.)[:, None]
    big, mid, fine, tone = noise(q, 24., 51, 3), noise(q, 7., 52, 3), noise(q, 1.8, 53, 3), noise(q, 60., 54, 2); cr = crackle(q, [1e-3, 1e-3] + [34] * 6 + [17] * 3, 4.2, 57); line = xp.min(xp.stack(cr[1:]), 0); I = xp.exp(-(line / (.085 * (1 + .4 * noise(q, 15., 58, 2)).clip(.3, 1.9))) ** 2) * (.62 + .3 * big).clip(.10, .9); ld = pg.flat(lambda n, g: g['lip']); edge = sm(xp.where(cup, 2.1, 1.8), .2, ld + .35 * mid); pool = xp.clip(.35 + 3.0 * hol + .40 * sm(16, 7, z) * cup * (1 - ins) + .10 * big, 0, 1)
    col = xp.asarray(lin('63917a').astype('f4'))[None] * (1 + .09 * tone + .06 * big + .012 * fine)[:, None]; col = mix(col, lin('315f4a'), .80 * pool); col = mix(col, lin('9cba98'), .42 * xp.clip(-3. * hol - .25, 0, 1)); col = mix(col, lin('9db59a'), .16 * xp.exp(-line / .5)); col = mix(col, lin('dcd9bd'), .42 * I); col = mix(col, lin('7a5c3e'), .32 * I * sm(.1, 1.3, noise(q, 30., 59, 2))); col = mix(col, lin('a98a63'), .72 * edge * (.8 + .2 * mid).clip(0, 1)); bub = sm(2.3, 2.9, noise(q, 1.1, 60, 1)); col = mix(col, lin('c4d6bf'), .22 * bub)
    inside = cup * ins * sm(.8, 2.2, ld); lvl = 49.0; tide = inside * (xp.exp(-((z - lvl - 1.4 - .3 * noise(p, 13., 65, 3)) / .55) ** 2) * .45 + .16 * sm(lvl + 5, lvl + .5, z + noise(p, 9., 66, 3))); col = mix(col, lin('7d5a30'), xp.clip(tide, 0, .8)); wet = inside * sm(lvl + .6, lvl - .6, z); col = mix(col, col * xp.asarray(np.array([.80, .46, .18], 'f4')), wet * .8); foot = sm(5.5, 4.8, z + .3 * mid) * cup * (1 - ins) + (~cup) * (1 - ins) * sm(2.6, 2.2, z); col = mix(col, xp.asarray(lin('7a3a22').astype('f4'))[None] * (1 + .14 * noise(p, 1.6, 69, 4))[:, None], foot)
    ring = (~cup) * ins * xp.exp(-((r - 27. - .5 * noise(p, 12., 67, 2)) / .8) ** 2) * (.3 + .3 * noise(p, 10., 68, 2)).clip(0, .6); col = mix(col, lin('7d5a30'), ring * .5); h = rings(p, r, 71, .013) + .0030 * noise(q, 1.9, 74, 2) + .022 * mid - .012 * I + .08 * foot * noise(p, 1.0, 75, 3) - .12 * xp.exp(-((z - 5.2) / .45) ** 2) * cup * (1 - ins); ro = xp.clip(.135 + .03 * big + .10 * I + .10 * tide + .05 * sm(.2, 1.7, noise(q, 19., 76, 3)), .06, .9); ro = xp.maximum(ro, .76 * foot); thin = xp.clip((.08 + .14 * sm(33, 48, z) + .78 * sm(47.2, 50.4, z)) * sm(8, 30, z) * cup, 0, 1); pg.save('jade', col, xp.stack([1 - .22 * pool, ro, thin], 1), pg.slope(h))
if __name__ == '__main__':
    f = os.path.join(OUT, 'ware.npz'); old = dict(np.load(f)) if os.path.exists(f) else {}
    for n in sys.argv[2:] or ['pot', 'rose', 'jade']: globals()[n]()
    np.savez_compressed(f, **{**old, **STORE}); print('FORMS', len(STORE), round(time.time() - T0, 1), 's')
