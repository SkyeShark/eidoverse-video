"""bench.py: the joiner's bench. -> parts/bench.blend

Beech, built as such benches are built: three planks and a front lamination with a strip of dog-hole blocks between them, end
cleats bolted on, two trestles on sledge feet, long rails through the trestles with wedged tenons, a tray of boards below.
Centre (-0.3, 0.35), 2.0 x 0.68 m, its top at z 0.86. Objects: bench (one mesh), bench_dog_1..3, vice_jaw (jaw, screw and
hub, pivot on the screw where it enters the bench: slide it along Y to open), vice_bar (child of the jaw; turn it about its
own Y), bench_shelf_* (things left on the tray)."""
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

CX, CY, LX, WY, TOP = -0.3, 0.35, 2.0, 0.68, 0.86
X0, X1, Y0, Y1 = CX - LX / 2, CX + LX / 2, CY - WY / 2, CY + WY / 2
SEAMS = [0.0, 0.058, 0.0825, 0.292, 0.491, 0.680]          # from the front edge: tex_bench.py paints by the same table
CLEAT = 0.070
HOLES = [0.680 + 0.130 * i for i in range(10)]              # the dog holes' middles from the left end


def m_top():
    """the painted top (tex/bench_top_*): waxed beech; its own pores and a fine tooth close up"""
    M = K.Mat('wk.bench_top')
    P = M.obj()
    X, Y, Z = M.sep(P)
    uv = M.uv('UVMap')
    col = M.own('bench_top_diff.jpg', uv, color=True).outputs[0]
    M.nmap(M.own('bench_top_normal.jpg', uv).outputs[0], 'UVMap', 1.0)
    r = M.gray(M.own('bench_top_rough.jpg', uv))
    f = M.noise(P, 900.0, 3.0, stretch=(0.06, 1, 1))
    mic = M.noise(P, 1.0, 4.0, stretch=(55.0, 1900.0, 1.0), rough=0.65)                     # what the picture is too coarse for, near
    col = M.value(col, M.lin(mic, 0.25, 0.75, 0.84, 1.13))
    M.bump(M.add(M.mul(f, 0.5), M.mul(mic, 0.8)), 0.00008, 0.6)
    ed = M.fac('edge')
    col = M.mixc(M.mul(ed, 0.22), col, M.hsv(col, 0.5, 0.9, 1.5))
    return M.done(col, M.add(r, M.mul(M.sub(f, 0.5), 0.10)), 0.0, {'Coat Weight': 0.18, 'Coat Roughness': 0.30})


def m_beech(name='wk.bench_beech', tone=1.02, wax=0.35):
    """the bench's frame: the same beech, darker, its long grain along each piece (UV: u along, v across, metres), dirt lying
    with the grain, polished on the arrises where knees and hands go, dust in what faces up, black at the floor"""
    M = K.Mat(name)
    P = M.obj()
    X, Y, Z = M.sep(P)
    uv = M.uv('UVMap')
    u, v, _ = M.sep(uv)
    r, g, b, a = M.rgba('bvar')
    d = M.set('Wood094_4k', 'diff', uv)
    lum = M.m('POWER', M.m('DIVIDE', M.lum(d.outputs[0]), 0.40), 1.1)
    gv = M.comb(M.mul(u, 1.0), M.mul(v, 1.0), M.mul(r, 7.0))
    pore = M.sm(M.noise(gv, 1.0, 3.0, stretch=(38.0, 900.0, 1.0)), 0.56, 0.74)
    ring = M.noise(gv, 1.0, 4.0, stretch=(1.6, 60.0, 1.0))
    streak = M.noise(gv, 1.0, 5.0, stretch=(1.6, 34.0, 1.0), rough=0.6)
    big = M.noise(P, 1.7, 3.0)
    n = M.noise(P, 60.0, 5.0, rough=0.62)
    edge, endg = M.fac('edge'), M.fac('endg')
    grime = M.add(M.add(M.mul(M.sm(streak, 0.34, 0.76), 0.34), M.mul(M.sm(big, 0.35, 0.78), 0.28)), M.mul(M.inv(M.sm(Z, 0.02, 0.28)), 0.5))
    base = M.mixc(M.mn(grime, 1.0), (0.27 * tone, 0.147 * tone, 0.068 * tone, 1), (0.105 * tone, 0.054 * tone, 0.028 * tone, 1))
    col = M.value(base, M.mul(M.mul(lum, M.lin(ring, 0.25, 0.75, 0.66, 1.26)), M.lin(b, 0, 1, 0.82, 1.18)))
    col = M.mixc(M.mul(pore, 0.55), col, M.mul3(col, (0.34, 0.28, 0.24)))
    rub = M.mul(edge, M.sm(n, 0.40, 0.62))
    col = M.mixc(M.mul(rub, 0.45), col, (0.34 * tone * 1.1, 0.195 * tone * 1.1, 0.098 * tone * 1.1, 1))
    col = M.mixc(M.mul(endg, 0.6), col, (0.045, 0.026, 0.015, 1))
    M.nmap(M.set('Wood094_4k', 'normal', uv).outputs[0], 'UVMap', 0.6)
    nx, ny, nz = M.world_nrm()
    du = M.mul(M.mul(M.sm(nz, 0.6, 0.95), M.sm(M.noise(P, 12.0, 4.0), 0.32, 0.7)), M.inv(M.sm(Z, 0.80, 0.84)))
    col = M.mixc(M.mul(du, 0.38), col, (0.27, 0.215, 0.15, 1))
    M.bump(M.add(M.mul(M.inv(pore), 0.8), M.mul(n, 0.3)), 0.0003, 0.5)
    rough = M.add(M.sub(0.56, M.mul(rub, 0.14)), M.add(M.mul(du, 0.3), M.mul(pore, 0.18)))
    return M.done(col, rough, 0.0, {'Coat Weight': 0.10, 'Coat Roughness': 0.35})


def beech_uv(d, g, s=1.0):
    """long grain along the piece, a stretch of the photograph of its own"""
    return np.stack([(d['along'] + g.uniform(0, 9)) * s, (d['across'] + g.uniform(0, 9)) * s], -1)


def top_uv(V):
    return np.stack([(V[:, 0] - X0) / LX, (V[:, 1] - Y0) / WY], -1)


def add(mb, L, W, T, M, g, mat=1, top=False, **kw):
    d = board(L, W, T, seed=int(g.integers(1 << 30)), **kw)
    d = place(d, M)
    uv = beech_uv(d, g)
    if top:
        up = d['N'][:, 2] > 0.35
        uvt = top_uv(d['V'])
        F = d['F']
        fm = np.where(up[F].sum(1) >= 2, 0, mat)
        uvc = np.where(fm[:, None, None] == 0, uvt[F], uv[F])
        mb.add(d['V'], F, d['N'], uv=uvc, mat=fm, edge=d['edge'], endg=d['endg'], bvar=g.random(4))
    else:
        mb.add(d['V'], d['F'], d['N'], uv=uv, mat=mat, edge=d['edge'], endg=d['endg'], bvar=g.random(4))
    return d


def bench(c):
    g = np.random.default_rng(1949)
    mb = MB()
    zT = (0, 0, 1)
    # ---- the top
    xl, xr = X0 + CLEAT, X1 - CLEAT
    th = 0.092
    add(mb, xr - xl - 0.0006, SEAMS[1] - 0.0004, 0.128, frame((xl, Y0 + SEAMS[1] / 2, TOP), (1, 0, 0), zT), g, top=True, r=0.0055, du=0.018, wander=0.0009, bow=0.0004, cup=0.0,
        chips=46, chip_depth=0.0055, uneven=0.0005, step=0.018)
    ys = Y0 + (SEAMS[1] + SEAMS[2]) / 2
    ed = [CLEAT] + [v for h in HOLES for v in (h - 0.010, h + 0.010)] + [LX - CLEAT]
    for a, b in zip(ed[::2], ed[1::2]):
        add(mb, b - a, SEAMS[2] - SEAMS[1] - 0.0004, 0.128, frame((X0 + a, ys, TOP - 0.0002), (1, 0, 0), zT), g, top=True, r=0.0016, du=0.03, wander=0.0, bow=0.0, cup=0.0, step=0.012)
    for i in (2, 3, 4):
        w = SEAMS[i + 1] - SEAMS[i]
        last = i == 4
        add(mb, xr - xl - 0.0006, w - 0.0007, th, frame((xl, Y0 + SEAMS[i] + w / 2, TOP - g.uniform(0, 0.0004)), (1, 0, 0), zT), g, top=True, r=0.0026 if not last else 0.0045, du=0.022,
            wander=0.0004 if not last else 0.0010, bow=0.0004, cup=0.0005, chips=0 if not last else 24, chip_depth=0.005, uneven=0.0006, step=0.022)
    for x in (X0 + CLEAT / 2, X1 - CLEAT / 2):
        add(mb, WY + 0.004, CLEAT - 0.0006, th - 0.002, frame((x, Y0 - 0.002, TOP + 0.0002), (0, 1, 0), zT), g, top=True, r=0.0060, du=0.018, wander=0.0010, bow=0.0003, cup=0.0,
            chips=22, chip_depth=0.006, uneven=0.0006, step=0.018)
    # an apron behind the front lamination and along the back
    add(mb, xr - xl - 0.02, 0.09, 0.03, frame((xl + 0.01, Y1 - 0.018, TOP - 0.137), (1, 0, 0), (0, 1, 0)), g, r=0.004, du=0.05, chips=8)
    # ---- two trestles
    for x in (CX - 0.655, CX + 0.655):
        add(mb, WY + 0.02, 0.105, 0.088, frame((x, Y0 - 0.01, 0.088), (0, 1, 0), zT), g, r=0.012, du=0.03, wander=0.002, bow=0.001, chips=22, chip_depth=0.009, uneven=0.0012, step=0.025)
        add(mb, WY - 0.09, 0.085, 0.074, frame((x, Y0 + 0.045, TOP - th - 0.001), (0, 1, 0), zT), g, r=0.005, du=0.05, chips=6)
        for y in (Y0 + 0.118, Y1 - 0.095):
            add(mb, TOP - th - 0.074 - 0.088 + 0.004, 0.092, 0.080, frame((x, y + 0.040, 0.086), (0, 0, 1), (0, 1, 0)), g, r=0.008, du=0.03, wander=0.0012, bow=0.0012, chips=15, chip_depth=0.007, uneven=0.0009, step=0.025)
    # ---- the long rails, their tenons through and wedged
    for y in (Y0 + 0.118, Y1 - 0.095):
        add(mb, 1.31 + 0.092 + 2 * 0.085, 0.128, 0.038, frame((CX - 0.655 - 0.046 - 0.085, y + 0.019, 0.305), (1, 0, 0), (0, 1, 0)), g, r=0.006, du=0.03, wander=0.0014, bow=0.0015, chips=20, chip_depth=0.007, uneven=0.0008)
        for sx in (-1, 1):
            xw = CX + sx * (0.655 + 0.046 + 0.0125)
            add(mb, 0.205, 0.024, 0.017, frame((xw, y + 0.0085, 0.205), (0.035 * sx, 0, 1), (0, 1, 0)), g, r=0.003, du=0.03, chips=3, taper=-0.006)
    # ---- the tray's boards across the rails
    x = CX - 0.60
    while x < CX + 0.55:
        w = float(g.uniform(0.09, 0.15))
        w = min(w, CX + 0.60 - x)
        add(mb, 0.565, w - 0.004, 0.018, frame((x + w / 2, Y0 + 0.072, 0.388 + g.uniform(-0.001, 0.001)), (0, 1, 0), zT), g, r=0.003, du=0.06, wander=0.0014, bow=0.0025, cup=0.002, chips=3)
        x += w
    o = mb.build('bench', [m_top(), m_beech()], c)
    # the cleats' bolts and the rails' pegs
    ir = MT.iron('wk.bench_iron', rust=0.3)
    parts = []
    for sx, xx in ((-1, X0), (1, X1)):
        for y in (Y0 + 0.17, Y1 - 0.15):
            parts.append(K.tube('b1', [(xx + sx * -0.001, y, TOP - 0.046), (xx + sx * 0.003, y, TOP - 0.046)], 0.017, ir, c, n=24))
            h = K.prism('b2', [(0.0115 * math.cos(math.pi / 3 * k + 0.4), 0.0115 * math.sin(math.pi / 3 * k + 0.4)) for k in range(6)], 0.0085, ir, c, bevel=0.0012)
            h.matrix_world = frame((xx + sx * 0.002, y, TOP - 0.046), (0, 1, 0) if sx > 0 else (0, -1, 0), (sx, 0, 0))
            parts.append(h)
    K.join(parts, 'bench_bolts', c)
    # ---- dogs: three square pegs, leather-faced by wear, standing 18 mm proud
    bm = m_beech('wk.bench_dog', tone=1.1)
    for i, (h, up) in enumerate(((1, 0.020), (6, 0.017), (9, 0.004))):
        mb = MB()
        add(mb, 0.175, 0.0195, 0.0165, frame((0, 0.00825, up - 0.175), (0, 0, 1), (0, 1, 0)), g, mat=0, r=0.0022, du=0.02, chips=5, chip_depth=0.003)
        d = mb.build(f'bench_dog_{i + 1}', [bm], c)
        d.location = (X0 + HOLES[h], ys, TOP)
    return o


def thread(r, pitch, y0, y1, seg=40, depth=0.0045):
    """a wooden screw's thread along Y: one continuous skin, crest and root rounded"""
    n = int((y1 - y0) / pitch * seg)
    a = np.arange(n + 1) * 2 * math.pi / seg
    # section of one turn along the axis: root, flank, crest, flank
    prof = [(0.0, -depth), (0.18, -depth), (0.42, -0.0006), (0.50, 0.0), (0.58, -0.0006), (0.82, -depth), (1.0, -depth)]
    V, F = [], []
    k = len(prof)
    for i in range(n + 1):
        yb = y0 + a[i] / (2 * math.pi) * pitch
        for t, dr in prof:
            rr = r + dr
            V.append((rr * math.cos(a[i]), yb + t * pitch, rr * math.sin(a[i])))
    for i in range(n):
        for j in range(k - 1):
            p = i * k + j
            F.append((p, p + 1, p + k + 1, p + k))
    return np.array(V), np.array(F)


def vice(c):
    """the front vice at the left end: a jaw 460 mm long on a wooden screw, its bar through a turned hub, opened a hand's breadth"""
    g = np.random.default_rng(77)
    bm = m_beech('wk.vice_beech', tone=1.02)
    gap = 0.030
    ax, az = X0 + 0.255, TOP - 0.083
    parts = []
    # the jaw: rounded over at the top by fifty years of work, cut away in a long curve below
    out = [(-0.232, 0.000), (-0.224, 0.0065), (-0.210, 0.009), (0.210, 0.009), (0.224, 0.0065), (0.232, 0.000), (0.232, -0.085), (0.205, -0.118), (0.120, -0.158), (0.05, -0.172), (-0.05, -0.172), (-0.120, -0.158), (-0.205, -0.118), (-0.232, -0.085)]
    out = [(x, z - 0.009) for x, z in out]
    j = K.prism('j', [(x, z) for x, z in out], 0.074, bm, c, bevel=0.011, seg=5, angle=25)
    j.rotation_euler = (math.pi / 2, 0, 0)
    j.location = (ax, Y0 - gap, TOP)
    parts.append(j)
    # the screw
    V, F = thread(0.0285, 0.0135, Y0 - gap - 0.02, Y0 + 0.09)
    me = bpy.data.meshes.new('scr')
    me.from_pydata((V + np.array([ax, 0, az])).tolist(), [], F.tolist())
    me.shade_smooth()
    me.materials.append(bm)
    s = bpy.data.objects.new('scr', me)
    K.link(s, c)
    K.fix_normals(s)
    K.PH.box_uv(s, 'UVMap')
    parts.append(s)
    # the hub: turned, a ball with beads each side and a hole for the bar
    pr = [(0.0, -0.150), (0.020, -0.150), (0.032, -0.147), (0.039, -0.141), (0.041, -0.134), (0.0385, -0.128), (0.0375, -0.125), (0.0420, -0.120), (0.0465, -0.110), (0.0480, -0.098), (0.0465, -0.086), (0.0420, -0.076), (0.0375, -0.071),
          (0.0385, -0.068), (0.0405, -0.063), (0.0385, -0.058), (0.0340, -0.056), (0.0320, -0.052), (0.0320, -0.020)]
    h = K.lathe('hub', pr, bm, c, seg=56, sharp=50)
    h.rotation_euler = (math.radians(-90), 0, 0)
    h.location = (ax, Y0 - gap - 0.055, az)
    hy = Y0 - gap - 0.055 - 0.098
    parts.append(h)
    for p in parts:
        K.apply(p, transform=True)
    cut = K.tube('hc', [(ax - 0.07, hy, az), (ax + 0.07, hy, az)], 0.0128, bm, c, n=28)
    K.apply(cut, transform=True)
    K.boolean(h, cut)
    h.data.shade_smooth()
    h.data.set_sharp_from_angle(angle=math.radians(40))
    o = K.join(parts, 'vice_jaw', c)
    for nm, v in (('edge', 0.25), ('endg', 0.0)):
        if nm not in o.data.attributes:
            at = o.data.attributes.new(nm, 'FLOAT', 'POINT')
            at.data.foreach_set('value', np.full(len(o.data.vertices), v, np.float32))
    K.set_origin(o, (ax, Y0, az))
    # its bar, hanging at the angle it was left
    L = 0.33
    pr = [(0.0, -L / 2 - 0.020), (0.010, -L / 2 - 0.019), (0.0175, -L / 2 - 0.012), (0.0185, -L / 2 - 0.004), (0.0165, -L / 2 + 0.004), (0.0125, -L / 2 + 0.009), (0.0118, -L / 2 + 0.013), (0.0120, 0.0), (0.0118, L / 2 - 0.013),
          (0.0125, L / 2 - 0.009), (0.0165, L / 2 - 0.004), (0.0185, L / 2 + 0.004), (0.0175, L / 2 + 0.012), (0.010, L / 2 + 0.019), (0.0, L / 2 + 0.020)]
    b = K.lathe('vice_bar', pr, bm, c, seg=32, sharp=60)
    b.data.transform(Matrix.Translation((0, 0, -0.105)))
    b.parent = o
    b.matrix_parent_inverse = o.matrix_world.inverted()
    b.location = (ax, hy, az)
    b.rotation_euler = (0, math.radians(17), 0)


def main():
    K.fresh()
    c = K.coll('bench')
    bench(c)
    vice(c)
    K.save_part('bench')


main()
