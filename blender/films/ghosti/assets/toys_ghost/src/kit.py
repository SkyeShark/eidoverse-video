"""SHAPES, in millimetres, as plain arrays with their own exact normals: cut plates with a rounded arris, turned parts, wires, weld beads.
A Part gathers faces: V, N per vertex, F (quads; a triangle repeats its last corner), UV per vertex, material per face."""
import numpy as np, shapely
from shapely.geometry import Polygon, box as sbox, Point, LineString, MultiPolygon
from shapely import affinity
from shapely.ops import unary_union
def norm(a): return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-15)
def soft(p, r): return p.buffer(-r, 6).buffer(2 * r, 6).buffer(-r, 6)                                         # corners in and out eased by r
class Part:
    def __init__(s): s.V, s.N, s.F, s.UV, s.M, s.n = [], [], [], [], [], 0
    def add(s, V, N, F, UV, mat): s.V.append(V); s.N.append(N); s.F.append(np.asarray(F) + s.n); s.UV.append(UV); s.M += [mat] * len(F); s.n += len(V); return s
    def get(s): return np.concatenate(s.V), norm(np.concatenate(s.N)), np.concatenate(s.F), np.concatenate(s.UV), s.M
def _loop(c, stations):
    c = np.asarray(c)[:-1]; out = []
    for a, b in zip(c, np.roll(c, -1, 0)):
        out.append(a); t = sorted((k - a[0]) / (b[0] - a[0]) for k in stations if abs(b[0] - a[0]) > 1e-9 and 1e-6 < (k - a[0]) / (b[0] - a[0]) < 1 - 1e-6); out += [a + (b - a) * q for q in t]
    return np.array(out)
def plate(poly, t, r=.25, w0=0.0, segs=3, stations=(), back=False):
    """a flat piece cut to an outline (shapely, u v), t thick, its upper arris rounded by r. -> V (u, v, w), N, F"""
    V, N, F, n = [], [], [], 0; polys = list(poly.geoms) if hasattr(poly, 'geoms') else [poly]
    for p in polys:
        if p.is_empty or p.area < 1e-4: continue
        p = shapely.set_precision(p.simplify(.004), 1e-5); p = shapely.geometry.polygon.orient(p, 1.0); loops = [_loop(p.exterior.coords, stations)] + [_loop(i.coords, stations) for i in p.interiors]; last = {}; caps = []
        for L in loops:
            e = np.roll(L, -1, 0) - L; en = norm(np.stack([e[:, 1], -e[:, 0]], 1)); pn = np.roll(en, 1, 0); m = (en + pn) / (1 + (en * pn).sum(1, keepdims=True) + 1e-9); sn = norm(en + pn); k = len(L); th = np.linspace(0, np.pi / 2, segs + 1); rows = [(0, w0, 0.0)] + [(r * (1 - np.cos(a)), w0 + t - r + r * np.sin(a), a) for a in th]; base = n
            for d, w, a in rows: V.append(np.c_[L - m * d, np.full(k, w)]); N.append(np.c_[sn * np.cos(a), np.full(k, np.sin(a))])
            j = np.arange(k); j1 = (j + 1) % k; F += [np.stack([base + q * k + j, base + q * k + j1, base + (q + 1) * k + j1, base + (q + 1) * k + j], 1) for q in range(len(rows) - 1)]; n += k * len(rows); top = L - m * r; caps.append(top)
            for q in range(k): last[tuple(np.round(top[q], 3))] = n - k + q
        cp = Polygon(caps[0], caps[1:]); cp = cp if cp.is_valid else cp.buffer(0); sts = sorted(set([cp.bounds[0] - 1, cp.bounds[2] + 1] + [q for q in stations if cp.bounds[0] < q < cp.bounds[2]])); T = []
        for a, b in zip(sts, sts[1:]):
            q = cp if len(sts) == 2 else cp.intersection(sbox(a, cp.bounds[1] - 1, b, cp.bounds[3] + 1))
            for g in (q.geoms if hasattr(q, 'geoms') else [q]):
                if g.geom_type != 'Polygon' or g.area < 1e-6: continue
                for tr in shapely.constrained_delaunay_triangles(g).geoms:
                    c = np.array(shapely.geometry.polygon.orient(tr, 1.0).exterior.coords)[:3]; ids = []
                    for v in c:
                        key = tuple(np.round(v, 3))
                        if key not in last: last[key] = n; V.append(np.array([[*v, w0 + t]])); N.append(np.array([[0, 0, 1.0]])); n += 1
                        ids.append(last[key])
                    T.append(ids + ids[-1:])
        if T: F.append(np.array(T))
    return np.concatenate(V), np.concatenate(N), np.concatenate(F)
def lathe(pts, m=24, a0=0.0):
    """turned about w: pts (radius, w) from the outer foot to the crown (or to an open rim)"""
    p = np.asarray(pts, float); t = np.gradient(p, axis=0); nn = norm(np.stack([t[:, 1], -t[:, 0]], 1)); a = a0 + np.arange(m) * 2 * np.pi / m; k = len(p); V = np.stack([np.outer(p[:, 0], np.cos(a)), np.outer(p[:, 0], np.sin(a)), np.repeat(p[:, 1:], m, 1)], -1).reshape(-1, 3); N = np.stack([np.outer(nn[:, 0], np.cos(a)), np.outer(nn[:, 0], np.sin(a)), np.repeat(nn[:, 1:], m, 1)], -1).reshape(-1, 3); i, j = np.meshgrid(np.arange(k - 1), np.arange(m), indexing='ij'); i, j = i.ravel(), j.ravel(); j1 = (j + 1) % m; return V, N, np.stack([i * m + j, i * m + j1, (i + 1) * m + j1, (i + 1) * m + j], 1)
def round_profile(pts, r=.2, n=4):
    """a turned profile with its corners rounded"""
    p = [np.array(q, float) for q in pts]; out = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); d = min(r, .45 * lu, .45 * lv); u, v = u / lu * d, v / lv * d; out += [(1 - t) ** 2 * (b + u) + 2 * t * (1 - t) * b + t * t * (b + v) for t in np.linspace(0, 1, n)]
    out.append(p[-1]); return np.array(out)
def rivet(r=.95, h=.62, m=12, seed=0):
    q = np.random.default_rng(seed); th = np.linspace(.12, np.pi / 2, 5); p = np.concatenate([[(r * 1.16, 0), (r * 1.04, h * .07)], np.stack([r * np.cos(th) ** .8, h * (.10 + .90 * np.sin(th) ** 1.1)], 1)]); p[-1, 0] = 1e-4; V, N, F = lathe(p, m, q.uniform(0, 6)); V[:, 2] *= 1 + .10 * q.normal(); V[:, 2] += (V[:, 0] * q.normal() + V[:, 1] * q.normal()) * .035; return V, N, F
def tube(P, r, m=8, closed=False, cap=True):
    P = np.asarray(P, float); T = norm(np.gradient(P, axis=0)) if not closed else norm(np.roll(P, -1, 0) - np.roll(P, 1, 0)); up = np.array([0, 0, 1.0]) if abs(T[0, 2]) < .9 else np.array([1.0, 0, 0]); A = []; a = norm(np.cross(T[0], up))
    for t in T: a = norm(a - t * (a @ t)); A.append(a)
    A = np.array(A); B = np.cross(T, A); an = np.arange(m) * 2 * np.pi / m; r = np.broadcast_to(r, (len(P),))[:, None, None]; d = np.cos(an)[None, :, None] * A[:, None] + np.sin(an)[None, :, None] * B[:, None]; V = (P[:, None] + r * d).reshape(-1, 3); N = d.reshape(-1, 3); k = len(P); i, j = np.meshgrid(np.arange(k if closed else k - 1), np.arange(m), indexing='ij'); i, j = i.ravel(), j.ravel(); j1, i1 = (j + 1) % m, (i + 1) % k; return V, N, np.stack([i * m + j, i * m + j1, i1 * m + j1, i1 * m + j], 1)
def bead(P, W=1.5, h=.5, pitch=.55, seed=0, across=7):
    """a weld laid along P (u, v, w): ripples like a stack of coins, never quite even"""
    q = np.random.default_rng(seed); P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(4, int(d[-1] / pitch * 5)); s = np.linspace(0, d[-1], n); C = np.stack([np.interp(s, d, P[:, i]) for i in range(3)], 1); T = norm(np.gradient(C, axis=0)); S = norm(np.cross(np.array([0, 0, 1.0]), T)); x = np.linspace(-1, 1, across); nz = np.interp(s, np.arange(0, d[-1] + 3, 1.3), 1 + .16 * q.normal(size=len(np.arange(0, d[-1] + 3, 1.3)))); ph = np.cumsum(np.r_[0, np.diff(s) * np.interp(s[1:], np.arange(0, d[-1] + 3, 2.1), 1 + .12 * q.normal(size=len(np.arange(0, d[-1] + 3, 2.1))))]) / pitch
    H = h * nz[:, None] * np.sqrt(np.maximum(0, 1 - x[None] ** 2)) * (.72 + .28 * np.abs(np.sin(np.pi * (ph[:, None] + .55 * x[None] ** 2)))) - .05; V = C[:, None] + S[:, None] * (x[None, :, None] * W / 2 * nz[:, None, None]) + np.array([0, 0, 1.0]) * H[..., None]; du, dv = np.gradient(V, axis=0), np.gradient(V, axis=1); N = norm(np.cross(du, dv)); N *= np.sign(N[..., 2:] + 1e-9); i, j = np.meshgrid(np.arange(n - 1), np.arange(across - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); f = np.stack([i * across + j, (i + 1) * across + j, (i + 1) * across + j + 1, i * across + j + 1], 1); return V.reshape(-1, 3), N.reshape(-1, 3), f
def flip(F): return F[:, ::-1]
