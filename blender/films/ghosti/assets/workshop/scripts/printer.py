"""printer.py: the printer's corner on the east wall. -> parts/printer.blend

type_case (carcass and closed drawers, one mesh), type_drawer (the one pulled out; slide it along X), wood_type (the letters in
it: end-grain maple blocks, mirrored as type is, black with a century of ink), ink_slab, brayer_1, brayer_2, ink_tin_1..4,
palette_knife, drying_rack, sheet_1..sheet_8 (blank sheets on pegs: each its own object, UV 0..1 upright on its face, material
SHEET_n with an image node called SHEET_PRINT: give it a picture, or leave it white), paper_stack."""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import mats as MT  # noqa: E402
from kit import MB, board, frame, place  # noqa: E402

CX0, CX1, CY0, CY1, CTOP = 2.18, 2.66, 0.70, 1.42, 0.885            # the case: against the east wall


def m_oak(name='wk.case_oak', tone=1.0):
    """a printer's oak: brown, dry, black round the pulls and along the edges with inky hands"""
    M = K.Mat(name)
    uv = M.uv('UVMap')
    P = M.obj()
    X, Y, Z = M.sep(P)
    r, g, b, a = M.rgba('bvar')
    d = M.set('wood_table_worn_4k', 'diff', M.mapping(uv, (1.6, 1.6, 1)))
    gr = M.set('Wood060_4k', 'diff', M.mapping(uv, (1.2, 1.2, 1)))
    gl = M.m('POWER', M.m('DIVIDE', M.lum(gr.outputs[0]), 0.085), 0.75)
    col = M.value(M.mul3(M.hsv(d.outputs[0], 0.5, 0.82, 1.25 * tone), (1.0, 0.92, 0.80)), M.mul(gl, M.lin(b, 0, 1, 0.85, 1.2)))
    M.nmap(M.set('Wood060_4k', 'normal', M.mapping(uv, (1.2, 1.2, 1))).outputs[0], 'UVMap', 0.45)
    n = M.noise(P, 48.0, 6.0, rough=0.62)
    m = M.noise(P, 9.0, 4.0)
    e = M.fac('edge')
    col = M.mixc(M.mul(M.mul(e, M.sm(n, 0.40, 0.62)), 0.45), col, (0.27, 0.165, 0.085, 1))
    ink = M.mul(M.sm(M.add(M.mul(m, 0.6), M.mul(n, 0.55)), 0.58, 0.76), 0.75)
    col = M.mixc(ink, col, (0.018, 0.015, 0.014, 1))
    nx, ny, nz = M.world_nrm()
    du = M.mul(M.mul(M.sm(nz, 0.7, 0.95), M.sm(n, 0.35, 0.7)), 0.30)
    col = M.mixc(du, col, (0.24, 0.20, 0.15, 1))
    return M.done(col, M.add(0.46, M.add(M.mul(M.sub(n, 0.5), 0.2), M.mul(du, 0.4))), 0.0, {'Coat Weight': 0.1, 'Coat Roughness': 0.3})


class Joiner:
    """boards of one piece of furniture into one mesh"""

    def __init__(self, seed):
        self.mb, self.g = MB(), np.random.default_rng(seed)

    def add(self, L, W, T, M, mat=0, **kw):
        kw.setdefault('r', 0.002)
        kw.setdefault('du', 0.06)
        kw.setdefault('wander', 0.0004)
        kw.setdefault('bow', 0.0004)
        d = place(board(L, W, T, seed=int(self.g.integers(1 << 30)), **kw), M)
        uv = np.stack([d['along'] + self.g.uniform(0, 9), d['across'] + self.g.uniform(0, 9)], -1)
        self.mb.add(d['V'], d['F'], d['N'], uv=uv, mat=mat, edge=d['edge'], endg=d['endg'], bvar=self.g.random(4))

    def box(self, lo, hi, face=(0, 0, 1), along=None, **kw):
        """a board filling lo..hi, its worked face looking `face`"""
        lo, hi = Vector(lo), Vector(hi)
        s = hi - lo
        f = Vector(face)
        t = max(range(3), key=lambda i: abs(f[i]))
        rest = [i for i in range(3) if i != t]
        a = along if along is not None else max(rest, key=lambda i: s[i])
        w = [i for i in rest if i != a][0]
        o = (lo + hi) / 2
        o[a] = lo[a]
        o[t] = hi[t] if f[t] > 0 else lo[t]
        ax = Vector((0, 0, 0))
        ax[a] = 1
        self.add(s[a], s[w], s[t], frame(o, ax, f), **kw)


def label_pull(parts, x, y, z, br, c):
    """a brass cup pull with a card's window over it"""
    a = np.linspace(0, math.pi, 13)
    pts = [(-0.019 * math.cos(q), 0.0165 * math.sin(q)) for q in a]
    prof = []
    V, F = [], []
    n, m = 9, 13
    for i in range(n):
        t = i / (n - 1) * math.pi / 2
        for j in range(m):
            px, pz = pts[j]
            V.append((x - 0.0175 * math.sin(t) ** 0.8 - 0.001, y + px * (0.62 + 0.38 * math.cos(t)), z + 0.002 + pz * math.cos(t) ** 0.7 * 1.0))
    for i in range(n - 1):
        for j in range(m - 1):
            p = i * m + j
            F.append((p, p + 1, p + m + 1, p + m))
    me = bpy.data.meshes.new('cup')
    me.from_pydata(V, [], F)
    me.shade_smooth()
    me.materials.append(br)
    o = bpy.data.objects.new('cup', me)
    K.link(o, c)
    s = o.modifiers.new('s', 'SOLIDIFY')
    s.thickness = 0.0012
    parts.append(o)
    fr = K.prism('lf', [(-0.026, -0.009), (0.026, -0.009), (0.026, 0.009), (-0.026, 0.009)], 0.0016, br, c, bevel=0.0005, holes=[[(-0.0225, -0.0060), (-0.0225, 0.0060), (0.0225, 0.0060), (0.0225, -0.0060)]])
    fr.matrix_world = frame((x, y, z + 0.028), (0, -1, 0), (-1, 0, 0))
    parts.append(fr)


def case(c):
    oak = m_oak()
    j = Joiner(31)
    x0, x1, y0, y1, top = CX0, CX1, CY0, CY1, CTOP
    j.box((x0 - 0.018, y0 - 0.018, top - 0.026), (x1, y1 + 0.018, top), r=0.007, du=0.02, chips=30, chip_depth=0.0028, arc=4, along=1)
    for y in (y0, y1 - 0.024):
        j.box((x0, y, 0.05), (x1, y + 0.024, top - 0.026), face=(0, -1 if y == y0 else 1, 0), along=2, du=0.05, chips=10, chip_depth=0.002)
    j.box((x1 - 0.012, y0 + 0.02, 0.05), (x1, y1 - 0.02, top - 0.03), face=(-1, 0, 0), along=1)
    j.box((x0 + 0.02, y0 + 0.01, 0.0), (x0 + 0.038, y1 - 0.01, 0.085), face=(-1, 0, 0), along=1, chips=14, chip_depth=0.003)
    # eleven drawers: a runner's gap between each; number eight is out
    n, z0, z1 = 11, 0.092, top - 0.034
    dh = (z1 - z0) / n
    br = lamp_brass()
    parts = []
    out = 8
    ya, yb = y0 + 0.027, y1 - 0.027
    for i in range(n):
        z = z0 + i * dh
        j.box((x0 + 0.004, ya - 0.003, z - 0.004), (x1 - 0.02, yb + 0.003, z + 0.001), face=(0, 0, 1), along=1, r=0.001)
        if i == out:
            continue
        g = j.g
        push = g.uniform(-0.0022, 0.0022) + (0.012 if i == 4 else 0.0)
        j.box((x0 - 0.002 - push, ya, z + 0.0028), (x0 + 0.016 - push, yb, z + dh - 0.0042), face=(-1, 0, 0), along=1, r=0.0032, du=0.03, arc=3, chips=7, chip_depth=0.0018, bow=0.0003)
        for yy in (ya + (yb - ya) * 0.24, ya + (yb - ya) * 0.76):
            label_pull(parts, x0 - 0.002 - push, yy, z + 0.0065, br, c)
    j.mb.build('type_case', [oak], c)
    K.join(parts, 'type_case_pulls', c)
    lb = K.plain('wk.case_label', (0.42, 0.34, 0.22), 0.85)
    mb = MB()
    g = np.random.default_rng(2)
    for i in range(n):
        z = z0 + i * dh
        dx = 0.30 if i == out else (0.012 if i == 4 else 0)
        for yy in (ya + (yb - ya) * 0.24, ya + (yb - ya) * 0.76):
            mb.add([(x0 - 0.0026 - dx, yy + 0.023, z + 0.028), (x0 - 0.0026 - dx, yy - 0.023, z + 0.028), (x0 - 0.0026 - dx, yy - 0.023, z + 0.041), (x0 - 0.0026 - dx, yy + 0.023, z + 0.041)], [(0, 1, 2, 3)], np.tile((-1., 0, 0), (4, 1)))
    # ---- the open drawer: a tray of wood letters
    z = z0 + out * dh
    dr = Joiner(5)
    xf = x0 - 0.002 - 0.30
    dr.box((xf, ya, z + 0.0028), (xf + 0.018, yb, z + dh - 0.0042), face=(-1, 0, 0), along=1, r=0.0032, du=0.03, arc=3, chips=9, chip_depth=0.0018)
    for y in (ya + 0.002, yb - 0.012):
        dr.box((xf + 0.016, y, z + 0.004), (xf + 0.425, y + 0.010, z + dh - 0.010), face=(0, 0, 1), along=0, r=0.0015)
    dr.box((xf + 0.415, ya + 0.004, z + 0.004), (xf + 0.425, yb - 0.004, z + dh - 0.012), face=(0, 0, 1), along=1, r=0.0015)
    dr.box((xf + 0.010, ya + 0.004, z + 0.004), (xf + 0.42, yb - 0.004, z + 0.009), face=(0, 0, 1), along=1, r=0.0008, mat=0)
    # reglets between the rows of letters
    rows = 5
    ph = (0.425 - 0.034) / rows
    for k in range(1, rows):
        x = xf + 0.018 + k * ph
        dr.box((x - 0.0025, ya + 0.013, z + 0.009), (x + 0.0025, yb - 0.013, z + 0.026), face=(0, 0, 1), along=1, r=0.0008)
    d = dr.mb.build('type_drawer', [oak], c)
    pp = []
    for yy in (ya + (yb - ya) * 0.24, ya + (yb - ya) * 0.76):
        label_pull(pp, xf, yy, z + 0.0065, br, c)
    pl = K.join(pp, 'type_drawer_pulls', c)
    lbo = mb.build('type_case_labels', [lb], c)
    wood_type(c, xf + 0.018, ph, rows, ya + 0.0135, yb - 0.0135, z + 0.0095)
    for o in (pl, bpy.data.objects['wood_type']):
        o.parent = d
    return z


def lamp_brass(name='wk.pull_brass'):
    M = K.Mat(name)
    P = M.obj()
    n = M.noise(P, 120.0, 6.0, rough=0.6)
    m = M.noise(P, 20.0, 4.0)
    t = M.sm(M.add(M.mul(n, 0.5), M.mul(m, 0.6)), 0.36, 0.68)
    return M.done(M.mixc(t, (0.50, 0.33, 0.13, 1), (0.060, 0.042, 0.026, 1)), M.add(0.30, M.mul(t, 0.35)), 0.95)


def wood_type(c, x0, ph, rows, ya, yb, z):
    """maple blocks 23.3 mm high (type high), each with its letter standing on it, seen as type is: the wrong way round. Three
    founts, sorted by nobody lately"""
    F = lambda f: bpy.data.fonts.load(os.path.join(K.FONTS, f), check_existing=True)
    fonts = [(F('AlfaSlabOne-Regular.ttf'), 0.052), (F('Anton-Regular.ttf'), 0.060), (F('OldStandard-Bold.ttf'), 0.050), (F('ArchivoBlack-Regular.ttf'), 0.044)]
    M = K.Mat('wk.type_maple')
    P = M.obj()
    n = M.noise(P, 90.0, 5.0, rough=0.6)
    r, g_, b, a = M.rgba('bvar')
    face = M.fac('face')
    col = M.mixc(M.sm(n, 0.3, 0.75), (0.40, 0.255, 0.125, 1), (0.235, 0.135, 0.062, 1))
    col = M.value(col, M.lin(b, 0, 1, 0.75, 1.2))
    k = M.mul(face, M.lin(M.add(M.mul(n, 0.7), M.mul(r, 0.5)), 0.35, 0.85, 1.0, 0.45, clamp=True))
    col = M.mixc(k, col, (0.020, 0.016, 0.014, 1))
    col = M.mixc(M.mul(M.mul(face, M.sm(g_, 0.80, 0.82)), 0.75), col, (0.055, 0.014, 0.012, 1))
    m1 = M.done(col, M.sub(0.62, M.mul(face, 0.26)), 0.0, {'Coat Weight': M.mul(face, 0.25), 'Coat Roughness': 0.2})
    g = np.random.default_rng(1886)
    abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ&?!'
    objs = []
    dg = bpy.context.evaluated_depsgraph_get
    mb = MB()
    for row in range(rows):
        f, size = fonts[(row * 3 + 1) % 4]
        y = yb
        xm = x0 + (row + .5) * ph
        while True:
            ch = abc[int(g.integers(len(abc)))]
            cu = bpy.data.curves.new('t', 'FONT')
            cu.body, cu.font, cu.size = ch, f, size / 0.72
            cu.extrude, cu.resolution_u = 0.00125, 5
            cu.bevel_depth, cu.bevel_resolution = 0.00022, 1
            o = bpy.data.objects.new('t', cu)
            bpy.context.scene.collection.objects.link(o)
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg()))
            bpy.data.objects.remove(o)
            bpy.data.curves.remove(cu)
            V = np.empty(len(me.vertices) * 3, np.float32)
            me.vertices.foreach_get('co', V)
            V = V.reshape(-1, 3).astype(float)
            w, h = np.ptp(V[:, 0]), np.ptp(V[:, 1])
            bw = w + 0.0030
            if y - bw < ya + 0.002:
                bpy.data.meshes.remove(me)
                break
            V[:, 0] -= V[:, 0].min() + w / 2
            V[:, 1] -= V[:, 1].min() + h / 2
            hx = ph - 0.007
            miss = g.random() < 0.05
            tilt, sh = g.normal(0, 0.012), g.uniform(-0.0015, 0.0015)
            yc = y - bw / 2
            lie = g.random() < 0.0
            zz = z + (0.0 if not lie else 0.004)
            if not miss:
                # the block
                d = board(hx, bw - 0.0005, 0.0215, r=0.0006, seed=int(g.integers(1 << 30)), arc=1, du=0.05, wander=0, bow=0, cup=0, step=0.03)
                Mx = Matrix.Translation((xm + sh, yc, zz + 0.0215)) @ Matrix.Rotation(tilt, 4, 'Z') @ Matrix.Translation((-hx / 2, 0, 0))
                d = place(d, Mx)
                bv = g.random(4)
                mb.add(d['V'], d['F'], d['N'], uv=np.stack([d['along'], d['across']], -1), face=0.35 * (d['N'][:, 2] > .5), bvar=bv)
                # its letter, mirrored: read from the room side (looking along +X, right is -Y)
                L3 = np.stack([V[:, 1], V[:, 0], V[:, 2] + 0.00125], -1)           # up the letter -> +X; its right -> +Y (mirror)
                c_, s_ = math.cos(tilt), math.sin(tilt)
                L3 = np.stack([L3[:, 0] * c_ - L3[:, 1] * s_ + xm + sh, L3[:, 0] * s_ + L3[:, 1] * c_ + yc, L3[:, 2] + zz + 0.0212], -1)
                me.calc_loop_triangles()
                T = np.empty(len(me.loop_triangles) * 3, np.int32)
                me.loop_triangles.foreach_get('vertices', T)
                T = T.reshape(-1, 3)[:, ::-1]
                fc = (V[:, 2] > 0.0009).astype(float)
                fn = np.cross(L3[T[:, 1]] - L3[T[:, 0]], L3[T[:, 2]] - L3[T[:, 0]])
                fl = fn / np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-12)
                # flat shaded: each triangle its own corners
                VV = L3[T].reshape(-1, 3)
                NN = np.repeat(fl, 3, 0)
                mb.add(VV, np.arange(len(VV)).reshape(-1, 3), NN, uv=VV[:, :2], face=fc[T].reshape(-1), bvar=bv)
            bpy.data.meshes.remove(me)
            y -= bw
    mb.build('wood_type', [m1], c)


# ------------------------------------------------------------------------------------------------------- on the top ---

def m_ink_iron(name, base, rough):
    M = K.Mat(name)
    n = M.noise(M.obj(), 60.0, 5.0)
    return M.done(M.value(M.rgb(base), M.lin(n, 0.2, 0.8, 0.8, 1.25)), M.lin(n, 0.2, 0.8, rough - 0.08, rough + 0.12), 0.8)


def slab_and_tools(c):
    """a slab of plate glass on its paper, rolled out black; two brayers; tins; a knife"""
    z = CTOP
    g = np.random.default_rng(6)
    M = K.Mat('wk.ink_slab')
    P = M.obj()
    X, Y, Z = M.sep(P)
    n = M.noise(P, 26.0, 5.0)
    st = M.noise(P, 14.0, 5.0, stretch=(0.5, 7.0, 1))
    cy, cx = 0.888, 2.372
    d = M.mx(M.m('ABSOLUTE', M.m('DIVIDE', X, 0.122)), M.m('ABSOLUTE', M.m('DIVIDE', Y, 0.142)))
    ink = M.mul(M.inv(M.sm(M.add(d, M.mul(M.sub(st, 0.5), 0.75)), 0.80, 0.90)), M.lin(st, 0.3, 0.7, 0.86, 1.0, clamp=True))
    col = M.mixc(ink, (0.24, 0.27, 0.25, 1), (0.0075, 0.0070, 0.0072, 1))
    M.bump(M.mul(ink, M.add(1.0, M.mul(M.noise(P, 700.0, 2.0), 0.8))), 0.00025, 0.6)
    ms = M.done(col, M.mixf(ink, 0.10, M.lin(n, 0.3, 0.7, 0.24, 0.40)), 0.0, {'Coat Weight': 0.35, 'Coat Roughness': 0.1})
    K.rbox('ink_slab', (0.285, 0.330, 0.012), 0.0022, ms, c, loc=(cx, cy, z + 0.0062), rot=(0, 0, 0.03))
    st_ = m_ink_iron('wk.brayer_steel', (0.30, 0.29, 0.27), 0.38)
    R = K.Mat('wk.brayer_rubber')
    nn = R.noise(R.obj(), 80.0, 4.0)
    rb = R.done(R.mixc(R.sm(nn, 0.35, 0.7), (0.0085, 0.008, 0.008, 1), (0.020, 0.018, 0.017, 1)), R.lin(nn, 0.3, 0.7, 0.20, 0.36), 0.0, {'Coat Weight': 0.3})
    W = K.Mat('wk.brayer_handle')
    w = W.noise(W.obj(), 220.0, 4.0, stretch=(0.06, 1, 1))
    wo = W.done(W.mixc(w, (0.17, 0.085, 0.036, 1), (0.055, 0.026, 0.013, 1)), 0.34, 0.0, {'Coat Weight': 0.35, 'Coat Roughness': 0.18})

    def brayer(name, L, R_, at, yaw, roll=0.0):
        """lying on its roller and the end of its handle"""
        pr = [(0.0, -L / 2), (R_ - 0.002, -L / 2), (R_, -L / 2 + 0.002), (R_, L / 2 - 0.002), (R_ - 0.002, L / 2), (0.0, L / 2)]
        a = K.lathe('a', pr, rb, c, seg=48, sharp=40)
        a.rotation_euler = (math.pi / 2, 0, 0)
        ax = K.tube('b', [(0, -L / 2 - 0.013, 0), (0, L / 2 + 0.013, 0)], 0.0036, st_, c, n=12)
        s = L / 2 + 0.008
        fr = K.tube('f', K.catmull([(0, -s, 0), (0.030, -s, 0.004), (0.052, -s * 0.94, 0.010), (0.066, -s * 0.62, 0.014), (0.071, -0.012, 0.016), (0.071, 0.012, 0.016), (0.066, s * 0.62, 0.014), (0.052, s * 0.94, 0.010), (0.030, s, 0.004), (0, s, 0)], 8), 0.0034, st_, c, n=10)
        fe = K.tube('e', [(0.068, 0, 0.0155), (0.098, 0, 0.019)], 0.0062, st_, c, n=16)
        h = K.lathe('h', [(0.0, 0.0), (0.0085, 0.0), (0.0095, 0.003), (0.0090, 0.012), (0.0125, 0.035), (0.0150, 0.062), (0.0140, 0.088), (0.0105, 0.106), (0.0060, 0.114), (0.0, 0.116)], wo, c, seg=32, sharp=60)
        h.rotation_euler = (0, math.pi / 2 - math.atan2(0.0035, 0.03), 0)
        h.location = (0.094, 0, 0.0188)
        o = K.join([a, ax, fr, fe, h], name, c)
        tip = math.atan2(R_ - 0.002 + 0.0, 0.205)
        o.rotation_euler = (0, 0, 0)
        o.matrix_world = Matrix.Translation(Vector(at) + Vector((0, 0, R_))) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(tip + 0.055, 4, 'Y')
        return o
    brayer('brayer_1', 0.105, 0.0185, (cx + 0.035, cy - 0.020, z + 0.0124), math.radians(163))
    brayer('brayer_2', 0.060, 0.0155, (2.300, 1.128, z), math.radians(97))
    # tins: pressed lids, thumbed labels gone, ink run down one side
    T = K.Mat('wk.ink_tin')
    P = T.obj()
    n = T.noise(P, 55.0, 6.0, rough=0.62)
    m = T.noise(P, 9.0, 3.0)
    r, gg, b, a = T.rgba('bvar')
    pc = T.mixc(T.sm(r, 0.45, 0.55), (0.025, 0.042, 0.070, 1), T.mixc(T.sm(r, 0.75, 0.80), (0.20, 0.155, 0.075, 1), (0.016, 0.016, 0.017, 1)))
    lost = T.sm(T.add(T.mul(n, 0.6), T.add(T.mul(m, 0.4), T.mul(T.fac('edge'), 0.22))), 0.60, 0.66)
    col = T.mixc(lost, pc, (0.20, 0.185, 0.165, 1))
    blk = T.mul(T.sm(T.noise(P, 16.0, 4.0, stretch=(1, 1, 0.25)), 0.58, 0.64), 0.9)
    col = T.mixc(blk, col, (0.009, 0.0085, 0.009, 1))
    tm = T.done(col, T.mixf(blk, T.lin(n, 0.2, 0.8, 0.28, 0.5), 0.22), T.mul(lost, T.inv(blk)))

    def tin(name, R_, H, at, open_=False):
        pr = [(0.0, 0.0), (R_ - 0.002, 0.0), (R_, 0.0012), (R_ + 0.0012, 0.0025), (R_, 0.0040), (R_, H - 0.017), (R_ + 0.0010, H - 0.0165), (R_ + 0.0022, H - 0.015), (R_ + 0.0022, H - 0.0015), (R_ + 0.0010, H), (R_ - 0.003, H), (R_ - 0.0045, H - 0.0018), (R_ - 0.012, H - 0.0022), (R_ - 0.0135, H - 0.0012), (0.0, H - 0.0012)]
        o = K.lathe(name, pr, tm, c, seg=48, sharp=35)
        V = np.array([v.co for v in o.data.vertices])
        for nm, val in (('edge', np.isin(np.round(V[:, 2], 5), [round(q, 5) for q in (0.0025, H - 0.015, H - 0.0015, H)]).astype(np.float32)),):
            o.data.attributes.new(nm, 'FLOAT', 'POINT').data.foreach_set('value', val)
        o.data.attributes.new('bvar', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.tile(np.array(g.random(4), np.float32), len(V)))
        o.location, o.rotation_euler = at, (0, 0, g.uniform(0, 6))
        return o
    for i, (R_, H, x, y, zz) in enumerate(((0.046, 0.058, 2.592, 0.770, z), (0.041, 0.048, 2.594, 0.876, z), (0.040, 0.044, 2.590, 0.768, z + 0.0585), (0.033, 0.036, 2.572, 0.962, z))):
        tin(f'ink_tin_{i + 1}', R_, H, (x, y, zz + 0.0002))
    kb = K.prism('kn1', [(0, -0.0095), (0.095, -0.0125), (0.118, -0.011), (0.128, 0.0), (0.118, 0.011), (0.095, 0.0125), (0, 0.0095)], 0.0009, st_, c, bevel=0.0002, loc=(0, 0, 0.0035))
    kh = K.lathe('kn2', [(0, 0), (0.0072, 0.001), (0.0085, 0.02), (0.0075, 0.05), (0.0090, 0.085), (0.0060, 0.098), (0, 0.10)], wo, c, seg=24)
    kh.rotation_euler, kh.location = (0, -math.pi / 2, 0), (0.004, 0, 0.0078)
    k = K.join([kb, kh], 'palette_knife', c)
    k.location, k.rotation_euler = (2.262, 1.246, z + 0.0004), (0, 0, math.radians(68))
    # a stack of cut paper under a lead
    mb = MB()
    pm = paper('wk.paper_stock')
    for i in range(46):
        w, h, t = 0.21, 0.297, 0.00028
        a_ = g.normal(0, 0.006)
        ox, oy = g.normal(0, 0.0007, 2)
        cx_, cy_ = 2.505, 1.250
        q = np.array([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)])
        q = q @ np.array([[math.cos(a_), math.sin(a_)], [-math.sin(a_), math.cos(a_)]]) + np.array([cx_ + ox, cy_ + oy])
        zt = z + (i + 1) * t
        V = np.concatenate([np.c_[q, np.full(4, zt)], np.c_[q, np.full(4, zt - t * .86)]])
        mb.add(V, [(0, 1, 2, 3)], np.tile((0, 0, 1.), (8, 1)), uv=np.r_[q, q])
        for e in range(4):
            f = (e + 1) % 4
            nn_ = np.array([q[f][1] - q[e][1], -(q[f][0] - q[e][0]), 0])
            nn_ /= np.linalg.norm(nn_)
            mb.add(V[[e, f, f + 4, e + 4]], [(0, 3, 2, 1)], np.tile(nn_, (4, 1)), uv=V[[e, f, f + 4, e + 4], :2])
    mb.build('paper_stack', [pm], c)


def paper(name, slot=None, tone=(0.70, 0.665, 0.585)):
    """a soft handmade sheet; slot: the name of an image node multiplied over it (white until it is given a picture)"""
    M = K.Mat(name)
    P = M.obj()
    v = M.mapping(P, (2.86, 2.86, 2.86))
    h = M.gray(M.set('Paper001_2k', 'disp', v, box=True))
    n = M.noise(P, 11.0, 5.0)
    col = M.value(M.rgb(tone), M.add(M.lin(h, 0.3, 0.7, 0.97, 1.02), M.mul(M.sub(n, 0.5), 0.06)))
    if slot:
        t = M.N.new('ShaderNodeTexImage')
        t.name = t.label = slot
        img = bpy.data.images.get('blank_white') or bpy.data.images.new('blank_white', 8, 8)
        img.generated_color = (1, 1, 1, 1)
        t.image = img
        t.extension = 'EXTEND'
        t.interpolation = 'Cubic'
        M.L.new(M.uv('UVMap'), t.inputs['Vector'])
        # only the face, not the back
        geo = M.N.new('ShaderNodeNewGeometry')
        col = M.mixc(geo.outputs['Backfacing'], M.mul3(col, t.outputs[0]), col)
    M.bump(h, 0.0002, 0.35)
    m = M.done(col, 0.92, 0.0, {'Specular IOR Level': 0.25})
    # thin: some of the lamp comes through it
    tr = M.N.new('ShaderNodeBsdfTranslucent')
    M.put(tr.inputs['Color'], col)
    mx = M.N.new('ShaderNodeMixShader')
    mx.inputs[0].default_value = 0.22
    M.L.new(M.bsdf.outputs[0], mx.inputs[1])
    M.L.new(tr.outputs[0], mx.inputs[2])
    M.L.new(mx.outputs[0], M.out.inputs[0])
    return m


def rack(c):
    """a wall frame with two waxed cords and wooden pegs, eight blank sheets hung to dry"""
    oak = m_oak('wk.rack_wood', tone=1.25)
    j = Joiner(77)
    x = 2.7
    ya, yb, za, zb = 0.70, 1.93, 1.150, 2.085
    for y in (ya, yb):
        j.box((x - 0.045, y - 0.020, za), (x - 0.002, y + 0.020, zb), face=(-1, 0, 0), along=2, r=0.004, chips=12, chip_depth=0.002)
    for z in (zb - 0.02, za + 0.02):
        j.box((x - 0.030, ya - 0.05, z - 0.020), (x - 0.002, yb + 0.05, z + 0.020), face=(-1, 0, 0), along=1, r=0.004, chips=12, chip_depth=0.002)
    j.mb.build('drying_rack', [oak], c)
    # cords
    C = K.Mat('wk.cord')
    u, v, _ = C.sep(C.uv('UVMap'))
    tw = C.m('SINE', C.add(C.mul(u, 2600.0), C.mul(v, 1800.0)))
    C.bump(tw, 0.0004)
    cm = C.done(C.mixc(C.sm(tw, -.5, .5), (0.20, 0.145, 0.085, 1), (0.36, 0.28, 0.18, 1)), 0.9)
    peg = m_oak('wk.peg_wood', tone=2.0)
    g = np.random.default_rng(12)
    xs = x - 0.052
    cords = []
    sheets = 0
    pegs = []
    for zi, zc in enumerate((2.005, 1.560)):
        sag = 0.022
        t = np.linspace(0, 1, 40)
        P = np.stack([np.full(40, xs), ya + (yb - ya) * t, zc - sag * 4 * t * (1 - t)], -1)
        cords.append(K.tube('cd', P, 0.0016, cm, c, n=8))
        zat = lambda y: zc - sag * 4 * ((y - ya) / (yb - ya)) * (1 - (y - ya) / (yb - ya))
        y = yb - 0.045
        k = 4
        w, h = 0.255, 0.360
        gap = (yb - ya - 0.09 - k * w) / (k - 1)
        for i in range(k):
            sheets += 1
            yc = y - w / 2
            zt = zat(yc) - 0.002
            sheet(f'sheet_{sheets}', w, h, (xs, yc, zt), g, c)
            for s in (-1, 1):
                yp = yc + s * (w / 2 - 0.028)
                pegs.append(peg_(peg, (xs, yp, zat(yp)), g, c))
            y -= w + gap
    K.join(cords, 'drying_cords', c)
    K.join(pegs, 'drying_pegs', c)


def peg_(m, at, g, c):
    """a split wooden peg, its head round, its legs over the cord"""
    ol = [(-0.0062, -0.034), (-0.0024, -0.034), (-0.0013, -0.004), (0.0, 0.002), (0.0013, -0.004), (0.0024, -0.034), (0.0062, -0.034), (0.0066, 0.004), (0.0052, 0.014), (0.0056, 0.020), (0.0036, 0.0265), (0, 0.028), (-0.0036, 0.0265), (-0.0056, 0.020), (-0.0052, 0.014), (-0.0066, 0.004)]
    o = K.prism('pg', ol, 0.0095, m, c, bevel=0.0012, seg=2)
    o.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(g.normal(0, 0.05), 4, 'X') @ frame((0, 0.00475, 0), (-1, 0, 0), (0, -1, 0)) if False else Matrix.Translation(Vector(at) + Vector((0, 0.00475, 0.006))) @ Matrix.Rotation(g.normal(0, 0.05), 4, 'X') @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    return o


def sheet(name, w, h, at, g, c):
    """one hung sheet: bowed between its pegs, its foot curling to the room"""
    nx, nz = 25, 33
    u, v = np.meshgrid(np.linspace(-.5, .5, nx), np.linspace(0, 1, nz))
    a, b, p, q = g.uniform(0.003, 0.009), g.uniform(-0.012, 0.020), g.uniform(-1, 1), g.uniform(0, 6.28)
    X = -a * np.sin((u + .5) * math.pi) * (1 - .4 * v) * np.sign(p) - b * v ** 2.6 - 0.004 * np.sin(v * 5 + q + u * 3) * v - 0.006 * p * u * 2 * v
    Z = -v * h - 0.004 * np.sin((u + .5) * math.pi) * (1 - v)
    V = np.stack([X, -u * w, Z], -1).reshape(-1, 3)              # (seen from the room, looking +X: the sheet's left is +Y)
    i = np.arange(nx * nz).reshape(nz, nx)
    F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    mb = MB()
    mb.add(V, F, uv=np.stack([u + .5, 1 - v], -1).reshape(-1, 2))
    o = mb.build(name, [paper('SHEET_' + name.split('_')[1], 'SHEET_PRINT')], c, custom_normals=False)
    o.location = at
    nr = o.data.polygons[0].normal
    if nr.x > 0:
        o.data.flip_normals()
    return o


def main():
    K.fresh()
    c = K.coll('printer')
    case(c)
    slab_and_tools(c)
    rack(c)
    K.save_part('printer')


main()
