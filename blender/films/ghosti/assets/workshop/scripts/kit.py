"""kit.py: what every part of the workshop is built with (Blender 5.2, metres, Z up).

MB          collects numpy meshes (quads / tris, normals, UVs, point attributes) and builds one object
board()     one plank or timber: rounded arrises, a little bow, cup and edge wander, its masks written on its points
WOODS       photographed planks cut plank by plank: plank_uv() lays each of my boards on ONE real plank at real size
Mat         the toolkit's material writer (eidoblend.materials.photo.Mat), pictures from this folder by relative path
lathe, tube, sweep, rbox, bevel, boolean ...   the ordinary constructors
"""
import math
import os
import shutil
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
WS = os.path.dirname(HERE)
STUDIO = os.path.abspath(os.path.join(WS, '..', '..', '..', '..', '..'))
LIB = os.path.abspath(os.path.join(WS, '..', '..', '..', '..', 'eidoverse', 'assets', 'cache', 'textures'))
sys.path.insert(0, os.path.join(STUDIO, 'blender'))
from eidoblend.materials import photo as PH  # noqa: E402

PARTS = os.path.join(WS, 'parts')
TEX = os.path.join(WS, 'cc0', 'tex')
OWN = os.path.join(WS, 'tex')
MODELS = os.path.join(WS, 'cc0', 'models')
FONTS = os.path.join(STUDIO, 'eidoverse', 'assets', 'fonts')


def log(*a):
    print('[ws]', *a, flush=True)


# ------------------------------------------------------------------------------------------------ files, scene ---

def fresh():
    """an empty file"""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    PH.IMGS.clear()
    PH.MEANS.clear()
    bpy.context.preferences.filepaths.save_version = 0
    return bpy.context.scene


def coll(name, parent=None):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
    return c


def link(o, c):
    for k in list(o.users_collection):
        k.objects.unlink(o)
    (coll(c) if isinstance(c, str) else c).objects.link(o)
    return o


def save_part(name):
    os.makedirs(PARTS, exist_ok=True)
    p = os.path.join(PARTS, name + '.blend')
    bpy.ops.wm.save_as_mainfile(filepath=p, compress=True, relative_remap=True)
    nv = sum(len(o.data.vertices) for o in bpy.data.objects if o.type == 'MESH')
    log('PART', name, 'objects', len(bpy.data.objects), 'verts', nv, f'{os.path.getsize(p) / 1e6:.1f} MB')
    return p


def texfile(sid, key):
    """a texture set's map in this folder's cc0/tex; a set of the shared library is copied here on first use (the deliverable
    keeps every picture inside its own folder)"""
    names = {'diff': ('_diff', '_color'), 'normal': ('_normal', '_nor_gl', '_normalgl'), 'rough': ('_rough', '_roughness'),
             'disp': ('_disp', '_displacement'), 'ao': ('_ao', '_ambientocclusion'), 'metal': ('_metal', '_metalness'), 'opacity': ('_opacity',)}[key]
    for base in (TEX, LIB):
        d = os.path.join(base, sid)
        if os.path.isdir(d):
            for f in sorted(os.listdir(d)):
                b, e = os.path.splitext(f)
                if e.lower() in ('.jpg', '.png', '.jpeg') and any(b.lower().endswith(n) for n in names):
                    if base == TEX:
                        return os.path.join(d, f)
                    out = os.path.join(TEX, sid, f)
                    os.makedirs(os.path.dirname(out), exist_ok=True)
                    shutil.copyfile(os.path.join(d, f), out)
                    lic = os.path.join(d, 'license.json')
                    if os.path.exists(lic):
                        shutil.copyfile(lic, os.path.join(TEX, sid, 'license.json'))
                    return out
    raise FileNotFoundError(f'{sid} {key}')


# ------------------------------------------------------------------------------------------------- mesh builder ---

class MB:
    """numpy meshes collected into one object. add(V, F, N, uv=..., mat=..., name=array-or-scalar for point attributes)"""

    def __init__(self):
        self.V, self.N, self.Q, self.T, self.UVq, self.UVt, self.Mq, self.Mt = [], [], [], [], [], [], [], []
        self.A = {}
        self.n = 0

    def add(self, V, F, N=None, uv=None, mat=0, **attrs):
        """F (k, 4) or (k, 3) int; uv per vertex (n, 2) or per corner (k, c, 2)"""
        V = np.asarray(V, np.float64).reshape(-1, 3)
        F = np.asarray(F, np.int64)
        c = F.shape[1]
        n = len(V)
        if N is None:
            N = np.zeros_like(V)
        if uv is None:
            uvc = np.zeros((len(F), c, 2))
        else:
            uv = np.asarray(uv, float)
            uvc = uv[F] if uv.ndim == 2 else uv
        self.V.append(V)
        self.N.append(np.asarray(N, float).reshape(-1, 3))
        (self.Q if c == 4 else self.T).append(F + self.n)
        (self.UVq if c == 4 else self.UVt).append(uvc)
        (self.Mq if c == 4 else self.Mt).append(np.full(len(F), mat, np.int32) if np.isscalar(mat) else np.asarray(mat, np.int32))
        for k in set(self.A) | set(attrs):
            if k not in self.A:
                self.A[k] = [np.zeros((self.n, self._w(attrs[k])))] if self.n else []
            a = attrs.get(k)
            w = self.A[k][0].shape[1] if self.A[k] else self._w(a)
            if a is None:
                a = np.zeros((n, w))
            a = np.asarray(a, float)
            if a.ndim == 0:
                a = np.full((n, w), float(a))
            elif a.ndim == 1:
                a = np.tile(a, (n, 1)) if (len(a) == w and w > 1) else a.reshape(n, 1)
            self.A[k].append(a)
        self.n += n
        return self

    @staticmethod
    def _w(a):
        a = np.asarray(a)
        return 1 if a.ndim == 0 else (len(a) if (a.ndim == 1 and len(a) in (2, 3, 4)) else (1 if a.ndim == 1 else a.shape[1]))

    def build(self, name, mats, c, uvname='UVMap', custom_normals=True, sharp=None):
        V = np.concatenate(self.V)
        N = np.concatenate(self.N)
        Q = np.concatenate(self.Q) if self.Q else np.zeros((0, 4), int)
        T = np.concatenate(self.T) if self.T else np.zeros((0, 3), int)
        me = bpy.data.meshes.new(name)
        me.vertices.add(len(V))
        me.vertices.foreach_set('co', V.astype(np.float32).ravel())
        nl = Q.size + T.size
        me.loops.add(nl)
        me.loops.foreach_set('vertex_index', np.concatenate([Q.ravel(), T.ravel()]).astype(np.int32))
        me.polygons.add(len(Q) + len(T))
        starts = np.concatenate([np.arange(len(Q)) * 4, len(Q) * 4 + np.arange(len(T)) * 3]).astype(np.int32)
        me.polygons.foreach_set('loop_start', starts)
        me.polygons.foreach_set('material_index', np.concatenate(self.Mq + self.Mt).astype(np.int32))
        me.polygons.foreach_set('use_smooth', np.ones(len(Q) + len(T), bool))
        uvl = me.uv_layers.new(name=uvname)
        uvs = [u.reshape(-1, 2) for u in self.UVq] + [u.reshape(-1, 2) for u in self.UVt]
        uvl.data.foreach_set('uv', np.concatenate(uvs).astype(np.float32).ravel())
        for k, parts in self.A.items():
            a = np.concatenate(parts).astype(np.float32)
            if a.shape[1] == 1:
                me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', a.ravel())
            else:
                b = np.ones((len(a), 4), np.float32)
                b[:, :a.shape[1]] = a[:, :4]
                me.attributes.new(k, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', b.ravel())
        me.update(calc_edges=True)
        bad = me.validate(clean_customdata=False)
        if bad:
            log('  note', name, 'validate changed the mesh')
        has = np.abs(N).sum(1) > 0.5
        if custom_normals and has.any() and not bad:
            if has.all():
                me.normals_split_custom_set_from_vertices(N.tolist())
            else:
                vn = np.empty(len(V) * 3, np.float32)
                me.vertices.foreach_get('normal', vn)
                N = np.where(has[:, None], N, vn.reshape(-1, 3))
                me.normals_split_custom_set_from_vertices(N.tolist())
        elif sharp is not None:
            me.set_sharp_from_angle(angle=math.radians(sharp))
        for m in mats:
            me.materials.append(m)
        o = bpy.data.objects.new(name, me)
        link(o, c)
        return o


def place(d, M):
    """a board dict moved by a 4x4 (mathutils Matrix or array): points and normals"""
    A = np.array(M, float)
    out = dict(d)
    out['V'] = d['V'] @ A[:3, :3].T + A[:3, 3]
    n = d['N'] @ np.linalg.inv(A[:3, :3])
    ln = np.linalg.norm(n, axis=1, keepdims=True)
    out['N'] = n / np.maximum(ln, 1e-9)
    if np.linalg.det(A[:3, :3]) < 0:
        out['F'] = d['F'][:, ::-1]
        if 'uvc' in d:
            out['uvc'] = d['uvc'][:, ::-1]
    return out


def frame(origin, x, z):
    """a 4x4 whose X runs along x and Z along z (Y = Z x X), at origin"""
    X, Z = Vector(x).normalized(), Vector(z).normalized()
    Y = Z.cross(X).normalized()
    Z = X.cross(Y).normalized()
    M = Matrix((X, Y, Z)).transposed().to_4x4()
    M.translation = Vector(origin)
    return M


def smooth1(x, seed, n=4, period=None):
    """a smooth 1-D noise in about -1..1 for x (metres), n octaves from 1.2 waves a metre"""
    r = np.random.default_rng(seed)
    y = np.zeros_like(np.asarray(x, float))
    amp, f = 1.0, 0.5
    for _ in range(n):
        y += amp * np.sin(2 * np.pi * f * (x + r.uniform(0, 9)) + r.uniform(0, 6.28))
        amp *= 0.55
        f *= r.uniform(1.8, 2.4)
    return y / 1.9


def board(L, W, T, r=0.004, seed=0, arc=3, du=0.07, wander=0.0012, bow=0.0015, cup=0.0008, twist=0.0, chips=0, chip_depth=0.004,
          step=0.045, side_support=True, taper=0.0, uneven=0.0):
    """A plank along +X (0..L), its width along Y (centred), its FACE at z = 0 looking +Z, its thickness down to -T.
    Points carry: along, across (metres on the face; the sides folded back), edge (1 on an arris, 0 at 6 mm), endg (end grain),
    side (0 face, 1 back). chips: how many knocks along the face's two arrises."""
    g = np.random.default_rng(seed)
    r = min(r, 0.45 * T, 0.3 * W)
    hw = W / 2
    th = np.linspace(math.pi, math.pi / 2, arc + 1)
    left = [(-hw + r + r * math.cos(a), -r + r * math.sin(a), math.cos(a), math.sin(a)) for a in th]
    s = min(0.006, max(0.0015, hw - r - 0.001))
    inner = [-hw + r + s]
    span = 2 * (hw - r - s)
    k = max(1, int(round(span / step)))
    inner += [-hw + r + s + span * i / k for i in range(1, k)] + [hw - r - s]
    top = left + [(y, 0.0, 0.0, 1.0) for y in inner] + [(-y, z, -ny, nz) for y, z, ny, nz in reversed(left)]
    P = np.array(top)                                              # (m, 4): y z ny nz
    m = len(P)
    e = np.zeros(m)
    e[1:arc + 1] = 1.0
    e[0] = 0.55
    e[m - arc - 1:m - 1] = 1.0
    e[m - 1] = 0.55
    Q = P.copy()
    Q[:, 1] = -T - P[:, 1]
    Q[:, 3] = -P[:, 3]
    loop = np.concatenate([P, Q[::-1]])                            # closed loop, 2m points
    le = np.concatenate([e, e[::-1]])
    side = np.concatenate([np.zeros(m), np.ones(m)])
    M = 2 * m
    re = 0.8 * r
    psi = np.linspace(0, math.pi / 2, arc + 1)
    # the end's rounding: at psi 0 the cap plane (inset re), at psi 90 the full section
    xs = [re * (1 - math.cos(p)) for p in psi]
    ins = [re * (1 - math.sin(p)) for p in psi]
    cx = [math.cos(p) for p in psi]
    nmid = max(1, int(round((L - 2 * re) / du)))
    mid = np.linspace(re, L - re, nmid + 1)[1:-1]
    if len(mid) and nmid > 2:
        mid = mid + g.uniform(-0.18, 0.18, len(mid)) * du
    knocks = []
    for _ in range(int(chips)):
        hl = float(np.clip(g.gamma(2.0, 0.0024), 0.0016, 0.013))
        knocks.append((g.uniform(0.02, max(0.03, L - 0.02)), hl, min(chip_depth, 0.55 * hl + 0.0006) * g.uniform(0.35, 1.0), g.choice((-1, 1))))
    if L > 0.12 and du > 0.03:
        mid = np.sort(np.concatenate([mid, [re + 0.007, re + 0.024, L - re - 0.024, L - re - 0.007]]))
    if knocks:
        ex = np.concatenate([xc + hl * np.array([-1.5, -0.95, -0.5, 0.0, 0.5, 0.95, 1.5]) for xc, hl, _, _ in knocks])
        mid = np.sort(np.concatenate([mid, ex]))
        mid = mid[(mid > re + 1e-4) & (mid < L - re - 1e-4)]
        mid = mid[np.concatenate([[True], np.diff(mid) > 3e-4])] if len(mid) else mid
    X = np.array(xs + list(mid) + [L - x for x in reversed(xs)])
    I = np.array(ins + [0.0] * len(mid) + list(reversed(ins)))
    C = np.array([-c for c in cx] + [0.0] * len(mid) + list(reversed(cx)))
    K = len(X)
    y = loop[:, 0][None, :] - I[:, None] * loop[:, 2][None, :]
    z = loop[:, 1][None, :] - I[:, None] * loop[:, 3][None, :]
    sC = np.sqrt(np.maximum(0.0, 1 - C ** 2))
    N = np.stack([np.repeat(C[:, None], M, 1), loop[:, 2][None, :] * sC[:, None], loop[:, 3][None, :] * sC[:, None]], -1)
    x = np.repeat(X[:, None], M, 1)
    t = y / hw                                                     # -1..1 across
    wl, wr = smooth1(X, seed + 11) * wander, smooth1(X, seed + 23) * wander
    wt = taper * (X / L - 0.5)
    y = y + (np.where(t < 0, wl[:, None], wr[:, None]) * np.abs(t)) + t * wt[:, None] * hw
    zz = smooth1(X, seed + 37, 2) * bow
    z = z + zz[:, None] + cup * g.uniform(-1, 1) * (t ** 2 - 0.4) + twist * t * (X / L - 0.5)[:, None]
    if uneven:
        r2 = np.random.default_rng(seed + 5)
        for _ in range(5):
            fx, fy, ph = r2.uniform(3, 11), r2.uniform(-1.5, 1.5), r2.uniform(0, 6.28)
            z = z + uneven * 0.4 * np.sin(fx * x + fy * t * 2 + ph) * (loop[:, 1][None, :] > -T / 2)
    edge = np.repeat(le[None, :], K, 0)
    edge[:arc + 1] = np.maximum(edge[:arc + 1], 0.8)
    edge[K - arc - 1:] = np.maximum(edge[K - arc - 1:], 0.8)
    for xc, hl, dp, sd in knocks:
        # a knock: a short facet broken out of the face's arris, steep at one end, a ragged floor
        q = (X - xc) / hl
        w = np.clip(1.25 - np.abs(q + 0.35 * np.sin(q * 5 + xc * 90)) ** 1.6, 0, 1)[:, None]
        reach = (r + 0.9 * dp) / hw
        rim = (np.sign(t) == sd) & (loop[:, 1][None, :] > -T / 2)
        f = w * rim * np.clip((np.abs(t) - (1 - 1.6 * reach)) / (1.6 * reach), 0, 1)
        y = y - sd * f * dp
        z = z - f * dp * 0.75
        edge = np.maximum(edge, np.minimum(1.0, f * 1.4))
    V = np.stack([x, y, z], -1).reshape(-1, 3)
    idx = np.arange(K * M).reshape(K, M)
    a, b = idx[:-1], idx[1:]
    F = np.stack([a, b, np.roll(b, -1, 1), np.roll(a, -1, 1)], -1).reshape(-1, 4)
    # caps: strips between the face chain and the back chain
    cap = []
    for ring, rev in ((idx[0], False), (idx[-1], True)):
        p, q = ring[:m], ring[m:][::-1]
        qd = np.stack([p[:-1], p[1:], q[1:], q[:-1]], -1)
        cap.append(qd[:, ::-1] if rev else qd)
    F = np.concatenate([F, cap[0], cap[1]])
    across = y.copy()
    down = np.clip(-loop[:, 1] - r, 0, T)
    across = np.where(np.abs(np.repeat(loop[:, 2][None, :], K, 0)) > 0.99, np.sign(t) * (hw - np.repeat(down[None, :], K, 0)), across)
    endg = np.zeros((K, M))
    endg[0] = endg[-1] = 1.0
    return dict(V=V, F=F, N=N.reshape(-1, 3), along=x.reshape(-1), across=across.reshape(-1), edge=edge.reshape(-1),
                endg=endg.reshape(-1), side=np.repeat(side[None, :], K, 0).reshape(-1), W=W, L=L, T=T)


# --------------------------------------------------------------------------------------- photographed planks ---

WOODS = {
    'raw': dict(set='raw_wooden_floor_01_4k', size=2.0, axis='rows', cuts=[0.0425, 0.1255, 0.2075, 0.2915, 0.3745, 0.4575, 0.5444, 0.6274, 0.7109, 0.7925, 0.876, 0.959]),
    'brown': dict(set='weathered_brown_planks_4k', size=1.8, axis='rows', cuts=[0.0391, 0.1157, 0.1919, 0.2695, 0.3467, 0.4243, 0.5005, 0.5767, 0.6533, 0.7305, 0.8071, 0.8853, 0.9634]),
    'old2': dict(set='old_planks_02_4k', size=2.0, axis='cols', cuts=[0.021, 0.1631, 0.3135, 0.4561, 0.5972, 0.7393, 0.8789]),
    'dark': dict(set='weathered_planks_4k', size=2.0, axis='cols', cuts=[0.0605, 0.1675, 0.2793, 0.3931, 0.5039, 0.6162, 0.729, 0.8413, 0.9507]),
    'table': dict(set='wood_table_4k', size=1.0, axis='rows', cuts=[0.0537, 0.1631, 0.2749, 0.3804, 0.4824, 0.6943, 0.7954, 0.9009]),
}


def plank_uv(d, key, g, margin=0.006, avoid=()):
    """per-vertex UVs that lay board d on one photographed plank of WOODS[key] at real size (scaled only when it is wider)"""
    w = WOODS[key]
    S, cuts = w['size'], w['cuts']
    i = int(g.integers(0, len(cuts)))
    while i in avoid:
        i = int(g.integers(0, len(cuts)))
    c0, c1 = cuts[i], cuts[(i + 1) % len(cuts)] + (1.0 if i == len(cuts) - 1 else 0.0)
    wp = (c1 - c0) * S - 2 * margin
    sc = min(1.0, wp / d['W'])
    off = g.uniform(0, max(0.0, wp - d['W'] * sc))
    flip = g.random() < 0.5
    ac = (-d['across'] if flip else d['across']) + d['W'] / 2
    t = np.abs((off + ac * sc + wp) % (2 * wp) - wp)               # turned back at the photographed plank's own edges
    lat = c0 + (margin + t) / S
    a = (d['along'] * (1 if g.random() < 0.5 else -1) + g.uniform(0, S)) / S
    return np.stack([a, 1 - lat], -1) if w['axis'] == 'rows' else np.stack([lat, a], -1)


def add_board(mb, d, M=None, uv=None, mat=0, bvar=None, **extra):
    if M is not None:
        d = place(d, M)
    if uv is None:
        uv = np.stack([d['along'], d['across']], -1)
    a = dict(edge=d['edge'], endg=d['endg'])
    a['bvar'] = np.asarray(bvar if bvar is not None else (0.5, 0.5, 0.5, 0.5), float)
    a.update(extra)
    mb.add(d['V'], d['F'], d['N'], uv=uv, mat=mat, **a)
    return d


# -------------------------------------------------------------------------------------------- other constructors ---

def lathe_np(profile, seg=48, arc=2 * math.pi, close=True):
    """(r, z) points revolved about Z -> V, F, uv (u round, v along the profile in metres)"""
    pr = np.asarray(profile, float)
    n = len(pr)
    k = seg if close else seg + 1
    a = np.arange(k) * arc / seg
    V = np.stack([pr[:, 0][None, :] * np.cos(a)[:, None], pr[:, 0][None, :] * np.sin(a)[:, None], np.repeat(pr[:, 1][None, :], k, 0)], -1).reshape(-1, 3)
    i = np.arange(k * n).reshape(k, n)
    j = np.roll(i, -1, 0) if close else i[1:]
    ii = i if close else i[:-1]
    F = np.stack([ii[:, :-1], j[:, :-1], j[:, 1:], ii[:, 1:]], -1).reshape(-1, 4)
    ln = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pr, axis=0).T))])
    return V, F, ln


def lathe(name, profile, mats, c, seg=48, sharp=35, loc=(0, 0, 0), tight=(), uvscale=1.0):
    """an object revolved about Z from (r, z) points; r = 0 ends close it. Smooth, sharp over `sharp` degrees"""
    pr = [(max(0.0, r), z) for r, z in profile]
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    ln = [0.0]
    for (r0, z0), (r1, z1) in zip(pr, pr[1:]):
        ln.append(ln[-1] + math.hypot(r1 - r0, z1 - z0))
    rings = []
    for r, z in pr:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)])
    rm = max(r for r, _ in pr)
    for i, (A, B) in enumerate(zip(rings, rings[1:])):
        for k in range(seg):
            k1 = (k + 1) % seg
            if len(A) == 1 and len(B) == 1:
                continue
            if len(A) == 1:
                vs, uv = [A[0], B[k1], B[k]], [(k + .5, ln[i]), (k + 1, ln[i + 1]), (k, ln[i + 1])]
            elif len(B) == 1:
                vs, uv = [A[k], A[k1], B[0]], [(k, ln[i]), (k + 1, ln[i]), (k + .5, ln[i + 1])]
            else:
                vs, uv = [A[k], A[k1], B[k1], B[k]], [(k, ln[i]), (k + 1, ln[i]), (k + 1, ln[i + 1]), (k, ln[i + 1])]
            f = bm.faces.new(vs)
            f.smooth = True
            for lp, (a, b) in zip(f.loops, uv):
                lp[uvl].uv = (a / seg * 2 * math.pi * rm * uvscale, b * uvscale)
    bm.normal_update()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    # outward normals
    o = bpy.data.objects.new(name, me)
    link(o, c)
    fix_normals(o)
    me.set_sharp_from_angle(angle=math.radians(sharp))
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
        me.materials.append(m)
    o.location = loc
    return o


def fix_normals(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def rbox(name, size, r, mats, c, loc=(0, 0, 0), rot=(0, 0, 0), seg=3, uv=True):
    """a rounded box, its centre at loc"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if r > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(r, 0.49 * min(size)), segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    link(o, c)
    me.shade_smooth()
    wn(o)
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
        me.materials.append(m)
    o.location, o.rotation_euler = loc, rot
    if uv:
        PH.box_uv(o, 'UVMap')
    return o


def wn(o, keep_sharp=True):
    m = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    m.keep_sharp = keep_sharp
    m.weight = 100
    return m


def prism(name, outline, depth, mats, c, bevel=0.0, seg=3, loc=(0, 0, 0), rot=(0, 0, 0), holes=(), angle=35):
    """a flat outline (x, y) given a thickness along Z (0..depth), its arrises rounded by `bevel`; holes: inner outlines"""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions, cu.fill_mode = '2D', 'BOTH'
    for ol in [outline] + list(holes):
        sp = cu.splines.new('POLY')
        sp.points.add(len(ol) - 1)
        for p, (x, y) in zip(sp.points, ol):
            p.co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    cu.extrude = depth / 2
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(cu)
    me.name = name
    for v in me.vertices:
        v.co.z += depth / 2
    ob = bpy.data.objects.new(name, me)
    link(ob, c)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1.0), verts=bm.verts, edges=bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        es = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(angle)]
        bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
        me.materials.append(m)
    me.shade_smooth()
    wn(ob)
    PH.box_uv(ob, 'UVMap')
    ob.location, ob.rotation_euler = loc, rot
    return ob


def sweep_np(path, prof, closed_prof=True, scale=None, up=(0, 0, 1), caps=True, twist=0.0):
    """a profile (k, 2) swept along a path (n, 3) with rotation-minimising frames -> V, F, uv (metres)"""
    P = np.asarray(path, float)
    pr = np.asarray(prof, float)
    n, k = len(P), len(pr)
    T = np.gradient(P, axis=0)
    T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-12)
    u = np.asarray(up, float)
    if abs(np.dot(u, T[0])) > 0.95:
        u = np.array((1.0, 0, 0)) if abs(T[0][0]) < 0.9 else np.array((0, 1.0, 0))
    a = np.cross(T[0], u)
    a /= np.linalg.norm(a)
    V = np.zeros((n, k, 3))
    for i in range(n):
        if i:
            a = a - np.dot(a, T[i]) * T[i]
            a /= max(np.linalg.norm(a), 1e-12)
        b = np.cross(a, T[i]) * -1.0
        s = 1.0 if scale is None else (scale(i / (n - 1)) if callable(scale) else scale[i])
        tw = twist * i / (n - 1)
        c_, s_ = math.cos(tw), math.sin(tw)
        px, py = pr[:, 0] * c_ - pr[:, 1] * s_, pr[:, 0] * s_ + pr[:, 1] * c_
        V[i] = P[i] + (px[:, None] * a + py[:, None] * b) * s
    idx = np.arange(n * k).reshape(n, k)
    if closed_prof:
        F = np.stack([idx[:-1], np.roll(idx, -1, 1)[:-1], np.roll(idx, -1, 1)[1:], idx[1:]], -1).reshape(-1, 4)
    else:
        F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    pc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))])
    uv = np.stack([np.repeat(ln[:, None], k, 1), np.repeat(pc[None, :], n, 0)], -1).reshape(-1, 2)
    return V.reshape(-1, 3), F, uv, idx


def circle(r, n=12):
    a = np.arange(n) * 2 * math.pi / n
    return np.stack([r * np.cos(a), r * np.sin(a)], -1)


def tube(name, path, r, mats, c, n=12, scale=None, closed=False, sharp=40):
    """a round bar along a path, its ends capped"""
    V, F, uv, idx = sweep_np(path, circle(r, n), scale=scale)
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in V]
    uvl = bm.loops.layers.uv.new('UVMap')
    for f in F:
        fc = bm.faces.new([vs[i] for i in f])
        fc.smooth = True
        for lp, i in zip(fc.loops, f):
            lp[uvl].uv = uv[i]
    if not closed:
        for ring in (idx[0], idx[-1]):
            bm.faces.new([vs[i] for i in ring])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.set_sharp_from_angle(angle=math.radians(sharp))
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]):
        me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    link(o, c)
    return o


def catmull(pts, n=12, closed=False):
    """a smooth path through points, n steps a span"""
    P = np.asarray(pts, float)
    if closed:
        P = np.concatenate([P[-1:], P, P[:2]])
    else:
        P = np.concatenate([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(P[-2])
    return np.array(out)


def bevel(o, w, seg=3, angle=30, harden=True):
    m = o.modifiers.new('bevel', 'BEVEL')
    m.width, m.segments, m.limit_method, m.angle_limit = w, seg, 'ANGLE', math.radians(angle)
    m.harden_normals = harden
    m.use_clamp_overlap = True
    return m


def boolean(a, b, op='DIFFERENCE', remove=True, solver='EXACT'):
    """a op b applied into a's mesh"""
    m = a.modifiers.new('bool', 'BOOLEAN')
    m.operation, m.object, m.solver = op, b, solver
    apply(a)
    if remove:
        bpy.data.objects.remove(b, do_unlink=True)
    return a


def apply(o, transform=False):
    """o's modifiers applied into its mesh (and its transform)"""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    old = o.data
    o.modifiers.clear()
    o.data = me
    me.name = old.name
    if old.users == 0:
        bpy.data.meshes.remove(old)
    if transform:
        me.transform(o.matrix_basis)
        o.matrix_basis = Matrix.Identity(4)
    return o


def join(objs, name, c=None):
    """several meshes applied into one object at the world's origin (materials kept)"""
    for o in objs:
        apply(o, transform=True)
    with bpy.context.temp_override(active_object=objs[0], object=objs[0], selected_objects=objs, selected_editable_objects=objs):
        bpy.ops.object.join()
    o = objs[0]
    o.name = o.data.name = name
    if c is not None:
        link(o, c)
    return o


def set_origin(o, at):
    """the object's pivot moved to a world point (its mesh stays where it is)"""
    at = Vector(at)
    o.data.transform(Matrix.Translation(-(o.matrix_world.inverted() @ at)))
    o.matrix_world.translation = at
    return o


def empty(name, loc, c, size=0.03, kind='PLAIN_AXES', rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    o.empty_display_size, o.empty_display_type = size, kind
    o.location, o.rotation_euler = loc, rot
    link(o, c)
    return o


# ----------------------------------------------------------------------------------------------------- materials ---

class Mat(PH.Mat):
    """the toolkit's material writer with this folder's sets: M.set('raw_wooden_floor_01_4k', 'diff', vec)"""

    def set(self, sid, key, vec, box=False):
        return self.tex(texfile(sid, key), vec, color=(key == 'diff'), box=box)

    def own(self, fname, vec, color=False, ext=None):
        n = self.tex(os.path.join(OWN, fname), vec, color=color)
        if ext:
            n.extension = ext
        return n

    def mul3(self, a, b):
        n = self.N.new('ShaderNodeMix')
        n.data_type, n.blend_type = 'RGBA', 'MULTIPLY'
        n.inputs[0].default_value = 1.0
        self.put(n.inputs[6], (*a, 1.0) if isinstance(a, tuple) and len(a) == 3 else a)
        self.put(n.inputs[7], (*b, 1.0) if isinstance(b, tuple) and len(b) == 3 else b)
        return n.outputs[2]

    def hsv(self, col, h=0.5, s=1.0, v=1.0):
        n = self.N.new('ShaderNodeHueSaturation')
        self.put(n.inputs['Color'], col)
        self.put(n.inputs['Hue'], h)
        self.put(n.inputs['Saturation'], s)
        self.put(n.inputs['Value'], v)
        return n.outputs[0]

    def fac(self, name):
        """a FLOAT point attribute"""
        return self.attr(name).outputs['Fac']

    def rgba(self, name):
        """the four values of a colour attribute"""
        a = self.attr(name)
        s = self.sep(a.outputs['Color'])
        return s[0], s[1], s[2], a.outputs['Alpha']

    def ramp(self, x, stops):
        n = self.N.new('ShaderNodeValToRGB')
        self.put(n.inputs[0], x)
        el = n.color_ramp.elements
        while len(el) > 1:
            el.remove(el[-1])
        el[0].position, el[0].color = stops[0][0], (*stops[0][1], 1)
        for p, c in stops[1:]:
            e = el.new(p)
            e.color = (*c, 1)
        return n.outputs[0]

    def gray(self, tex_node):
        return self.lum(tex_node.outputs[0])

    def set_nmap(self, tex_node, uvname='UVMap', strength=1.0):
        return self.nmap(tex_node.outputs[0], uvname, strength)


def plain(name, col, rough=0.5, metal=0.0, **kw):
    """a simple material (for hidden or tiny things)"""
    M = Mat(name)
    return M.done(M.rgb(col), float(rough), float(metal), kw or None)


def emit(name, col, strength):
    M = Mat(name)
    e = M.N.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*col, 1)
    e.inputs['Strength'].default_value = strength
    M.L.new(e.outputs[0], M.out.inputs[0])
    return M.mat


def srgb(*c):
    """0..255 sRGB (or '#rrggbb') -> linear rgb"""
    if len(c) == 1 and isinstance(c[0], str):
        h = c[0].lstrip('#')
        c = tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    v = [x / 255 for x in c]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v)
