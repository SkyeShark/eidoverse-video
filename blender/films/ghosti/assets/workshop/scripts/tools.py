"""tools.py: the tools hung in order, and what stands about the room. -> parts/tools.blend
Scans (Poly Haven, CC0): the panel saws, hammer, hand drill, plane, lantern, oil cans, broom, hatchet, crate, stool, steps,
basket, bucket. Modelled here: rails and pegs, the chisel rack, spokeshaves, brace, tenon saw, squares, gauge, dividers,
clamps, handscrews, wooden planes, boards of ash and walnut, the apron on its hook."""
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

YN, YS = 2.1, -2.1
GRP = {}


# ----------------------------------------------------------------------------------------------------- materials ---

def steel(name='wk.tool_steel', base=(0.26, 0.25, 0.235), rust=0.30, r0=0.30):
    """tool steel: ground bright once, grey now, brown spots, a soft shine along what is used"""
    M = K.Mat(name)
    P = M.obj()
    n = M.noise(P, 70.0, 6.0, rough=0.62)
    m = M.noise(P, 14.0, 4.0)
    sc = M.noise(P, 300.0, 3.0, stretch=(1, 1, 0.05))
    k = M.mul(M.sm(M.add(M.mul(n, 0.6), M.mul(m, 0.5)), 0.56, 0.76), rust * 2.0, clamp=True)
    ru = M.set('rust_coarse_01_2k', 'diff', M.mapping(P, (4, 4, 4)), box=True)
    col = M.mixc(k, M.value(M.rgb(base), M.lin(m, 0.2, 0.8, 0.65, 1.15)), M.mul3(ru.outputs[0], (0.5, 0.40, 0.33)))
    M.bump(n, 0.0002, 0.5)
    return M.done(col, M.add(M.mixf(k, r0, 0.8), M.mul(M.sub(sc, 0.5), 0.22)), M.mixf(k, 1.0, 0.15))


def handle(name, c0, c1, gloss=0.35, axis='x'):
    """shaped wood gone dark and shiny in the hand: a photographed beech laid along the piece (axis: the way its grain runs in the
    object's own space), pores packed dark, dents, bare pale arrises never quite clean"""
    M = K.Mat(name)
    P = M.obj()
    X, Y, Z = M.sep(P)
    v = P if axis == 'x' else M.comb(Z, X, Y)
    t = M.set('Wood094_4k', 'diff', M.mapping(v, (2.6, 2.6, 2.6), loc=(0.37, 0.11, 0.73)), box=True)
    lum = M.m('POWER', M.m('DIVIDE', M.lum(t.outputs[0]), 0.40), 1.8)
    st = (22.0, 620.0, 620.0)
    pore = M.sm(M.noise(v, 1.0, 3.0, stretch=st), 0.55, 0.75)
    ring = M.noise(v, 1.0, 4.0, stretch=(4.0, 90.0, 90.0))
    m = M.noise(P, 26.0, 5.0, rough=0.6)
    d = M.noise(P, 95.0, 4.0)
    col = M.value(M.mixc(M.sm(ring, 0.30, 0.70), (*c0, 1), (*c1, 1)), M.mul(lum, 1.0))
    col = M.mixc(M.mul(pore, 0.5), col, M.mul3(col, (0.40, 0.32, 0.27)))
    grime = M.mul(M.sm(m, 0.40, 0.74), 0.62)
    col = M.mixc(grime, col, M.mul3(col, (0.36, 0.30, 0.26)))
    dent = M.sm(M.noise(P, 60.0, 2.0), 0.66, 0.74)
    col = M.mixc(M.mul(dent, 0.55), col, M.mul3(col, (0.45, 0.38, 0.33)))
    M.bump(M.add(M.mul(M.inv(dent), 1.0), M.add(M.mul(M.inv(pore), 0.18), M.mul(d, 0.10))), 0.0005, 0.7)
    return M.done(col, M.add(M.add(gloss, M.mul(M.sub(m, 0.5), 0.28)), M.mul(pore, 0.12)), 0.0, {'Coat Weight': 0.18, 'Coat Roughness': 0.26})


def mats():
    return dict(st=steel(), dk=steel('wk.tool_iron_dark', (0.055, 0.052, 0.050), 0.30, 0.45), br=K.Mat and brass(), box=handle('wk.tool_boxwood', (0.40, 0.250, 0.110), (0.27, 0.150, 0.062), axis='z'),
                be=handle('wk.tool_beech', (0.285, 0.165, 0.085), (0.175, 0.095, 0.047)), rw=handle('wk.tool_rosewood', (0.090, 0.038, 0.021), (0.034, 0.015, 0.010), 0.28))


def brass():
    M = K.Mat('wk.tool_brass')
    P = M.obj()
    n = M.noise(P, 90.0, 6.0, rough=0.6)
    t = M.sm(M.add(M.mul(n, 0.5), M.mul(M.noise(P, 18.0, 4.0), 0.6)), 0.40, 0.74)
    return M.done(M.mixc(t, (0.55, 0.37, 0.145, 1), (0.10, 0.068, 0.036, 1)), M.add(0.28, M.mul(t, 0.32)), 0.95)


# -------------------------------------------------------------------------------------------------- the made tools ---

def chisel(m, c, w, hl=0.128, bl=0.150, wood='box'):
    """standing point down: z 0 at the shoulder, the blade below, the handle above"""
    t = 0.0036
    V = []
    prof = [(0.0, 0.0050, 0.0050), (-0.010, 0.0042, 0.0040), (-0.026, w / 2 * 0.80, t * 0.75), (-0.040, w / 2, t * 0.62), (-bl + 0.013, w / 2, t * 0.52), (-bl, w / 2, 0.0002)]
    for z, a, b in prof:
        bv = min(0.0011, a * 0.3) if z < -0.03 else 0.0
        V.append([(-a, 0, z), (a, 0, z), (a, b * 1.2, z), (a - bv * 1.6, b * 2, z), (-a + bv * 1.6, b * 2, z), (-a, b * 1.2, z)])
    V = np.array(V).reshape(-1, 3)
    n = len(prof)
    i = np.arange(n * 6).reshape(n, 6)
    F = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)
    mb = MB()
    mb.add(V, F)
    b = mb.build('blade', [m['st']], c, custom_normals=False)
    K.fix_normals(b)
    b.data.set_sharp_from_angle(angle=math.radians(20))
    b.location = (0, -0.0036, 0)
    s = hl / 0.128
    h = K.lathe('hd', [(0.0, -0.001), (0.0072, -0.001), (0.0086, 0.001), (0.0088, 0.012), (0.0098, 0.013), (0.0112, 0.020), (0.0125, 0.036), (0.0132, 0.055 * s), (0.0118, 0.078 * s), (0.0116, 0.090 * s), (0.0138, 0.106 * s), (0.0140, 0.118 * s), (0.0118, 0.126 * s), (0.0060, 0.129 * s), (0.0, 0.1295 * s)], m[wood], c, seg=28, sharp=50)
    f = K.lathe('fe', [(0.0083, -0.0015), (0.0092, -0.0010), (0.0094, 0.0), (0.0094, 0.0115), (0.0088, 0.0125)], m['br'], c, seg=28)
    return K.join([b, h, f], 'chisel', c)


def spokeshave(m, c):
    """lying along X, its sole down: a beech stock drawn out to two grips, an iron let into the middle"""
    n = 61
    x = np.linspace(-0.138, 0.138, n)
    a = np.abs(x) / 0.138
    hh = 0.0105 + 0.004 * np.exp(-(a / 0.30) ** 4) - 0.0022 * np.exp(-((a - 0.45) / 0.12) ** 2) + 0.0016 * np.exp(-((a - 0.80) / 0.15) ** 2)
    ww = 0.0120 + 0.005 * np.exp(-(a / 0.30) ** 4) - 0.0025 * np.exp(-((a - 0.45) / 0.12) ** 2) + 0.0015 * np.exp(-((a - 0.80) / 0.15) ** 2)
    end = np.sqrt(np.clip((1 - a) / 0.06, 0, 1))
    zc = 0.010 * a ** 2.2
    q = np.linspace(0, 2 * math.pi, 20, endpoint=False)
    sup = lambda v, p: np.sign(v) * np.abs(v) ** p
    V = np.stack([np.repeat(x[:, None], 20, 1), (ww * end)[:, None] * sup(np.cos(q), .7)[None], zc[:, None] + (hh * end)[:, None] * sup(np.sin(q), .7)[None]], -1).reshape(-1, 3)
    i = np.arange(n * 20).reshape(n, 20)
    F = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)
    mb = MB()
    mb.add(V, F)
    s = mb.build('ss', [m['be']], c, custom_normals=False)
    K.fix_normals(s)
    ir = K.rbox('si', (0.066, 0.017, 0.0022), 0.0006, m['st'], c, loc=(0, -0.003, -0.0150))
    pl = K.rbox('sp', (0.070, 0.006, 0.0025), 0.0006, m['br'], c, loc=(0, 0.0105, -0.0146))
    t = [K.tube('st', [(sx * 0.029, -0.003, -0.012), (sx * 0.029, -0.003, 0.0205)], 0.0026, m['st'], c, n=10) for sx in (-1, 1)]
    return K.join([s, ir, pl] + t, 'spokeshave', c)


def brace(m, c):
    """hung by its pad: the pad at z 0, the chuck down"""
    p = K.catmull([(0, 0, -0.030), (0, 0, -0.070), (0.010, 0, -0.092), (0.070, 0, -0.112), (0.090, 0, -0.128), (0.092, 0, -0.150), (0.092, 0, -0.215), (0.090, 0, -0.236), (0.070, 0, -0.252), (0.010, 0, -0.272), (0, 0, -0.292), (0, 0, -0.320)], 8)
    parts = [K.tube('bf', p, 0.0062, m['st'], c, n=14),
             K.lathe('bp', [(0.0, 0.0), (0.020, -0.001), (0.033, -0.006), (0.037, -0.013), (0.034, -0.021), (0.022, -0.028), (0.012, -0.034), (0.0105, -0.042), (0.0, -0.042)], m['rw'], c, seg=40, sharp=50),
             K.lathe('bh', [(0.0, -0.150), (0.0095, -0.150), (0.0125, -0.154), (0.0152, -0.170), (0.0160, -0.1825), (0.0152, -0.195), (0.0125, -0.211), (0.0095, -0.215), (0.0, -0.215)], m['rw'], c, seg=30, sharp=50, loc=(0.092, 0, 0)),
             K.lathe('bc', [(0.0, -0.312), (0.0100, -0.312), (0.0112, -0.316), (0.0112, -0.330), (0.0130, -0.333), (0.0138, -0.345), (0.0130, -0.362), (0.0095, -0.374), (0.0060, -0.380), (0.0, -0.380)], m['dk'], c, seg=30, sharp=40)]
    return K.join(parts, 'brace', c)


def saw_handle(m, c, s=1.0, wood='be'):
    """the closed handle of a tenon saw, flat in XZ, 22 mm thick, its cheek toward -X"""
    out = K.catmull([(-0.030, 0.050), (0.000, 0.062), (0.030, 0.052), (0.052, 0.060), (0.074, 0.052), (0.066, 0.030), (0.060, 0.000), (0.068, -0.030), (0.086, -0.052), (0.072, -0.066), (0.040, -0.058), (0.010, -0.052), (-0.022, -0.040), (-0.044, -0.020), (-0.050, 0.010)], 6, closed=True)
    ins = K.catmull([(0.002, 0.030), (0.022, 0.026), (0.036, 0.010), (0.038, -0.014), (0.026, -0.030), (0.004, -0.030), (-0.010, -0.016), (-0.010, 0.012)], 6, closed=True)
    o = K.prism('sh', [(x * s, z * s) for x, z in out], 0.022, m[wood], c, bevel=0.0058, seg=4, holes=[[(x * s, z * s) for x, z in ins][::-1]], angle=40)
    o.matrix_world = Matrix(((1, 0, 0, 0), (0, 0, -1, 0.011), (0, 1, 0, 0), (0, 0, 0, 1)))
    return o


def tenon_saw(m, c):
    """lying along X, teeth down, its brass back up"""
    n = 90
    T = [(0.0, 0.0)] + [q for i in range(n) for q in ((-0.300 * (i + .5) / n, -0.0022), (-0.300 * (i + 1) / n, 0.0))]
    ol = [(0, 0.084), (0, 0.0)] + T[1:] + [(-0.300, 0.078)]
    p = K.prism('tp', ol, 0.0009, m['st'], c)
    p.matrix_world = Matrix(((1, 0, 0, 0), (0, 0, -1, 0.00045), (0, 1, 0, 0), (0, 0, 0, 1)))
    b = K.rbox('tb', (0.305, 0.0062, 0.017), 0.0018, m['br'], c, loc=(-0.150, 0, 0.0795), rot=(0, 0.02, 0))
    h = saw_handle(m, c, 1.0)
    h.matrix_world = Matrix.Translation((0.040, 0, 0.040)) @ h.matrix_basis
    sc = [K.lathe('ts', [(0, 0.0126), (0.0045, 0.0126), (0.0058, 0.0118), (0.006, 0.011)], m['br'], c, seg=20) for _ in range(2)]
    for q, (x, z) in zip(sc, ((0.006, 0.066), (0.002, 0.024))):
        q.matrix_world = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    return K.join([p, b, h] + sc, 'tenon_saw', c)


def square(m, c, L=0.22, S=0.145):
    """a try square hung by its corner: the blade down (-Z), the stock along +X"""
    b = K.prism('qb', [(0, 0), (0.044, 0), (0.044, -L), (0, -L)], 0.0018, m['st'], c, bevel=0.0002)
    b.matrix_world = Matrix(((1, 0, 0, 0), (0, 0, -1, 0.0009), (0, 1, 0, 0), (0, 0, 0, 1)))
    s = K.rbox('qs', (S, 0.017, 0.046), 0.0016, m['rw'], c, loc=(S / 2, 0, 0.018))
    f = K.rbox('qf', (S, 0.0174, 0.0035), 0.0006, m['br'], c, loc=(S / 2, 0, -0.0050))
    r = []
    for x, z in ((0.012, 0.028), (0.031, 0.010), (0.031, 0.030)):
        q = K.lathe('qr', [(0, 0.0095), (0.0036, 0.0095), (0.0044, 0.0088), (0.0044, 0.0082)], m['br'], c, seg=16)
        q.matrix_world = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        r.append(q)
    return K.join([b, s, f] + r, 'try_square', c)


def bar_clamp(m, c, L=0.72):
    """a sash clamp hung by its head: the bar down, two cast shoes, a screw with a sliding pin"""
    p = [K.rbox('c1', (0.030, 0.0085, L), 0.0012, m['dk'], c, loc=(0, 0, -L / 2))]
    shoe = [(-0.024, 0.0), (0.020, 0.0), (0.030, -0.010), (0.066, -0.014), (0.076, -0.006), (0.078, 0.020), (0.066, 0.028), (0.030, 0.024), (0.018, 0.040), (-0.018, 0.040), (-0.026, 0.030)]
    for z, fl in ((-0.075, 1), (-L * 0.63, -1)):
        q = K.prism('c2', shoe, 0.026, m['dk'], c, bevel=0.004, seg=3)
        q.matrix_world = Matrix.Translation((0, 0, z)) @ Matrix.Diagonal((1, 1, fl, 1)) @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0.013), (0, 1, 0, 0), (0, 0, 0, 1)))
        p.append(q)
    V, F = [], []
    n, tp = 220, 40
    pit = 0.0042
    rp = [(0.0, 0.0062), (0.35, 0.0078), (0.65, 0.0078), (1.0, 0.0062)]
    for i in range(n + 1):
        a = i * 2 * math.pi / 16
        for t, r in rp:
            V.append((0.052 + r * math.cos(a), r * math.sin(a), 0.010 - (i / 16 + t) * pit - 0.02))
    for i in range(n):
        for j in range(3):
            a = i * 4 + j
            F.append((a, a + 1, a + 5, a + 4))
    me = bpy.data.meshes.new('c3')
    me.from_pydata(V, [], F)
    me.shade_smooth()
    me.materials.append(m['st'])
    s = bpy.data.objects.new('c3', me)
    K.link(s, c)
    K.fix_normals(s)
    p += [s, K.lathe('c4', [(0, 0.030), (0.008, 0.030), (0.0105, 0.026), (0.0105, 0.004), (0.0078, 0.0)], m['dk'], c, seg=20, loc=(0.052, 0, 0.0)), K.tube('c5', [(0.052, -0.052, 0.017), (0.052, 0.040, 0.017)], 0.0034, m['st'], c, n=10),
          K.lathe('c6', [(0, 0), (0.0125, 0.001), (0.0145, 0.005), (0.0125, 0.009), (0.007, 0.011)], m['dk'], c, seg=24, loc=(0.052, 0, -0.088))]
    return K.join(p, 'bar_clamp', c)


def handscrew(m, c, L=0.25):
    """a wooden handscrew hung by its open jaws: two maple jaws, two opposed screws with turned handles"""
    ja = [(-L / 2, 0.0), (L / 2 - 0.004, 0.0), (L / 2, 0.004), (L / 2, 0.030), (L / 2 - 0.004, 0.036), (-L / 2 + 0.06, 0.036), (-L / 2, 0.008)]
    p = []
    for s in (-1, 1):
        q = K.prism('hj', [(x, s * (z + 0.018)) for x, z in ja][::s], 0.036, m['be'], c, bevel=0.0028)
        q.matrix_world = Matrix(((0, 0, 1, -0.018), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1)))
        p.append(q)
    for z, s in ((0.030, 1), (0.098, -1)):
        r = K.tube('hs', [(0, -0.085 * s, z), (0, 0.075 * s, z)], 0.0062, m['st'], c, n=14)
        h = K.lathe('hh', [(0, 0.0), (0.0095, 0.0), (0.0105, 0.004), (0.0125, 0.02), (0.0142, 0.05), (0.0130, 0.082), (0.0095, 0.096), (0, 0.099)], m['be'], c, seg=24, sharp=55)
        h.rotation_euler, h.location = (-s * math.pi / 2, 0, 0), (0, s * 0.070, z)
        p += [r, h]
    return K.join(p, 'handscrew', c)


def wooden_plane(m, c, L=0.245):
    """a horned smoothing plane, as in refs/joiner_ov5: a beech block, a skewed throat, its iron and wedge, a horn"""
    b = K.prism('wb', K.catmull([(-L / 2, 0.0), (-L / 2, 0.050), (-L / 2 + 0.012, 0.060), (0, 0.060), (L / 2 - 0.03, 0.060), (L / 2 - 0.004, 0.050), (L / 2, 0.030), (L / 2, 0.0)], 1), 0.062, m['be'], c, bevel=0.0042, seg=4)
    b.matrix_world = Matrix(((1, 0, 0, 0), (0, 0, -1, 0.031), (0, 1, 0, 0), (0, 0, 0, 1)))
    K.apply(b, transform=True)
    cut = K.prism('wc', [(-0.028, 0.004), (0.018, 0.004), (0.050, 0.075), (-0.012 - 0.066, 0.075)], 0.046, m['be'], c)
    cut.matrix_world = Matrix(((1, 0, 0, 0), (0, 0, -1, 0.023), (0, 1, 0, 0), (0, 0, 0, 1)))
    K.apply(cut, transform=True)
    K.boolean(b, cut)
    b.data.shade_smooth()
    b.data.set_sharp_from_angle(angle=math.radians(35))
    an = math.radians(-45)
    ir = K.rbox('wi', (0.0035, 0.044, 0.150), 0.0012, m['st'], c, loc=(-0.046, 0, 0.066), rot=(0, an, 0))
    wd = K.prism('ww', [(0, 0), (0.014, 0), (0.024, 0.095), (0.020, 0.112), (0.006, 0.118), (0, 0.112)], 0.043, m['be'], c, bevel=0.003)
    wd.matrix_world = Matrix.Translation((-0.012, 0, 0.026)) @ Matrix.Rotation(an, 4, 'Y') @ Matrix(((1, 0, 0, 0), (0, 0, -1, 0.0215), (0, 1, 0, 0), (0, 0, 0, 1)))
    hp = K.catmull([(L / 2 - 0.040, 0, 0.055), (L / 2 - 0.038, 0, 0.075), (L / 2 - 0.030, 0, 0.098), (L / 2 - 0.030, 0, 0.122), (L / 2 - 0.040, 0, 0.142), (L / 2 - 0.046, 0, 0.150)], 8)
    h = K.tube('wh', hp, 0.0145, m['be'], c, n=20, scale=lambda t: 1.28 - 0.62 * math.sin(math.pi * min(1, t * 1.25)) ** 1.2 * .5 + (0.12 if t > .6 else 0) - (0.6 * max(0, t - .88) / .12))
    return K.join([b, ir, wd, h], 'wooden_plane', c)


def dividers(m, c):
    p = []
    for s in (-1, 1):
        p.append(K.tube('d', K.catmull([(0, 0, 0.0), (s * 0.008, 0, -0.03), (s * 0.028, 0, -0.10), (s * 0.044, 0, -0.17)], 6), 0.0038, m['st'], c, n=10, scale=lambda t: 1.25 - 0.95 * t))
    p.append(K.lathe('dk', [(0, 0.004), (0.0085, 0.004), (0.0095, 0.002), (0.0095, -0.002), (0.0085, -0.004), (0, -0.004)], m['st'], c, seg=24))
    p[-1].rotation_euler = (math.pi / 2, 0, 0)
    a = np.linspace(math.radians(-115), math.radians(-65), 12)
    p.append(K.tube('da', np.stack([0.11 * np.cos(a), 0 * a, 0.11 * np.sin(a)], -1), 0.0022, m['st'], c, n=8))
    return K.join(p, 'dividers', c)


def gauge(m, c):
    s = K.rbox('g1', (0.215, 0.020, 0.020), 0.0022, m['be'], c)
    h = K.prism('g2', [(-0.029, -0.024), (0.029, -0.024), (0.029, 0.012), (0.018, 0.026), (-0.018, 0.026), (-0.029, 0.012)], 0.026, m['be'], c, bevel=0.0024)
    h.matrix_world = frame((0.030, 0, 0), (0, 1, 0), (1, 0, 0))
    t = K.lathe('g3', [(0, 0.022), (0.007, 0.021), (0.0095, 0.012), (0.0055, 0.004), (0.0055, 0)], m['box'], c, seg=20, loc=(0.043, 0, 0.026))
    return K.join([s, h, t], 'marking_gauge', c)


# --------------------------------------------------------------------------------------------------------- scans ---

def scan(mid, name, c, loc=(0, 0, 0), rot=(0, 0, 0), s=1.0, res='2k', seat=None):
    """a Poly Haven model, its meshes under one name; rot applied about its own origin; seat: its lowest point set at that z"""
    d = os.path.join(K.MODELS, f'{mid}_{res}')
    f = [q for q in os.listdir(d) if q.endswith('.gltf')][0]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(d, f))
    new = [o for o in bpy.data.objects if o not in before]
    ms = [o for o in new if o.type == 'MESH']
    bpy.context.view_layer.update()
    for o in ms:
        w = o.matrix_world.copy()
        o.parent = None
        o.data.transform(w)
        o.matrix_world = Matrix.Identity(4)
    for o in new:
        if o.type != 'MESH':
            bpy.data.objects.remove(o)
    if len(ms) > 1:
        with bpy.context.temp_override(active_object=ms[0], object=ms[0], selected_objects=ms, selected_editable_objects=ms):
            bpy.ops.object.join()
    o = ms[0]
    o.name = o.data.name = name
    K.link(o, c)
    o.rotation_euler, o.scale, o.location = rot, (s,) * 3, loc
    bpy.context.view_layer.update()
    if seat is not None:
        lo = min((o.matrix_world @ Vector(b)).z for b in o.bound_box)
        o.location.z += seat - lo
    return o


def put(o, loc, rz=0.0, rx=0.0, ry=0.0, s=1.0):
    o.matrix_world = Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((s, s, s, 1))
    return o


def rail(name, x0, x1, z, pegs, c, y=YN, sg=-1, w=0.075, z_drop=0.0):
    """a peg rail on a wall: a board and its turned pegs"""
    g = np.random.default_rng(int(abs(x0 * 1000)))
    wm = MT.old_timber('wk.peg_rail', 'old2', tint=(1.0, .80, .58), gain=0.75, dust=0.35, worn=0.6, sat=1.2)
    mb = MB()
    if sg < 0:
        M = frame((x0, y - 0.020, z), (1, 0, 0), (0, -1, 0))
    else:
        M = frame((x1, y + 0.020, z), (-1, 0, 0), (0, 1, 0))
    d = board(x1 - x0, w, 0.020, r=0.005, seed=int(g.integers(9999)), arc=3, du=0.03, chips=int(14 * (x1 - x0)), chip_depth=0.002)
    add_board(mb, d, M, uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    for x in pegs:
        V, F, _ = K.lathe_np([(0.0095, 0.0), (0.0070, 0.010), (0.0062, 0.040), (0.0070, 0.058), (0.0088, 0.066), (0.0080, 0.072), (0.0003, 0.0745)], 14)
        T = Matrix.Translation((x, y + sg * 0.020, z)) @ Matrix.Rotation(sg * math.radians(90 - 8) * 1.0, 4, 'X').inverted() if False else Matrix.Translation((x, y + sg * 0.020, z)) @ Matrix.Rotation((math.pi / 2 - math.radians(8)) * (1 if sg < 0 else -1), 4, 'X')
        A = np.array(T)
        mb.add(V @ A[:3, :3].T + A[:3, 3], F, mat=0, edge=0.4, endg=0.0, bvar=(.5, .5, .7, .5))
    return mb.build(name, [wm], c, custom_normals=False, sharp=40)


def shelf(name, x0, x1, z, dep, c, y=YN, sg=-1):
    g = np.random.default_rng(int(abs(x0 * 777)))
    wm = MT.old_timber('wk.peg_rail', 'old2', tint=(1.0, .80, .58), gain=0.75, dust=0.35, worn=0.6, sat=1.2)
    mb = MB()
    d = board(x1 - x0, dep, 0.022, r=0.004, seed=5, arc=3, du=0.03, chips=int(16 * (x1 - x0)), chip_depth=0.0022)
    add_board(mb, d, frame((x0, y + sg * dep / 2, z), (1, 0, 0), (0, 0, 1)), uv=plank_uv(d, 'old2', g), bvar=g.random(4))
    o = mb.build(name, [wm], c)
    for i, x in enumerate((x0 + 0.10, x1 - 0.10)):
        b = K.prism(name + f'_br{i}', [(0, 0), (dep * 0.86, 0), (dep * 0.86, -0.02), (dep * 0.60, -0.035), (dep * 0.30, -0.080), (0.022, -0.155), (0, -0.165)], 0.022, wm, c, bevel=0.003)
        for nm, v in (('edge', 0.3), ('endg', 0.0)):
            b.data.attributes.new(nm, 'FLOAT', 'POINT').data.foreach_set('value', np.full(len(b.data.vertices), v, np.float32))
        b.data.attributes.new('bvar', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.full(len(b.data.vertices) * 4, .5, np.float32))
        b.matrix_world = frame((x - 0.011, y, z - 0.022), (0, sg, 0), (1 if sg < 0 else -1, 0, 0)) if sg < 0 else Matrix.Translation((x - 0.011, y, z - 0.022)) @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    return o


# ------------------------------------------------------------------------------------------------------ the walls ---

def north_left(m, c):
    """between the shelves and the window: saws, squares and drills on the top rail; the chisels in their rack; planes on the shelf"""
    xs = [-2.27, -2.09, -1.88, -1.70, -1.50, -1.34]
    rail('rail_nw', -2.36, -1.27, 2.02, xs, c)
    # the panel saws, hung by their grips, teeth to the left
    for i, (x, s) in enumerate(((-2.27, 1.0), (-2.09, 0.90))):
        o = scan('handsaw_wood', f'handsaw_{i + 1}', c)
        o.matrix_world = Matrix.Translation((x + 0.018, YN - 0.092 + 0.012 * i, 1.905)) @ Matrix.Rotation(math.radians(2 - 3 * i), 4, 'Y') @ Matrix.Diagonal((s, s, s, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Rotation(0, 4, 'Z')
        GRP[o.name] = o
    t = tenon_saw(m, c)
    t.matrix_world = Matrix.Translation((-1.905, YN - 0.048, 1.955)) @ Matrix.Rotation(math.radians(-88), 4, 'Y')
    put(square(m, c), (-1.722, YN - 0.046, 1.985), ry=math.radians(2))
    d = scan('vintage_hand_drill', 'hand_drill', c)
    put(d, (1.262, YN - 0.095, 1.975 - 0.22), rz=math.radians(-14), rx=math.pi)
    put(dividers(m, c), (-1.50, YN - 0.062, 2.005), ry=math.radians(1))
    put(brace(m, c), (-1.34, YN - 0.066, 2.052), rz=math.radians(-150))
    # the chisel rack: a slotted board on brackets, seven chisels by size
    shelf('chisel_rack', -1.90, -1.33, 1.560, 0.068, c)
    g = np.random.default_rng(3)
    for i, w in enumerate((0.006, 0.009, 0.013, 0.019, 0.025, 0.032, 0.038)):
        q = chisel(m, c, w, hl=0.118 + 0.0025 * i, bl=0.135 + 0.004 * i, wood='box' if i not in (2, 5) else 'be')
        q.name = f'chisel_{i + 1}'
        put(q, (-1.855 + i * 0.0785, YN - 0.037, 1.5615), rz=g.normal(0, 0.12), rx=math.radians(g.normal(0, 1.2)), ry=math.radians(g.normal(0, 1.2)))
    # two spokeshaves and a gauge on pegs under the rack
    rail('rail_nw_low', -2.36, -1.27, 1.300, [-1.86, -1.70, -1.555, -1.395, -2.24, -2.05], c, w=0.062)
    put(spokeshave(m, c), (-1.78, YN - 0.050, 1.322), rx=math.radians(8), rz=math.radians(1))
    q = spokeshave(m, c)
    q.name = 'spokeshave_2'
    put(q, (-1.475, YN - 0.050, 1.322), rx=math.radians(-6), s=0.92)
    h = scan('cross_pein_hammer', 'hammer', c)
    put(h, (-2.24, YN - 0.058, 1.310 - 0.158), rz=math.radians(4))
    h = scan('wooden_hammer_01', 'claw_hammer', c)
    put(h, (-2.05, YN - 0.058, 1.310 - 0.148), rz=math.radians(-3))
    # a shelf of planes below
    shelf('plane_shelf', -2.36, -1.27, 0.985, 0.185, c)
    put(wooden_plane(m, c), (-1.92, YN - 0.095, 0.9852), rz=math.radians(4))
    q = wooden_plane(m, c, 0.36)
    q.name = 'wooden_plane_2'
    put(q, (-1.56, YN - 0.088, 0.9852), rz=math.radians(183))
    q = scan('small_oil_can_01', 'oil_can', c, res='2k')
    put(q, (-2.255, YN - 0.112, 0.9852), rz=math.radians(195), s=0.52)
    lo = min((q.matrix_world @ Vector(b)).z for b in q.bound_box)
    q.location.z += 0.9852 - lo


def north_right(m, c):
    """over the bench's end: clamps in a row, handscrews, the marking gauge"""
    xs = [0.54, 0.65, 0.76, 0.975, 1.045, 1.262]
    rail('rail_ne', 0.47, 1.34, 2.02, xs, c)
    for i, (x, L) in enumerate(((0.54, 0.80), (0.65, 0.80), (0.76, 0.62))):
        q = bar_clamp(m, c, L)
        q.name = f'bar_clamp_{i + 1}'
        put(q, (x - 0.004, YN - 0.050 - 0.010, 2.018), rz=math.radians(-78 + 3 * i))
    q = handscrew(m, c)
    q.name = 'handscrew'
    put(q, (1.01, YN - 0.062, 1.88), rz=math.radians(90))


def south(m, c):
    """by the door: a rail with the apron left for whoever comes next; a shelf of tins; the broom; the boards in their corner"""
    rail('rail_south', 0.18, 1.06, 1.70, [0.30, 0.52, 0.74, 0.96], c, y=YS, sg=1)
    shelf('shelf_south', -1.62, -0.30, 1.52, 0.20, c, y=YS, sg=1)
    g = np.random.default_rng(8)
    for (mid, n, x, s, rz) in (('oil_tin', 'oil_tin', -1.50, 0.90, 0.3), ('can_rusted', 'paint_tin', -1.33, 0.95, 1.2), ('Lantern_01', 'lantern_2', -0.42, 0.95, 0.6), ('wooden_bucket_01', 'bucket', -0.72, 0.42, 0.2)):
        o = scan(mid, n, c)
        put(o, (x, YS + 0.10, 1.52), rz=rz, s=s)
        bpy.context.view_layer.update()
        o.location.z += 1.5202 - min((o.matrix_world @ Vector(b)).z for b in o.bound_box)
    b = scan('wooden_broom', 'broom', c)
    put(b, (-0.06, YS + 0.12, 0.0), rz=math.radians(6), rx=math.radians(4.0))
    bpy.context.view_layer.update()
    b.location.z += 0.001 - min((b.matrix_world @ Vector(q)).z for q in b.bound_box)
    apron(c, (0.52, YS + 0.075, 1.705))


def apron(c, at):
    """a joiner's canvas apron on its peg: hung from the neck loop, falling in folds, a pocket, its strings loose"""
    M = K.Mat('wk.apron_canvas')
    uv = M.uv('UVMap')
    P = M.obj()
    d = M.gray(M.set('rough_linen_2k', 'disp', M.mapping(uv, (3.7, 3.7, 1))))
    n = M.noise(P, 6.0, 5.0)
    f = M.noise(P, 40.0, 5.0)
    col = M.mixc(M.sm(n, 0.3, 0.75), (0.115, 0.125, 0.130, 1), (0.070, 0.080, 0.092, 1))
    col = M.value(col, M.lin(d, 0.3, 0.7, 0.75, 1.22))
    col = M.mixc(M.mul(M.sm(M.add(M.mul(f, 0.5), M.mul(n, 0.5)), 0.56, 0.70), 0.4), col, (0.25, 0.20, 0.14, 1))
    M.bump(d, 0.0007, 0.8)
    m = M.done(col, 0.95, 0.0, {'Sheen Weight': 0.2})
    nx, nz = 84, 112
    u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, nz))
    H = 0.90
    half = np.where(v < 0.30, 0.120 + 0.195 * np.clip((v - 0.04) / 0.26, 0, 1) ** 2.1, 0.315 + 0.02 * (v - 0.30))
    flat = np.stack([u * half, np.zeros_like(u), -v * H], -1)
    # as it hangs at first: drawn together at the top, in loose pleats
    g0 = 0.60 + 0.12 * v
    amp = np.sqrt(np.maximum(0, 1 - g0 ** 2)) * half / 3.0 * 0.85
    X = u * half * g0
    Y = 0.026 + amp * (1.0 + np.sin(u * 3 * math.pi + 0.5 * np.sin(v * 2.2) + 0.9))
    Z = -0.120 - v * H * 0.985
    V = np.stack([X, Y, Z], -1).reshape(-1, 3)
    i = np.arange(nx * nz).reshape(nz, nx)
    F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new('apron')
    me.from_pydata(V.tolist(), [], F.tolist())
    ul = me.uv_layers.new(name='UVMap')
    fu = flat.reshape(-1, 3)[:, [0, 2]]
    li = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', li)
    ul.data.foreach_set('uv', fu[li].astype(np.float32).ravel())
    a = bpy.data.objects.new('apron', me)
    K.link(a, c)
    a.location = at
    a.shape_key_add(name='Basis')
    fk = a.shape_key_add(name='flat')
    fk.data.foreach_set('co', flat.reshape(-1, 3).astype(np.float32).ravel())
    fk.value = 0.0
    vg = a.vertex_groups.new(name='pin')
    top = [int(k) for k in np.where((v.reshape(-1) < 0.012) & (np.abs(u.reshape(-1)) > 0.90))[0]]
    vg.add(top, 1.0, 'ADD')
    keep = os.path.join(K.PARTS, '_apron_fallen.npy')               # the cloth solver's result (delete it to let the apron fall again)
    if os.path.exists(keep):
        W_ = np.load(keep)
        done = a.data.copy()
        done.shape_keys and bpy.data.objects.new('tmp', done).shape_key_clear()
        done.vertices.foreach_set('co', W_.astype(np.float32).ravel())
        bpy.data.objects.remove(a)
        t_ = bpy.data.objects.get('tmp')
        if t_ is not None:
            bpy.data.objects.remove(t_)
    else:
        wall = K.rbox('apron_wall', (2.0, 0.10, 2.4), 0, None, c, loc=(at[0], YS - 0.05, 1.0), uv=False)
        rl = K.rbox('apron_rail', (0.9, 0.024, 0.078), 0.004, None, c, loc=(0.62, YS + 0.012, 1.70), uv=False)
        for q in (wall, rl):
            K.apply(q, transform=True)
            q.modifiers.new('col', 'COLLISION')
            q.collision.thickness_outer = 0.004
            q.collision.cloth_friction = 12
        cl = a.modifiers.new('cloth', 'CLOTH')
        st = cl.settings
        st.quality, st.mass, st.air_damping = 12, 0.42, 4.0
        st.tension_stiffness = st.compression_stiffness = 28
        st.shear_stiffness, st.bending_stiffness, st.bending_damping = 14, 14.0, 4.0
        st.vertex_group_mass, st.pin_stiffness = 'pin', 1.0
        st.rest_shape_key = fk
        cs = cl.collision_settings
        cs.use_self_collision, cs.self_distance_min, cs.distance_min, cs.collision_quality = True, 0.003, 0.004, 5
        sc = bpy.context.scene
        cl.point_cache.frame_start, cl.point_cache.frame_end = 1, 170
        sc.frame_start, sc.frame_end = 1, 170
        for f in range(1, 171):
            sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        done = bpy.data.meshes.new_from_object(a.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        bpy.data.objects.remove(a)
        bpy.data.objects.remove(wall)
        bpy.data.objects.remove(rl)
        sc.frame_set(1)
        W_ = np.empty(len(done.vertices) * 3, np.float32)
        done.vertices.foreach_get('co', W_)
        np.save(keep, W_.reshape(-1, 3))
    done.name = 'apron'
    done.shade_smooth()
    done.materials.clear()
    done.materials.append(m)
    a = bpy.data.objects.new('apron', done)
    K.link(a, c)
    # hem and pocket: a second cloth just over the first
    P = np.empty(len(done.vertices) * 3, np.float32)
    done.vertices.foreach_get('co', P)
    P = P.reshape(-1, 3)
    Nn = np.empty(len(done.vertices) * 3, np.float32)
    done.vertices.foreach_get('normal', Nn)
    Nn = Nn.reshape(-1, 3) * (1 if np.mean(Nn.reshape(-1, 3)[:, 1]) > 0 else -1)
    ux, vz = flat.reshape(-1, 3)[:, 0], v.reshape(-1)
    mb = MB()
    for sel, k in (((np.abs(ux) < 0.165) & (vz > 0.50) & (vz < 0.74), 0.0022), ((vz > 0.968), 0.0016), ((vz < 0.035), 0.0016)):
        fp = F[sel[F].all(1)]
        mb.add(P + Nn * k, fp, uv=fu + .31)
    pk = mb.build('ap', [m], c, custom_normals=False)
    a = K.join([a, pk], 'apron', c)
    sd = a.modifiers.new('s', 'SOLIDIFY')
    sd.thickness = 0.0013
    corner = P[top]
    lx = corner[corner[:, 0] < 0].mean(0)
    rx = corner[corner[:, 0] > 0].mean(0)
    tp = K.Mat('wk.apron_tape')
    tm = tp.done(tp.rgb((0.20, 0.175, 0.13)), 0.95)
    l1 = K.catmull([tuple(lx + np.array([0, 0, -.004])), tuple(lx * .8 + np.array([0, .004, .024])), (-0.013, 0.010, -0.006), (0.0, 0.006, 0.004), (0.013, 0.010, -0.006), tuple(rx * .8 + np.array([0, .004, .024])), tuple(rx + np.array([0, 0, -.004]))], 8)
    V, F, uv_, _ = K.sweep_np(l1, np.array([(-.0008, -.007), (.0008, -.007), (.0008, .007), (-.0008, .007)]), up=(0, 1, 0))
    mb = MB()
    mb.add(V, F, uv=uv_)
    for sx in (-1, 1):
        e_ = P[np.where((np.abs(vz - .335) < .006) & (np.sign(ux) == sx) & (np.abs(ux) > .305))[0]].mean(0)
        p = K.catmull([tuple(e_), tuple(e_ + np.array([sx * .012, .006, -.09])), tuple(e_ + np.array([sx * .004, .010, -.27])), tuple(e_ + np.array([sx * .016, .008, -.42])), tuple(e_ + np.array([sx * .006, .012, -.53 - .04 * sx]))], 8)
        V, F, uv_, _ = K.sweep_np(p, np.array([(-.0008, -.006), (.0008, -.006), (.0008, .006), (-.0008, .006)]), up=(0, 1, 0))
        mb.add(V, F, uv=uv_)
    t = mb.build('apron_tapes', [tm], c, custom_normals=False)
    for o in (a, t):
        o.location = at


def floor_things(m, c):
    st = scan('wooden_stool_01', 'stool', c, loc=(1.06, 0.62, 0), rot=(0, 0, math.radians(20)), seat=0.0012, s=1.18)
    scan('wooden_ladder', 'steps', c, loc=(-2.215, 1.645, 0), rot=(0, 0, math.radians(97)), seat=0.0, s=0.88)
    scan('wicker_basket_01', 'basket', c, loc=(1.02, 1.30, 0), rot=(0, 0, math.radians(12)), seat=0.0, s=1.0)
    # on the bench's tray
    scan('wooden_crate_01', 'crate', c, loc=(-0.62, 0.37, 0), rot=(0, 0, math.radians(2)), seat=0.3885, s=0.80)
    p = scan('hand_plane_no4', 'iron_plane', c, loc=(0.06, 0.24, 0), rot=(0, 0, math.radians(6)), seat=0.3885)
    # boards in the south-west corner: ash and walnut, sawn, waiting
    g = np.random.default_rng(44)
    B = {}
    for nm, sid, tint, gain in (('ash', 'Wood050_2k', (0.62, 0.60, 0.52), 1.0), ('walnut', 'Wood060_4k', (1.0, 0.95, 0.90), 0.95), ('ash2', 'Wood099_2k', (0.95, 0.90, 0.78), 1.0)):
        M = K.Mat('wk.board_' + nm)
        uv = M.uv('UVMap')
        r, gg, b, a = M.rgba('bvar')
        col = M.value(M.mul3(M.set(sid, 'diff', uv).outputs[0], tint), M.lin(b, 0, 1, gain * .82, gain * 1.15))
        n = M.noise(M.obj(), 90.0, 4.0)
        saw = M.m('SINE', M.mul(M.sep(uv)[0], 2300.0))
        col = M.mixc(M.mul(M.fac('endg'), 0.5), col, M.mul3(col, (.5, .45, .4)))
        M.bump(M.add(n, M.mul(saw, 0.35)), 0.0005, 0.5)
        B[nm] = M.done(col, 0.78)
    mb = MB()
    names = list(B)
    x = -2.655
    for i in range(8):
        w, L, t = g.uniform(0.11, 0.21), g.uniform(1.55, 2.12), g.uniform(0.022, 0.034)
        lean = g.uniform(0.17, 0.27)
        foot = 0.09 + 0.020 * i + g.uniform(0.0, 0.05)
        kind = int(g.choice((0, 1, 2), p=(.45, .35, .2)))
        d = board(L, w, t, r=0.0018, seed=int(g.integers(1 << 30)), arc=2, du=0.09, wander=0.0014, bow=0.0035, twist=0.004)
        top = Vector((0, 0, 1)) * math.cos(lean * .5) + Vector((g.normal(0, 0.02), -1, 0)) * math.sin(lean * .5)
        y0 = YS + 0.03 + L * math.sin(lean * .5) + 0.028 * i * 0.55
        xc = -2.515 + (i % 4) * 0.115 + g.uniform(-.02, .02) + (0.05 if i > 3 else 0)
        M = frame((xc, y0, 0.002), top, (0, 1, 0))
        sz = (1.0, 0.5) if names[kind] == 'ash2' else (1.0, 1.0)
        uv = np.stack([d['along'] / 1.1 / sz[0] + g.uniform(0, 3), d['across'] / 1.1 / sz[1] + g.uniform(0, 3)], -1)
        add_board(mb, d, M, uv=uv, mat=kind, bvar=g.random(4))
    mb.build('boards_leaning', [B[n] for n in names], c)
    # a few lengths laid across the ties overhead
    mb = MB()
    for i, (y, w, L, xx, kind) in enumerate(((0.98, 0.17, 3.35, -1.98, 0), (1.15, 0.14, 3.5, -2.02, 2), (1.33, 0.19, 3.3, -1.96, 1), (1.06, 0.12, 3.1, -1.94, 0), (0.82, 0.05, 3.4, -2.0, 2))):
        d = board(L, w, 0.026, r=0.002, seed=500 + i, arc=2, du=0.1, wander=0.0014, bow=0.004)
        M = frame((xx, y, 2.427 + 0.026 + (0.027 if i == 3 else 0.0)), (1, 0.01 * (i - 2), 0), (0, 0, 1))
        uv = np.stack([d['along'] / 1.1 + i * .37, d['across'] / 1.1 + i * .61], -1)
        add_board(mb, d, M, uv=uv, mat=kind, bvar=g.random(4))
    mb.build('boards_overhead', [B[n] for n in names], c)


def main():
    K.fresh()
    m = mats()
    north_left(m, K.coll('tools_north'))
    north_right(m, K.coll('tools_north'))
    south(m, K.coll('tools_south'))
    floor_things(m, K.coll('furniture'))
    K.save_part('tools')


main()
