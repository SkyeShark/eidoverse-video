"""THE WARE, sculpted (system Python): the Utah teapot from its 32 published patches, thrown, luted and trimmed as a potter would;
its lid; two cups. Signed distance fields in millimetres -> one watertight mesh each, with what the glaze needs to know per vertex.
    python ware.py teapot lid cup_1 cup_2      -> build/<name>.npz
Z up, the origin at the middle of the foot; the spout looks to +X, the handle to -X."""
import os, sys, time
import numpy as np
import warp as wp
from scipy import ndimage as ndi
from scipy.ndimage import map_coordinates
from shapely.geometry import Polygon, box as sbox
from shapely.ops import unary_union
from skimage.measure import marching_cubes
wp.config.quiet = True; wp.init(); wp.set_device('cpu')
HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = os.path.join(HERE, '..', 'build'); os.makedirs(BUILD, exist_ok=True)

# ---------------------------------------------------------------------------------------------------- the published patches
def patches():
    L = open(os.path.join(HERE, 'teapotCGA.bpt')).read().split('\n'); n = int(L[0]); i = 1; P = []
    while len(P) < n:
        if not L[i].strip(): i += 1; continue
        i += 1; q = []
        while len(q) < 16:
            if L[i].strip(): q.append([float(x) for x in L[i].split()])
            i += 1
        P.append(np.array(q).reshape(4, 4, 3))
    return np.array(P)
def bern(t): t = np.asarray(t, float); return np.stack([(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3], -1)
def patch(P, u, v): return np.einsum('ui,vj,ijk->uvk', bern(u), bern(v), P)
PT = patches()
_e = np.concatenate([patch(PT[k], np.linspace(0, 1, 80), np.linspace(0, 1, 80)).reshape(-1, 3) for k in range(32)])
S = 230.0 / (_e[:, 0].max() - _e[:, 0].min())                        # millimetres to one of Newell's units: 230 mm over spout and handle
curve = lambda pts, n=80: (bern(np.linspace(0, 1, n)) @ np.array(pts, float)) * S
def around(theta):
    """how far the patches' quarter arcs (handles of 0.56) stand from a true circle"""
    t = np.linspace(0, 1, 200); b = bern(t); x = b @ np.array([1, 1, .56, 0]); y = b @ np.array([0, .56, 1, 1]); a = np.arctan2(y, x); r = np.hypot(x, y); return np.interp(np.mod(theta, np.pi / 2), a, r)

# ---------------------------------------------------------------------------------------------------- distance tools
@wp.kernel
def _q(mesh: wp.uint64, p: wp.array(dtype=wp.vec3), out: wp.array(dtype=wp.float32)):
    i = wp.tid(); r = wp.mesh_query_point_sign_winding_number(mesh, p[i], 1.0e6, 2.0, 0.5); q = wp.mesh_eval_position(mesh, r.face, r.u, r.v); out[i] = r.sign * wp.length(p[i] - q)
def mesh_sdf(V, F, pts):
    m = wp.Mesh(points=wp.array(V.astype(np.float32), dtype=wp.vec3), indices=wp.array(F.astype(np.int32).ravel(), dtype=int), support_winding_number=True)
    o = wp.zeros(len(pts), dtype=wp.float32); wp.launch(_q, dim=len(pts), inputs=[m.id, wp.array(pts.astype(np.float32), dtype=wp.vec3), o]); return o.numpy()
def tube(rows, grow0=0.0, grow1=0.0):
    """closed solid from rings of points (n rings, m points): rings added at either end by carrying on straight, then capped"""
    R = [r for r in rows]
    if grow0: d = R[0] - R[1]; d = d / np.linalg.norm(d, axis=1, keepdims=True); R = [R[0] + d * grow0 * k for k in (1.0, .66, .33)] + R
    if grow1: d = R[-1] - R[-2]; d = d / np.linalg.norm(d, axis=1, keepdims=True); R = R + [R[-1] + d * grow1 * k for k in (.33, .66, 1.0)]
    R = np.array(R); n, m = R.shape[:2]; V = np.concatenate([R.reshape(-1, 3), R[0].mean(0)[None], R[-1].mean(0)[None]]); i = np.arange(n - 1)[:, None]; j = np.arange(m)[None]; a, b = i * m + j, i * m + (j + 1) % m
    F = np.concatenate([np.stack([a, b, b + m], -1).reshape(-1, 3), np.stack([a, b + m, a + m], -1).reshape(-1, 3), np.stack([np.full(m, n * m), (np.arange(m) + 1) % m, np.arange(m)], 1), np.stack([np.full(m, n * m + 1), (n - 1) * m + np.arange(m), (n - 1) * m + (np.arange(m) + 1) % m], 1)]); return outward(V, F)
def outward(V, F):
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    return (V, F[:, ::-1]) if np.einsum('ij,ij->', a, np.cross(b, c)) < 0 else (V, F)
def round2(poly, r): return poly.buffer(-r, 24).buffer(2 * r, 24).buffer(-r, 24)                    # every corner of a section, in and out, gets the radius r
@wp.kernel
def _seg(p: wp.array(dtype=wp.vec2), a: wp.array(dtype=wp.vec2), b: wp.array(dtype=wp.vec2), out: wp.array(dtype=wp.float32)):
    i = wp.tid(); q = p[i]; d = float(1.0e9); s = float(1.0)
    for k in range(a.shape[0]):
        e = b[k] - a[k]; w = q - a[k]; t = wp.clamp(wp.dot(w, e) / wp.max(wp.dot(e, e), 1.0e-9), 0.0, 1.0); h = w - e * t; d = wp.min(d, wp.dot(h, h))
        c0 = q[1] >= a[k][1]; c1 = q[1] < b[k][1]; c2 = e[0] * w[1] > e[1] * w[0]
        if (c0 and c1 and c2) or ((not c0) and (not c1) and (not c2)): s = -s
    out[i] = s * wp.sqrt(d)
class Section:
    """a turned part: the signed distance to its section, tabled at 0.1 mm"""
    def __init__(s, poly, r1, z0, z1, h=0.1):
        s.h, s.z0 = h, z0; R, Z = np.meshgrid(np.arange(0, r1, h), np.arange(z0, z1, h), indexing='ij'); d = np.full(R.size, 1e9, np.float32); inside = np.zeros(R.size, bool); P = np.stack([R.ravel(), Z.ravel()], 1).astype(np.float32); polys = [poly] if poly.geom_type == 'Polygon' else list(poly.geoms)
        A, B = [], []
        for q in polys:
            for ring in [q.exterior, *q.interiors]: c = np.array(ring.coords); A.append(c[:-1]); B.append(c[1:])
        o = wp.zeros(len(P), dtype=wp.float32); wp.launch(_seg, dim=len(P), inputs=[wp.array(P, dtype=wp.vec2), wp.array(np.concatenate(A).astype(np.float32), dtype=wp.vec2), wp.array(np.concatenate(B).astype(np.float32), dtype=wp.vec2), o]); s.t = o.numpy().reshape(R.shape)
    def __call__(s, r, z): return map_coordinates(s.t, [np.abs(r) / s.h, (z - s.z0) / s.h], order=1, mode='nearest')
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * h * k / 6.0
def smax(a, b, k): return -smin(-a, -b, k)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------------------------------------------- noise
_rng = np.random.RandomState(1975); _p = _rng.permutation(4096); _g = _rng.normal(size=(4096, 3)); _g /= np.linalg.norm(_g, axis=1, keepdims=True); _g = _g.astype(np.float32)
import numba as nb
nb.set_num_threads(4); _pi = _p.astype(np.int32)
@nb.njit(parallel=True, fastmath=True, cache=True)
def _noise(P, f, o, G, T, out):
    for i in nb.prange(P.shape[0]):
        x, y, z = P[i, 0] * f + o, P[i, 1] * f + o, P[i, 2] * f + o; a, b, c = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); x -= a; y -= b; z -= c
        u = x * x * x * (x * (x * 6 - 15) + 10); v = y * y * y * (y * (y * 6 - 15) + 10); w = z * z * z * (z * (z * 6 - 15) + 10); s = 0.0
        for dx in range(2):
            for dy in range(2):
                for dz in range(2):
                    k = T[(T[(T[(a + dx) & 4095] + b + dy) & 4095] + c + dz) & 4095]; s += (G[k, 0] * (x - dx) + G[k, 1] * (y - dy) + G[k, 2] * (z - dz)) * (u if dx else 1 - u) * (v if dy else 1 - v) * (w if dz else 1 - w)
        out[i] = s * 1.6
def noise(p, f=1.0, seed=0):
    p = np.asarray(p, np.float32); q = np.ascontiguousarray(p.reshape(-1, 3)); o = np.empty(len(q), np.float32); _noise(q, np.float32(f), np.float32(17.3 * seed), _g, _pi, o); return o.reshape(p.shape[:-1])
def fbm(p, f=1.0, o=3, seed=0): return sum(noise(p, f * 2 ** k, seed + 5 * k) * .5 ** k for k in range(o)) / sum(.5 ** k for k in range(o))

# ---------------------------------------------------------------------------------------------------- a grid that carries fields
class Grid:
    def __init__(s, lo, hi, h):
        s.lo, s.h = np.array(lo, float), h; s.n = np.ceil((np.array(hi, float) - s.lo) / h).astype(int) + 1; s.x, s.y, s.z = (s.lo[i] + h * np.arange(s.n[i], dtype=np.float32) for i in range(3))
    def pts(s): return np.stack(np.meshgrid(s.x, s.y, s.z, indexing='ij'), -1)
    def idx(s, P): return ((P - s.lo) / s.h).T
    def at(s, f, P, order=1): return map_coordinates(f, s.idx(P), order=order, mode='nearest')
    def near(s, mesh, pad, fill):
        """the distance to a mesh, computed only within `pad` of its box"""
        V, F = mesh; a = np.maximum(((V.min(0) - pad - s.lo) / s.h).astype(int), 0); b = np.minimum(((V.max(0) + pad - s.lo) / s.h).astype(int) + 1, s.n); f = np.full(s.n, fill, np.float32); sl = tuple(slice(a[i], b[i]) for i in range(3)); p = np.stack(np.meshgrid(s.x[sl[0]], s.y[sl[1]], s.z[sl[2]], indexing='ij'), -1); f[sl] = mesh_sdf(V, F, p.reshape(-1, 3)).reshape(p.shape[:3]); return f
def mesh_out(name, G, d, extra, t0, cut=None):
    """the zero surface, its vertices settled on it, its normals from the field, and the masks the glaze reads"""
    d = ndi.gaussian_filter(d, .55)
    if cut is not None: d = np.maximum(d, -cut.astype(np.float32))                                      # a break keeps its sharp edge
    V, F, _, _ = marching_cubes(d, 0.0); V = V * G.h + G.lo; F = F[:, ::-1]; ds = ndi.gaussian_filter(d, .9) if cut is None else np.where(np.abs(cut) < 1.5, ndi.gaussian_filter(d, .45), ndi.gaussian_filter(d, .9)); gr = [np.gradient(ds, G.h, axis=i) for i in range(3)]
    for _ in range(3): n = np.stack([G.at(g, V) for g in gr], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; V = V - n * G.at(d, V)[:, None] * .9
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    if np.einsum('ij,ij->', np.cross(b - a, c - a), n[F[:, 0]]) < 0: F = F[:, ::-1]
    A = {}
    A['curv'] = G.at(ndi.gaussian_laplace(d, 1.6) / G.h ** 2, V)                                     # 1/mm: + on ridges, - in valleys; about a millimetre and a half wide
    A['curvb'] = G.at(ndi.gaussian_laplace(d, 5.0) / G.h ** 2, V); occ = 0
    for h, w in ((1.0, .2), (3.0, .3), (8.0, .3), (18.0, .2)): occ = occ + w * np.clip((h - G.at(d, V + n * h)) / h, 0, 1)
    A['ao'] = 1 - occ
    for k, f in extra.items(): A[k] = f(V, n) if callable(f) else G.at(f, V)
    np.savez(os.path.join(BUILD, name + '.npz'), V=(V / 1000).astype(np.float32), F=F.astype(np.int32), N=n.astype(np.float32), **{k: np.asarray(v, np.float32) for k, v in A.items()}); print(name, len(V), 'verts', len(F), 'tris', 'box', V.min(0).round(1), V.max(0).round(1), round(time.time() - t0, 1), 's', flush=True)

def hem(th, a, b, fb, c, fc, seed):
    """a wavering line round the pot, by angle"""
    t = np.linspace(-np.pi, np.pi, 2049); q = np.stack([np.cos(t), np.sin(t), t * 0], -1); return np.interp(th, t, a + b * noise(q, fb, seed) + c * noise(q, fc, seed + 1)).astype(np.float32)
def rings(P, th, pitch, amp, seed):
    """the potter's fingers climbing the turning wall: a spiral, never even"""
    z = P[..., 2]; q = z / pitch + .55 * noise(np.stack([z * 0, z * 0, z], -1), .045, seed) * 2.2 - th / (2 * np.pi); a = .55 + .9 * noise(np.stack([np.cos(th) * 6, np.sin(th) * 6, z], -1), .06, seed + 1); return amp * a * (np.sin(2 * np.pi * q) + .35 * np.sin(4 * np.pi * q + .8))

def band(d, fn, P, *a, w=4.0):
    """fn's values where the surface is near, nought elsewhere (the noise costs)"""
    m = np.abs(d) < w; o = np.zeros(d.shape, np.float32); o[m] = fn(P[m], *[q[m] if isinstance(q, np.ndarray) else q for q in a]); return o
# ---------------------------------------------------------------------------------------------------- the teapot
def ring_of(kA, kB, nu=90, nv=70):
    u, v = np.linspace(0, 1, nu), np.linspace(0, 1, nv); a, b = patch(PT[kA], u, v), patch(PT[kB], u, v); return np.concatenate([a[:, :-1], b[:, :-1]], 1) * S
WALL, LEDGE_Z, OPEN_R = 4.4, 85.2, 41.5
def teapot(h=.62):
    t0 = time.time(); u = lambda *q: np.array(q) * S
    outer = np.concatenate([[(0, 0)], curve([(0, 0), (1.425, 0), (1.5, .075), (1.5, .15)]), curve([(1.5, .15), (1.5, .225), (2, .45), (2, .9)]), curve([(2, .9), (2, 1.35), (1.75, 1.875), (1.5, 2.4)]), curve([(1.5, 2.4), (1.4375, 2.53125), (1.3375, 2.53125), (1.4, 2.4)])]); top = outer[-1]
    full = Polygon(np.concatenate([outer, [(top[0], LEDGE_Z), (0, LEDGE_Z)]])); full = full.buffer(0); mir = lambda g: unary_union([g, Polygon([(-x, z) for x, z in g.exterior.coords])]).buffer(.001)
    shell = mir(Polygon(np.concatenate([outer, [(top[0], LEDGE_Z), (0, LEDGE_Z)]])).buffer(0)); vase = mir(Polygon(np.concatenate([outer[:-60], [(0, outer[-61][1])]])).buffer(0))
    cav = vase.buffer(-WALL, 24).intersection(sbox(-90, 9.0, 90, LEDGE_Z - 4.2)); cav = round2(cav, 3.0)                                        # the inside; its roof is the ledge the lid sits on
    mouth = sbox(-OPEN_R, 60, OPEN_R, 120); well = sbox(-1.4 * S + .1, LEDGE_Z, 1.4 * S - .1, 130); foot = sbox(-43.5, -5, 43.5, 3.0)
    sec = round2(shell.difference(cav).difference(mouth).difference(well).difference(foot), .75); B = Section(sec, 90, -6, 100)
    G = Grid((-3.0 * S - 6, -2 * S - 5, -4), (3.434 * S + 6, 2 * S + 5, 96), h); P = G.pts(); x, y, z = P[..., 0], P[..., 1], P[..., 2]; r, th = np.hypot(x, y), np.arctan2(y, x)
    wob = 1 + .0030 * np.cos(2 * th + .7) + .0016 * np.cos(3 * th + 2.1); re = r / around(th) / wob; body = B(re, z + .35 * np.cos(th - .9) * ss(20, 90, z)).astype(np.float32); out = body.copy()
    side = ss(3.5, 9, r - np.interp(z, outer[:, 1][:240], outer[:, 0][:240]) + WALL + 3)                                                          # 1 on the outside, 0 inside
    body -= band(body, lambda p, t, sd: (rings(p, t, 4.6, .075, 3) * sd + rings(p, t, 5.4, .16, 8) * (1 - sd)) * ss(8, 16, p[..., 2]) * ss(84, 78, p[..., 2]), P, th, side)
    solid = Section(vase, 90, -6, 100)(re, z).astype(np.float32)                                                                                      # the pot as if it were not hollow, for what is luted to it
    # the handle: a pulled strap, its lower end pressed home with a thumb
    hr = np.concatenate([ring_of(12, 13), ring_of(14, 15)[1:]]); H = G.near(tube(hr, 0.0, 5.0), 14, 40.); H += .16 * band(H, lambda p: fbm(p, .06, 2, 4), P)
    # the spout: thrown separately, cut, and joined where the wall is pierced with holes
    sr = ring_of(16, 17); T = G.near(tube(sr, 0.0, 16.0), 14, 40.); lv = np.linspace(0, 1, 24); la, lb = patch(PT[18], lv, np.linspace(0, 1, 70)) * S, patch(PT[19], lv, np.linspace(0, 1, 70)) * S; lip = np.concatenate([la[:, :-1], lb[:, :-1]], 1); n, m = lip.shape[:2]
    c0, c1 = lip[0], lip[-1]; low = np.array([c1 + (c0 - c1) * t for t in np.linspace(0, 1, 8)[1:-1]]); R = np.concatenate([lip, low]); k = len(R); i = np.arange(k)[:, None]; j = np.arange(m)[None]; a, b, c, e = i * m + j, i * m + (j + 1) % m, ((i + 1) % k) * m + (j + 1) % m, ((i + 1) % k) * m + j
    LF = np.concatenate([np.stack([a, b, c], -1).reshape(-1, 3), np.stack([a, c, e], -1).reshape(-1, 3)]); L = G.near(outward(R.reshape(-1, 3), LF), 6, 40.); zm = 2.4 * S
    wall = 3.1 + .5 * ss(zm - 12, zm, z); inner = T + wall; spout = np.maximum(T, z - zm); spout = smin(spout, L, 1.6); T2 = spout.copy()
    # join, hollow
    outer3 = smin(smin(solid, T2, 9.0), H, 7.0)
    skin = smin(body, np.maximum(np.maximum(outer3, -(solid + WALL * .55)), -np.maximum(r - 48.0, 40.0 - z)), 1.2)                                                                                 # the pot's own wall, and what is outside it
    skin = np.where(solid < -WALL * .8, body, skin); air = np.maximum(inner, -(solid + .6))                                                          # the spout's bore, from the wall outward
    holes = np.full(G.n, 60., np.float32); ax = np.array([1.0, 0, .30]); ax /= np.linalg.norm(ax); c = np.array([1.93 * S, 0, 1.02 * S]); e1 = np.array([0, 1., 0]); e2 = np.cross(ax, e1); w = P - c; a_ = w @ ax; uu, vv = w @ e1, w @ e2
    for hx, hy in [(0, 0)] + [(6.6 * np.cos(t), 6.6 * np.sin(t)) for t in np.arange(6) * np.pi / 3 + .2]: holes = np.minimum(holes, np.maximum(np.hypot(uu - hx, vv - hy) - 2.5, np.abs(a_ + 2) - 12))
    d = smax(skin, -air, 1.1); d = smax(d, -holes, 1.0)
    # the glaze stops in a thick roll above the foot, where he wiped it off; one chip in the rim
    line = hem(th, 5.6, 1.3, 1.6, .5, 5.0, 21); rr = np.interp(z, outer[:, 1][:240], outer[:, 0][:240])
    roll = np.exp(-((z - line - 1.5) / 1.5) ** 2) * ss(6, 2, np.abs(r - rr)); d = d - .42 * roll * (.8 + .5 * band(d, lambda p: noise(p, .05, 23), P)); d = d - .10 * ss(line - .3, line + .5, z)
    chip = np.full(G.n, 60., np.float32)                                                                                 # (struck off later: chipped())
    tip = np.array([3.36 * S, 0, 2.42 * S]); C1 = sr.mean(1)                                                                                         # under the spout: how far from the lip, how far from the middle line
    def stain(V, n): return np.where((V[:, 0] > 60) & (n[:, 2] < .45), 1, 0) * 1.0
    def along(V, n): return np.linalg.norm(V - tip, axis=1)
    G_ = dict(line=(z - line).astype(np.float32), chip=chip.astype(np.float32), spout=(T2 - solid).astype(np.float32), handle=(H - solid).astype(np.float32), ins=np.where(solid + WALL * .5 < 0, 1.0, np.where(inner < .8, 1.0, 0.0)).astype(np.float32)); G_['tipd'] = along; G_['under'] = stain
    mesh_out('teapot', G, d.astype(np.float32), G_, t0)
    chipped()
def scoop(P):
    """the break in the rim: a shell of a hollow, a little ragged; negative inside it (mm)"""
    ca = np.radians(-52.0); C = np.array([1.452 * S * np.cos(ca), 1.452 * S * np.sin(ca), 90.1]); q = P - C; qr = q @ np.array([np.cos(ca), np.sin(ca), 0]); qt = q @ np.array([-np.sin(ca), np.cos(ca), 0]); return np.sqrt((qr / 1.25) ** 2 + (qt / 1.9) ** 2 + q[..., 2] ** 2) - 3.0 + .7 * noise(P, .45, 30) + .3 * noise(P, 1.1, 31)
def chipped():
    f = os.path.join(BUILD, 'teapot.npz'); D = dict(np.load(f)); V = D['V'].astype(float) * 1000; near = np.linalg.norm(V - np.array([1.452 * S * np.cos(np.radians(-52)), 1.452 * S * np.sin(np.radians(-52)), 90.1]), axis=1) < 14; P = V[near]
    for _ in range(6): c = scoop(P); g = np.stack([(scoop(P + e) - scoop(P - e)) / .2 for e in np.eye(3) * .1], 1); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9; k = c < 0; P[k] -= (g * c[:, None])[k]
    V[near] = P; F = D['F']; hit = near[F].any(1); a, b, c = (V[F[hit, i]] for i in range(3)); fn = np.cross(b - a, c - a); N = np.zeros_like(V)
    for i in range(3): np.add.at(N, F[hit, i], fn)
    inner = np.zeros(len(V), bool); inner[near] = scoop(P) < 1.2; n = N[inner]; D['N'][inner] = (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)) * np.sign((n * D['N'][inner]).sum(1).sum() or 1); ch = np.full(len(V), 60., np.float32); ch[near] = scoop(P); D['chip'] = ch; D['V'] = (V / 1000).astype(np.float32); np.savez(f, **D); print('chipped', int((ch < .1).sum()), 'vertices')
def lid(h=.5):
    """the lid, with the knob Newell drew; hollow, with a collar that keeps it in the mouth; its origin on the ledge it sits on"""
    t0 = time.time(); a = np.concatenate([curve([(0, 3.15), (.8, 3.15), (0, 2.85), (.2, 2.7)], 120), curve([(.2, 2.7), (.4, 2.55), (1.3, 2.55), (1.3, 2.4)], 160)]); a[:, 1] -= LEDGE_Z
    top = np.concatenate([a, [(1.3 * S, .15), (0, .15)]]); mir = lambda p: Polygon([(x, z) for x, z in p] + [(-x, z) for x, z in p[::-1]]).buffer(0)
    P0 = mir(np.concatenate([[(0, a[0, 1])], top])); dome = np.concatenate([a[130:], [(1.3 * S, .15)]]); under = mir(np.concatenate([[(0, dome[0, 1])], dome, [(0, .15)]])).buffer(-4.2, 24).buffer(0); body = P0.union(sbox(-39.6, -8.0, 39.6, 1.0)).difference(sbox(-36.2, -9, 36.2, 1.2).union(under.union(sbox(-36.2, 0, 36.2, 1.6)))); B = Section(round2(body, .7), 60, -12, 34)
    G = Grid((-1.3 * S - 4, -1.3 * S - 4, -10.5), (1.3 * S + 4, 1.3 * S + 4, .75 * S + 6), h); P = G.pts(); x, y, z = P[..., 0], P[..., 1], P[..., 2]; r, th = np.hypot(x, y), np.arctan2(y, x)
    d = B(r / around(th) / (1 + .0022 * np.cos(2 * th + 2.0)), z).astype(np.float32); d -= band(d, lambda p, t: (lambda q: rings(np.stack([p[..., 0], p[..., 1], q], -1), t, 4.4, .06, 13) * ss(9, 14, q) * ss(45, 41, q))(np.hypot(p[..., 0], p[..., 1])), P, th); q = P - np.array([-17.0, 6.0, 0]); vent = np.hypot(q[..., 0], q[..., 1]) - 1.9; d = smax(d, -np.maximum(vent, 4 - z).astype(np.float32), .9)
    mesh_out('teapot_lid', G, d, dict(line=(z + hem(th, 1.2, .5, 2.0, 0, 5.0, 41)).astype(np.float32), ins=lambda V, n: np.where((V[:, 2] < 2.5) & (n[:, 2] < .2) | (n[:, 2] < -.35), 1.0, 0.0)), t0)
CUPS = {1: dict(R=38.0, foot=21.5, belly=.62, lean=.0, seed=101, rim=.45, dent=(2.4, 30, .55), pitch=6.2), 2: dict(R=39.0, foot=20.5, belly=.50, lean=.0, seed=131, rim=.6, dent=(-.7, 34, .8), pitch=5.2)}
def cup(k, h=.5):
    """a small cup without a handle: 78 mm wide, 72 mm tall, a trimmed foot, the inside turned with a spiral"""
    t0 = time.time(); c = CUPS[k]; R, f, H = c['R'], c['foot'], 72.0; from scipy.interpolate import PchipInterpolator as Pch
    zz = np.array([4.2, 6.5, 12, 22, 36, 54, 68, H]); rr = np.array([f + 1.2, f + 5.5, R * .80, R * (.90 + .02 * c['belly']), R * (.965 + .02 * c['belly']), R * .992, R * .985, R * .965]); of = Pch(zz, rr); z = np.linspace(4.2, H, 220); o = np.stack([of(z), z], 1)
    t = np.interp(z, [4, 10, 24, 50, 66, H], [6.0, 5.2, 4.2, 3.6, 3.1, 2.7]); ii = o - np.stack([t, 0 * t], 1); ii = ii[ii[:, 1] > 13]; floor = np.stack([np.linspace(0, 1, 30)[:-1] * ii[0, 0], 8.6 + (ii[0, 1] - 8.6) * np.linspace(0, 1, 30)[:-1] ** 3.2], 1)
    poly = np.concatenate([[(0, 2.6), (f - 4.2, 2.6), (f - 3.4, 0), (f, 0), (f + .4, 1.6)], o, ii[::-1], floor[::-1]]); m = Polygon(np.concatenate([poly, poly[::-1] * [-1, 1]])).buffer(0); B = Section(round2(m, .85), 50, -4, 80); G = Grid((-43, -43, -3), (43, 43, 76), h); P = G.pts(); x, y, z = P[..., 0], P[..., 1], P[..., 2]; r, th = np.hypot(x, y), np.arctan2(y, x); sd = c['seed']
    w = 1 + (.010 * np.cos(2 * th + sd) + .005 * np.cos(3 * th + 2 * sd)) * ss(6, 60, z); zr = z + hem(th, 0, c['rim'], 1.1, .25, 3.0, sd) * 1.4 * ss(40, 72, z)
    a0, zd, dep = c['dent']; da = np.angle(np.exp(1j * (th - a0))); inside = ss(1.6, -1.6, r - np.interp(z, o[:, 1], o[:, 0]) + 2.0); dent = dep * np.exp(-(da / .34) ** 2 - ((z - zd) / 15) ** 2); re = r / w + dent * (1 - .5 * inside)
    d = B(re, zr).astype(np.float32); d -= band(d, lambda p, t, i: rings(p, t, c['pitch'], .13, sd + 3) * (1 - i) * ss(7, 14, p[..., 2]) * ss(70, 62, p[..., 2]) + rings(p, t, 7.0, .20, sd + 5) * i * ss(10, 18, p[..., 2]) * ss(68, 60, p[..., 2]), P, th, inside)
    line = hem(th, 6.2, 1.6, 1.7, .5, 5.0, sd + 7); so = np.exp(-((z - line - 1.2) / 1.2) ** 2) * (1 - inside); d -= (.34 * so * (.8 + .5 * band(d, lambda p: noise(p, .06, sd + 9), P)) + .10 * ss(line - .3, line + .4, z)).astype(np.float32)
    mesh_out(f'cup_{k}', G, d, dict(line=np.where(inside > .5, 30.0, z - line).astype(np.float32), ins=inside.astype(np.float32)), t0)
    # what the tea needs: the radius of the inside at every height
    zt = np.linspace(9.0, 71.5, 126); ri = [float(np.interp(0, *(lambda q: (q[1], q[0]))((np.linspace(0, 45, 901), B(np.linspace(0, 45, 901), np.full(901, a)) * 1.0)))) if False else a for a in zt]; rs = np.linspace(0, 45, 901); prof = []
    for a in zt: q = B(rs, np.full(901, a)); i = np.argmax(q < 0) if q[0] > 0 else 0; prof.append(rs[i])
    np.save(os.path.join(BUILD, f'cup_{k}_in.npy'), np.stack([zt, np.array(prof)], 1) / 1000)
if __name__ == '__main__':
    for n in sys.argv[1:] or ['teapot', 'lid', 'cup_1', 'cup_2']: (teapot if n == 'teapot' else chipped if n == 'chip' else lid if n == 'lid' else (lambda n=n: cup(int(n[-1]))))()
