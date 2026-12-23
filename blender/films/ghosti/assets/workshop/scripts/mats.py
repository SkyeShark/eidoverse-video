"""mats.py: the workshop's shared materials. Each is a photographed surface at real size with its causes laid over it:
whitewash that has gone from arrises and raised grain, grime where air does not move, polish where hands and feet go,
dust on what faces up. Point attributes the builders write: edge (1 on an arris), endg (end grain), bvar (a board's own four
random numbers)."""
import math

import bpy

from kit import WOODS, Mat, srgb

CACHE = {}


def once(fn):
    def f(*a, **k):
        key = (fn.__name__, a, tuple(sorted(k.items())))
        m = CACHE.get(key)
        try:
            if m is not None and m.name:
                return m
        except ReferenceError:
            pass
        CACHE[key] = fn(*a, **k)
        return CACHE[key]
    return f


def wood_base(M, key, tint, gain, nstr, sat=1.0, spread=(0.012, 0.25, 0.35)):
    """a photographed plank with each board's own tone -> (colour, roughness 0..1, height 0..1, (r, g, b, a) of the board)"""
    sid = WOODS[key]['set']
    uv = M.uv('UVMap')
    r, g, b, a = M.rgba('bvar')
    col = M.set(sid, 'diff', uv).outputs[0]
    col = M.hsv(col, M.lin(r, 0, 1, 0.5 - spread[0], 0.5 + spread[0]), M.lin(g, 0, 1, sat * (1 - spread[1]), sat * (1 + spread[1])),
                M.lin(b, 0, 1, gain * (1 - spread[2]), gain * (1 + spread[2])))
    col = M.mul3(col, tint)
    M.nmap(M.set(sid, 'normal', uv).outputs[0], 'UVMap', nstr)
    return col, M.gray(M.set(sid, 'rough', uv)), M.gray(M.set(sid, 'disp', uv)), (r, g, b, a)


@once
def whitewashed(name, key, tint=(1.0, 0.90, 0.78), gain=0.50, cover=0.80, wash=(0.545, 0.515, 0.455), nstr=1.0, sat=0.80):
    """old lining boards under a thin limewash: a milky skin the grain shows through, gone from the arrises and in long flakes
    along the raised grain; one board in a dozen put in later and never washed; lamp smoke high up, the floor's dirt low down"""
    M = Mat(name)
    col, rgh, h, (r, g, b, a) = wood_base(M, key, tint, gain, nstr, sat=sat, spread=(0.010, 0.18, 0.28))
    P = M.obj()
    X, Y, Z = M.sep(P)
    edge, endg = M.fac('edge'), M.fac('endg')
    big = M.noise(P, 1.1, 3.0)
    mid = M.noise(P, 5.0, 6.0, stretch=(0.42, 0.42, 3.2), rough=0.66)
    fine = M.noise(P, 30.0, 6.0, stretch=(0.14, 0.14, 2.4), rough=0.68)
    lim = M.add(M.add(M.mul(big, 0.34), M.mul(mid, 0.62)), M.mul(fine, 0.62))                      # about 0.79 in the middle
    lim = M.add(lim, M.mul(M.sub(h, 0.5), -0.22))                                                    # it stays in the low grain
    lim = M.sub(lim, M.mul(edge, 0.26))
    lim = M.add(lim, M.lin(a, 0, 1, -0.05, 0.05))
    lim = M.sub(lim, M.mul(M.sm(a, 0.915, 0.925), 0.55))
    lim = M.sub(lim, M.mul(M.inv(M.sm(Z, 0.06, 0.50)), 0.12))
    t = 1.44 - cover
    m = M.mul(M.sm(lim, t - 0.055, t + 0.045), M.inv(endg))
    thin = M.mul(m, M.lin(M.add(M.mul(fine, 0.6), M.mul(mid, 0.4)), 0.3, 0.7, 0.66, 0.93, clamp=True))
    # what the years did to it: yellowed in long clouds, runs of damp, a hand's grey where people lean
    tone = M.mixc(M.sm(M.noise(P, 1.9, 5.0, stretch=(1, 1, 0.5)), 0.36, 0.70), (*wash, 1.0), (wash[0] * 0.84, wash[1] * 0.78, wash[2] * 0.67, 1.0))
    brush = M.noise(P, 1.0, 4.0, stretch=(2.2, 2.2, 210.0), rough=0.55)                            # the brush's own strokes
    cloud = M.noise(P, 3.4, 6.0, stretch=(0.8, 0.8, 1.3), rough=0.62)
    tone = M.value(tone, M.add(M.lin(fine, 0.25, 0.75, 0.90, 1.06), M.add(M.mul(M.sub(brush, 0.5), 0.26), M.mul(M.sub(cloud, 0.5), 0.34))))
    col = M.mixc(thin, col, tone)
    col = M.mixc(M.mul(M.mul(edge, M.sm(fine, 0.40, 0.60)), 0.35), col, (0.245, 0.165, 0.098, 1.0))
    dirt = M.mul(M.inv(M.sm(Z, 0.0, 0.40)), M.sm(mid, 0.30, 0.62))
    smoke = M.mul(M.sm(Z, 1.9, 3.0), 0.40)
    col = M.mixc(M.mul(M.add(M.mul(dirt, 0.55), smoke), M.lin(big, 0.3, 0.7, 0.7, 1.1)), col, M.mul3(col, (0.45, 0.37, 0.29)))
    col = M.mixc(M.mul(endg, 0.6), col, (0.07, 0.045, 0.028, 1))
    rough = M.mixf(thin, M.lin(rgh, 0, 1, 0.45, 0.88), 0.90)
    M.bump(M.add(M.add(M.mul(thin, 0.7), M.mul(fine, 0.35)), M.mul(brush, 0.45)), 0.0006, 0.7)
    return M.done(col, rough)


@once
def old_timber(name, key='brown', tint=(1.0, 0.84, 0.66), gain=0.55, nstr=1.1, dust=0.35, r0=0.55, r1=0.92, worn=0.35, sat=1.0):
    """unpainted old timber: brown, dry, paler where it is rubbed, dust on what faces up, dirt in the end grain"""
    M = Mat(name)
    col, rgh, h, (r, g, b, a) = wood_base(M, key, tint, gain, nstr, sat=sat)
    P = M.obj()
    edge, endg = M.fac('edge'), M.fac('endg')
    n = M.noise(P, 30.0, 5.0, rough=0.62)
    big = M.noise(P, 2.0, 3.0)
    col = M.mixc(M.mul(M.mul(edge, M.sm(n, 0.38, 0.62)), worn), col, M.hsv(col, 0.5, 0.85, 1.9))
    col = M.mixc(M.sm(big, 0.45, 0.8), col, M.mul3(col, (0.62, 0.55, 0.48)))
    nx, ny, nz = M.world_nrm()
    du = M.mul(M.mul(M.sm(nz, 0.55, 0.95), M.sm(M.noise(P, 9.0, 4.0), 0.30, 0.70)), dust)
    col = M.mixc(du, col, (0.29, 0.25, 0.20, 1))
    col = M.mixc(M.mul(endg, 0.75), col, M.mul3(col, (0.45, 0.38, 0.32)))
    rough = M.add(M.lin(rgh, 0, 1, r0, r1), M.mul(du, 0.2))
    return M.done(col, rough)


@once
def floor_boards(name='wk.floor', key='raw'):
    """the floor: boots, wax and dust. Paler and smoother along the ways people walk (the door to the bench, round the bench,
    the shelves), dark at the walls; the joints packed with trodden dust"""
    M = Mat(name)
    col, rgh, h, (r, g, b, a) = wood_base(M, key, (0.95, 0.78, 0.60), 0.40, 0.9, sat=0.95)
    P = M.obj()
    X, Y, Z = M.sep(P)
    edge = M.fac('edge')
    n = M.noise(P, 24.0, 6.0, rough=0.65)
    big = M.noise(P, 1.6, 4.0)

    def line(ax, ay, bx, by, w0, w1):
        """1 along a segment, 0 beyond w1"""
        dx, dy = bx - ax, by - ay
        ll = dx * dx + dy * dy
        t = M.m('DIVIDE', M.add(M.mul(M.sub(X, ax), dx), M.mul(M.sub(Y, ay), dy)), ll, clamp=True)
        ex, ey = M.sub(X, M.add(ax, M.mul(t, dx))), M.sub(Y, M.add(ay, M.mul(t, dy)))
        d = M.m('SQRT', M.add(M.mul(ex, ex), M.mul(ey, ey)))
        return M.inv(M.sm(M.add(d, M.mul(M.sub(big, 0.5), 0.5)), w0, w1))
    path = M.mx(M.mx(line(-1.6, -0.42, 0.9, -0.42, 0.10, 0.62), line(0.9, -0.42, 1.7, -2.1, 0.10, 0.55)),
                M.mx(line(-1.2, 1.12, 0.9, 1.15, 0.05, 0.5), line(-2.0, -1.0, -2.0, 1.0, 0.05, 0.5)))
    path = M.mul(path, M.lin(n, 0.3, 0.7, 0.55, 1.0))
    col = M.mixc(M.mul(path, 0.55), col, M.hsv(col, 0.5, 0.72, 1.75))
    col = M.mixc(M.mul(M.inv(path), M.mul(M.sm(big, 0.35, 0.7), 0.6)), col, M.mul3(col, (0.5, 0.42, 0.34)))
    col = M.mixc(M.mul(M.mul(edge, M.sm(n, 0.35, 0.6)), 0.65), col, (0.055, 0.038, 0.025, 1))
    du = M.mul(M.sm(M.noise(P, 5.0, 6.0, rough=0.7), 0.48, 0.78), M.inv(M.mul(path, 0.8)))
    col = M.mixc(M.mul(du, 0.30), col, (0.27, 0.21, 0.145, 1))
    rough = M.add(M.lin(rgh, 0, 1, 0.42, 0.85), M.add(M.mul(du, 0.25), M.mul(path, -0.10)))
    M.bump(n, 0.0005, 0.35)
    return M.done(col, rough)


@once
def dark_core(name='wk.core'):
    """what is seen through the gaps between boards"""
    M = Mat(name)
    return M.done(M.rgb((0.012, 0.009, 0.007)), 0.95)


@once
def iron(name='wk.iron', base=(0.045, 0.042, 0.040), rust=0.35, rough=0.55):
    """old wrought iron: dark, dry, rust in its pits, a dull polish where hands go"""
    M = Mat(name)
    P = M.obj()
    ru = M.set('rust_coarse_01_2k', 'diff', M.mapping(P, (3.0, 3.0, 3.0)), box=True)
    rr = M.set('rust_coarse_01_2k', 'rough', M.mapping(P, (3.0, 3.0, 3.0)), box=True)
    n = M.noise(P, 60.0, 6.0, rough=0.65)
    k = M.mul(M.sm(M.add(M.mul(n, 0.7), M.mul(M.noise(P, 9.0, 3.0), 0.5)), 0.52, 0.80), rust * 2.0, clamp=True)
    col = M.mixc(k, M.rgb(base), M.mul3(ru.outputs[0], (0.55, 0.42, 0.34)))
    rg = M.mixf(k, M.lin(n, 0.2, 0.8, rough - 0.12, rough + 0.15), M.lin(M.gray(rr), 0, 1, 0.7, 1.0))
    M.bump(M.add(n, M.mul(k, 0.5)), 0.0006, 0.5)
    return M.done(col, rg, M.mixf(k, 0.9, 0.0))


@once
def snow(name='wk.snow', near=True):
    """wind-packed snow: a scan's crust close by, rolling light and shade beyond, its own blue in the hollows"""
    M = Mat(name)
    P = M.obj()
    X, Y, Z = M.sep(P)
    v = M.comb(X, Y, 0.0)
    u = M.mapping(v, (0.5, 0.5, 0.5))
    h = M.gray(M.set('snow_02_2k', 'disp', u))
    h2 = M.gray(M.set('snow_02_2k', 'disp', M.mapping(v, (0.17, 0.17, 0.17), rot=(0, 0, 0.7))))
    n = M.noise(P, 2.2, 6.0, rough=0.55)
    M.bump(M.add(M.mul(h, 0.7), M.add(M.mul(h2, 1.2), M.mul(n, 0.6))), 0.035, 0.75)
    col = M.mixc(M.sm(n, 0.3, 0.75), (0.70, 0.75, 0.82, 1), (0.84, 0.87, 0.90, 1))
    return M.done(col, 0.78, 0.0, {'Specular IOR Level': 0.35, 'Sheen Weight': 0.15})


@once
def painted_joinery(name, paint, under=(0.24, 0.155, 0.09), chip=0.5, rough=0.42, dirty=0.6):
    """oil paint on old joinery: brushed, yellowed, chipped back to the wood at the arrises, black in the corners"""
    M = Mat(name)
    P = M.obj()
    edge = M.fac('edge')
    n = M.noise(P, 55.0, 6.0, rough=0.62)
    m = M.noise(P, 11.0, 5.0, rough=0.6)
    wood = M.mul3(M.set('Wood094_4k', 'diff', M.mapping(P, (1.5, 1.5, 1.5)), box=True).outputs[0], tuple(u * 2.4 for u in under))
    lost = M.sm(M.add(M.add(M.mul(n, 0.5), M.mul(m, 0.6)), M.mul(edge, 0.26)), 0.92 - 0.25 * chip, 0.95 - 0.25 * chip)
    pc = M.mixc(M.sm(m, 0.35, 0.75), (*paint, 1.0), (paint[0] * 0.82, paint[1] * 0.78, paint[2] * 0.70, 1.0))
    pc = M.mixc(M.mul(M.sm(M.noise(P, 26.0, 4.0), 0.5, 0.8), 0.35 * dirty), pc, (0.12, 0.095, 0.07, 1))
    col = M.mixc(lost, pc, wood)
    M.bump(M.add(M.mul(M.inv(lost), 1.0), M.mul(M.noise(P, 90.0, 3.0, stretch=(1, 1, 0.12)), 0.35)), 0.0005, 0.7)
    return M.done(col, M.mixf(lost, M.lin(n, 0.2, 0.8, rough - 0.08, rough + 0.16), 0.85))
