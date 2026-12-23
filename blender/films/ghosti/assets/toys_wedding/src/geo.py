"""geo.py: how the toys are shaped. numpy meshes: rounded blocks, turned pieces, bent wire, cut plates, each one continuous skin with real
rounded edges, dense enough to be knocked and worn; every point carries `edge` (rubbed arrises 0..1) and `cav` (recesses 0..1).
units: metres in the file; the shapes below are written in millimetres and scaled at the end (MM)."""
import math, os
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
MM = .001

# ------------------------------------------------------------------------------------------------ noise
def _perm(seed): return np.random.default_rng(seed).permutation(256)
def noise3(P, seed=0):
    """gradient noise, about -1..1"""
    P = np.asarray(P, float); p = _perm(seed); p = np.concatenate([p, p, p]); I = np.floor(P).astype(int); f = P - I; I &= 255; u = f * f * f * (f * (f * 6 - 15) + 10); G = np.array([(1, 1, 0), (-1, 1, 0), (1, -1, 0), (-1, -1, 0), (1, 0, 1), (-1, 0, 1), (1, 0, -1), (-1, 0, -1), (0, 1, 1), (0, -1, 1), (0, 1, -1), (0, -1, -1), (1, 1, 0), (-1, 1, 0), (0, -1, 1), (0, -1, -1)], float); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                h = p[p[p[I[:, 0] + a] + I[:, 1] + b] + I[:, 2] + c] & 15; g = (G[h] * (f - (a, b, c))).sum(1); r = r + g * (u[:, 0] if a else 1 - u[:, 0]) * (u[:, 1] if b else 1 - u[:, 1]) * (u[:, 2] if c else 1 - u[:, 2])
    return r * 1.4
def fbm(P, seed=0, n=4, gain=.5, lac=2.03):
    P = np.asarray(P, float); a, r, t = 1., 0., 0.
    for k in range(n): r = r + a * noise3(P * lac ** k + 17.3 * k, seed + k); t += a; a *= gain
    return r / t
sstep = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))

# ------------------------------------------------------------------------------------------------ into Blender
def coll(name, parent=None):
    c = bpy.data.collections.get(name)
    if c is None: c = bpy.data.collections.new(name); (parent or bpy.context.scene.collection).children.link(c)
    return c
def mesh_data(name, V, F, mats=(), uv=None, attrs=None, mi=None, smooth=True, sharp=None):
    """V (n, 3) metres; F: arrays (k, 3) / (k, 4) or a list of them; uv per point; attrs {name: per point value(s)}; mi per face"""
    F = [np.asarray(f, np.int32) for f in (F if isinstance(F, (list, tuple)) else [F]) if len(f)]; me = bpy.data.meshes.new(name); V = np.asarray(V, np.float32); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); li = np.concatenate([f.ravel() for f in F]); me.loops.add(len(li)); me.loops.foreach_set('vertex_index', li)
    n = sum(len(f) for f in F); me.polygons.add(n); sz = np.concatenate([np.full(len(f), f.shape[1]) for f in F]); st = np.concatenate([[0], np.cumsum(sz)[:-1]]).astype(np.int32); me.polygons.foreach_set('loop_start', st); me.polygons.foreach_set('use_smooth', np.full(n, smooth))
    if mi is not None: me.polygons.foreach_set('material_index', np.asarray(mi, np.int32))
    if uv is not None: l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.asarray(uv, np.float32)[li].ravel())
    me.update(calc_edges=True)
    for k, a in (attrs or {}).items():
        a = np.asarray(a, np.float32)
        if a.ndim == 1: me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', a)
        elif a.shape[1] == 3: me.attributes.new(k, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', a.ravel())
        else: me.attributes.new(k, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', a.ravel())
    if sharp is not None: me.set_sharp_from_angle(angle=math.radians(sharp))
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(m)
    return me
def obj(name, me, c, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, me); c.objects.link(o); o.location = loc
    if parent is not None: o.parent = parent
    return o
def empty(name, c, parent=None, size=.01, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); o.empty_display_size = size; c.objects.link(o); o.location = loc
    if parent is not None: o.parent = parent
    return o

class Shape:
    """a skin being made: V millimetres, F faces, per-point attributes, a material index a face; + joins two"""
    def __init__(s, V, F, uv=None, mi=0, **at):
        s.V = np.asarray(V, float); s.F = [np.asarray(f, int) for f in (F if isinstance(F, list) else [F]) if len(f)]; s.uv = np.zeros((len(s.V), 2)) if uv is None else np.asarray(uv, float); s.mi = [np.full(len(f), mi) if np.isscalar(mi) else np.asarray(mi) for f in s.F]; s.at = {k: np.asarray(v, float) if not np.isscalar(v) else np.full(len(s.V), float(v)) for k, v in at.items()}
    def copy(s): q = Shape(s.V.copy(), [f.copy() for f in s.F], s.uv.copy()); q.mi = [m.copy() for m in s.mi]; q.at = {k: v.copy() for k, v in s.at.items()}; return q
    def move(s, x=0, y=0, z=0): s.V = s.V + (x, y, z); return s
    def turn(s, deg, ax='Z', about=(0, 0, 0)): R = np.array(Matrix.Rotation(math.radians(deg), 3, ax if isinstance(ax, str) else Vector(ax))); s.V = (s.V - about) @ R.T + about; return s
    def scale(s, x, y=None, z=None): s.V = s.V * (x, x if y is None else y, x if z is None else z); return s
    def mat(s, i): s.mi = [np.full(len(f), i) for f in s.F]; return s
    def set(s, **at): s.at.update({k: np.full(len(s.V), float(v)) if np.isscalar(v) else np.asarray(v, float) for k, v in at.items()}); return s
    def __add__(s, o):
        n = len(s.V); q = Shape(np.concatenate([s.V, o.V]), s.F + [f + n for f in o.F], np.concatenate([s.uv, o.uv])); q.mi = s.mi + o.mi
        for k in set(s.at) | set(o.at):
            a, b = s.at.get(k), o.at.get(k); w = (a if a is not None else b).shape[1:]; q.at[k] = np.concatenate([a if a is not None else np.zeros((n,) + w), b if b is not None else np.zeros((len(o.V),) + w)])
        return q
    def normals(s):
        N = np.zeros_like(s.V)
        for f in s.F:
            for a, b, c in ((0, 1, 2),) if f.shape[1] == 3 else ((0, 1, 2), (0, 2, 3)): q = np.cross(s.V[f[:, b]] - s.V[f[:, a]], s.V[f[:, c]] - s.V[f[:, a]]); [np.add.at(N, f[:, k], q) for k in (a, b, c)]
        return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-20)
    def edges(s): return np.unique(np.sort(np.concatenate([np.stack([f[:, i], f[:, (i + 1) % f.shape[1]]], 1) for f in s.F for i in range(f.shape[1])]), 1), axis=0)
    def bump(s, h): s.V = s.V + s.normals() * np.asarray(h)[:, None]; return s                                # out along the skin by h millimetres
    def wobble(s, amp, size, seed=0, n=3): return s.bump(amp * fbm(s.V / size + 31.7 * seed, seed, n))
    def smooth(s, it=1, k=.5, keep=None):
        E = s.edges(); d = np.bincount(E.ravel(), minlength=len(s.V))[:, None]
        for _ in range(it):
            A = np.zeros_like(s.V); np.add.at(A, E[:, 0], s.V[E[:, 1]]); np.add.at(A, E[:, 1], s.V[E[:, 0]]); Q = s.V + k * (A / np.maximum(d, 1) - s.V); s.V = Q if keep is None else np.where(keep[:, None], s.V, Q)
        return s
    def curv(s, blur=2):
        """mean curvature at the points (1/mm, + on arrises), a little spread"""
        E, N = s.edges(), s.normals(); d = s.V[E[:, 1]] - s.V[E[:, 0]]; c = ((N[E[:, 1]] - N[E[:, 0]]) * d).sum(1) / ((d * d).sum(1) + 1e-9); n = np.maximum(np.bincount(E.ravel(), minlength=len(s.V)), 1); H = (np.bincount(E[:, 0], c, len(s.V)) + np.bincount(E[:, 1], c, len(s.V))) / n
        for _ in range(blur): H = .5 * H + .5 * (np.bincount(E[:, 0], H[E[:, 1]], len(s.V)) + np.bincount(E[:, 1], H[E[:, 0]], len(s.V))) / n
        return H
    def worn(s, r=1.2, blur=3):
        """`edge` and `cav` from the shape itself: r = the radius (mm) that counts as a full arris"""
        H = s.curv(blur); s.at['edge'] = sstep(H * r, .10, .62); s.at['cav'] = sstep(-H * r, .06, .5); return s
    def knocks(s, n, seed, size=(.5, 1.6), depth=.35):
        """small dents, mostly on arrises, as things get that are handled"""
        g = np.random.default_rng(seed); w = np.clip(s.at.get('edge', np.ones(len(s.V))), .04, 1) ** 2; ix = g.choice(len(s.V), n, p=w / w.sum()); N = s.normals(); h = np.zeros(len(s.V))
        for i in ix: r = g.uniform(*size); d = np.linalg.norm(s.V - s.V[i], axis=1) / r; h = np.maximum(h, depth * r / size[1] * g.uniform(.4, 1) * np.clip(1 - d * d, 0, 1) ** 1.5)
        s.V = s.V - N * h[:, None]; s.at['edge'] = np.maximum(s.at.get('edge', np.zeros(len(s.V))), np.clip(h / depth * 2.2, 0, 1)); return s
    def me(s, name, mats, **kw):
        at = {k: v * MM if k in ('log',) else v for k, v in s.at.items()}; return mesh_data(name, s.V * MM, s.F, mats, uv=s.uv, attrs=at, mi=np.concatenate(s.mi), **kw)
    def make(s, name, mats, c, parent=None, loc=(0, 0, 0), **kw): return obj(name, s.me(name, mats, **kw), c, parent, loc)

def weld(V, F, tol=1e-5):
    k = np.round(V / tol).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); return V[i], [inv[f] for f in F], i

# ------------------------------------------------------------------------------------------------ blocks
def block(w, d, h, r=1.2, step=1.0, arc=4, foot=True):
    """a rounded block: centred on x, y; z from 0 (foot) or centred. One skin, its arrises quarter-round, radius r (or (rx, ry, rz) no)"""
    half = np.array([w, d, h]) / 2; r = min(r, .49 * min(w, d, h)); ax = []
    for k in range(3): q = half[k] - r; m = max(1, int(round(2 * q / step))); e = r * np.tan(np.linspace(0, math.pi / 4, arc + 1)[1:]); ax.append(np.concatenate([-(q + e[::-1]), np.linspace(-q, q, m + 1), q + e]))
    Vs, Fs, n = [], [], 0
    for k in range(3):
        a, b = [(1, 2), (2, 0), (0, 1)][k]; A, B = np.meshgrid(ax[a], ax[b], indexing='ij')
        for sg in (-1, 1):
            P = np.zeros(A.shape + (3,)); P[..., a] = A; P[..., b] = B; P[..., k] = sg * half[k]; I = np.arange(A.size).reshape(A.shape) + n; q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); Fs.append(q if sg > 0 else q[:, ::-1]); Vs.append(P.reshape(-1, 3)); n += A.size
    P = np.concatenate(Vs); q = np.clip(P, -(half - r), half - r); D = P - q; D /= np.linalg.norm(D, axis=1, keepdims=True); V = q + r * D; V, F, _ = weld(V, [np.concatenate(Fs)]); s = Shape(V, F)
    if foot: s.move(z=h / 2)
    return s

def softbar(w, d, h, p=4.2, r0=4., r1=3., step=1.6, seg=96, taper=0., belly=0., z0=0.):
    """a softly squared upright bar: superellipse section (power p), ends rolled over with radii r0 (top) and r1 (foot)"""
    a = np.arange(seg) * 2 * math.pi / seg; c, s = np.cos(a), np.sin(a); sx, sy = np.sign(c) * np.abs(c) ** (2 / p), np.sign(s) * np.abs(s) ** (2 / p); Z, I = [], []
    for t in np.linspace(0, math.pi / 2, 8): Z.append(r1 * (1 - math.sin(t))); I.append(r1 * (1 - math.cos(t)))
    Z, I = Z[::-1], I[::-1]; m = max(2, int((h - r0 - r1) / step)); Z += list(np.linspace(r1, h - r0, m + 1)[1:]); I += [0.] * m
    for t in np.linspace(0, math.pi / 2, 8)[1:]: Z.append(h - r0 + r0 * math.sin(t)); I.append(r0 * (1 - math.cos(t)))
    Z, I = np.array(Z), np.array(I); order = np.argsort(Z, kind='stable'); Z, I = Z[order], I[order]; u = Z / h; k = 1 + taper * (u - .5) + belly * np.sin(math.pi * u)
    X = (w / 2 * k)[:, None] * sx - np.sign(sx) * np.minimum(np.abs(sx) * (w / 2), I[:, None] * np.abs(sx) ** .5 * 1.) ; Y = (d / 2 * k)[:, None] * sy - np.sign(sy) * np.minimum(np.abs(sy) * (d / 2), I[:, None] * np.abs(sy) ** .5 * 1.)
    n, P = len(Z), np.stack([X, Y, np.repeat(Z[:, None], seg, 1) + z0], -1); rings = [P[i] for i in range(n)]
    # caps: the section shrinks to a point over a few rings, slightly crowned
    def cap(R, up):
        out = []; c0 = R.mean(0)
        for t in (.80, .55, .28): out.append(c0 + (R - c0) * t + (0, 0, up * .35 * (1 - t * t)))
        return out, c0 + (0, 0, up * .35)
    c1, p1 = cap(rings[-1], 1); c0, p0 = cap(rings[0], -1); allr = c0[::-1] + rings + c1; V = np.concatenate(allr + [p0[None], p1[None]]); m = len(allr); ix = np.arange(m * seg).reshape(m, seg); F = np.stack([ix[:-1], np.roll(ix, -1, 1)[:-1], np.roll(ix, -1, 1)[1:], ix[1:]], -1).reshape(-1, 4); a0, a1 = m * seg, m * seg + 1
    T = np.concatenate([np.stack([np.roll(ix[0], -1), ix[0], np.full(seg, a0)], 1), np.stack([ix[-1], np.roll(ix[-1], -1), np.full(seg, a1)], 1)]); return Shape(V, [F, T])

# ------------------------------------------------------------------------------------------------ the lathe
def spline(P, n=8, closed=False):
    P = np.asarray(P, float); Q = np.concatenate([P[-1:], P, P[:2]]) if closed else np.concatenate([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]]); out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]; t = np.linspace(0, 1, n, endpoint=False)[:, None]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(out + ([] if closed else [P[-1:]]))
def even(P, step):
    P = np.asarray(P, float); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); n = max(2, int(round(s[-1] / step)) + 1); u = np.linspace(0, s[-1], n); return np.stack([np.interp(u, s, P[:, k]) for k in range(P.shape[1])], 1)
def turned(profile, seg=72, step=None):
    """(r, z) from bottom to top, revolved about Z; r = 0 closes an end"""
    pr = np.asarray(profile, float); pr = even(pr, step) if step else pr; r, z = pr[:, 0], pr[:, 1]; a = np.arange(seg) * 2 * math.pi / seg; tip = [r[0] < 1e-6, r[-1] < 1e-6]; b = slice(1 if tip[0] else 0, len(r) - 1 if tip[1] else None); R, Z = r[b], z[b]; m = len(R); V = np.stack([R[:, None] * np.cos(a), R[:, None] * np.sin(a), np.repeat(Z[:, None], seg, 1)], -1).reshape(-1, 3); ix = np.arange(m * seg).reshape(m, seg); F = [np.stack([ix[:-1], np.roll(ix, -1, 1)[:-1], np.roll(ix, -1, 1)[1:], ix[1:]], -1).reshape(-1, 4)]; T = []; n = len(V); ex = []
    if tip[0]: ex.append((0, 0, z[0])); T.append(np.stack([np.roll(ix[0], -1), ix[0], np.full(seg, n)], 1)); n += 1
    if tip[1]: ex.append((0, 0, z[-1])); T.append(np.stack([ix[-1], np.roll(ix[-1], -1), np.full(seg, n)], 1))
    if ex: V = np.concatenate([V, ex]); F.append(np.concatenate(T))
    return Shape(V, F)
def arc_pts(cx, cz, r, a0, a1, n=8): t = np.radians(np.linspace(a0, a1, n)); return [(cx + r * math.cos(q), cz + r * math.sin(q)) for q in t]
def ball(R, seg=64, rings=40, hole=0., lip=.5, flat=0.):
    """a turned bead: optional drilled hole of radius `hole` through z with rounded lips, `flat`: a little flat at the foot"""
    if hole:
        a = math.asin(min(.9, (hole + lip) / R)); z1 = R * math.cos(a); out = arc_pts(0, 0, R, -90 + math.degrees(a), 90 - math.degrees(a), rings); up = [(hole + lip * (1 - math.sin(t)), z1 - lip * .1 - lip * (1 - math.cos(t)) * 1.) for t in np.linspace(0, math.pi / 2, 5)[1:]]; pr = [(p[0], -p[1]) for p in up[::-1]] + out + up; pr = [(hole, -z1 + lip + 2.)] + pr + [(hole, z1 - lip - 2.)]; return turned(pr, seg)
    P = arc_pts(0, 0, R, -90, 90, rings); P = [(max(0., p[0]), max(p[1], -R + flat)) for p in P]; P[0] = (0., -R + flat); P[-1] = (0., R); return turned(P, seg)

# ------------------------------------------------------------------------------------------------ wire
def frames(P):
    """rotation-minimising frames along a path: (tangent, a, b)"""
    n = len(P); T = np.gradient(P, axis=0); ln = np.linalg.norm(T, axis=1)
    bad = ln < 1e-9
    if bad.any():
        good = np.flatnonzero(~bad); T = T[good[np.clip(np.searchsorted(good, np.arange(n)), 0, len(good) - 1)]] if len(good) else np.tile([1., 0, 0], (n, 1)); ln = np.linalg.norm(T, axis=1)
    T /= ln[:, None]; A = np.zeros((n, 3)); u = np.array([0, 0, 1.]) if abs(T[0, 2]) < .9 else np.array([1., 0, 0]); a = np.cross(T[0], u); a /= np.linalg.norm(a); TT = T.tolist(); out = []
    ax, ay, az = a
    for tx, ty, tz in TT:
        d = ax * tx + ay * ty + az * tz; ax -= d * tx; ay -= d * ty; az -= d * tz; l = math.sqrt(ax * ax + ay * ay + az * az) or 1.; ax /= l; ay /= l; az /= l; out.append((ax, ay, az))
    A = np.array(out); return T, A, np.cross(T, A)
def tube_pts(P, r, k=10, cap=True):
    """the points of a round wire along P (n, 3): (n + 2 rings when capped) x k; r a number or one per point"""
    T, A, B = frames(P); a = np.arange(k) * 2 * math.pi / k; r = np.broadcast_to(np.asarray(r, float), (len(P),)); D = np.cos(a)[None, :, None] * A[:, None] + np.sin(a)[None, :, None] * B[:, None]; V = P[:, None] + r[:, None, None] * D
    if cap: e0 = P[0] - T[0] * r[0] * .35 + .55 * r[0] * D[0]; e1 = P[-1] + T[-1] * r[-1] * .35 + .55 * r[-1] * D[-1]; V = np.concatenate([e0[None], V, e1[None]])
    return V.reshape(-1, 3)
def tube_faces(n, k, cap=True):
    m = n + 2 if cap else n; ix = np.arange(m * k).reshape(m, k); F = np.stack([ix[:-1], np.roll(ix, -1, 1)[:-1], np.roll(ix, -1, 1)[1:], ix[1:]], -1).reshape(-1, 4)[:, ::-1]; out = [F]
    if cap: tri = np.array([(0, i, i + 1) for i in range(1, k - 1)]); out.append(np.concatenate([tri, tri[:, ::-1] + (m - 1) * k]))
    return out
def tube_uv(P, r, k, cap=True): s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); s = np.concatenate([s[:1], s, s[-1:]]) if cap else s; return np.stack([np.repeat(s[:, None], k, 1), np.repeat((np.arange(k) / k)[None], len(s), 0)], -1).reshape(-1, 2)
def wire(P, r, k=10, cap=True): P = np.asarray(P, float); return Shape(tube_pts(P, r, k, cap), tube_faces(len(P), k, cap), tube_uv(P, r, k, cap))

def ribbon(path, w, h, r=.25, corner=0, arc=2):
    """a flat metal track along a polyline in the plane (mitred bends): width w, thickness h, arrises r"""
    P = np.asarray(path, float); n = len(P); d = np.diff(P, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); no = np.stack([-d[:, 1], d[:, 0]], 1); M = np.concatenate([no[:1], no[:-1] + no[1:], no[-1:]]); sc = np.concatenate([[1.], 2 / np.maximum(.2, (M[1:-1] ** 2).sum(1)), [1.]]); M = M * np.where(np.arange(n)[:, None] % (n - 1) == 0, 1, sc[:, None])
    sec = [(-w / 2, 0)] + [(-w / 2 + r - r * math.cos(t), h - r + r * math.sin(t)) for t in np.linspace(0, math.pi / 2, arc + 1)] + [(w / 2 - r + r * math.sin(t), h - r + r * math.cos(t)) for t in np.linspace(0, math.pi / 2, arc + 1)] + [(w / 2, 0)]; sec = np.array(sec); k = len(sec)
    # extra stations hold the bends crisp
    S, Mm = [P[0]], [M[0]]
    for i in range(n - 1):
        L = np.linalg.norm(P[i + 1] - P[i]); m = max(1, int(L / 3.0))
        for j in range(1, m + 1): t = j / m; S.append(P[i] + (P[i + 1] - P[i]) * t); Mm.append(M[i + 1] if j == m else no[i])
    S, Mm = np.array(S), np.array(Mm); V = np.concatenate([S[:, None] + Mm[:, None] * sec[None, :, :1], np.repeat(sec[None, :, 1:], len(S), 0)], -1); m = len(S); ix = np.arange(m * k).reshape(m, k); F = np.stack([ix[:-1, :-1], ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:]], -1).reshape(-1, 4); tri = np.array([(0, i, i + 1) for i in range(1, k - 1)]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=1))]); return Shape(V.reshape(-1, 3), [F, np.concatenate([tri, tri[:, ::-1] + (m - 1) * k])], np.stack([np.repeat(s[:, None], k, 1), np.repeat(sec[None, :, 0], m, 0)], -1).reshape(-1, 2))

# ------------------------------------------------------------------------------------------------ cut plates (paper, letters)
def plate(outlines, t, bevel=0., seg=2):
    """flat outlines (the first the outside, the rest holes; mm) with a thickness t, centred on z = 0"""
    cu = bpy.data.curves.new('tmp', 'CURVE'); cu.dimensions, cu.fill_mode = '2D', 'BOTH'
    for ol in outlines:
        sp = cu.splines.new('POLY'); sp.points.add(len(ol) - 1); sp.points.foreach_set('co', np.concatenate([np.asarray(ol, float), np.zeros((len(ol), 1)), np.ones((len(ol), 1))], 1).ravel()); sp.use_cyclic_u = True
    cu.extrude = t / 2 - bevel; cu.bevel_depth = bevel; cu.bevel_resolution = seg; cu.offset = -bevel; o = bpy.data.objects.new('tmp', cu); bpy.context.scene.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); n = len(me.vertices); V = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); T, Q = [], []
    for p in me.polygons: (T if len(p.vertices) == 3 else Q).append(tuple(p.vertices)) if len(p.vertices) in (3, 4) else T.extend([(p.vertices[0], p.vertices[i], p.vertices[i + 1]) for i in range(1, len(p.vertices) - 1)])
    bpy.data.objects.remove(o); bpy.data.meshes.remove(me); bpy.data.curves.remove(cu); V, F, _ = weld(V, [np.array(q).reshape(-1, c) for q, c in ((Q, 4), (T, 3)) if len(q)], 1e-4); return Shape(V, F, V[:, :2])
def rounded_outline(P, r, n=5):
    """a polygon's corners opened to radius r"""
    P = np.asarray(P, float); P = P[np.linalg.norm(P - np.roll(P, 1, 0), axis=1) > 1e-6]; out = []
    for i in range(len(P)):
        a, b, c = P[i - 1], P[i], P[(i + 1) % len(P)]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv; ha = math.acos(np.clip(u @ v, -1, 1)) / 2; d = min(r / math.tan(ha), .45 * lu, .45 * lv); p, q = b + u * d, b + v * d
        for t in np.linspace(0, 1, n): out.append((1 - t) ** 2 * p + 2 * t * (1 - t) * b + t * t * q)
    return np.array(out)

# ------------------------------------------------------------------------------------------------ keys
FR = lambda k: 1 + 3 * int(k)                                                                                 # pose number k = 8 t -> frame
def curves_of(ob, path, n, frames_, vals, action=None):
    """vals (len(frames), n): constant keys, written straight into f-curves"""
    ad = ob.animation_data or ob.animation_data_create(); act = ad.action
    if act is None: act = bpy.data.actions.new((ob.name if not isinstance(ob, bpy.types.Key) else ob.name) + '_act'); ad.action = act
    vals = np.asarray(vals, float).reshape(len(frames_), n)
    for i in range(n):
        fc = act.fcurve_ensure_for_datablock(ob, path, index=i) if n > 1 else act.fcurve_ensure_for_datablock(ob, path)
        keep = [0] + [j for j in range(1, len(frames_)) if abs(vals[j, i] - vals[j - 1, i]) > 1e-9]; m = len(keep); fc.keyframe_points.clear(); fc.keyframe_points.add(m); co = np.stack([np.asarray(frames_, float)[keep], vals[keep, i]], 1); fc.keyframe_points.foreach_set('co', co.ravel()); fc.keyframe_points.foreach_set('interpolation', np.zeros(m, np.int32)); fc.update()
def key_matrices(ob, frames_, Ms):
    """a list of 4x4 (mathutils) as constant keys on location, rotation_quaternion, scale"""
    ob.rotation_mode = 'QUATERNION'; L, Q, S = [], [], []; prev = None
    for M in Ms:
        l, q, s = M.decompose()
        if prev is not None and prev.dot(q) < 0: q.negate()
        prev = q; L.append(l); Q.append(q); S.append(s)
    curves_of(ob, 'location', 3, frames_, L); curves_of(ob, 'rotation_quaternion', 4, frames_, Q); curves_of(ob, 'scale', 3, frames_, S); ob.location, ob.rotation_quaternion, ob.scale = L[0], Q[0], S[0]
def key_show(ob, frames_, vis):
    v = 1. - np.asarray(vis, float); curves_of(ob, 'hide_render', 1, frames_, v); curves_of(ob, 'hide_viewport', 1, frames_, v); ob.hide_render = ob.hide_viewport = bool(v[0])
def key_shapes(ob, frames_, Vs):
    """replacement animation: one absolute shape key a pose (Vs: (poses, n, 3) metres), eval_time in constant keys"""
    uniq, idx = [], []
    for V in Vs:
        V = np.asarray(V, np.float32)
        if uniq and np.array_equal(uniq[-1], V): idx.append(len(uniq) - 1); continue
        uniq.append(V); idx.append(len(uniq) - 1)
    ob.data.vertices.foreach_set('co', uniq[0].ravel()); ob.shape_key_add(name='basis', from_mix=False); key = ob.data.shape_keys; key.use_relative = False
    for j, V in enumerate(uniq[1:]): kb = ob.shape_key_add(name=f'pose_{j + 1:02d}', from_mix=False); kb.points.foreach_set('co', V.ravel())
    key.key_blocks[0].points.foreach_set('co', uniq[0].ravel())
    for kb in key.key_blocks: kb.interpolation = 'KEY_LINEAR'
    ev = [key.key_blocks[i].frame for i in idx]; curves_of(key, 'eval_time', 1, frames_, ev); key.eval_time = ev[0]; ob.data.update()

def strip(path, w, t, side, r=.25):
    """a flat bar bent in one plane: path (n, 3), width w along `side`, thickness t"""
    P = np.asarray(path, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); S_ = np.asarray(side, float); S_ = S_ / np.linalg.norm(S_); U = np.cross(T, S_); r = min(r, .45 * t, .45 * w); q = []
    for cx, cy, a0 in ((w / 2 - r, t / 2 - r, 0), (-w / 2 + r, t / 2 - r, 90), (-w / 2 + r, -t / 2 + r, 180), (w / 2 - r, -t / 2 + r, 270)): q += [(cx + r * math.cos(math.radians(a0 + b)), cy + r * math.sin(math.radians(a0 + b))) for b in (0, 45, 90)]
    q = np.array(q); k = len(q); V = P[:, None] + q[None, :, :1] * S_ + q[None, :, 1:] * U[:, None]; e = lambda i, sg: P[i] + sg * T[i] * r + (V[i] - P[i]) * (1 - r / max(w, t)); V = np.concatenate([e(0, -1)[None], V, e(-1, 1)[None]]); m = len(V); ix = np.arange(m * k).reshape(m, k); F = np.stack([ix[:-1], np.roll(ix, -1, 1)[:-1], np.roll(ix, -1, 1)[1:], ix[1:]], -1).reshape(-1, 4); tri = np.array([(0, i, i + 1) for i in range(1, k - 1)]); s = Shape(V.reshape(-1, 3), [F, np.concatenate([tri[:, ::-1], tri + (m - 1) * k])])
    if (s.normals() * (s.V - np.repeat(np.concatenate([P[:1], P, P[-1:]]), k, 0))).sum() < 0: s.F = [f[:, ::-1] for f in s.F]
    return s
def screw(R=2.1, h=.7, seg=36, slot=.5, turn=0.):
    """a slotted countersunk head, seen from above"""
    n = 13; g = np.linspace(-1, 1, 2 * n + 1); A, B = np.meshgrid(g, g, indexing='ij'); L = np.maximum(np.abs(A), np.abs(B)); N = np.sqrt(A * A + B * B) + 1e-9; X, Y = A * L / N * R, B * L / N * R; r = np.sqrt(X * X + Y * Y) / R; Z = h * (1 - .35 * r * r) * (1 - sstep(r, .86, 1.)) + h * .25 * sstep(r, .86, 1.) * (1 - sstep(r, .97, 1.)); Z -= .55 * h * (1 - sstep(np.abs(Y), slot * .45, slot * .62)) * (1 - sstep(r, .96, 1.)); I = np.arange(A.size).reshape(A.shape); s = Shape(np.stack([X, Y, Z], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4)); s.set(cav=(1 - sstep(np.abs(Y), slot * .4, slot * .8)).ravel() * .9, edge=sstep(r, .7, .95).ravel() * .6); return s.turn(turn)
