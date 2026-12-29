"""small shape maker: every piece gets rounded edges, a 'grain' uv in metres (u along the piece), a 'map' uv where a picture of its own is used, and the attribute 'w' (red: outer edge, green: joint or corner, blue: chance)"""
import math, random
import bpy, numpy as np
from mathutils import Matrix, Vector
RND = random.Random(77)
class Shape:
    def __init__(s, name): s.name = name; s.v, s.f, s.g, s.m, s.w, s.mi, s.mats, s.extra, s.n = [], [], [], [], [], [], [], {}, 0
    def slot(s, mat):
        if mat not in s.mats: s.mats.append(mat)
        return s.mats.index(mat)
    def put(s, V, F, G, W, mat, M=None, U=None, **extra):
        """V n x 3, F lists of indices, G n x 2 grain uv per point, W n x 3, U n x 2 map uv per point"""
        V = np.asarray(V, np.float64); n = len(V)
        if M is not None: A = np.array(M); V = V @ A[:3, :3].T + A[:3, 3]; F = [f[::-1] for f in F] if np.linalg.det(A[:3, :3]) < 0 else F
        s.v.append(V); s.f += [tuple(i + s.n for i in f) for f in F]; s.g.append(np.asarray(G, np.float64)); s.w.append(np.asarray(W, np.float64)); s.m.append(np.zeros((n, 2)) if U is None else np.asarray(U, np.float64)); s.mi += [s.slot(mat)] * len(F)
        for k, a in extra.items(): s.extra.setdefault(k, []).append((s.n, np.asarray(a, np.float64)))
        s.n += n
    def box(s, size, at, mat, r=.003, M=None, seg=2, cuts=(1, 1, 1), along=None, U=None, warp=0.0, joint=0.0, chance=None):
        """a block with rounded edges, `at` = its middle"""
        size = np.array(size, float); r = min(r, size.min() * .49); h = size / 2; L = int(np.argmax(size)) if along is None else along; B = [i for i in range(3) if i != L]; off = np.array([RND.uniform(0, 7), 0]); row = RND.randrange(12); c = RND.random() if chance is None else chance
        T = [math.tan(math.pi / 4 * k / seg) * r for k in range(seg + 1)]; grid = [np.unique(np.round(np.concatenate([[-(h[a] - r) - t for t in T], np.linspace(-(h[a] - r), h[a] - r, cuts[a] + 1), [(h[a] - r) + t for t in T]]), 7)) for a in range(3)]; V, F, G, W, key = [], [], [], [], {}
        for ax in range(3):
            a, b = [(1, 2), (2, 0), (0, 1)][ax]
            for sg in (-1, 1):
                ids = np.zeros((len(grid[a]), len(grid[b])), int)
                for i, pa in enumerate(grid[a]):
                    for j, pb in enumerate(grid[b]):
                        p = np.zeros(3); p[ax] = sg * h[ax]; p[a] = pa; p[b] = pb; q = np.clip(p, -(h - r), h - r); d = p - q; nr = d / max(1e-9, np.linalg.norm(d)); pos = q + nr * r; face = ax if ax != L else -1; k = (tuple(np.round(pos, 6)), face)
                        if k not in key:
                            key[k] = len(V); V.append(pos); e = min(1.0, (1 - np.abs(nr).max()) / .25); other = [x for x in range(3) if x != L and x != ax] if ax != L else B; across = pos[other[0]] if ax != L else pos[B[0]]; run = pos[L] if ax != L else pos[B[1]] * .2
                            G.append((off[0] + run + h[L], (row + (0 if ax != B[0] else 4)) * 1.9 / 12 + across)); W.append((e, joint, c))
                        ids[i, j] = key[k]
                for i in range(len(grid[a]) - 1):
                    for j in range(len(grid[b]) - 1): q = (ids[i, j], ids[i + 1, j], ids[i + 1, j + 1], ids[i, j + 1]); F.append(q if sg > 0 else q[::-1])
        V = np.array(V)
        if warp: V[:, B[0]] += warp * np.sin((V[:, L] / size[L] + .5) * math.pi) * RND.choice((-1, 1))
        V += np.array(at); Uv = None if U is None else np.array([U(p) for p in V]); s.put(V, F, G, W, mat, M, Uv); return s
    def sweep(s, prof, a, b, mat, up=(0, 0, 1), out=None, closed=False, miter=(0, 0), M=None, joint=None, rows=1, U=None):
        """a profile (list of (out, up) points, going round so that the outside is on its left) drawn from a to b. miter: how far each end moves per metre of `out`"""
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); up = Vector(up).normalized(); out = Vector(out).normalized() if out is not None else d.cross(up); P = [Vector(p) for p in prof]; n = len(P); off, row = RND.uniform(0, 7), RND.randrange(12); c = RND.random(); acc = [0]
        for i in range(1, n): acc.append(acc[-1] + (P[i] - P[i - 1]).length)
        V, G, W, F = [], [], [], []; Ln = (b - a).length
        for k in range(rows + 1):
            t = k / rows
            for i, p in enumerate(P):
                base = a + d * (Ln * t + (miter[0] * p.x if k == 0 else miter[1] * p.x if k == rows else 0)); V.append(base + out * p.x + up * p.y); G.append((off + Ln * t, row * 1.9 / 12 - acc[-1] / 2 + acc[i])); W.append((0, 0 if joint is None else joint(i, p), c))
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for k in range(rows): F.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j))
        if closed: F.append(tuple(range(n))); F.append(tuple(rows * n + i for i in reversed(range(n))))
        nrm = np.array([d.cross(P[(i + 1) % n].x * out + P[(i + 1) % n].y * up - P[i - 1].x * out - P[i - 1].y * up) for i in range(n)]); dirs = [(P[(i + 1) % n] - P[i]).normalized() if (P[(i + 1) % n] - P[i]).length > 1e-9 else Vector((1, 0)) for i in range(n)]
        for i in range(n):
            bend = dirs[i - 1].x * dirs[i].y - dirs[i - 1].y * dirs[i].x
            for k in range(rows + 1): W[k * n + i] = (min(1, abs(bend) * 1.6) if bend * 1 != 0 and (closed or 0 < i < n - 1) else 0, W[k * n + i][1], c)
        s.put(V, F, G, W, mat, M, None if U is None else [U(p) for p in V]); return s
    def lathe(s, prof, mat, M=None, n=32, joint=None, touch=0.0, arc=None):
        """(radius, height) points turned round z. Going up on the outside"""
        V, F, G, W = [], [], [], []; m = len(prof); acc = [0]; 
        for i in range(1, m): acc.append(acc[-1] + math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]))
        o = RND.uniform(0, 5); R = max(p[0] for p in prof)
        for k in range(n + 1):
            a = 2 * math.pi * k / n
            for i, (r, z) in enumerate(prof):
                bend = 0
                if 0 < i < m - 1: d1, d2 = math.atan2(prof[i][1] - prof[i - 1][1], prof[i][0] - prof[i - 1][0]), math.atan2(prof[i + 1][1] - prof[i][1], prof[i + 1][0] - prof[i][0]); bend = min(1, abs((d2 - d1 + math.pi) % (2 * math.pi) - math.pi) * .8)
                V.append((r * math.cos(a), r * math.sin(a), z)); G.append((o + a * R, acc[i])); W.append((bend, 0 if joint is None else joint(r, z), touch))
        for k in range(n):
            for i in range(m - 1):
                q = [k * m + i, (k + 1) * m + i, (k + 1) * m + i + 1, k * m + i + 1]
                if prof[i][0] < 1e-6: q.pop(1)
                elif prof[i + 1][0] < 1e-6: q.pop(2)
                F.append(tuple(q))
        s.put(V, F, G, W, mat, M); return s
    def tube(s, pts, rad, mat, n=10, closed=False, M=None, flat=1.0, touch=0.0, caps=True, joint=0.0):
        """a round bar along points; rad = number or list"""
        P = [Vector(p) for p in pts]; m = len(P); rad = rad if isinstance(rad, (list, tuple)) else [rad] * m; V, F, G, W = [], [], [], []; o = RND.uniform(0, 5); acc = 0; ref = None
        for i, p in enumerate(P):
            t = ((P[(i + 1) % m] - P[i - 1]) if closed or 0 < i < m - 1 else (P[1] - P[0]) if i == 0 else (P[-1] - P[-2])).normalized()
            if ref is None: ref = Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))
            x = t.cross(ref).normalized(); y = x.cross(t).normalized(); ref = y
            if i: acc += (P[i] - P[i - 1]).length
            for k in range(n): a = 2 * math.pi * k / n; V.append(p + x * math.cos(a) * rad[i] + y * math.sin(a) * rad[i] * flat); G.append((o + acc, a * rad[i])); W.append((0, joint, touch))
        for i in range(m if closed else m - 1):
            j = (i + 1) % m
            for k in range(n): F.append((i * n + k, i * n + (k + 1) % n, j * n + (k + 1) % n, j * n + k))
        if not closed and caps: F.append(tuple(range(n - 1, -1, -1))); F.append(tuple((m - 1) * n + k for k in range(n)))
        s.put(V, F, G, W, mat, M); return s
    def sheet(s, fn, nu, nv, mat, U=None, size=(1, 1), M=None, w=(0, 0, .5), two=0.0):
        """a surface fn(u, v) -> point, u and v 0..1"""
        V = [fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)]; G = [(i / nu * size[0], j / nv * size[1]) for i in range(nu + 1) for j in range(nv + 1)]; F = [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)]
        s.put(V, F, G, [w] * len(V), mat, M, [(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)] if U is None else [U(p) for p in V]); return s
    def done(s, coll=None, at=None, angle=38, smooth=True):
        """the finished object; at = its origin in the room (the points were given in room measures)"""
        me = bpy.data.meshes.new(s.name); V = np.concatenate(s.v); O = np.array(at if at is not None else (0, 0, 0), float); me.from_pydata((V - O).tolist(), [], s.f); W = np.concatenate(s.w); G = np.concatenate(s.g); U = np.concatenate(s.m); idx = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', idx)
        for name, A in (('grain', G), ('map', U)): l = me.uv_layers.new(name=name); l.data.foreach_set('uv', A[idx].astype(np.float32).ravel())
        a = me.color_attributes.new('w', 'FLOAT_COLOR', 'POINT'); c = np.ones((len(V), 4), np.float32); c[:, :3] = np.clip(W, 0, 1); a.data.foreach_set('color', c.ravel())
        for k, L in s.extra.items():
            dim = L[0][1].ndim; B = np.zeros((len(V), 4), np.float32); B[:, 3] = 1
            for i0, q in L: B[i0:i0 + len(q), :q.shape[1] if dim == 2 else 3] = q if dim == 2 else q[:, None]
            t = me.color_attributes.new(k, 'FLOAT_COLOR', 'POINT'); t.data.foreach_set('color', B.ravel())
        me.polygons.foreach_set('material_index', np.array(s.mi, np.int32)); [me.materials.append(bpy.data.materials[m]) for m in s.mats]; me.validate(clean_customdata=False); me.update()
        if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle))
        ob = bpy.data.objects.new(s.name, me); (coll or bpy.context.scene.collection).objects.link(ob); ob.location = O
        if smooth:
            md = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); md.keep_sharp = True; dg = bpy.context.evaluated_depsgraph_get(); new = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); new.name = s.name; ob.modifiers.clear(); old = ob.data; ob.data = new; bpy.data.meshes.remove(old)
        return ob
def fine(prof, k=4):
    """the same outline with soft curves: k points between every two (Catmull-Rom); points that lie very near each other keep their corner"""
    P = [prof[0]] + list(prof) + [prof[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for j in range(k): t = j / k; out.append(tuple(max(0.0, q) if x == 0 else q for x, q in enumerate(.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3) for x in (0, 1))))
    return out + [prof[-1]]
def ring(s, mat, frame, outer, inner, prof, r_out=.004, r_in=.0015, touch=.35, n=6):
    """a flat plate with a hole, one piece: loops from the outer edge over the face to the inner edge. frame(u, v, h) -> point; outer, inner = (half width, half height); prof = [(t, h)]: t 0 = outer edge .. 1 = inner edge, h = height; t as ('o', metres in from the outer) or ('i', metres out from the inner)"""
    def loop(a, b, r): return [(sx * (a - r) + r * math.cos(math.radians(q)), sy * (b - r) + r * math.sin(math.radians(q))) for sx, sy, q0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for q in [q0 + 90 * k / n for k in range(n + 1)]]
    V, G, W, F = [], [], [], []; o = RND.uniform(0, 5)
    for kind, m, h, e, *jn in prof:
        a, b = (outer[0] - m, outer[1] - m) if kind == 'o' else (inner[0] + m, inner[1] + m); r = max(.0004, (r_out - m) if kind == 'o' else (r_in + m))
        for u, v in loop(a, b, r): V.append(frame(u, v, h)); G.append((o + u, v)); W.append((e, jn[0] if jn else 0, touch))
    m = 4 * (n + 1)
    for i in range(len(prof) - 1):
        for k in range(m): F.append((i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k))
    s.put(V, F, G, W, mat); return s
def T(x=0, y=0, z=0): return Matrix.Translation((x, y, z))
def R(deg, axis='Z'): return Matrix.Rotation(math.radians(deg), 4, axis)
def arc(cx, cy, r, a0, a1, n): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
