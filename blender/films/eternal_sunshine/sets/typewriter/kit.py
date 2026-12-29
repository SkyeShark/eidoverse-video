"""shapes for a machine: millimetres in, metres out. Every shape is (V, F, e): points, faces, e = how much an edge is worn (0..1). A Part gathers shapes with their materials into one mesh."""
import bpy, math, numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon, delaunay_2d_cdt
pi = math.pi; LITE = False      # LITE: the same shapes with few faces, for the machines that stand further off
def few(n, k=4, least=8): return max(least, n // k) if LITE else n
def T(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = (x, y, z); return m
def R(deg, axis): return np.array(Matrix.Rotation(math.radians(deg), 4, axis))
def axes(x, y, z, o=(0, 0, 0)): m = np.eye(4); m[:3, 0], m[:3, 1], m[:3, 2], m[:3, 3] = x, y, z, o; return m
def unit(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

# ---- outlines in the plane; what is solid lies to the left
def circle(r, n=32, x=0, y=0, a0=0): n = few(n, 4, 8); a = a0 + np.arange(n) * 2 * pi / n; return np.c_[x + r * np.cos(a), y + r * np.sin(a)]
def rounded(P, r, seg=5):
    """a polygon with round corners; r one number or one for each corner"""
    P = np.asarray(P, float); n = len(P); r = np.broadcast_to(r, n); out = []; seg = few(seg, 5, 1)
    for i in range(n):
        p, a, b = P[i], P[i - 1], P[(i + 1) % n]; u, v = unit(a - p), unit(b - p); c = np.clip(u @ v, -1, 1); th = math.acos(c)
        if r[i] <= 0 or th > pi - .02: out.append(p); continue
        d = min(r[i] / math.tan(th / 2), .49 * np.linalg.norm(a - p), .49 * np.linalg.norm(b - p)); q = d * math.tan(th / 2); m = p + unit(u + v) * q / math.sin(th / 2); s, e = p + u * d - m, p + v * d - m; w = math.atan2(s[0] * e[1] - s[1] * e[0], s @ e)
        for k in range(seg + 1): t = w * k / seg; out.append(m + np.array([s[0] * math.cos(t) - s[1] * math.sin(t), s[0] * math.sin(t) + s[1] * math.cos(t)]))
    return np.array(out)
def rrect(w, h, r, seg=5, x=0, y=0): return rounded([(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], r, seg)
def offset(L, e):
    """moves an outline to its left by e (corners mitred)"""
    d = unit(np.roll(L, -1, 0) - L); n = np.c_[-d[:, 1], d[:, 0]]; m = n + np.roll(n, 1, 0); k = np.maximum((m * m).sum(1) / 2, .35); return L + e * m / k[:, None]

# ---- shapes
def plate(loops, t, r=.25, seg=2, sup=.8, z=0.0):
    """a flat piece of thickness t from an outline (first loop, counter-clockwise) with holes (clockwise), its rims rounded by r"""
    loops = [np.asarray(l, float) for l in (loops if isinstance(loops, (list, tuple)) else [loops])]
    if LITE: loops, sup, seg = loops[:1], 0, 1
    up = [(r * (1 - math.sin(a)), t - r * (1 - math.cos(a)), .45 + .55 * math.sin(2 * a)) for a in (k / seg * pi / 2 for k in range(seg + 1))]
    rings = ([(r + sup, t, 0)] if sup else []) + up + ([(i, t - h, e) for i, h, e in reversed(up)] if not LITE else [(0, 0, .5)]) + ([(r + sup, 0, 0)] if sup else []); V, E, F, start = [], [], [], []; N = sum(map(len, loops))
    for i, h, e in rings: V += [np.c_[offset(l, i), np.full(len(l), z + h)] for l in loops]; E += [np.full(N, e)]
    for k in range(len(rings) - 1):
        b = 0
        for l in loops:
            n = len(l); F += [(k * N + b + i, (k + 1) * N + b + i, (k + 1) * N + b + (i + 1) % n, k * N + b + (i + 1) % n) for i in range(n)]; b += n
    V = np.concatenate(V); top = V[:N]; cuts = np.cumsum([0] + [len(l) for l in loops]); tri = tessellate_polygon([[Vector((p[0], p[1], 0)) for p in top[cuts[i]:cuts[i + 1]]] for i in range(len(loops))]); s = (len(rings) - 1) * N
    for a, b, c in tri:
        q = np.cross(top[b][:2] - top[a][:2], top[c][:2] - top[a][:2])
        if abs(q) < 1e-9: continue
        if q < 0: b, c = c, b
        F += [(a, b, c), (a + s, c + s, b + s)]
    return V, F, np.concatenate(E)
def lathe(prof, seg=48, e=None, a0=0.0, a1=2 * pi):
    """turns a profile [(radius, height) ...], given from top to bottom along the outside, round the z axis"""
    seg = few(seg, 4, 10); full = abs(a1 - a0 - 2 * pi) < 1e-6; V, F, E, idx = [], [], [], []; m = seg if full else seg + 1
    for k, (r, h) in enumerate(prof):
        ev = .5 if e is None else e[k]
        if r < 1e-6: idx.append([len(V)] * m); V.append((0, 0, h)); E.append(ev)
        else: idx.append(list(range(len(V), len(V) + m))); V += [(r * math.cos(a0 + (a1 - a0) * i / seg), r * math.sin(a0 + (a1 - a0) * i / seg), h) for i in range(m)]; E += [ev] * m
    for a, b in zip(idx, idx[1:]):
        for i in range(seg):
            j = (i + 1) % m; f = [a[i], b[i], b[j], a[j]]; f = [x for n, x in enumerate(f) if x != f[n - 1]]
            if len(f) > 2: F.append(tuple(f))
    return np.array(V, float), F, np.array(E, float)
def sweep(path, wide, w, t, c=.22, e=.8, caps=True):
    """a flat bar along a path: `wide` = direction of its width w, t = thickness (numbers or one for each point), c = chamfer"""
    P = np.asarray(path, float); n = len(P); A = np.broadcast_to(np.asarray(wide, float), (n, 3))
    if LITE and n > 5: k = np.unique(np.round(np.linspace(0, n - 1, max(4, n // 5))).astype(int)); w, t = np.broadcast_to(w, n)[k], np.broadcast_to(t, n)[k]; P, A, n = P[k], A[k], len(k)
    tg = unit(np.gradient(P, axis=0)); A = unit(A - (A * tg).sum(1)[:, None] * tg); B = np.cross(tg, A); w, t = np.broadcast_to(w, n) / 2, np.broadcast_to(t, n) / 2; k = np.minimum(c, np.minimum(w, t) * .8)
    S = [(w, t - k), (w - k, t), (-(w - k), t), (-w, t - k), (-w, -(t - k)), (-(w - k), -t), (w - k, -t), (w, -(t - k))]; m = 8
    if LITE: S = [(w, t), (-w, t), (-w, -t), (w, -t)]; m = 4
    V = np.stack([P + a[:, None] * A + b[:, None] * B for a, b in S], 1).reshape(-1, 3)
    F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n - 1) for j in range(m)]
    if caps: F += [tuple(range(m - 1, -1, -1)), tuple((n - 1) * m + j for j in range(m))]
    return V, F, np.full(len(V), e)
def tube(path, r, seg=12, caps=True, e=.4):
    seg = few(seg, 2, 5)
    P = np.asarray(path, float); n = len(P); r = np.broadcast_to(r, n); tg = unit(np.gradient(P, axis=0)); a = unit(np.cross(tg[0], (0, 0, 1) if abs(tg[0][2]) < .9 else (1, 0, 0))); V = []
    for i in range(n): a = unit(a - (a @ tg[i]) * tg[i]); b = np.cross(tg[i], a); V += [P[i] + r[i] * (math.cos(q) * a + math.sin(q) * b) for q in np.arange(seg) * 2 * pi / seg]
    F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]
    if caps: F += [tuple(range(seg - 1, -1, -1)), tuple((n - 1) * seg + j for j in range(seg))]
    return np.array(V), F, np.full(len(V), e)
def sheet(fn, nu, nv, t):
    """a bent sheet of metal: fn(u, v) -> point, u and v from 0 to 1; t thick"""
    a, b = (np.unique(np.r_[np.linspace(0, 1, k), .006, .02, .98, .994]) for k in (nu, nv)) if not LITE else (np.linspace(0, 1, k) for k in (2, 6)); nu, nv = len(a), len(b); U, W = np.meshgrid(a, b, indexing='ij'); P = np.array([[fn(u, v) for v in W[0]] for u in U[:, 0]], float); n = unit(np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))); V = np.concatenate([P.reshape(-1, 3), (P - n * t).reshape(-1, 3)]); g = nu * nv; I = lambda i, j: i * nv + j
    F = [(I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)) for i in range(nu - 1) for j in range(nv - 1)]; F += [tuple(g + k for k in reversed(f)) for f in F]; rim = [(i, 0) for i in range(nu)] + [(nu - 1, j) for j in range(1, nv)] + [(i, nv - 1) for i in range(nu - 2, -1, -1)] + [(0, j) for j in range(nv - 2, 0, -1)]
    F += [(I(*b), I(*a), g + I(*a), g + I(*b)) for a, b in zip(rim, rim[1:] + rim[:1])]; E = np.zeros((nu, nv)); E[0], E[-1], E[:, 0], E[:, -1] = (1, 1, 1, 1) if not LITE else (.2,) * 4; return V, F, np.r_[E.ravel(), E.ravel()]
def screw(r=2.2, h=1.1, turn=30.0):
    """the head of a slotted screw standing on z = 0"""
    if LITE: return [((np.array([(r, 0, h), (0, r, h), (-r, 0, h), (0, -r, h)]) * .85, [(0, 1, 2, 3)], np.ones(4)), None)] if r > 3 else []
    S = []; g = .17 * r
    for s in (0, 180):
        a0 = math.asin(g / r); a = np.linspace(a0, pi - a0, 14); S.append((plate(np.c_[r * np.cos(a), r * np.sin(a)], h, .22 * h, 2, 0), R(s + turn, 'Z')))
    S.append((plate(circle(r * .985, 28), h * .45, .05, 1, 0), None)); return S
def tri(ps): return ps

class Part:
    def __init__(s, name): s.name, s.V, s.F, s.m, s.E, s.mats, s.n, s.X = name, [], [], [], [], [], 0, {}
    def add(s, shape, mat, M=None, e=None, **vec):      # vec: further vectors at the points (name = N x 3), e.g. mm, legend
        V, F, E = shape; V = np.asarray(V, float)
        if M is not None:
            M = np.asarray(M); V = V @ M[:3, :3].T + M[:3, 3]
            if np.linalg.det(M[:3, :3]) < 0: F = [tuple(reversed(f)) for f in F]
        for k, v in vec.items(): v = np.asarray(v, float); s.X.setdefault(k, []).append((s.n, np.c_[v, np.zeros((len(v), 3 - v.shape[1]))]))
        if mat not in s.mats: s.mats.append(mat)
        k = s.mats.index(mat); s.V.append(V); s.F += [tuple(i + s.n for i in f) for f in F]; s.m += [k] * len(F); s.E.append(np.full(len(V), e, float) if e is not None else np.asarray(E, float)); s.n += len(V); return s
    def screw(s, mat, M, r=2.2, h=1.1, turn=30.0):
        for sh, m in screw(r, h, turn): s.add(sh, mat, M @ m if m is not None else M)
        return s
    def obj(s, coll, parent=None, origin=(0, 0, 0), M=None, angle=33, weighted=True):
        """origin: where the object's own zero lies (mm), or M: its whole matrix (the points are given in the parent's frame)"""
        V = np.concatenate(s.V); W = np.eye(4) if M is None else np.asarray(M); W = W.copy()
        if M is None: W[:3, 3] = origin
        I = np.linalg.inv(W); V = (V @ I[:3, :3].T + I[:3, 3]) * .001; me = bpy.data.meshes.new(s.name); me.from_pydata(V.tolist(), [], s.F); me.validate(); me.polygons.foreach_set('material_index', np.array(s.m[:len(me.polygons)], np.int32) if len(me.polygons) == len(s.m) else np.zeros(len(me.polygons), np.int32))
        if len(me.polygons) != len(s.m): print('NOTE', s.name, 'lost faces', len(s.m) - len(me.polygons))
        for m in s.mats: me.materials.append(m)
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle)); me.attributes.new('edge', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(s.E).astype(np.float32)); o = bpy.data.objects.new(s.name, me); coll.objects.link(o); L = Matrix(W.tolist()); L.translation *= .001; o.parent = parent; o.matrix_local = L
        for k, L_ in s.X.items(): a = np.zeros((s.n, 3), np.float32); [a.__setitem__(slice(i, i + len(v)), v) for i, v in L_]; me.attributes.new(k, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', a.ravel())
        if weighted: w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 50
        return o

def bake_mods(objs):
    """applies the modifiers, so that nothing has to be reckoned again at each picture"""
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        if o.type == 'MESH' and o.modifiers: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); old = o.data; n = old.name; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old); me.name = n
def _open(job):
    P, N = job; t, D, far, eps = _occ; a = np.empty(len(P), np.float32)
    for i, (p, q) in enumerate(zip(P, N)): d = unit(D + q * 1.02); p0 = Vector(p + q * eps); a[i] = sum(1.0 if (h := t.ray_cast(p0, x, far))[3] is None else min(1.0, h[3] / far) for x in map(Vector, d.tolist())) / len(D)
    return a
def occlusion(objs, rays=28, far=.045, eps=.0002, seed=1, procs=24):
    """how open every point lies (attribute `ao`, 0 closed .. 1 open), cast against all given objects together; many processes side by side"""
    global _occ
    import multiprocessing as mp; V, F, n, spans = [], [], 0, []
    for o in objs:
        me = o.data; v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); M = np.array(o.matrix_world); w = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; F += [tuple(i + n for i in p.vertices) for p in me.polygons]; V.append(w); N = np.empty(len(me.vertices) * 3); me.vertex_normals.foreach_get('vector', N); spans.append((o, len(w), unit(N.reshape(-1, 3) @ M[:3, :3].T))); n += len(w)
    r = np.random.default_rng(seed); _occ = (BVHTree.FromPolygons(np.concatenate(V).tolist(), F), unit(r.normal(size=(rays, 3))), far, eps); P, N = np.concatenate(V), np.concatenate([s[2] for s in spans]); jobs = list(zip(np.array_split(P, procs * 6), np.array_split(N, procs * 6)))
    with mp.get_context('fork').Pool(procs) as pool: a = np.concatenate(pool.map(_open, jobs, 1))
    i = 0
    for o, k, _ in spans: at = o.data.attributes.get('ao') or o.data.attributes.new('ao', 'FLOAT', 'POINT'); at.data.foreach_set('value', a[i:i + k]); i += k

# ---- shapes from a distance field (castings, pressed covers): smooth everywhere, normals from the field itself
def smax(a, b, r): return np.maximum(a, b) + np.maximum(r - np.abs(a - b), 0) ** 2 / (4 * r)
def smin(a, b, r): return -smax(-a, -b, r)
def poly2(X, Y, P):
    """signed distance to a polygon in the plane (negative inside)"""
    P = np.asarray(P, np.float32); d = np.full(X.shape, 1e9, np.float32); s = np.ones(X.shape, np.float32); n = len(P)
    for i in range(n):
        a, b = P[i], P[i - 1]; ex, ey = b - a; wx, wy = X - a[0], Y - a[1]; h = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1); d = np.minimum(d, (wx - ex * h) ** 2 + (wy - ey * h) ** 2); c1, c2, c3 = Y >= a[1], Y < b[1], ex * wy > ey * wx; f = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3); s = np.where(f, -s, s)
    return s * np.sqrt(d)
def cast(field, lo, h, adapt=.25):
    """the surface of a field (array, negative inside; lo = corner in mm, h = step)"""
    import openvdb as vdb
    g = vdb.FloatGrid(); g.copyFromArray(field.astype(np.float32)); P, tri, quad = g.convertToPolygons(0.0, adapt); P = np.asarray(P, np.float64); G = np.stack([_tri(np.gradient(field, axis=k), P) for k in range(3)], 1) if field.size < 9e7 else None
    N = unit(G); F = [tuple(q[::-1]) for q in quad.tolist()] + [tuple(q[::-1]) for q in tri.tolist()]; c = np.cross(P[F[0][1]] - P[F[0][0]], P[F[0][2]] - P[F[0][0]])
    if c @ N[F[0][0]] < 0: F = [f[::-1] for f in F]
    return P * h + np.asarray(lo, float), F, N
def _tri(A, P):
    i = np.clip(np.floor(P).astype(int), 0, np.array(A.shape) - 2); f = P - i; r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + A[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
