"""props.py: what work and years leave: shavings and chips on the floor (collection shavings), rolls of drawings, ledgers and
boxes on top of the bookcase, a pile of books on the south shelf (collection clutter). -> parts/props.blend"""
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
from tools_lib import put, scan  # noqa: E402


def m_shaving():
    M = K.Mat('wk.shaving')
    uv = M.uv('UVMap')
    P = M.obj()
    r, g, b, a = M.rgba('bvar')
    t = M.gray(M.set('ash_veneer_2k', 'diff', M.mapping(uv, (2.5, 2.5, 1.0))))
    n = M.noise(M.comb(M.mul(M.sep(uv)[0], 6.0), M.mul(M.sep(uv)[1], 900.0), M.mul(r, 9.0)), 1.0, 3.0)
    base = M.mixc(M.sm(g, 0.70, 0.74), M.mixc(r, (0.60, 0.44, 0.255, 1), (0.47, 0.31, 0.16, 1)), (0.155, 0.078, 0.040, 1))
    col = M.value(base, M.add(M.lin(t, 0.4, 0.8, 0.85, 1.1), M.mul(M.sub(n, 0.5), 0.35)))
    M.bump(n, 0.0003, 0.5)
    M.done(col, 0.62)
    tr = M.N.new('ShaderNodeBsdfTranslucent')
    M.L.new(col, tr.inputs['Color'])
    mx = M.N.new('ShaderNodeMixShader')
    mx.inputs[0].default_value = 0.38
    M.L.new(M.bsdf.outputs[0], mx.inputs[1])
    M.L.new(tr.outputs[0], mx.inputs[2])
    M.L.new(mx.outputs[0], M.out.inputs[0])
    return M.mat


def curl(mb, g, W, L, r0, r1, M, sk):
    """a shaving L long, W wide, rolled from radius r0 to r1, its axis along Y, skewed so it runs off like a spring"""
    n = max(24, int(L / 0.0035))
    s = np.linspace(0, L, n)
    r = r0 + (r1 - r0) * (s / L) ** 0.8
    a = np.cumsum(np.concatenate([[0], np.diff(s) / ((r[1:] + r[:-1]) / 2)]))
    x, z = r * np.sin(a), -r * np.cos(a)
    m = 6
    v = np.linspace(-.5, .5, m)
    wv = W * (1 - 0.35 * (np.arange(n) < 4) - 0.55 * (np.arange(n) > n - 4)) * (1 + 0.05 * np.sin(s * 160 + g.uniform(0, 6)))
    Y = v[None, :] * wv[:, None] + (sk * s)[:, None]
    cup = 0.0006 * (1 - (2 * v) ** 2)
    X = x[:, None] - np.sin(a)[:, None] * cup[None]
    Z = z[:, None] + np.cos(a)[:, None] * cup[None]
    V = np.stack([X, Y, Z], -1).reshape(-1, 3)
    V[:, 2] -= V[:, 2].min()
    A = np.array(M)
    V = V @ A[:3, :3].T + A[:3, 3]
    i = np.arange(n * m).reshape(n, m)
    F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    uv = np.stack([np.repeat(s, m), np.tile(v * W, n)], -1) + g.uniform(0, 3, 2)
    mb.add(V, F, uv=uv, bvar=g.random(4))


def shavings(c):
    g = np.random.default_rng(1965)
    m = m_shaving()
    mb = MB()
    spots = []

    def near(cx, cy, sx, sy, k, tight=(0.3, 0.85)):
        for _ in range(k):
            spots.append((cx + g.normal(0, sx), cy + g.normal(0, sy)))
    near(-0.75, 0.02, 0.28, 0.07, 13)               # under the bench's front, by the vice
    near(0.42, 0.10, 0.16, 0.09, 7)
    near(-0.25, 0.42, 0.42, 0.14, 11)               # beneath it, where the broom does not go
    near(-2.32, -1.62, 0.12, 0.10, 6)               # the timber corner
    near(1.18, 1.62, 0.10, 0.12, 4)                 # by the firewood
    near(-1.1, 1.90, 0.4, 0.05, 6)
    for x, y in spots:
        W, r0 = g.uniform(0.014, 0.046), g.uniform(0.006, 0.014)
        L = g.uniform(0.07, 0.24)
        flat = g.random() < 0.30
        M = Matrix.Translation((x, y, 0.0008)) @ Matrix.Rotation(g.uniform(0, 6.28), 4, 'Z') @ Matrix.Rotation(g.normal(0, 0.12), 4, 'X') @ Matrix.Diagonal((1, 1, g.uniform(0.75, 1.0), 1))
        curl(mb, g, W, L * (0.4 if flat else 1), r0 if not flat else 0.05, r0 * g.uniform(1.0, 1.7) if not flat else 0.09, M, g.uniform(-0.12, 0.12))
    mb.build('shavings_curls', [m], c, custom_normals=False)
    # chips and trodden flakes: small flat scraps, most of them where work is done
    mb = MB()
    n = 0
    while n < 900:
        q = g.random()
        if q < 0.55:
            x, y = g.normal(-0.4, 0.75), g.normal(-0.15, 0.30)
        elif q < 0.8:
            x, y = g.uniform(-2.6, 2.6), g.uniform(-2.0, 2.0)
        else:
            x, y = (g.choice((-2.62, 2.62)) + g.normal(0, .03), g.uniform(-2, 2)) if g.random() < .5 else (g.uniform(-2.6, 2.6), g.choice((-2.03, 2.03)) + g.normal(0, .03))
        if abs(x) > 2.65 or abs(y) > 2.05 or (x < -2.4 and abs(y) < 1.3):
            continue
        l, w = g.gamma(2.2, 0.0032) + 0.0012, g.gamma(2.0, 0.0012) + 0.0006
        a = g.uniform(0, 6.28)
        d = np.array([math.cos(a), math.sin(a), 0])
        p = np.array([-d[1], d[0], 0])
        z0, up = 0.0012, g.uniform(0, 0.0016)
        o = np.array([x, y, z0])
        V = [o - d * l / 2 - p * w / 2, o + d * l / 2 - p * w * g.uniform(.2, .5) + [0, 0, up], o + d * l / 2 + p * w * g.uniform(.2, .5) + [0, 0, up], o - d * l / 2 + p * w / 2]
        mb.add(V, [(0, 1, 2, 3)], uv=np.array([(0, 0), (l, 0), (l, w), (0, w)]) + g.uniform(0, 3, 2), bvar=g.random(4))
        n += 1
    mb.build('shavings_chips', [m], c, custom_normals=False)


def rolls(c):
    """drawings rolled and tied, lying on the bookcase"""
    M = K.Mat('wk.drawing_paper')
    n = M.noise(M.obj(), 22.0, 5.0)
    f = M.noise(M.obj(), 300.0, 4.0)
    pm = M.done(M.mixc(M.sm(n, .3, .75), (0.52, 0.46, 0.345, 1), (0.38, 0.31, 0.205, 1)), 0.9)
    M.bump(f, 0.0002)
    tape = K.plain('wk.linen_tape', (0.30, 0.26, 0.19), 0.95)
    g = np.random.default_rng(7)
    for i, (x, z, R, L) in enumerate(((-2.605, 2.118, 0.034, 0.62), (-2.530, 2.118, 0.030, 0.74), (-2.566, 2.171, 0.027, 0.58))):
        k, T = 150, 3.4
        a = np.linspace(0, 2 * math.pi * T, k)
        r = R - 0.0011 * a / (2 * math.pi)
        ys = np.array([-.5, -.498, 0, .498, .5]) * L
        X = np.stack([np.outer(np.ones(5), r * np.cos(a)), np.outer(np.ones(5), r * np.sin(a)), np.outer(ys, np.ones(k))], -1)
        X[:, :, 2] += 0.004 * np.sin(a * 0.7)[None]
        V = X.reshape(-1, 3)
        ids = np.arange(5 * k).reshape(5, k)
        F = np.stack([ids[:-1, :-1], ids[:-1, 1:], ids[1:, 1:], ids[1:, :-1]], -1).reshape(-1, 4)
        mb = MB()
        mb.add(V, F)
        o = mb.build(f'drawings_{i + 1}', [pm], c, custom_normals=False)
        A = Matrix.Translation((x, 0.88, z + R - 0.003)) @ Matrix.Rotation(math.radians(90 + g.uniform(-1.2, 1.2)), 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'Y')
        o.matrix_world = A
        t = K.lathe(f'drawings_tape_{i + 1}', [(R + 0.0006, -0.006), (R + 0.0010, -0.0055), (R + 0.0010, 0.0055), (R + 0.0006, 0.006)], tape, c, seg=40)
        t.matrix_world = A


def sill(c):
    """on the window's inner sill: a fir twig in a jar of water, a candle's end on a saucer, two cones"""
    from tools_lib import handle
    import importlib.util
    sp = importlib.util.spec_from_file_location('close_glass', os.path.join(K.HERE, 'glass_lib.py'))
    G = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(G)
    z0, y0 = 0.9505, 2.062
    # the jar
    R = 0.0265
    j = K.lathe('sill_jar', [(0.0, 0.0022), (0.020, 0.0012), (0.0250, 0.0006), (R, 0.0045), (R, 0.058), (R - 0.0035, 0.066), (R - 0.0040, 0.072), (R - 0.0024, 0.0735), (R - 0.0024, 0.0775), (R - 0.0050, 0.0785), (R - 0.0060, 0.072), (R - 0.0052, 0.0665), (R - 0.0020, 0.058), (R - 0.0020, 0.006), (0.0, 0.0045)],
                G.glass_mat('wk.sill_glass'), c, seg=48, sharp=60, loc=(-0.86, y0, z0))
    W = G.glass_mat('wk.sill_water', (0.86, 0.93, 0.91))
    K.lathe('sill_water', [(0.0, 0.0048), (R - 0.0024, 0.0066), (R - 0.0024, 0.0400), (R - 0.0040, 0.0394), (0.0, 0.0394)], W, c, seg=40, sharp=60, loc=(-0.86, y0, z0))
    # its twig: three bent sprays off one stem, the fir's own card at its true size
    M = K.Mat('wk.twig_needles')
    t = M.own('fir_bough.png', M.uv('UVMap'), color=True, ext='CLIP')
    nm = M.done(M.value(M.mul3(t.outputs[0], (0.72, 1.05, 0.92)), 1.25), 0.55, 0.0, {'Alpha': t.outputs[1]})
    nm.surface_render_method = 'DITHERED'
    bark = K.plain('wk.twig_bark', (0.085, 0.050, 0.028), 0.85)
    st = K.catmull([(-0.012, 0.004, 0.006), (0.004, 0.0, 0.055), (0.014, -0.004, 0.105), (0.012, -0.010, 0.150)], 8)
    K.tube('sill_twig_stem', st, 0.0021, bark, c, n=8, scale=lambda q: 1.15 - 0.6 * q).location = (-0.86, y0, z0)
    mb = MB()
    for (px, py, pz), a, el, L in (((0.012, -0.010, 0.146), 1.9, 1.05, 0.135), ((0.011, -0.003, 0.092), 0.35, 0.72, 0.120), ((0.008, -0.001, 0.078), 3.3, 0.62, 0.110), ((0.014, -0.005, 0.112), 5.0, 0.85, 0.095)):
        s_, w_ = np.meshgrid(np.linspace(0, 1, 9), np.linspace(-1, 1, 5), indexing='ij')
        d = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el) * 0.35, math.sin(el)])
        sd = np.cross(d, np.array([0, 1.0, 0.15]))
        sd /= np.linalg.norm(sd)
        nn = np.cross(sd, d)
        P = np.array([px, py, pz]) + (s_ * L)[..., None] * d + (w_ * L * 0.26)[..., None] * sd + (-0.30 * L * s_ ** 2 + 0.05 * L * (1 - w_ ** 2))[..., None] * np.array([0, 0, 1.0]) + (0.03 * L * np.abs(w_))[..., None] * nn
        i = np.arange(45).reshape(9, 5)
        mb.add(P.reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), uv=np.stack([s_, .5 + .5 * w_], -1).reshape(-1, 2))
    mb.build('sill_twig', [nm], c, custom_normals=False).location = (-0.86, y0, z0)
    # the candle's end
    wx = K.Mat('wk.candle_wax')
    n = wx.noise(wx.obj(), 70.0, 4.0)
    wm = wx.done(wx.mixc(n, (0.62, 0.53, 0.36, 1), (0.50, 0.40, 0.25, 1)), 0.45, 0.0, {'Subsurface Weight': 0.35, 'Subsurface Radius': (0.012, 0.006, 0.003)})
    sc = K.Mat('wk.saucer')
    k = sc.noise(sc.obj(), 40.0, 5.0)
    sm = sc.done(sc.mixc(sc.sm(k, .55, .75), (0.52, 0.50, 0.44, 1), (0.36, 0.31, 0.23, 1)), 0.22, 0.0, {'Coat Weight': 0.4})
    at = (0.205, y0 - 0.006, z0)
    K.lathe('sill_saucer', [(0.0, 0.0030), (0.018, 0.0030), (0.022, 0.0036), (0.040, 0.0105), (0.0435, 0.0125), (0.0428, 0.0138), (0.0385, 0.0120), (0.021, 0.0058), (0.0, 0.0055)][::-1] + [(0.0, 0.0002), (0.020, 0.0002), (0.021, 0.0030)][:0], sm, c, seg=56, sharp=60, loc=at)
    a = np.linspace(0, 2 * math.pi, 40, endpoint=False)
    pr = [(0.0, 0.0365), (0.0025, 0.0362), (0.0075, 0.0372), (0.0098, 0.0410), (0.0108, 0.0402), (0.0112, 0.030), (0.0114, 0.014), (0.0150, 0.0078), (0.0205, 0.0064), (0.0, 0.0060)]
    V, F, _ = K.lathe_np(pr[::-1], 40)
    an = np.arctan2(V[:, 1], V[:, 0])
    V[:, 2] += np.where(V[:, 2] > 0.036, 0.0035 * np.sin(an + 1) + 0.0012 * np.sin(3 * an), 0)
    V[:, :2] *= (1 + 0.05 * np.sin(5 * an + 40 * V[:, 2]))[:, None]
    mb = MB()
    mb.add(V, F)
    o = mb.build('sill_candle', [wm], c, custom_normals=False)
    K.fix_normals(o)
    o.location = at
    K.tube('sill_wick', K.catmull([(0, 0, 0.034), (0.0004, 0, 0.041), (0.0022, 0.0004, 0.0465)], 6), 0.0007, K.plain('wk.wick', (0.012, 0.010, 0.010), 0.95), c, n=6).location = at
    # two cones
    cm = K.Mat('wk.cone')
    q = cm.fac('edge')
    c2 = cm.done(cm.mixc(q, (0.060, 0.032, 0.018, 1), (0.215, 0.130, 0.072, 1)), 0.8)
    g = np.random.default_rng(31)
    for i, (x, y, rz, tilt) in enumerate(((-0.745, y0 - 0.022, 0.35, 1.42), (-0.664, y0 - 0.026, 1.05, 1.50))):
        mb = MB()
        N, Lc, Rc = 74, 0.052, 0.0165
        for m_ in range(N):
            t_ = (m_ + .5) / N
            ph = m_ * 2.39996
            r_ = Rc * math.sin(math.pi * min(1, t_ * .86 + .12)) ** .75
            op = 0.95 - 0.75 * t_
            l_, w2 = 0.0115 * (1 - .45 * t_), 0.0062 * (1 - .35 * t_)
            u_ = np.array([math.cos(ph), math.sin(ph), 0])
            v_ = np.array([-math.sin(ph), math.cos(ph), 0])
            ax = u_ * math.cos(1.15 - op) + np.array([0, 0, 1]) * math.sin(1.15 - op)
            b0 = np.array([0, 0, Lc * t_]) + u_ * r_ * .35
            pts, ed = [], []
            for a_, b_, e_ in ((0, .35, 0), (.55, .95, .2), (.92, .80, .8), (1.06, .22, 1)):
                pts += [b0 + ax * l_ * a_ - v_ * w2 * b_, b0 + ax * l_ * a_ + np.array([0, 0, .0012]), b0 + ax * l_ * a_ + v_ * w2 * b_]
                ed += [e_] * 3
            ff = [(k_ * 3 + h_, k_ * 3 + h_ + 1, k_ * 3 + h_ + 4, k_ * 3 + h_ + 3) for k_ in range(3) for h_ in range(2)]
            mb.add(np.array(pts), np.array(ff), edge=np.array(ed, float))
        o = mb.build(f'sill_cone_{i + 1}', [c2], c, custom_normals=False)
        md = o.modifiers.new('s', 'SOLIDIFY')
        md.thickness = 0.0009
        o.matrix_world = Matrix.Translation((x, y, z0 + Rc * 0.92)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'Y')


def main():
    K.fresh()
    shavings(K.coll('shavings'))
    sill(K.coll('sill_things'))
    c = K.coll('clutter')
    rolls(c)
    o = scan('book_encyclopedia_set_01', 'encyclopedia', c)
    put(o, (-2.53, -0.72, 0), rz=math.radians(90), s=0.92)
    bpy.context.view_layer.update()
    o.location.z += 2.1005 - min((o.matrix_world @ Vector(b)).z for b in o.bound_box)
    o = scan('wooden_crate_02', 'chest', c)
    put(o, (-2.55, 0.18, 0), rz=math.radians(0), s=0.46)
    bpy.context.view_layer.update()
    o.location.z += 2.1005 - min((o.matrix_world @ Vector(b)).z for b in o.bound_box)
    K.save_part('props')


main()
