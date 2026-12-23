"""shell.py: the room itself: floor, four walls, the roof, the window with its panes, the door. -> parts/shell.blend

Inside faces: x -2.7..2.7, y -2.1..2.1, floor z 0, wall plates 2.3, ridge along X at 3.1. Walls 0.16 m thick: lining boards
(22 mm) on studs, a solid core behind them, so the room is closed for light."""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import mats as MT  # noqa: E402
from kit import MB, add_board, board, frame, place, plank_uv  # noqa: E402

XW, YW, ZP, ZR, TH = 2.7, 2.1, 2.3, 3.1, 0.16
WIN = (-1.15, 0.35, 0.95, 2.05)                 # the window's opening: x0 x1 z0 z1 in the north wall
DOOR = (1.275, 2.125, 0.0, 1.95)                # the door's opening in the south wall
BT = 0.022                                       # a lining board's thickness

# wall: the direction s runs along, the way its face looks, the face's plane
WALLS = {'north': dict(x=(1, 0, 0), z=(0, -1, 0), o=(0, YW, 0), half=XW, s=lambda p: p[0]),
         'south': dict(x=(-1, 0, 0), z=(0, 1, 0), o=(0, -YW, 0), half=XW, s=lambda p: -p[0]),
         'east': dict(x=(0, -1, 0), z=(-1, 0, 0), o=(XW, 0, 0), half=YW, s=lambda p: -p[1]),
         'west': dict(x=(0, 1, 0), z=(1, 0, 0), o=(-XW, 0, 0), half=YW, s=lambda p: p[1])}


def nail(mb, M, r=0.0045, g=None):
    pr = [(r * 1.02, -0.0012), (r, 0.0003), (r * 0.6, 0.0011), (0.0002, 0.0013)]
    V, F, _ = K.lathe_np(pr, 9)
    if g is not None:
        V = V * np.array([g.uniform(0.85, 1.15), g.uniform(0.85, 1.15), g.uniform(0.6, 1.3)])
    d = place(dict(V=V, F=F, N=np.tile((0, 0, 1.0), (len(V), 1))), M)
    # a shallow dome: its normals lean out with the radius
    rr = np.hypot(V[:, 0], V[:, 1]) / r
    nn = np.stack([V[:, 0] / r * 0.8, V[:, 1] / r * 0.8, 1.15 - rr * 0.6], -1)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    A = np.array(M)[:3, :3]
    mb.add(d['V'], d['F'], nn @ A.T, mat=0)


def rows(z0, z1, g, wmin=0.105, wmax=0.215):
    """board rows from z0 up to past z1: (low edge, width)"""
    z, out = z0, []
    while z < z1:
        w = float(np.clip(g.normal(0.158, 0.034), wmin, wmax))
        out.append((z, w))
        z += w + g.uniform(0.0008, 0.0042)
    return out


def lining(wall, z0, ztop, holes, seed, c, mats, weights, gable=False, cover=1.0):
    """horizontal lining boards on a wall: rows of varying width, butt joints on studs, two nails a stud"""
    W = WALLS[wall]
    g = np.random.default_rng(seed)
    mb, nb = MB(), MB()
    half = W['half']
    studs = [-half + 0.06 + i * (2 * half - 0.12) / max(1, round((2 * half) / 0.56)) for i in range(round((2 * half) / 0.56) + 1)]
    last = set()
    for z, w in rows(z0, ztop, g):
        zc = z + w / 2
        h = half
        if gable and z > ZP:
            h = min(half, YW * (ZR - z) / (ZR - ZP) + 0.12)
            if h < 0.05:
                break
        cutsz = [(a, b) for a, b, c0, c1 in holes if c0 < zc < c1 or (c0 < z + w * 0.5 < c1)]
        spans = [(-h, h)]
        for a, b in cutsz:
            sp2 = []
            for u, v in spans:
                if b <= u or a >= v:
                    sp2.append((u, v))
                    continue
                if a - u > 0.02:
                    sp2.append((u, a))
                if v - b > 0.02:
                    sp2.append((b, v))
            spans = sp2
        # joints on studs, never the row below's
        new = set()
        segs = []
        for u, v in spans:
            inner = [s for s in studs if u + 0.45 < s < v - 0.45 and s not in last]
            k = 0 if v - u < 1.3 else int(g.integers(0, 2 if v - u < 3 else 3))
            js = sorted(g.choice(inner, size=min(k, len(inner)), replace=False)) if inner and k else []
            js = [j for i, j in enumerate(js) if i == 0 or j - js[i - 1] > 0.9]
            new |= set(js)
            pts = [u] + list(js) + [v]
            segs += [(a, b) for a, b in zip(pts, pts[1:])]
        last = new
        for a, b in segs:
            L = b - a - g.uniform(0.0008, 0.0025)
            sd = int(g.integers(0, 1 << 30))
            key = str(g.choice(list(weights), p=np.array(list(weights.values())) / sum(weights.values())))
            d = board(L, w, BT + g.uniform(-0.002, 0.002), r=g.uniform(0.0022, 0.0045), seed=sd, arc=2, du=0.09, wander=g.uniform(0.0004, 0.0015),
                      bow=g.uniform(0.0004, 0.0022), cup=0.0018, twist=g.uniform(-0.002, 0.002))
            M = frame(Vector(W['o']) + Vector(W['x']) * a + Vector((0, 0, zc)) - Vector(W['z']) * g.uniform(0.0, 0.0022), W['x'], W['z'])
            uv = plank_uv(d, key, g)
            add_board(mb, d, M, uv=uv, mat=list(mats).index(key), bvar=g.random(4))
            for s in studs:
                if a + 0.004 < s < b - 0.004 or abs(s - a) < 0.02 or abs(s - b) < 0.02:
                    ss = min(max(s, a + 0.018), b - 0.018)
                    for t in ((-0.30, 0.30) if w > 0.12 else (0.0,)):
                        p = Vector(W['o']) + Vector(W['x']) * (ss + g.uniform(-0.008, 0.008)) + Vector((0, 0, zc + t * w + g.uniform(-0.006, 0.006)))
                        nail(nb, frame(p + Vector(W['z']) * 0.0002, W['x'], W['z']), g.uniform(0.0028, 0.0042), g)
    o = mb.build(f'{wall}_boards', [mats[k] for k in mats], c)
    n = nb.build(f'{wall}_nails', [MT.iron('wk.nail', base=(0.070, 0.058, 0.048), rust=0.62)], c)
    return o, n


def slab(name, lo, hi, m, c, r=0.0):
    lo, hi = Vector(lo), Vector(hi)
    return K.rbox(name, tuple(hi - lo), r, m, c, loc=tuple((lo + hi) / 2), uv=False)


def core(wall, holes, c, top):
    """the solid wall behind the lining: closed boxes round the openings, run past the corners"""
    m = MT.dark_core()
    W = WALLS[wall]
    H = W['half'] + TH
    a0, a1 = BT + 0.004, TH
    ax = 0 if wall in ('north', 'south') else 1
    sg = 1 if W['x'][ax] > 0 else -1
    out = -W['z'][1 - ax]
    f = (YW if ax == 0 else XW)

    def bx(s0, s1, z0, z1, i):
        lo, hi = [0, 0, z0], [0, 0, z1]
        u = sorted((s0 * sg, s1 * sg))
        v = sorted((out * (f + a0), out * (f + a1)))
        lo[ax], hi[ax], lo[1 - ax], hi[1 - ax] = u[0], u[1], v[0], v[1]
        slab(f'{wall}_core_{i}', lo, hi, m, c)
    if not holes:
        bx(-H, H, -0.12, top, 0)
        return
    (a, b, z0, z1) = holes[0]
    bx(-H, a, -0.12, top, 0)
    bx(b, H, -0.12, top, 1)
    bx(a - 0.02, b + 0.02, z1, top, 2)
    if z0 > 0.0:
        bx(a - 0.02, b + 0.02, -0.12, z0, 3)


# --------------------------------------------------------------------------------------------------------- floor ---

def floor(c):
    g = np.random.default_rng(5)
    mb, nb = MB(), MB()
    y = -YW - 0.02
    joists = [-XW + 0.05 + i * 0.53 for i in range(11)]
    last = set()
    while y < YW:
        w = float(np.clip(g.normal(0.172, 0.022), 0.12, 0.22))
        inner = [j for j in joists if -XW + 0.8 < j < XW - 0.8 and j not in last]
        js = sorted(g.choice(inner, size=int(g.integers(1, 3)), replace=False))
        js = [j for i, j in enumerate(js) if i == 0 or j - js[i - 1] > 1.0]
        last = set(js)
        pts = [-XW - 0.02] + list(js) + [XW + 0.02]
        for a, b in zip(pts, pts[1:]):
            d = board(b - a - g.uniform(0.001, 0.004), w, 0.028, r=g.uniform(0.003, 0.0065), seed=int(g.integers(1 << 30)), arc=3, du=0.08,
                      wander=g.uniform(0.0006, 0.002), bow=0.0012, cup=0.0025, uneven=0.0007)
            M = frame((a, y + w / 2, g.uniform(-0.0015, 0.0010)), (1, 0, 0), (0, 0, 1))
            add_board(mb, d, M, uv=plank_uv(d, 'raw', g), bvar=g.random(4))
            for j in joists:
                if a - 0.01 < j < b + 0.01:
                    s = min(max(j, a + 0.022), b - 0.022)
                    for t in (-0.3, 0.3):
                        nail(nb, frame((s + g.uniform(-0.01, 0.01), y + w / 2 + t * w + g.uniform(-0.008, 0.008), -0.0009), (1, 0, 0), (0, 0, 1)), g.uniform(0.004, 0.0055), g)
        y += w + g.uniform(0.0018, 0.0062)
    mb.build('floor_boards', [MT.floor_boards()], c)
    nb.build('floor_nails', [MT.iron('wk.nail_floor', base=(0.10, 0.095, 0.09), rust=0.25, rough=0.4)], c)
    # what has settled in the joints: dust and trodden shavings, a few millimetres down
    M = K.Mat('wk.floor_joint_dust')
    P = M.mapping(M.obj(), (0.9, 0.9, 0.9))
    t = M.set('wood_chips_2k', 'diff', P)
    col = M.mul3(M.hsv(t.outputs[0], 0.5, 0.7, 1.0), (0.85, 0.72, 0.56))
    M.bump(M.gray(M.set('wood_chips_2k', 'disp', P)), 0.004)
    m = M.done(col, 0.95)
    me = bpy.data.meshes.new('floor_joint_dust')
    nx, ny = 90, 70
    xs, ys = np.linspace(-XW - 0.02, XW + 0.02, nx), np.linspace(-YW - 0.02, YW + 0.02, ny)
    X, Y = np.meshgrid(xs, ys)
    Z = -0.0095 + 0.0028 * np.sin(X * 9 + 2 * np.sin(Y * 4)) * np.sin(Y * 11 + X * 3) + 0.0015 * np.random.default_rng(3).normal(size=X.shape)
    V = np.stack([X, Y, Z], -1).reshape(-1, 3)
    i = np.arange(nx * ny).reshape(ny, nx)
    F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me.from_pydata(V.tolist(), [], F.tolist())
    me.shade_smooth()
    me.materials.append(m)
    K.link(bpy.data.objects.new('floor_joint_dust', me), c)
    slab('floor_slab', (-XW - TH, -YW - TH, -0.32), (XW + TH, YW + TH, -0.026), MT.dark_core(), c)


# ---------------------------------------------------------------------------------------------------------- roof ---

def roof(c):
    g = np.random.default_rng(17)
    pitch = math.atan2(ZR - ZP, YW)
    slope = math.hypot(ZR - ZP, YW)
    dk = MT.old_timber('wk.roof_boards', 'brown', tint=(0.95, 0.78, 0.62), gain=0.52, dust=0.0, r0=0.6)
    bm_ = MT.old_timber('wk.rafters', 'old2', tint=(1.0, 0.80, 0.60), gain=0.62, dust=0.25, worn=0.5, sat=1.25)
    mb, tb, nb = MB(), MB(), MB()
    rx = [-2.58 + i * (5.16 / 9) for i in range(10)]
    for sgn in (-1, 1):
        # up the slope: from the plate to the ridge; the boards' faces look down into the room
        up = Vector((0, -sgn * math.cos(pitch), math.sin(pitch)))
        nrm = Vector((0, -sgn * math.sin(pitch), -math.cos(pitch)))
        base = Vector((0, sgn * YW, ZP + 0.105 / math.cos(pitch)))
        s = -0.30
        last = set()
        while s < slope + 0.05:
            w = float(np.clip(g.normal(0.165, 0.03), 0.11, 0.23))
            inner = [x for x in rx[2:-2] if x not in last]
            js = sorted(g.choice(inner, size=int(g.integers(0, 3)), replace=False))
            js = [j for i, j in enumerate(js) if i == 0 or j - js[i - 1] > 1.1]
            last = set(js)
            pts = [-XW - 0.03] + list(js) + [XW + 0.03]
            for a, b in zip(pts, pts[1:]):
                d = board(b - a - 0.002, w, 0.02, r=0.0025, seed=int(g.integers(1 << 30)), arc=2, du=0.12, wander=0.0016, bow=0.002, cup=0.002)
                M = frame(base + up * (s + w / 2) + Vector((a, 0, 0)), (1, 0, 0), nrm)
                add_board(mb, d, M, uv=plank_uv(d, 'brown', g), bvar=g.random(4))
            s += w + g.uniform(0.0015, 0.007)
        # the rafters: 55 x 105, their feet on the plates
        for x in rx:
            L = slope + 0.05
            d = board(L, 0.055 + g.uniform(-0.004, 0.004), 0.108, r=0.005, seed=int(g.integers(1 << 30)), arc=3, du=0.06, wander=0.0022, bow=0.003,
                      cup=0.0, twist=0.003, chips=5, chip_depth=0.006, uneven=0.0012)
            M = frame(Vector((x + g.uniform(-0.01, 0.01), sgn * YW, ZP)) + up * -0.03 + nrm * 0.0, up, nrm)
            add_board(tb, d, M, uv=plank_uv(d, 'old2', g), bvar=g.random(4))
        # wall plate: 110 x 90 along X at the wall's head
        d = board(2 * XW + 0.1, 0.092, 0.11, r=0.006, seed=int(g.integers(1 << 30)), arc=3, du=0.07, wander=0.0015, bow=0.0015, chips=16, uneven=0.001)
        M = frame((-XW - 0.05, sgn * (YW - 0.05), ZP - 0.045), (1, 0, 0), (0, -sgn, 0))
        add_board(tb, d, M, uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    d = board(2 * XW + 0.1, 0.19, 0.036, r=0.004, seed=77, arc=3, du=0.08, wander=0.001, bow=0.001)
    add_board(tb, d, frame((-XW - 0.05, 0.018, ZR - 0.05), (1, 0, 0), (0, 1, 0)), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    # three ties across, hewn square, resting on the plates; the lamp hangs from the middle one
    for i, x in enumerate((-1.92, -0.30, 1.32)):
        d = board(2 * YW - 0.02, 0.105, 0.125, r=0.009, seed=300 + i, arc=3, du=0.045, wander=0.003, bow=0.004, cup=0.001, twist=0.004, chips=26, chip_depth=0.009, uneven=0.0022)
        add_board(tb, d, frame((x, -YW + 0.01, ZP + 0.001), (0, 1, 0), (0, 0, -1)), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    mb.build('roof_boards', [dk], c)
    tb.build('roof_timbers', [bm_], c)
    # the closed roof over it
    for sgn in (-1, 1):
        nrm = Vector((0, sgn * math.sin(pitch), math.cos(pitch)))
        o = K.rbox(f'roof_slab_{"n" if sgn > 0 else "s"}', (2 * XW + 2 * TH + 0.3, slope + 0.55, 0.16), 0, MT.dark_core(), c, uv=False)
        mid = Vector((0, sgn * (YW + 0.12) / 2, (ZP + ZR) / 2 - 0.0)) + nrm * (0.105 + 0.024 + 0.08)
        o.location = mid
        o.rotation_euler = (-sgn * pitch, 0, 0)


# --------------------------------------------------------------------------------------------------------- walls ---

def walls():
    wa = {'raw': MT.whitewashed('wk.wall_whitewash_a', 'raw', gain=0.40, sat=0.72),
          'brown': MT.whitewashed('wk.wall_whitewash_b', 'brown', gain=0.85, sat=0.9),
          'old2': MT.whitewashed('wk.wall_whitewash_c', 'old2', gain=0.78, sat=1.1)}
    wt = {'raw': 0.55, 'brown': 0.25, 'old2': 0.20}
    holes = {'north': [(WIN[0] - 0.012, WIN[1] + 0.012, WIN[2] - 0.03, WIN[3] + 0.012)],
             'south': [(-DOOR[1] - 0.012, -DOOR[0] + 0.012, -0.05, DOOR[3] + 0.012)], 'east': [], 'west': []}
    for i, w in enumerate(('north', 'south', 'east', 'west')):
        c = K.coll('wall_' + w)
        gb = w in ('east', 'west')
        lining(w, 0.004, ZR + 0.05 if gb else ZP + 0.10, holes[w], 40 + i, c, wa, wt, gable=gb)
        core(w, holes[w], c, ZR + 0.32 if gb else ZP + 0.26)
    # corner posts, whitewashed with the walls, 85 mm into the room; the lining dies into them
    post = MT.old_timber('wk.posts', 'old2', tint=(1.0, 0.82, 0.62), gain=0.72, dust=0.15, worn=0.55, sat=1.2)
    g = np.random.default_rng(23)
    for w, sx, sy in (('west', -1, 1), ('west', -1, -1), ('east', 1, 1), ('east', 1, -1)):
        mb = MB()
        d = board(ZP - 0.09, 0.10, 0.10, r=0.007, seed=int(g.integers(1 << 30)), arc=3, du=0.05, wander=0.002, bow=0.002, chips=14, chip_depth=0.007, uneven=0.0015)
        add_board(mb, d, frame((sx * (XW - 0.035), sy * (YW - 0.085), 0.0), (0, 0, 1), (0, -sy, 0)), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
        mb.build(f'post_{w}_{"n" if sy > 0 else "s"}', [post], K.coll('wall_' + w))
    # skirting: a scuffed board round the foot of the walls
    sk = MT.whitewashed('wk.skirting', 'old2', cover=0.60, gain=0.62, sat=1.1)
    for w in WALLS:
        W = WALLS[w]
        mb = MB()
        spans = [(-W['half'], W['half'])]
        if w == 'south':
            spans = [(-W['half'], -DOOR[1] - 0.075), (-DOOR[0] + 0.075, W['half'])]
        for a, b in spans:
            d = board(b - a, 0.135, 0.018, r=0.005, seed=int(g.integers(1 << 30)), arc=3, du=0.07, wander=0.0015, bow=0.002, chips=int(8 * (b - a)), chip_depth=0.005)
            M = frame(Vector(W['o']) + Vector(W['x']) * a + Vector((0, 0, 0.069)) + Vector(W['z']) * 0.018, W['x'], W['z'])
            add_board(mb, d, M, uv=plank_uv(d, 'old2', g), bvar=g.random(4))
        mb.build(f'skirting_{w}', [sk], K.coll('wall_' + w))


# -------------------------------------------------------------------------------------------------------- window ---

def bar(mb, p0, p1, prof, up, mat=0, seed=0):
    """a moulded bar from p0 to p1, its profile (across, depth) with `up` the way depth runs (into the room)"""
    p0, p1 = np.array(p0, float), np.array(p1, float)
    n = max(2, int(np.linalg.norm(p1 - p0) / 0.06))
    t = np.linspace(0, 1, n + 1)[:, None]
    path = p0 + (p1 - p0) * t
    T = (p1 - p0) / np.linalg.norm(p1 - p0)
    U = np.array(up, float)
    A = np.cross(T, U)
    pr = np.asarray(prof)
    V = path[:, None, :] + pr[None, :, 0, None] * A + pr[None, :, 1, None] * U
    k = len(pr)
    idx = np.arange((n + 1) * k).reshape(n + 1, k)
    F = np.stack([idx[:-1], np.roll(idx, -1, 1)[:-1], np.roll(idx, -1, 1)[1:], idx[1:]], -1).reshape(-1, 4)
    d = np.roll(pr, -1, 0) - np.roll(pr, 1, 0)
    ed = np.linalg.norm(pr - np.roll(pr, 1, 0), axis=1)
    e = np.clip(1.0 - (ed + np.roll(ed, -1)) / 0.012, 0, 1)
    nn = np.stack([d[:, 1], -d[:, 0]], -1)
    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
    ar = 0.5 * np.sum(pr[:, 0] * np.roll(pr[:, 1], -1) - np.roll(pr[:, 0], -1) * pr[:, 1])
    if ar < 0:
        nn = -nn
    # outward for this frame's handedness
    N = nn[:, 0, None] * A + nn[:, 1, None] * U
    c_ = pr.mean(0)
    if np.mean(np.sum((pr - c_) * nn, 1)) < 0:
        N = -N
    fn = np.cross(V[idx[0, 1] // k, 1] - V[0, 0], V[1, 0] - V[0, 0])
    if np.dot(fn, N[0]) < 0:
        F = F[:, ::-1]
    mb.add(V.reshape(-1, 3), F, np.tile(N, (n + 1, 1)), mat=mat, edge=np.tile(e, n + 1), bvar=np.random.default_rng(seed).random(4), endg=0.0)


def ovolo(w_face, w_back, depth, back=0.012, step=0.003, n=5):
    """a glazing bar's section: a flat fillet on the room side, a quarter round each side, a rebated tail for the glass"""
    a, b = w_face / 2, w_back / 2
    R = b - a - step
    pts = [(-a, depth), (a, depth), (a, depth - 0.002)]
    pts += [(b - step * 0.2 - R * math.cos(t) * 1.0, depth - 0.002 - R * 1.3 * math.sin(t)) for t in np.linspace(0, math.pi / 2, n)][1:]
    pts += [(b, back + 0.001), (b, back), (a * 0.9, back), (a * 0.8, 0.0)]
    left = [(-x, y) for x, y in reversed(pts[2:])]
    return pts[1:] + left + [(-a, depth)]


def window(c):
    x0, x1, z0, z1 = WIN
    g = np.random.default_rng(61)
    paint = MT.painted_joinery('wk.window_paint', (0.50, 0.475, 0.41), chip=0.75, dirty=0.8)
    wood = MT.old_timber('wk.sill', 'raw', tint=(1.0, 0.76, 0.55), gain=0.42, dust=0.35, worn=0.6)
    # reveal boards, architrave, the sill
    rb = MB()
    dp = TH - 0.03
    for (o, ax, L) in (((x0, YW + dp / 2, z0), (0, 0, 1), z1 - z0), ((x1, YW + dp / 2, z0), (0, 0, 1), z1 - z0), ((x0 - 0.0, YW + dp / 2, z1), (1, 0, 0), x1 - x0)):
        nz = (1, 0, 0) if o[0] == x0 and ax[2] else ((-1, 0, 0) if ax[2] else (0, 0, -1))
        d = board(L, dp + 0.004, 0.02, r=0.003, seed=int(g.integers(1 << 30)), arc=2, du=0.08)
        add_board(rb, d, frame(o, ax, nz), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    arch = [((x0 - 0.045, z0 - 0.02), (0, 0, 1), z1 - z0 + 0.02), ((x1 + 0.045, z0 - 0.02), (0, 0, 1), z1 - z0 + 0.02), ((x0 - 0.10, z1 + 0.048), (1, 0, 0), x1 - x0 + 0.20)]
    for (p, ax, L) in arch:
        d = board(L, 0.095, 0.02, r=0.005, seed=int(g.integers(1 << 30)), arc=3, du=0.07, wander=0.001, chips=7)
        add_board(rb, d, frame((p[0], YW - 0.02, p[1]), ax, (0, -1, 0)), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    rb.build('window_casing', [paint], c)
    sb = MB()
    d = board(x1 - x0 + 0.26, 0.205, 0.036, r=0.012, seed=71, arc=5, du=0.03, wander=0.002, bow=0.001, cup=0.001, chips=18, chip_depth=0.006, uneven=0.0012, step=0.03)
    add_board(sb, d, frame((x0 - 0.13, YW + 0.0225, z0), (1, 0, 0), (0, 0, 1)), uv=plank_uv(d, 'raw', g), bvar=g.random(4))
    d = board(x1 - x0 + 0.20, 0.07, 0.018, r=0.004, seed=72, arc=3, du=0.05, chips=6)
    add_board(sb, d, frame((x0 - 0.10, YW - 0.018, z0 - 0.071), (1, 0, 0), (0, -1, 0)), uv=plank_uv(d, 'raw', g), bvar=g.random(4))
    sb.build('window_sill', [wood], c)
    # the frame and two casements of nine panes each; the glass stands at y = 2.196
    yg = 2.196
    fb = MB()
    up = (0, -1, 0)

    def rail(p0, p1, w, dep=0.046, back=-0.014, r=0.004):
        a = w / 2
        pr = [(-a + r, dep), (a - r, dep), (a - r * 0.3, dep - r * 0.3), (a, dep - r), (a, back), (-a, back), (-a, dep - r), (-a + r * 0.3, dep - r * 0.3)]
        bar(fb, (p0[0], yg, p0[1]), (p1[0], yg, p1[1]), pr, up, seed=int(g.integers(1 << 30)))
    fr = 0.034
    for a, b in (((x0 + fr / 2, z0), (x0 + fr / 2, z1)), ((x1 - fr / 2, z0), (x1 - fr / 2, z1)), ((x0, z1 - fr / 2), (x1, z1 - fr / 2)), ((x0, z0 + fr / 2), (x1, z0 + fr / 2))):
        rail(a, b, fr, dep=0.060)
    xm = (x0 + x1) / 2
    panes = []
    glz = ovolo(0.007, 0.021, 0.034)
    for ci, (a, b) in enumerate(((x0 + fr + 0.002, xm - 0.001), (xm + 0.001, x1 - fr - 0.002))):
        st, tr, br = 0.046, 0.046, 0.064
        lo, hi = z0 + fr + 0.002, z1 - fr - 0.002
        rail((a + st / 2, lo), (a + st / 2, hi), st)
        rail((b - st / 2, lo), (b - st / 2, hi), st)
        rail((a + 0.004, hi - tr / 2), (b - 0.004, hi - tr / 2), tr, dep=0.045)
        rail((a + 0.004, lo + br / 2), (b - 0.004, lo + br / 2), br, dep=0.045)
        ga, gb, gl, gh = a + st, b - st, lo + br, hi - tr
        nx, nz = 3, 3
        for i in range(1, nx):
            x = ga + (gb - ga) * i / nx
            bar(fb, (x, yg, gl - 0.004), (x, yg, gh + 0.004), glz, up, seed=i)
        for j in range(1, nz):
            z = gl + (gh - gl) * j / nz
            bar(fb, (ga - 0.004, yg, z), (gb + 0.004, yg, z), glz, up, seed=10 + j)
        for i in range(nx):
            for j in range(nz):
                panes.append((ga + (gb - ga) * i / nx, ga + (gb - ga) * (i + 1) / nx, gl + (gh - gl) * j / nz, gl + (gh - gl) * (j + 1) / nz, ci, i, j))
    # the lap strip over the meeting stiles
    rail((xm, z0 + fr + 0.004), (xm, z1 - fr - 0.004), 0.026, dep=0.058, back=0.03)
    fb.build('window_frame', [paint], c)
    glass(panes, yg + 0.006, c, g)
    ironwork(xm, yg - 0.058, z0, z1, c)
    return panes


def glass(panes, y, c, g):
    """each pane its own sheet, a hair out of true, drawn glass with its slow waves; the frost has its own sheet on the inside"""
    M = K.Mat('wk.window_glass')
    for n in list(M.N):
        if n.type != 'OUTPUT_MATERIAL':
            M.N.remove(n)
    P = M.obj()
    X, Y, Z = M.sep(P)
    wv = M.noise(M.comb(M.mul(X, 9.0), M.mul(Z, 2.6), M.fac('pane')), 1.0, 3.0)
    b = M.N.new('ShaderNodeBump')
    b.inputs['Distance'].default_value, b.inputs['Strength'].default_value = 0.010, 0.55
    M.L.new(wv, b.inputs['Height'])
    tr = M.N.new('ShaderNodeBsdfTransparent')
    lp = M.N.new('ShaderNodeLightPath')
    ps = M.N.new('ShaderNodeValue')
    ps.name = 'MOON_PASS'                                      # how much of the moon the pane's shadow lets by (keyed by the light state)
    ps.outputs[0].default_value = 1.0
    M.L.new(M.mixc(lp.outputs['Is Shadow Ray'], (0.90, 0.95, 0.945, 1), M.comb(ps.outputs[0], ps.outputs[0], ps.outputs[0])), tr.inputs['Color'])
    gl = M.N.new('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = 0.02
    M.L.new(b.outputs[0], gl.inputs['Normal'])
    fr = M.N.new('ShaderNodeFresnel')
    fr.inputs['IOR'].default_value = 1.45
    M.L.new(b.outputs[0], fr.inputs['Normal'])
    mx = M.N.new('ShaderNodeMixShader')
    M.L.new(M.mul(fr.outputs[0], 1.4), mx.inputs[0])
    M.L.new(tr.outputs[0], mx.inputs[1])
    M.L.new(gl.outputs[0], mx.inputs[2])
    M.L.new(mx.outputs[0], M.out.inputs[0])
    m = M.mat
    m.surface_render_method = 'BLENDED'
    m.use_transparent_shadow = True
    mb = MB()
    for k, (a, b_, z0, z1, ci, i, j) in enumerate(panes):
        e = 0.007
        q = g.uniform(-0.0012, 0.0012, 4)
        V = [(a - e, y + q[0], z0 - e), (b_ + e, y + q[1], z0 - e), (b_ + e, y + q[2], z1 + e), (a - e, y + q[3], z1 + e)]
        mb.add(V, [(0, 1, 2, 3)], np.tile((0, -1.0, 0), (4, 1)), uv=np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float), pane=float(k) * 3.7)
    o = mb.build('window_glass', [m], c, custom_normals=False)
    # the frost sheet: one picture of six panes' ferns (tex/frost_*.png), each pane its own cell, turned over at random
    fm = K.Mat('wk.window_frost')
    uv = fm.uv('UVMap')
    al = fm.sep(fm.own('frost_mask.png', uv).outputs[0])
    nrm = fm.own('frost_normal.png', uv)
    fm.nmap(nrm.outputs[0], 'UVMap', 1.0)
    tl = fm.N.new('ShaderNodeBsdfTranslucent')
    tl.inputs['Color'].default_value = (0.80, 0.90, 1.0, 1)
    fm.L.new(fm.normal, tl.inputs['Normal'])
    fm.done(fm.rgb((0.46, 0.54, 0.64)), 0.40, 0.0, {'Specular IOR Level': 0.6})
    mxs = fm.N.new('ShaderNodeMixShader')
    mxs.inputs[0].default_value = 0.80
    fm.L.new(fm.bsdf.outputs[0], mxs.inputs[1])
    fm.L.new(tl.outputs[0], mxs.inputs[2])
    t2 = fm.N.new('ShaderNodeBsdfTransparent')
    mx2 = fm.N.new('ShaderNodeMixShader')
    fm.L.new(al[0], mx2.inputs[0])
    fm.L.new(t2.outputs[0], mx2.inputs[1])
    fm.L.new(mxs.outputs[0], mx2.inputs[2])
    fm.L.new(mx2.outputs[0], fm.out.inputs[0])
    fm.mat.surface_render_method = 'BLENDED'
    fm.mat.use_transparent_shadow = True
    mb = MB()
    order = [(k % 6) for k in range(len(panes))]
    g.shuffle(order)
    for k, (a, b_, z0, z1, ci, i, j) in enumerate(panes):
        cell = order[k]
        cu, cv = (cell % 3) / 3, (cell // 3) / 2
        fx = g.random() < 0.5
        us = (1, 0) if fx else (0, 1)
        n = 5
        s, t = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n))
        V = np.stack([a + (b_ - a) * s, np.full_like(s, y - 0.0022), z0 + (z1 - z0) * t], -1).reshape(-1, 3)
        ids = np.arange(n * n).reshape(n, n)
        F = np.stack([ids[:-1, :-1], ids[:-1, 1:], ids[1:, 1:], ids[1:, :-1]], -1).reshape(-1, 4)
        su = us[0] + (us[1] - us[0]) * s
        uvp = np.stack([cu + (0.002 + 0.996 * su) / 3, cv + (0.002 + 0.996 * t) / 2], -1).reshape(-1, 2)
        mb.add(V, F, np.tile((0, -1.0, 0), (n * n, 1)), uv=uvp)
    o = mb.build('window_frost', [fm.mat], c, custom_normals=False)
    o.visible_shadow = False


def ironwork(xm, y, z0, z1, c):
    """the casement fastener on the meeting stiles, a stay on the bottom rail"""
    m = MT.iron('wk.window_iron', rust=0.2)
    z = z0 + 0.50
    parts = [K.rbox('w1', (0.024, 0.004, 0.085), 0.0018, m, c, loc=(xm + 0.026, y + 0.011, z)),
             K.tube('w2', [(xm + 0.026, y + 0.012, z), (xm + 0.026, y - 0.012, z)], 0.0065, m, c, n=14),
             K.tube('w3', K.catmull([(xm + 0.036, y - 0.012, z), (xm + 0.010, y - 0.014, z + 0.001), (xm - 0.022, y - 0.010, z + 0.002)], 8), 0.0042, m, c, n=10),
             K.tube('w4', K.catmull([(xm + 0.026, y - 0.012, z + 0.002), (xm + 0.028, y - 0.022, z - 0.022), (xm + 0.026, y - 0.026, z - 0.055), (xm + 0.026, y - 0.021, z - 0.078)], 8), 0.0046, m, c, n=10,
                    scale=lambda t: 1.0 + 0.55 * max(0, t - 0.75) * 4)]
    K.join(parts, 'window_fastener', c)
    zz = z0 + 0.034 + 0.05
    st = [K.tube('s1', K.catmull([(xm - 0.42, y - 0.004, zz), (xm - 0.25, y - 0.006, zz + 0.001), (xm - 0.13, y - 0.004, zz)], 10), 0.0046, m, c, n=10),
          K.rbox('s2', (0.026, 0.006, 0.034), 0.002, m, c, loc=(xm - 0.12, y + 0.010, zz))]
    a = np.linspace(0, 1.9 * math.pi, 30)
    st.append(K.tube('s3', np.stack([xm - 0.42 - 0.011 + 0.011 * np.cos(a), np.full_like(a, y - 0.004), zz + 0.011 * np.sin(a)], -1), 0.0036, m, c, n=8))
    K.join(st, 'window_stay', c)


# ---------------------------------------------------------------------------------------------------------- door ---

def door(c):
    """a plank-and-ledge door hung on the west jamb, opening outward: object "door", its pivot on the hinges' pins"""
    x0, x1, z0, z1 = DOOR
    g = np.random.default_rng(83)
    fr = MT.old_timber('wk.door_frame', 'old2', tint=(1.0, 0.80, 0.60), gain=0.60, dust=0.1, worn=0.6, sat=1.2)
    leaf = MT.old_timber('wk.door_leaf', 'dark', tint=(1.0, 0.80, 0.62), gain=1.15, dust=0.08, worn=0.7, r0=0.5, r1=0.8, sat=1.1)
    irn = MT.iron('wk.door_iron', rust=0.25)
    mb = MB()
    # jambs and head in the wall's thickness, an architrave on the room's side, the stops the leaf closes on
    for (o, ax, nz, L, w, t) in (((x0, -YW - 0.075, 0), (0, 0, 1), (1, 0, 0), z1, 0.15, 0.03), ((x1, -YW - 0.075, 0), (0, 0, 1), (-1, 0, 0), z1, 0.15, 0.03),
                                 ((x0, -YW - 0.075, z1), (1, 0, 0), (0, 0, -1), x1 - x0, 0.15, 0.03),
                                 ((x0 - 0.045, -YW + 0.02, 0), (0, 0, 1), (0, 1, 0), z1 + 0.005, 0.092, 0.02), ((x1 + 0.045, -YW + 0.02, 0), (0, 0, 1), (0, 1, 0), z1 + 0.005, 0.092, 0.02),
                                 ((x0 - 0.10, -YW + 0.021, z1 + 0.05), (1, 0, 0), (0, 1, 0), x1 - x0 + 0.2, 0.10, 0.021),
                                 ((x0 + 0.016, -YW - 0.058, 0), (0, 0, 1), (1, 0, 0), z1, 0.030, 0.016), ((x1 - 0.016, -YW - 0.058, 0), (0, 0, 1), (-1, 0, 0), z1, 0.030, 0.016),
                                 ((x0, -YW - 0.058, z1 - 0.016), (1, 0, 0), (0, 0, -1), x1 - x0, 0.030, 0.016)):
        d = board(L, w, t, r=0.004, seed=int(g.integers(1 << 30)), arc=3, du=0.05, wander=0.0012, chips=int(9 * L), chip_depth=0.005)
        add_board(mb, d, frame(o, ax, nz), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    d = board(x1 - x0 + 0.02, 0.20, 0.045, r=0.012, seed=9, arc=4, du=0.03, wander=0.002, bow=0.002, cup=-0.004, chips=16, chip_depth=0.007, uneven=0.002, step=0.03)
    add_board(mb, d, frame((x0 - 0.01, -YW - 0.085, 0.022), (1, 0, 0), (0, 0, 1)), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    mb.build('door_frame', [fr], K.coll('wall_south'))
    # the leaf, built in place: five boards, three ledges with chamfered ends, two braces
    lf = MB()
    yo, yi = -YW - 0.142, -YW - 0.114                      # its outer and inner faces
    x = x0 + 0.004
    ws = np.array([0.168, 0.176, 0.150, 0.182, 0.0])
    ws[4] = (x1 - x0 - 0.008) - ws[:4].sum() - 4 * 0.002
    for w in ws:
        d = board(z1 - 0.034, w, 0.028, r=0.0045, seed=int(g.integers(1 << 30)), arc=3, du=0.05, wander=0.0008, bow=0.001, cup=0.0012, chips=5, chip_depth=0.004)
        add_board(lf, d, frame((x + w / 2, yi, 0.028), (0, 0, 1), (0, 1, 0)), uv=plank_uv(d, 'dark', g), bvar=g.random(4))
        x += w + 0.002
    zs = (0.26, 0.98, 1.70)
    for z in zs:
        d = board(x1 - x0 - 0.10, 0.135, 0.026, r=0.008, seed=int(g.integers(1 << 30)), arc=4, du=0.05, wander=0.001, chips=9, chip_depth=0.005)
        add_board(lf, d, frame((x0 + 0.05, yi + 0.026, z), (1, 0, 0), (0, 1, 0)), uv=plank_uv(d, 'dark', g), bvar=g.random(4))
    for za, zb in ((zs[0] + 0.066, zs[1] - 0.066), (zs[1] + 0.066, zs[2] - 0.066)):
        p, q = Vector((x0 + 0.10, yi + 0.0235, za + 0.045)), Vector((x1 - 0.10, yi + 0.0235, zb - 0.045))
        ax = (q - p).normalized()
        d = board((q - p).length, 0.105, 0.0235, r=0.007, seed=int(g.integers(1 << 30)), arc=3, du=0.05, wander=0.001, chips=6)
        add_board(lf, d, frame(p, ax, (0, 1, 0)), uv=plank_uv(d, 'dark', g), bvar=g.random(4))
    lf.build('door_leaf', [leaf], c)
    nb = MB()
    for z in zs:
        xx = x0 + 0.004
        for w in ws:
            for t in (0.28, 0.72):
                for dz in (-0.036, 0.036):
                    nail(nb, frame((xx + w * t + g.uniform(-.004, .004), yi + 0.0262, z + dz + g.uniform(-.004, .004)), (1, 0, 0), (0, 1, 0)), 0.0052, g)
            xx += w + 0.002
    nb.build('door_nails', [irn], c)
    parts = [bpy.data.objects['door_leaf'], bpy.data.objects['door_nails']]
    # the latch: a bar on a pin, falling into a keeper; a bowed pull; a bolt low down
    zl, xb = 1.045 + 0.055, x1
    yf = yi + 0.0005
    parts += [K.rbox('l_plate', (0.040, 0.004, 0.115), 0.0016, irn, c, loc=(xb - 0.235, yf + 0.002, zl)),
              K.rbox('l_bar', (0.225, 0.006, 0.019), 0.0022, irn, c, loc=(xb - 0.118, yf + 0.009, zl), rot=(0, 0.012, 0)),
              K.tube('l_pin', [(xb - 0.222, yf, zl), (xb - 0.222, yf + 0.017, zl)], 0.0062, irn, c, n=12),
              K.tube('l_guide', K.catmull([(xb - 0.085, yf + 0.001, zl + 0.030), (xb - 0.085, yf + 0.017, zl + 0.026), (xb - 0.085, yf + 0.019, zl), (xb - 0.085, yf + 0.017, zl - 0.026), (xb - 0.085, yf + 0.001, zl - 0.030)], 6), 0.0036, irn, c, n=8),
              K.tube('l_lift', K.catmull([(xb - 0.150, yf + 0.010, zl + 0.008), (xb - 0.150, yf + 0.030, zl + 0.014), (xb - 0.150, yf + 0.040, zl + 0.030)], 8), 0.0046, irn, c, n=10, scale=lambda t: 1 + 0.5 * t),
              K.tube('l_pull', K.catmull([(xb - 0.195, yf + 0.003, zl - 0.09), (xb - 0.195, yf + 0.026, zl - 0.105), (xb - 0.195, yf + 0.034, zl - 0.155), (xb - 0.195, yf + 0.026, zl - 0.205), (xb - 0.195, yf + 0.003, zl - 0.22)], 8), 0.0062, irn, c, n=12, scale=lambda t: 0.8 + 0.45 * math.sin(math.pi * t)),
              K.prism('l_pa', [(-0.016, -0.02), (0.016, -0.02), (0.020, 0.0), (0.012, 0.022), (0, 0.032), (-0.012, 0.022), (-0.020, 0.0)], 0.003, irn, c, bevel=0.001, loc=(xb - 0.195, yf + 0.003, zl - 0.083), rot=(math.pi / 2, 0, 0)),
              K.prism('l_pb', [(-0.016, 0.02), (0.016, 0.02), (0.020, 0.0), (0.012, -0.022), (0, -0.032), (-0.012, -0.022), (-0.020, 0.0)][::-1], 0.003, irn, c, bevel=0.001, loc=(xb - 0.195, yf + 0.003, zl - 0.227), rot=(math.pi / 2, 0, 0))]
    # strap hinges on the outside, their eyes on the pins
    for z in (zs[0], zs[2]):
        parts.append(K.prism('h', [(0, -0.018), (0.05, -0.016), (0.40, -0.011), (0.43, -0.018), (0.455, 0.0), (0.43, 0.018), (0.40, 0.011), (0.05, 0.016), (0, 0.018)], 0.005, irn, c, bevel=0.0012,
                             loc=(x0 + 0.006, yo, z), rot=(math.pi / 2, 0, 0)))
        parts.append(K.tube('hp', [(x0 + 0.002, yo - 0.007, z - 0.024), (x0 + 0.002, yo - 0.007, z + 0.024)], 0.0095, irn, c, n=16))
    o = K.join(parts, 'door', c)
    K.set_origin(o, (x0 + 0.002, yo - 0.007, 0.0))
    # the keeper stays on the jamb
    k = [K.rbox('k1', (0.004, 0.030, 0.075), 0.0015, irn, c, loc=(x1 - 0.032, yi + 0.012, zl)),
         K.tube('k2', K.catmull([(x1 - 0.034, yi + 0.004, zl - 0.018), (x1 - 0.052, yi + 0.008, zl - 0.016), (x1 - 0.056, yi + 0.010, zl), (x1 - 0.054, yi + 0.010, zl + 0.020)], 6), 0.0042, irn, c, n=8)]
    K.join(k, 'door_keeper', K.coll('wall_south'))


def main():
    K.fresh()
    floor(K.coll('floor'))
    walls()
    roof(K.coll('roof'))
    window(K.coll('wall_north'))
    door(K.coll('door_leaf_coll', K.coll('wall_south')))
    K.save_part('shell')


if __name__ == '__main__':
    main()
