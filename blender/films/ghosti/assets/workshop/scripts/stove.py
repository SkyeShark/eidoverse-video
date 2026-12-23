"""stove.py: the little cast-iron stove in the north-east corner, its kettle, its firewood. -> parts/stove.blend
Built facing -Y at the origin, then set down at AT and turned toward the room. The coals glow (material wk.embers, node GLOW)
and embers_light stands among them, so what the floor gets is what comes through the door's bars."""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import mats as MT  # noqa: E402
from kit import MB  # noqa: E402

AT, TURN = Vector((1.72, 1.66, 0.052)), math.radians(-24)


def cast(name='wk.cast_iron'):
    """cast iron under years of blacklead: grey-black, satin where the brush goes, sandy in its hollows, a rust bloom low down
    and round the flue, white ash by the door"""
    M = K.Mat(name)
    P = M.obj()
    X, Y, Z = M.sep(P)
    n = M.noise(P, 75.0, 6.0, rough=0.62)
    g = M.noise(P, 420.0, 3.0)
    m = M.noise(P, 8.0, 4.0)
    ru = M.set('rust_coarse_01_2k', 'diff', M.mapping(P, (2.6, 2.6, 2.6)), box=True)
    k = M.mul(M.sm(M.add(M.mul(m, 0.8), M.mul(n, 0.4)), 0.68, 0.92), M.add(0.35, M.mul(M.inv(M.sm(Z, 0.02, 0.35)), 0.6)))
    col = M.mixc(M.sm(m, 0.3, 0.8), (0.020, 0.019, 0.019, 1), (0.034, 0.031, 0.029, 1))
    col = M.mixc(k, col, M.mul3(ru.outputs[0], (0.42, 0.30, 0.24)))
    nx, ny, nz = M.world_nrm()
    ash = M.mul(M.mul(M.sm(nz, 0.6, 0.95), M.lin(M.noise(P, 16.0, 5.0), 0.3, 0.7, 0.1, 0.6)), 0.38)
    col = M.mixc(ash, col, (0.110, 0.098, 0.086, 1))
    M.bump(M.add(M.mul(g, 0.5), M.mul(n, 0.8)), 0.0011, 0.55)
    return M.done(col, M.add(M.lin(n, 0.2, 0.8, 0.36, 0.62), M.add(M.mul(k, 0.3), M.mul(ash, 0.3))), M.mul(M.inv(k), 0.55))


def embers():
    M = K.Mat('wk.embers')
    P = M.obj()
    n = M.noise(P, 30.0, 5.0, rough=0.62)
    f = M.noise(P, 170.0, 4.0)
    v = M.voronoi(P, 38.0)
    X, Y, Z = M.sep(P)
    low = M.mul(M.sub(0.40, Z), 1.1, clamp=True)
    h = M.sm(M.add(M.add(M.mul(n, 0.95), M.mul(f, 0.28)), M.sub(low, M.mul(v, 0.55))), 0.44, 0.86)
    e = M.N.new('ShaderNodeEmission')
    e.name = 'GLOW'
    col = M.ramp(h, [(0.0, (0.060, 0.0025, 0.0002)), (0.35, (0.60, 0.030, 0.0015)), (0.75, (1.0, 0.100, 0.006)), (1.0, (1.0, 0.205, 0.022))])
    M.L.new(col, e.inputs['Color'])
    M.L.new(M.add(0.012, M.mul(M.m('POWER', h, 1.7), 1.55)), e.inputs['Strength'])
    M.done(M.mixc(h, (0.10, 0.095, 0.09, 1), (0.05, 0.02, 0.01, 1)), 0.95)
    a = M.N.new('ShaderNodeAddShader')
    M.L.new(M.bsdf.outputs[0], a.inputs[0])
    M.L.new(e.outputs[0], a.inputs[1])
    M.L.new(a.outputs[0], M.out.inputs[0])
    return M.mat


def rrect(w, h, r, n=8, cx=0.0, cy=0.0):
    out = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for a in np.linspace(a0, a0 + 90, n):
            out.append((cx + sx * (w / 2 - r) + r * math.cos(math.radians(a)), cy + sy * (h / 2 - r) + r * math.sin(math.radians(a))))
    return out


def arch(w, h, rise, n=14):
    """an outline flat below, arched above, its foot at y 0"""
    R = (w * w / 4 + rise * rise) / (2 * rise)
    a = math.asin(w / 2 / R)
    return [(-w / 2, 0), (w / 2, 0)] + [(R * math.sin(t), h - R + R * math.cos(t)) for t in np.linspace(a, -a, n)]


def stove(c):
    ci = cast()
    parts = []
    front = -0.235
    # the body: one casting, its corners round, the firebox hollowed out behind the door
    b = K.prism('body', rrect(0.40, 0.46, 0.045), 0.44, ci, c, bevel=0.006, loc=(0, 0, 0.175))
    cut = K.rbox('cut', (0.225, 0.30, 0.182), 0.0, ci, c, loc=(0, front + 0.13, 0.388), uv=False)
    K.apply(b, transform=True)
    K.apply(cut, transform=True)
    K.boolean(b, cut)
    parts.append(b)
    # mouldings round the foot and the head, the top plate with its ogee edge
    for z, w, t, r in ((0.165, 0.030, 0.026, 0.010), (0.592, 0.022, 0.020, 0.008)):
        parts.append(K.prism('m', rrect(0.40 + w, 0.46 + w, 0.055), t, ci, c, bevel=r, seg=4, loc=(0, 0, z)))
    parts.append(K.prism('top', rrect(0.485, 0.545, 0.060), 0.020, ci, c, bevel=0.0065, seg=4, loc=(0, 0, 0.618)))
    # raised panels on the sides: a frame, a lozenge, a boss
    for s in (-1, 1):
        fr = K.prism('p', rrect(0.34, 0.27, 0.030), 0.007, ci, c, bevel=0.003, holes=[rrect(0.30, 0.23, 0.020)])
        lz = K.prism('q', [(0.105, 0), (0, 0.082), (-0.105, 0), (0, -0.082)], 0.006, ci, c, bevel=0.0028, holes=[[(0.082, 0), (0, -0.064), (-0.082, 0), (0, 0.064)]])
        bs = K.lathe('r', [(0.0, 0.011), (0.007, 0.010), (0.012, 0.006), (0.015, 0.0065), (0.024, 0.0055), (0.028, 0.0)], ci, c, seg=24)
        for o in (fr, lz, bs):
            o.matrix_world = Matrix.Translation((s * 0.2005, 0.0, 0.395)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
            parts.append(o)
    # cabriole legs
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = [(sx * 0.165, sy * 0.195, 0.185), (sx * 0.198, sy * 0.228, 0.140), (sx * 0.206, sy * 0.236, 0.085), (sx * 0.196, sy * 0.226, 0.040), (sx * 0.205, sy * 0.235, 0.010), (sx * 0.222, sy * 0.252, 0.004)]
            pa = K.catmull(p, 8)
            parts.append(K.tube('leg', pa, 0.021, ci, c, n=14, scale=lambda t: 1.25 - 0.70 * min(1, t * 1.35) + 0.45 * max(0, t - 0.78) * 3))
    # the ash lip
    parts.append(K.prism('lip', [(-0.17, 0), (0.17, 0), (0.17, 0.06), (0.150, 0.098), (0.10, 0.112), (-0.10, 0.112), (-0.150, 0.098), (-0.17, 0.06)], 0.012, ci, c, bevel=0.004, loc=(0, front, 0.236), rot=(math.pi, 0, 0)))
    # the door: arched, five bars' slots through it, a raised rim; ajar by nothing, warm behind
    D = arch(0.262, 0.262, 0.060)
    slots = []
    for i in range(6):
        x = -0.0825 + i * 0.033
        h = 0.150 + 0.030 * (1 - (x / 0.0825) ** 2)
        w = 0.0145
        slots.append([(x - w / 2, 0.052), (x - w / 2, 0.045 + h - 0.006)] + [(x + w / 2 * math.sin(t), 0.045 + h - 0.006 + w / 2 * math.cos(t)) for t in np.linspace(-1.4, 1.4, 7)] + [(x + w / 2, 0.045 + h - 0.006), (x + w / 2, 0.052)])
    d = K.prism('door', D, 0.014, ci, c, bevel=0.0030, holes=slots)
    d.rotation_euler = (math.pi / 2, 0, 0)
    d.location = (0, front, 0.282)
    parts.append(d)
    rim = K.prism('rim', arch(0.262, 0.262, 0.060), 0.007, ci, c, bevel=0.0028, holes=[[(x, y + 0.017) for x, y in arch(0.224, 0.224, 0.052)][::-1]])
    rim.rotation_euler = (math.pi / 2, 0, 0)
    rim.location = (0, front - 0.0135, 0.282)
    parts.append(rim)
    for z in (0.325, 0.475):
        parts.append(K.tube('hg', [(-0.142, front - 0.012, z - 0.021), (-0.142, front - 0.012, z + 0.021)], 0.0095, ci, c, n=16))
        parts.append(K.rbox('hs', (0.050, 0.010, 0.028), 0.004, ci, c, loc=(-0.112, front - 0.016, z)))
    # the latch: a stem and a coil of wire that stays cool to the hand
    parts.append(K.tube('lt', K.catmull([(0.112, front - 0.010, 0.398), (0.118, front - 0.030, 0.398), (0.150, front - 0.036, 0.396), (0.172, front - 0.040, 0.392)], 8), 0.0052, ci, c, n=10))
    a = np.linspace(0, 2 * math.pi * 9, 220)
    t = a / a[-1]
    nk = MT.iron('wk.stove_nickel', base=(0.30, 0.285, 0.26), rust=0.12, rough=0.34)
    parts.append(K.tube('cl', np.stack([0.150 + 0.062 * t, front - 0.0372 - 0.006 * t + 0.0105 * np.cos(a), 0.3955 - 0.008 * t + 0.0105 * np.sin(a)], -1), 0.0019, nk, c, n=6))
    # the draught wheel under it: a disc with three windows, a knob
    hs = [[(0.031 * math.cos(q) + 0.0, 0.031 * math.sin(q)) for q in np.linspace(math.radians(120 * k + 8), math.radians(120 * k + 62), 8)] + [(0.014 * math.cos(q), 0.014 * math.sin(q)) for q in np.linspace(math.radians(120 * k + 62), math.radians(120 * k + 8), 6)] for k in range(3)]
    w = K.prism('dw', [(0.040 * math.cos(q), 0.040 * math.sin(q)) for q in np.linspace(0, 2 * math.pi, 40, endpoint=False)], 0.006, ci, c, bevel=0.0018, holes=hs)
    w.rotation_euler = (math.pi / 2, 0, 0)
    w.location = (0.0, front - 0.001, 0.2055)
    parts.append(w)
    k = K.lathe('dk', [(0.0, 0.017), (0.006, 0.016), (0.0085, 0.012), (0.006, 0.007), (0.004, 0.004), (0.006, 0.0)], nk, c, seg=20)
    k.rotation_euler = (math.pi / 2, 0, 0)
    k.location = (0, front - 0.006, 0.2055)
    parts.append(k)
    # the top's round lid in its rebate, the lifter's slot, the flue's collar
    parts.append(K.lathe('lid', [(0.0, 0.6425), (0.030, 0.6425), (0.034, 0.6405), (0.040, 0.6425), (0.092, 0.6425), (0.0965, 0.6410), (0.0975, 0.6385), (0.0995, 0.6385), (0.1010, 0.6425), (0.1130, 0.6425), (0.1155, 0.6405), (0.116, 0.637)], ci, c, seg=64, loc=(0, -0.085, 0)))
    parts.append(K.lathe('col', [(0.0665, 0.70), (0.0720, 0.70), (0.0735, 0.695), (0.0735, 0.660), (0.0800, 0.652), (0.0880, 0.645), (0.092, 0.638)], ci, c, seg=48, loc=(0, 0.165, 0)))
    o = K.join(parts, 'stove', c)
    # the flue: three lengths of sheet iron, each swaged into the next, a rolled seam, up through a plate in the roof
    sh = MT.iron('wk.flue', base=(0.050, 0.050, 0.054), rust=0.35, rough=0.42)
    pr, z = [], 0.690
    for i, zz in enumerate((1.24, 1.82, 2.62)):
        pr += [(0.0650, z), (0.0650, zz - 0.050), (0.0685, zz - 0.044), (0.0685, zz - 0.038), (0.0650, zz - 0.032), (0.0650, zz - 0.004), (0.0668, zz)]
        z = zz + 0.0005
    f = K.lathe('flue', pr, sh, c, seg=48, loc=(0, 0.165, 0))
    seam = K.tube('seam', [(0.0, 0.165 + 0.066, 0.70), (0.0, 0.165 + 0.066, 2.6)], 0.0028, sh, c, n=8)
    plate = K.prism('fp', rrect(0.34, 0.34, 0.01), 0.004, sh, c, bevel=0.001, loc=(0, 0.165, 2.392))
    dh = [K.tube('dh1', [(0.0, 0.165, 1.02), (-0.112, 0.165, 1.02)], 0.004, sh, c, n=8)]
    a = np.linspace(0, 2 * math.pi * 6, 130)
    t = a / a[-1]
    dh.append(K.tube('dh2', np.stack([-0.085 - 0.045 * t, 0.165 + 0.0095 * np.cos(a), 1.02 + 0.0095 * np.sin(a)], -1), 0.0018, nk, c, n=6))
    K.join([f, seam, plate] + dh, 'stove_flue', c)
    # the coals: a heap of lumps behind the bars
    g = np.random.default_rng(9)
    mb = MB()
    import bmesh
    for i in range(64):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        s = g.uniform(0.014, 0.030)
        q = g.normal(size=3)
        V = np.array([v.co for v in bm.verts])
        V = V * (1 + 0.28 * np.sin(V @ g.normal(size=3) * 2.4 + q[0]) + 0.16 * np.sin(V @ g.normal(size=3) * 5 + q[1]))[:, None] * s * g.uniform(0.75, 1.25, 3)
        x, y = g.uniform(-0.105, 0.105), g.uniform(-0.205, 0.02)
        V = V + np.array([x, y, 0.315 + g.uniform(0, 0.055) * (1 - (x / 0.13) ** 2) + 0.12 * max(0, y + 0.10)])
        mb.add(V, np.array([[v.index for v in f_.verts] for f_ in bm.faces]))
        bm.free()
    em = embers()
    for o_ in (mb.build('stove_embers', [em], c, custom_normals=False), K.rbox('stove_ashbed', (0.215, 0.29, 0.03), 0.006, em, c, loc=(0, front + 0.135, 0.312))):
        o_.visible_shadow = False                        # the light stands among them


def kettle(c):
    """a speckled enamel kettle: blue-grey, white inside its lip, black iron showing at the spout and round the base"""
    M = K.Mat('wk.kettle_enamel')
    P = M.obj()
    X, Y, Z = M.sep(P)
    v = M.N.new('ShaderNodeTexVoronoi')
    v.inputs['Scale'].default_value = 230.0
    M.L.new(M.mapping(P, (1, 1, 0.9)), v.inputs['Vector'])
    h = M.sep(v.outputs['Color'])[0]
    sp = M.mul(M.inv(M.sm(v.outputs['Distance'], 0.22, 0.42)), M.sm(h, 0.52, 0.62))
    n = M.noise(P, 40.0, 5.0, rough=0.6)
    ch = M.mx(M.sm(M.add(M.mul(n, 0.8), M.mul(M.inv(M.sm(Z, 0.0, 0.022)), 0.30)), 0.72, 0.745), 0.0)
    col = M.mixc(sp, (0.030, 0.046, 0.078, 1), (0.42, 0.45, 0.48, 1))
    col = M.mixc(M.mul(M.inv(M.sm(Z, 0.0, 0.07)), 0.65), col, (0.018, 0.015, 0.013, 1))
    col = M.mixc(ch, col, (0.022, 0.016, 0.013, 1))
    en = M.done(col, M.mixf(ch, M.lin(n, 0.2, 0.8, 0.14, 0.30), 0.8), 0.0, {'Coat Weight': 0.3})
    from_z = [(0.0, 0.0), (0.090, 0.0), (0.099, 0.003), (0.106, 0.012), (0.111, 0.030), (0.112, 0.050), (0.107, 0.075), (0.094, 0.099), (0.074, 0.116), (0.058, 0.124), (0.0545, 0.127), (0.0545, 0.131), (0.052, 0.1325), (0.050, 0.130)]
    parts = [K.lathe('kb', from_z, en, c, seg=72, sharp=50),
             K.lathe('kl', [(0.0, 0.147), (0.012, 0.1465), (0.030, 0.1430), (0.044, 0.1365), (0.051, 0.1315), (0.0525, 0.129)], en, c, seg=56, sharp=50),
             K.lathe('kn', [(0.0, 0.171), (0.007, 0.170), (0.0115, 0.165), (0.0118, 0.160), (0.0085, 0.155), (0.0055, 0.151), (0.0065, 0.146)], en, c, seg=28, sharp=60)]
    sp_ = K.catmull([(0.080, 0, 0.040), (0.112, 0, 0.058), (0.140, 0, 0.088), (0.156, 0, 0.116), (0.172, 0, 0.130)], 10)
    parts.append(K.tube('ks', sp_, 0.0215, en, c, n=24, scale=lambda t: 1.0 - 0.52 * t ** 0.8))
    ir = MT.iron('wk.kettle_iron', rust=0.15)
    hd = K.catmull([(-0.066, 0, 0.118), (-0.082, 0, 0.150), (-0.078, 0, 0.196), (-0.040, 0, 0.236), (0.0, 0, 0.246), (0.040, 0, 0.236), (0.078, 0, 0.196), (0.082, 0, 0.150), (0.066, 0, 0.118)], 10)
    parts.append(K.tube('kh', hd, 0.0034, ir, c, n=10))
    wood = K.Mat('wk.kettle_grip')
    wd = wood.done(wood.rgb((0.10, 0.052, 0.024)), 0.45)
    parts.append(K.tube('kg', K.catmull([(-0.040, 0, 0.236), (0.0, 0, 0.246), (0.040, 0, 0.236)], 12), 0.0108, wd, c, n=18, scale=lambda t: 0.72 + 0.40 * math.sin(math.pi * t) ** 0.7))
    o = K.join(parts, 'kettle', c)
    o.location = (-0.022, -0.075, 0.6428)
    o.rotation_euler = (0, 0, math.radians(208))
    return o


def slab(c):
    """a riven stone, its edges knocked off by hand"""
    M = K.Mat('wk.hearth_stone')
    P = M.obj()
    v = M.mapping(P, (0.8, 0.8, 0.8))
    d = M.set('dark_rock_2k', 'diff', v, box=True)
    dp = M.gray(M.set('dark_rock_2k', 'disp', v, box=True))
    n = M.noise(P, 9.0, 5.0)
    col = M.mul3(M.hsv(d.outputs[0], 0.5, 0.5, 1.3), (1.0, 0.95, 0.88))
    nx, ny, nz = M.world_nrm()
    ash = M.mul(M.sm(nz, 0.8, 0.98), M.lin(n, 0.3, 0.7, 0.2, 0.9))
    col = M.mixc(M.mul(ash, 0.28), col, (0.17, 0.15, 0.13, 1))
    M.bump(M.add(dp, M.mul(n, 0.2)), 0.006, 0.6)
    m = M.done(col, 0.78)
    g = np.random.default_rng(4)
    ol = []
    for (ax, ay), (bx, by) in zip([(-.44, -.42), (.44, -.42), (.44, .41), (-.44, .41)], [(.44, -.42), (.44, .41), (-.44, .41), (-.44, -.42)]):
        for t in np.linspace(0, 1, 14, endpoint=False):
            j = g.normal(0, 0.0035)
            ol.append((ax + (bx - ax) * t + j, ay + (by - ay) * t + g.normal(0, 0.0035)))
    o = K.prism('hearth_stone', ol, 0.052, m, c, bevel=0.007, seg=3, loc=(1.72, 1.655, 0.0), angle=50)
    return o


def logs(c):
    """split logs, their bark on, stacked ends out beside the stove"""
    B = K.Mat('wk.log_bark')
    uv = B.uv('UVMap')
    t = B.set('pine_bark_2k', 'diff', B.mapping(uv, (1.6, 1.6, 1.0)))
    B.nmap(B.set('pine_bark_2k', 'normal', B.mapping(uv, (1.6, 1.6, 1.0))).outputs[0], 'UVMap', 1.2)
    bark = B.done(B.mul3(B.hsv(t.outputs[0], 0.5, 0.75, 1.0), (0.95, 0.9, 0.85)), 0.92)
    S = K.Mat('wk.log_split')
    uv = S.uv('UVMap')
    d = S.set('Wood098_2k', 'diff', S.mapping(uv, (1.4, 1.4, 1.0)))
    P = S.obj()
    n = S.noise(P, 120.0, 4.0, stretch=(1, 0.06, 1))
    S.bump(n, 0.002, 0.7)
    split = S.done(S.mul3(d.outputs[0], (0.95, 0.80, 0.62)), 0.88)
    E = K.Mat('wk.log_end')
    uv = E.uv('UVMap')
    u, v, _ = E.sep(uv)
    r = E.m('SQRT', E.add(E.mul(u, u), E.mul(v, v)))
    w = E.noise(E.comb(E.mul(u, 14.0), E.mul(v, 14.0), 0.0), 1.0, 3.0)
    ring = E.m('SINE', E.mul(E.add(E.add(r, E.mul(w, 0.016)), E.mul(E.noise(E.comb(u, v, 0.0), 55.0, 3.0), 0.0045)), 1250.0))
    f = E.noise(E.obj(), 260.0, 3.0)
    col = E.mixc(E.sm(ring, -0.4, 0.8), (0.34, 0.215, 0.115, 1), (0.235, 0.138, 0.068, 1))
    ck = E.sm(E.voronoi(E.comb(E.mul(E.m('ARCTAN2', v, u), 2.2), E.mul(r, 3.0), 0.0), 1.0), 0.015, 0.0)
    col = E.mixc(E.mul(ck, 0.8), col, (0.03, 0.018, 0.01, 1))
    E.bump(f, 0.0012, 0.6)
    end = E.done(E.value(col, E.lin(f, 0.2, 0.8, 0.8, 1.15)), 0.9)
    g = np.random.default_rng(15)
    mb = MB()

    def log(R, a0, a1, L, M):
        """a sector of a round from angle a0 to a1, length L along -Y"""
        n = max(5, int((a1 - a0) / 0.22))
        full = (a1 - a0) > 6.2
        th = np.linspace(a0, a1, n + 1)
        ph = g.uniform(0, 6.28, 3)
        ks = 7
        ys = np.linspace(0, -L, ks)
        lump = lambda q, y: R * (1 + 0.035 * np.sin(3 * q + ph[0]) + 0.02 * np.sin(7 * q + ph[1]) + 0.02 * np.sin(y * 18 + ph[2]))
        V = np.stack([np.stack([lump(th, y) * np.cos(th), np.full(n + 1, y), lump(th, y) * np.sin(th)], -1) for y in ys]).reshape(-1, 3)
        i = np.arange(ks * (n + 1)).reshape(ks, n + 1)
        F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
        uv_ = np.stack([np.tile(th * R, ks), np.repeat(ys, n + 1)], -1) + g.uniform(0, 5, 2)
        A = np.array(M)
        X = lambda q: q @ A[:3, :3].T + A[:3, 3]
        mb.add(X(V), F[:, ::-1], uv=uv_, mat=0)
        if not full:
            for q, sg in ((a0, 1), (a1, -1)):
                m_ = 4
                rr = np.linspace(0, 1, m_)
                Vs = np.stack([np.stack([rr * lump(q, y) * math.cos(q) + 0.003 * np.sin(y * 40 + rr * 5 + ph[1]) * math.sin(q), np.full(m_, y), rr * lump(q, y) * math.sin(q)], -1) for y in ys]).reshape(-1, 3)
                j = np.arange(ks * m_).reshape(ks, m_)
                Fs = np.stack([j[:-1, :-1], j[1:, :-1], j[1:, 1:], j[:-1, 1:]], -1).reshape(-1, 4)
                mb.add(X(Vs), Fs if sg < 0 else Fs[:, ::-1], uv=np.stack([np.repeat(ys, m_), np.tile(rr * R, ks)], -1) + g.uniform(0, 5, 2), mat=1)
        for y, sg in ((0.0, 1), (-L, -1)):
            rim = np.stack([lump(th, y) * np.cos(th), np.full(n + 1, y), lump(th, y) * np.sin(th)], -1)
            Vc = np.concatenate([[[0, y, 0]], rim])
            Fc = np.array([(0, k + 1, k + 2) for k in range(n)])
            mb.add(X(Vc), Fc if sg < 0 else Fc[:, ::-1], uv=Vc[:, [0, 2]], mat=2)
    x0, y1 = 0.775, 2.045
    rowsz = 0.0
    for r, cnt in enumerate((4, 4, 3, 2)):
        x = x0 + (0.045 if r % 2 else 0.0) + 0.045 * (r > 1)
        hmax = 0
        for k in range(cnt):
            R = g.uniform(0.066, 0.088)
            L = g.uniform(0.27, 0.33)
            kind = g.random()
            y = y1 - g.uniform(0.0, 0.035)
            if kind < 0.28:
                M = Matrix.Translation((x + R * 0.72, y, rowsz + R * 0.70)) @ Matrix.Rotation(g.uniform(0, 6), 4, 'Y') @ Matrix.Diagonal((0.72, 1, 0.72, 1))
                log(R, 0, 2 * math.pi, L, M)
                w, hh = R * 1.44, R * 1.42
            else:
                sp = 1.57 * g.uniform(0.9, 1.15) if kind < 0.8 else math.pi
                up = g.random() < 0.6
                M = Matrix.Translation((x + (R * 0.72 if sp < 2 else R), y, rowsz + (0.004 if up else R * 0.97))) @ Matrix.Rotation(g.normal(0, 0.06), 4, 'Y')
                log(R, (math.pi / 2 - sp / 2) if up else (-math.pi / 2 - sp / 2), (math.pi / 2 + sp / 2) if up else (-math.pi / 2 + sp / 2), L, M)
                w, hh = (R * 1.44 if sp < 2 else R * 2), R * 0.99
            x += w + 0.004
            hmax = max(hmax, hh)
        rowsz += hmax * 0.93
    mb.build('firewood', [bark, split, end], c, custom_normals=False, sharp=40)


def main():
    K.fresh()
    c = K.coll('stove')
    stove(c)
    kettle(c)
    root = Matrix.Translation(AT) @ Matrix.Rotation(TURN, 4, 'Z')
    for o in list(c.objects):
        o.matrix_world = root @ o.matrix_basis
    e = K.empty('embers_at', root @ Vector((0, -0.130, 0.385)), c, 0.03)
    K.log('embers at', [round(v, 3) for v in e.location])
    slab(c)
    logs(c)
    g = MT.iron('wk.poker', rust=0.3)
    p = [K.tube('pk1', [(0, 0, 0), (0, 0, 0.56)], 0.0048, g, c, n=10), K.tube('pk2', K.catmull([(0, 0, 0.0), (0, 0.004, -0.03), (0, 0.03, -0.045)], 6), 0.0048, g, c, n=10),
         K.lathe('pk3', [(0, 0.66), (0.008, 0.658), (0.011, 0.648), (0.009, 0.62), (0.0075, 0.59), (0.0095, 0.565), (0.006, 0.555)], g, c, seg=20)]
    o = K.join(p, 'poker', c)
    o.location, o.rotation_euler = (2.115, 1.93, 0.10), (math.radians(-9), math.radians(4), 0.4)
    K.save_part('stove')


main()
