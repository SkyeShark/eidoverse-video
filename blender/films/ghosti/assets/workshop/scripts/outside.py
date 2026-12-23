"""outside.py: what the window and the door look out on. -> parts/outside.blend

outside_north  the hillside behind the north window: drifted snow rising to a ridge, a fence, firs under snow, falling snow,
               snow banked on the sill and lying along the glazing bars
outside_south  the yard beyond the door: a step, open snow falling away to firs and a far hill, falling snow
sky_night      the dome over both (its own light, no world needed): deep blue, paler at the horizon, stars
snowfall_*     Geometry Nodes on the scene's time: any frame plays by itself (inputs: speed, flake size)"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import mats as MT  # noqa: E402
from drift import snowfall  # noqa: E402
from kit import MB, add_board, board, frame, plank_uv  # noqa: E402


def noise2(x, y, seed, f0, n=5, gain=0.5):
    """smooth 2-D noise of sines in turned directions, about -1..1"""
    g = np.random.default_rng(seed)
    z = np.zeros_like(x)
    a, t, f = 1.0, 0.0, f0
    for _ in range(n):
        for _ in range(3):
            th, p = g.uniform(0, 6.28), g.uniform(0, 6.28)
            z += a * np.sin(2 * math.pi * f * (x * math.cos(th) + y * math.sin(th)) + p + 1.3 * np.sin(2 * math.pi * f * 0.6 * (y * math.cos(th) - x * math.sin(th)) + 2 * p)) / 3
        t += a * a
        a *= gain
        f *= 2.03
    return z / math.sqrt(t) * 1.6


def north_z(x, y):
    d = y - 2.26
    hill = 0.165 * np.maximum(0, d - 3.0) + 0.0022 * np.maximum(0, d - 14) ** 2
    hill = np.where(d > 48, hill[()] * 0 + (0.165 * 45 + 0.0022 * 34 ** 2) + 5.5 * (1 - np.exp(-(d - 48) / 16)), hill)
    z = -0.42 + hill + 0.07 * noise2(x, y, 1, 0.16) * np.clip(d / 4, 0, 1) + 0.55 * noise2(x, y, 2, 0.022, 3) * np.clip((d - 4) / 18, 0, 1)
    z = z + 0.30 * np.exp(-((d - 0.10) / 0.55) ** 2) * (0.75 + 0.25 * np.sin(x * 1.3 + 0.8))          # drifted against the wall
    return z + 0.06 * (x + 0.4) * np.clip(d / 26, 0, 1) * 1.6


def south_z(x, y):
    d = -2.26 - y
    z = -0.16 - 0.035 * np.maximum(0, d - 1.2) - 0.0009 * np.maximum(0, d - 10) ** 2 * (d < 45) - 1.1 * (d >= 45)
    z = z + 0.06 * noise2(x, y, 7, 0.17) * np.clip(d / 3, 0, 1) + 0.45 * noise2(x, y, 8, 0.024, 3) * np.clip((d - 5) / 18, 0, 1)
    z = z + 0.24 * np.exp(-((d - 0.05) / 0.5) ** 2) * (1 - np.exp(-((x - 1.7) / 0.8) ** 4 * 2.2))      # drifts each side of the door
    far = np.clip((d - 40) / 45, 0, 1)
    return z + 13.0 * far ** 1.4 * (0.75 + 0.25 * np.sin(x * 0.05 + 1.0))


def ground(name, fz, sgn, m, c, xr=34.0, far=86.0):
    nx, ny = 300, 260
    u = np.linspace(-1, 1, nx)
    x = np.sign(u) * (0.30 * np.abs(u) + 0.70 * np.abs(u) ** 2.4) * xr + (1.7 if sgn < 0 else -0.4)
    t = np.linspace(0, 1, ny)
    d = 0.02 + (0.06 * t + 0.94 * t ** 2.7) * far
    X, D = np.meshgrid(x, d)
    Y = sgn * (2.26 + D)
    Z = fz(X, Y)
    V = np.stack([X, Y, Z], -1).reshape(-1, 3)
    i = np.arange(nx * ny).reshape(ny, nx)
    F = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    if sgn < 0:
        F = F[:, ::-1]
    mb = MB()
    mb.add(V, F, uv=V[:, :2])
    return mb.build(name, [m], c, custom_normals=False)


# --------------------------------------------------------------------------------------------------------- firs ---

def m_card(name, fn, rough=0.9, trans=0.25):
    M = K.Mat(name)
    t = M.own(fn, M.uv('UVMap'), color=True, ext='CLIP')
    r = M.attr('tone').outputs['Fac']
    col = M.value(t.outputs[0], M.lin(r, 0, 1, 0.75, 1.15))
    m = M.done(col, rough, 0.0, {'Alpha': t.outputs[1], 'Specular IOR Level': 0.2})
    m.surface_render_method = 'DITHERED'
    m.use_transparent_shadow = True
    return m


def fir(name, H, seed, mats, c):
    """one fir: a trunk, whorls of boughs that droop more the lower they hang, each three cards bent under its snow"""
    g = np.random.default_rng(seed)
    mb = MB()
    V, F, _ = K.lathe_np([(0.020 * H, 0.0), (0.014 * H, 0.06 * H), (0.009 * H, 0.45 * H), (0.0025 * H, 0.98 * H)], 8)
    mb.add(V, F, mat=3, tone=0.5)
    Rb = 0.19 * H * g.uniform(0.9, 1.15)
    z = 0.09 * H
    a0 = 0.0
    while z < 0.975 * H:
        t = z / H
        R = Rb * (1 - t) ** 0.82 + 0.02 * H * (1 - t) + 0.05
        n = int(round(9 - 4 * t))
        a0 += g.uniform(0.4, 1.0)
        for k in range(n):
            a = a0 + 2 * math.pi * k / n + g.normal(0, 0.16)
            L = R * g.uniform(0.78, 1.14)
            droop = (0.50 * (1 - t) ** 0.7 + 0.04) * g.uniform(0.75, 1.25)
            rise = 0.28 * (t ** 1.4)
            sw = L * g.uniform(0.42, 0.56)
            zz = z + g.normal(0, 0.012 * H) * (1 - t)
            s = np.linspace(0, 1, 6)
            px = L * s * 0.97
            pz = zz + L * (rise * s - droop * s ** 1.7 + 0.18 * droop * s ** 4)
            ca, sa = math.cos(a), math.sin(a)
            tone = g.random()
            for kind in (0, 1):
                w = np.linspace(-1, 1, 4)
                S_, W_ = np.meshgrid(s, w, indexing='ij')
                yy = W_ * sw * 0.5
                z2 = np.repeat(pz[:, None], 4, 1) - 0.32 * np.abs(W_) ** 1.5 * sw * (0.6 + 0.5 * S_)
                lift = 0.0 if kind == 0 else (0.022 * L ** 0.5 + 0.045 * (1 - W_ ** 2) * L ** 0.6)
                x2 = np.repeat(px[:, None], 4, 1)
                P = np.stack([x2 * ca - yy * sa, x2 * sa + yy * ca, z2 + lift], -1).reshape(-1, 3)
                i = np.arange(24).reshape(6, 4)
                F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
                uv = np.stack([S_, 0.5 + 0.5 * W_], -1).reshape(-1, 2)
                mb.add(P, F, uv=uv, mat=kind, tone=tone)
            hh = sw * 0.62
            P = np.concatenate([np.stack([px * ca, px * sa, pz + 0.26 * hh], -1), np.stack([px * ca, px * sa, pz - 0.74 * hh], -1)])
            i = np.arange(12).reshape(2, 6)
            F = np.stack([i[1, :-1], i[1, 1:], i[0, 1:], i[0, :-1]], -1)
            mb.add(P, F, uv=np.concatenate([np.stack([s, np.ones(6)], -1), np.stack([s, np.zeros(6)], -1)]), mat=2, tone=tone)
        z += H * (0.052 * (1 - t) ** 0.6 + 0.011) * g.uniform(0.8, 1.2)
    o = mb.build(name, mats, c, custom_normals=False)
    return o


def plant(srcs, spots, fz, c, tag):
    g = np.random.default_rng(len(spots))
    for i, (x, y, h) in enumerate(spots):
        s = srcs[int(g.integers(len(srcs)))]
        o = bpy.data.objects.new(f'fir_{tag}_{i:02d}', s.data)
        c.objects.link(o)
        k = h / s['height']
        o.scale = (k * g.uniform(0.9, 1.1), k * g.uniform(0.9, 1.1), k)
        o.rotation_euler = (g.normal(0, 0.02), g.normal(0, 0.02), g.uniform(0, 6.28))
        o.location = (x, y, float(fz(np.array([float(x)]), np.array([float(y)]))[0]) - 0.12)


# -------------------------------------------------------------------------------------------------------- the sky ---

def sky(c):
    """a dome with the night on it: emission only, seen by the camera, the reflections and the probes, never a shadow"""
    M = K.Mat('wk.sky_night')
    M.N.remove(M.bsdf)
    P = M.obj()
    X, Y, Z = M.sep(P)
    e = M.m('DIVIDE', Z, 150.0)
    col = M.ramp(M.lin(e, -0.05, 0.75, 0, 1, clamp=True), [(0.0, (0.040, 0.076, 0.150)), (0.09, (0.031, 0.062, 0.130)), (0.20, (0.016, 0.035, 0.085)), (0.5, (0.007, 0.017, 0.050)), (1.0, (0.003, 0.008, 0.028))])
    cl = M.noise(M.comb(M.mul(X, 0.012), M.mul(Y, 0.012), M.mul(Z, 0.035)), 1.0, 6.0, rough=0.58)
    col = M.mixc(M.mul(M.sm(cl, 0.44, 0.70), 0.55), col, (0.046, 0.074, 0.122, 1))
    st = M.N.new('ShaderNodeTexVoronoi')
    st.feature = 'F1'
    st.inputs['Scale'].default_value = 0.16
    M.L.new(P, st.inputs['Vector'])
    h = M.N.new('ShaderNodeTexWhiteNoise')
    M.L.new(st.outputs['Position'], h.inputs['Vector'])
    k = M.mul(M.inv(M.sm(st.outputs['Distance'], 0.012, 0.040)), M.m('POWER', h.outputs['Value'], 9.0))
    k = M.mul(M.mul(k, M.inv(M.sm(cl, 0.42, 0.55))), M.sm(e, 0.04, 0.25))
    col = M.mixc(M.mul(k, 1.0, clamp=True), col, (0.75, 0.85, 1.0, 1))
    em = M.N.new('ShaderNodeEmission')
    M.L.new(col, em.inputs[0])
    M.L.new(M.add(1.0, M.mul(k, 1.2)), em.inputs[1])
    M.L.new(em.outputs[0], M.out.inputs[0])
    pr = [(150 * math.cos(a), 150 * math.sin(a)) for a in np.linspace(-0.18, math.pi / 2 - 0.004, 22)]
    V, F, _ = K.lathe_np(pr, 64)
    mb = MB()
    mb.add(V, F[:, ::-1])
    o = mb.build('sky_night', [M.mat], c, custom_normals=False)
    o.visible_shadow = False
    return o


# -------------------------------------------------------------------------------------------------- falling snow ---

def flake_mat():
    M = K.Mat('wk.snowflake')
    m = M.done(M.rgb((0.90, 0.93, 0.97)), 0.6, 0.0, {'Subsurface Weight': 0.0, 'Emission Color': (0.45, 0.60, 0.95, 1), 'Emission Strength': 0.035})
    return m


# ---------------------------------------------------------------------------------------- the sill's bank of snow ---

def sill_snow(c, m):
    """the bank on the outer sill, heaped into the corners against the glass, and what has caught along each bar"""
    x0, x1, z0, z1 = -1.15, 0.35, 0.95, 2.05
    st = MT.old_timber('wk.outer_sill', 'old2', tint=(1, .8, .6), gain=0.6)
    g = np.random.default_rng(3)
    mb = MB()
    d = board(x1 - x0 + 0.24, 0.26, 0.05, r=0.008, seed=4, arc=3, du=0.06)
    add_board(mb, d, frame((x0 - 0.12, 2.34, z0 - 0.015), (1, 0, 0), (0, 0, 1)), uv=plank_uv(d, 'old2', g), bvar=(.5, .5, .5, .5))
    mb.build('outer_sill', [st], c)
    nx, ny = 160, 26
    u, v = np.meshgrid(np.linspace(0, 1, nx), np.linspace(0, 1, ny))
    X, Y = x0 - 0.09 + u * (x1 - x0 + 0.18), 2.206 + v * 0.27
    ed = np.clip(np.minimum(u, 1 - u) * (nx / 7), 0, 1)
    h = 0.055 + 0.075 * np.exp(-(np.minimum(u, 1 - u) / 0.10) ** 2) + 0.030 * np.exp(-((u - 0.52) / 0.08) ** 2) + 0.013 * noise2(X, Y, 5, 1.6)
    h = h * (1 - 0.55 * v ** 2.2) * np.sqrt(np.clip((1 - v) * 7, 0, 1)) * ed ** 0.5
    V = np.stack([X, Y, z0 - 0.018 + h], -1).reshape(-1, 3)
    i = np.arange(nx * ny).reshape(ny, nx)
    mb = MB()
    mb.add(V, np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4), uv=V[:, :2])
    mb.build('sill_snow', [m], c, custom_normals=False)
    # along the horizontal bars, outside the glass: little wedges, broken here and there
    mb = MB()
    fr, xm = 0.034, (x0 + x1) / 2
    lo, hi = z0 + fr + 0.002 + 0.064, z1 - fr - 0.002 - 0.046
    for ci, (a, b) in enumerate(((x0 + fr + 0.048, xm - 0.047), (xm + 0.047, x1 - fr - 0.048))):
        for j in range(3):
            z = lo + (hi - lo) * j / 3 + (0.009 if j else 0.0)
            n = 60
            x = np.linspace(a, b, n)
            hh = np.clip(0.012 + 0.009 * noise2(x, x * 0 + j * 3 + ci, 40 + j, 2.6, 4) + (0.013 if j == 0 else 0.0), 0.0004, 0.05)
            for k in (1, 2):
                xx = a + (b - a) * k / 3
                hh = hh + 0.006 * np.exp(-((x - xx) / 0.016) ** 2)
            pr = np.array([(0.0, 0.0), (0.0, 1.0), (0.35, 0.92), (0.72, 0.60), (1.0, 0.0)])
            dp = np.clip(hh * 1.0, 0.002, 0.020)
            Vb = np.stack([np.repeat(x[:, None], 5, 1), 2.2045 + pr[None, :, 0] * dp[:, None], z + pr[None, :, 1] * hh[:, None]], -1).reshape(-1, 3)
            i = np.arange(n * 5).reshape(n, 5)
            mb.add(Vb, np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4), uv=Vb[:, :2])
    o = mb.build('bar_snow', [m], c, custom_normals=False)
    K.fix_normals(o)


def fence(c, pts, fz, snow):
    """split posts and two rails, leaning a little, snow along the tops"""
    g = np.random.default_rng(12)
    w = MT.old_timber('wk.fence', 'brown', tint=(.8, .8, .8), gain=0.5)
    mb, sb = MB(), MB()
    P = [Vector((x, y, float(fz(np.array([x]), np.array([y]))[0]))) for x, y in pts]
    tops = []
    for p in P:
        up = Vector((g.normal(0, .05), g.normal(0, .05), 1)).normalized()
        L = 1.25 + g.uniform(-.06, .08)
        d = board(L, 0.10, 0.09, r=0.02, seed=int(g.integers(1 << 30)), du=0.12, wander=0.004)
        add_board(mb, d, frame(p - up * 0.25, up, (0, -1, 0)), uv=plank_uv(d, 'brown', g), bvar=g.random(4))
        tops.append((p - up * 0.25, up))
        q = p - up * 0.25 + up * L
        V, F, _ = K.lathe_np([(0.075, -0.02), (0.080, 0.015), (0.070, 0.055), (0.045, 0.085), (0.0005, 0.098)], 10)
        sb.add(V + np.array(q) + np.array([0, 0.045, 0]), F)
    for (a, ua), (b, ub) in zip(tops, tops[1:]):
        for z in (0.62, 1.05):
            p, q = a + ua * z + Vector((0, -0.03, 0)), b + ub * z + Vector((0, -0.03, 0))
            ax = (q - p).normalized()
            p, q = p - ax * 0.10, q + ax * 0.10
            d = board((q - p).length, 0.09, 0.045, r=0.012, seed=int(g.integers(1 << 30)), du=0.2, wander=0.006, bow=0.02)
            add_board(mb, d, frame(p, ax, (0, -1, 0)), uv=plank_uv(d, 'brown', g), bvar=g.random(4))
            n = 24
            t = np.linspace(0, 1, n)
            path = np.array(p)[None] * (1 - t[:, None]) + np.array(q)[None] * t[:, None] + np.array([0, 0.022, 0.047])
            hh = 0.8 + 0.35 * noise2(t * 3, t * 0, int(g.integers(99)), 0.7, 3)
            V, F, _, _ = K.sweep_np(path, np.array([(-.035, 0), (.035, 0), (.030, .030), (.012, .048), (-.012, .048), (-.030, .030)]), scale=hh)
            sb.add(V, F)
    mb.build('fence_' + c.name.split('_')[1], [w], c)
    o = sb.build('fence_snow_' + c.name.split('_')[1], [snow], c, custom_normals=False)
    K.fix_normals(o)


def main():
    K.fresh()
    cn, cs, ck = K.coll('outside_north'), K.coll('outside_south'), K.coll('outside_sky')
    sn = MT.snow()
    src = K.coll('fir_sources')
    fm = [m_card('wk.fir_bough', 'fir_bough.png'), m_card('wk.fir_snow', 'fir_snow.png'), m_card('wk.fir_fringe', 'fir_fringe.png'), MT.old_timber('wk.fir_trunk', 'brown', gain=0.35)]
    srcs = []
    for i, h in enumerate((9.0, 11.0, 8.0)):
        o = fir(f'fir_{i}', h, 60 + i, fm, src)
        o['height'] = h
        o.location = (0, 0, -60 - 20 * i)
        srcs.append(o)
    ground('hill_north', north_z, 1, sn, cn)
    ground('yard_south', south_z, -1, sn, cs, xr=85.0)
    g = np.random.default_rng(71)
    near = [(-6.2, 17.5, 7.5), (-8.6, 21.0, 9.2), (-4.6, 24.5, 8.0), (4.6, 20.0, 8.8), (7.4, 24.0, 7.2), (-12.5, 27.0, 10.5), (11.5, 30.0, 9.5), (-1.9, 38.0, 8.6)]
    ridge = [(float(x + g.normal(0, 1.2)), float(50 + g.uniform(-5, 14)), float(g.uniform(6.5, 11))) for x in np.linspace(-31, 31, 26) if abs(x - 3.0) > 5.5]
    plant(srcs, near + ridge, north_z, cn, 'n')
    south = [(6.4, -11.5, 6.2), (8.8, -15.0, 8.4), (4.2, -21.0, 7.6), (12.5, -19.0, 9.5), (-4.0, -17.0, 8.0), (15.5, -27.0, 9.0), (1.0, -33.0, 8.2),
             # the ones the open door shows from the shelves' corner
             (11.6, -13.4, 5.0), (13.4, -15.2, 7.2), (19.4, -20.6, 8.8), (21.4, -21.4, 7.0), (18.0, -23.6, 9.6), (27.5, -29.0, 9.8), (31.8, -32.0, 8.4), (24.8, -33.5, 10.6), (35.0, -36.0, 9.0)]
    line = [(float(x + g.normal(0, 1.5)), float(-48 - g.uniform(0, 14)), float(g.uniform(6, 10))) for x in np.linspace(-26, 78, 44)]
    plant(srcs, south + line, south_z, cs, 's')
    for o in srcs:
        o.hide_render = True
        o.hide_viewport = True
    fence(cn, [(-7.5, 9.8), (-5.4, 9.5), (-3.3, 9.3), (-1.2, 9.4), (0.9, 9.8), (3.0, 10.4), (5.1, 11.2)], north_z, sn)
    fence(cs, [(5.4, -4.9), (7.4, -6.0), (9.4, -7.2), (11.5, -8.6), (13.6, -10.2), (15.8, -12.0), (18.1, -14.0)], south_z, sn)
    sill_snow(cn, sn)
    fl = flake_mat()
    snowfall('snowfall_north', (-4.6, 2.50, -0.4), (3.8, 11.5, 4.6), 2600, 4, fl, cn)
    snowfall('snowfall_south', (-1.5, -11.5, -0.6), (7.5, -2.65, 4.4), 2400, 5, fl, cs)
    # the door's step, swept
    M = MT.old_timber('wk.step', 'old2', gain=0.5)
    mb = MB()
    d = board(1.05, 0.30, 0.14, r=0.02, seed=9, du=0.05, chips=10)
    add_board(mb, d, frame((1.175, -2.42, -0.03), (1, 0, 0), (0, 0, 1)), uv=plank_uv(d, 'old2', g), bvar=(.4, .5, .5, .5))
    mb.build('door_step', [M], cs)
    sky(ck)
    K.save_part('outside')


main()
