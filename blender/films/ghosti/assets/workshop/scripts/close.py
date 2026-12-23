"""close.py: the things on the bench that get close shots. -> parts/on_bench.blend (collection on_bench)

letter       148 x 105 mm open, a crease down its middle; inner face: image node LETTER_TEXT (UV 0..1 over the whole inner
             face, image 148:105). Shape key "closing": 0 as it lies, 1 half shut
book_149     an octavo in slate cloth, open; pages 150 x 212.5 mm, image nodes PAGE_LEFT and PAGE_RIGHT (1536 x 2176)
newspaper    a broadsheet folded once, 372 x 298 mm; NEWS_FRONT (the half that shows; 2046 x 1639)
pencil, mug_brushes, jar_pencils, ink_bottle, dip_pen, and what lies on the paper: paper_plane_* (a smoothing plane, a chisel, a gauge)
Every object's origin is at its foot's middle (z 0 = what it stands on), so location is where it is set down."""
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

TOP = 0.86


def m_paper(name, tone, slot=None, fibre=1.0, thin=0.0, fname=None):
    """paper with fibres in it; slot: an image node (named so) that multiplies it"""
    M = K.Mat(name)
    uv = M.uv('UVMap')
    P = M.obj()
    v = M.mapping(P, (2.86, 2.86, 2.86))
    h = M.gray(M.set('Paper001_2k', 'disp', v, box=True))
    d = M.gray(M.set('Paper001_2k', 'diff', v, box=True))
    n = M.noise(P, 16.0, 5.0)
    f = M.noise(P, 420.0, 5.0, rough=0.7)
    col = M.value(M.rgb(tone), M.add(M.lin(d, 0.55, 0.95, 0.93, 1.03), M.add(M.mul(M.sub(n, 0.5), 0.12), M.mul(M.sub(f, 0.5), 0.10 * fibre))))
    e = M.fac('edge')
    col = M.mixc(M.mul(e, 0.45), col, M.mul3(col, (0.78, 0.68, 0.54)))
    if slot:
        t = M.N.new('ShaderNodeTexImage')
        t.name = t.label = slot
        im = bpy.data.images.load(os.path.join(K.OWN, fname or slot + '.png'), check_existing=True)
        im.name = slot
        t.image, t.interpolation, t.extension = im, 'Cubic', 'EXTEND'
        M.L.new(uv, t.inputs['Vector'])
        col = M.mul3(col, t.outputs[0])
    M.bump(M.add(M.mul(h, 0.7), M.mul(f, 0.5)), 0.00012 * fibre, 0.55)
    m = M.done(col, 0.90, 0.0, {'Specular IOR Level': 0.28, 'Sheen Weight': 0.08 * fibre})
    if thin:
        tr = M.N.new('ShaderNodeBsdfTranslucent')
        M.put(tr.inputs['Color'], col)
        mx = M.N.new('ShaderNodeMixShader')
        mx.inputs[0].default_value = thin
        M.L.new(M.bsdf.outputs[0], mx.inputs[1])
        M.L.new(tr.outputs[0], mx.inputs[2])
        M.L.new(mx.outputs[0], M.out.inputs[0])
    return m


def grid(nu, nv, off=0):
    i = np.arange(nu * nv).reshape(nv, nu) + off
    return np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)


# -------------------------------------------------------------------------------------------------------- letter ---

def letter(c):
    W, H, T = 0.148, 0.105, 0.00042
    g = np.random.default_rng(21)
    k = 34
    q = np.concatenate([[0, .00018, .0005, .0010, .0018, .003], np.linspace(.005, W / 2 - .0012, k), [W / 2 - .0005, W / 2]])
    s = np.concatenate([-q[:0:-1], q])                                  # arc length from the crease
    t = np.concatenate([[0, .0006], np.linspace(.0016, H - .0016, 30), [H - .0006, H]]) - H / 2
    ns, nt = len(s), len(t)
    ph = g.uniform(0, 6.28, 8)

    def shape(ang):
        """each leaf turned up by ang at the crease, relaxing outward; the crease itself a tight round"""
        a = np.abs(s)
        th = ang * (1 - np.exp(-(a / 0.0011) ** 2)) - (0.045 + 0.20 * ang) * (a / (W / 2)) ** 1.4
        ds = np.diff(np.concatenate([[0], a[ns // 2:]]))
        thh = th[ns // 2:]
        x = np.cumsum(np.cos(thh) * ds)
        z = np.cumsum(np.sin(thh) * ds)
        x, z = np.concatenate([-x[:0:-1], x]), np.concatenate([z[:0:-1], z])
        S, Tt = np.meshgrid(s, t)
        X, Z = np.tile(x, (nt, 1)), np.tile(z, (nt, 1))
        u = np.abs(S) / (W / 2)
        Z = Z + 0.0007 * np.sin(Tt * 46 + ph[0] + S * 9) * u + 0.0011 * np.sin(Tt * 21 + ph[1]) * u ** 2 * np.sign(S) + 0.0010 * u ** 2 * (Tt / H) * 2
        # hands made it: its edges are not ruled
        Y = Tt + 0.00022 * np.sin(S * 210 + ph[2]) * (np.abs(Tt) / (H / 2)) ** 8 + 0.0003 * np.sin(S * 47 + ph[3]) * (np.abs(Tt) / (H / 2)) ** 8
        X = X + np.sign(S) * 0.00020 * np.sin(Tt * 190 + ph[4]) * u ** 10
        th2 = np.tile(np.concatenate([-th[:0:-1][:0], th]), (nt, 1)) if False else np.tile(np.where(s < 0, -th, th), (nt, 1))
        Nx, Nz = -np.sin(th2), np.cos(th2)
        A = np.stack([X, Y, Z + T + 0.0002], -1).reshape(-1, 3)
        B = np.stack([X - Nx * T, Y, Z + 0.0002 + T - Nz * T], -1).reshape(-1, 3)
        return A, B
    A, B = shape(math.radians(9.5))
    F = grid(ns, nt)
    n = ns * nt
    ids = np.arange(n).reshape(nt, ns)
    ring = np.concatenate([ids[0, :-1], ids[:-1, -1], ids[-1, :0:-1], ids[:0:-1, 0]])
    E = np.stack([ring, ring + n, np.roll(ring, -1) + n, np.roll(ring, -1)], -1)
    S, Tt = np.meshgrid(s, t)
    uv = np.stack([S / W + .5, Tt / H + .5], -1).reshape(-1, 2)
    ed = np.exp(-np.minimum(W / 2 - np.abs(S), H / 2 - np.abs(Tt)) / 0.0011).reshape(-1)
    ed = np.maximum(ed, 0.85 * np.exp(-(np.abs(S) / 0.0006) ** 1.0).reshape(-1))
    mb = MB()
    mb.add(np.concatenate([A, B]), np.concatenate([F, F[:, ::-1] + n, E]), uv=np.concatenate([uv, uv]), mat=np.concatenate([np.zeros(len(F), int), np.ones(len(F) + len(E), int)]), edge=np.concatenate([ed, ed]))
    tone = (0.735, 0.665, 0.520)
    o = mb.build('letter', [m_paper('wk.letter_inside', tone, 'LETTER_TEXT', 1.6), m_paper('wk.letter_outside', tone, None, 1.6)], c, custom_normals=False, sharp=70)
    o.shape_key_add(name='Basis')
    sk = o.shape_key_add(name='closing')
    A2, B2 = shape(math.radians(52))
    sk.data.foreach_set('co', np.concatenate([A2, B2]).astype(np.float32).ravel())
    sk.value = 0.0
    return o


# ------------------------------------------------------------------------------------------------------ book_149 ---

def book(c):
    W, H = 0.150, 0.2125
    g = np.random.default_rng(149)
    cloth = K.Mat('wk.book149_cloth')
    P = cloth.obj()
    v = cloth.mapping(P, (3.33, 3.33, 3.33))
    d = cloth.gray(cloth.set('book_pattern_2k', 'disp', v, box=True))
    n = cloth.noise(P, 30.0, 5.0)
    e = cloth.fac('edge')
    col = cloth.value(cloth.rgb((0.040, 0.060, 0.088)), cloth.add(cloth.lin(d, 0.3, 0.7, 0.72, 1.25), cloth.mul(cloth.sub(n, 0.5), 0.35)))
    col = cloth.mixc(cloth.mul(cloth.mul(e, cloth.sm(cloth.noise(P, 260.0, 5.0), 0.48, 0.66)), 0.55), col, (0.145, 0.150, 0.150, 1))
    cloth.bump(d, 0.00022, 0.7)
    mc = cloth.done(col, 0.82, 0.0, {'Sheen Weight': 0.15})
    tone = (0.700, 0.640, 0.515)
    mp = m_paper('wk.book149_leaf', tone, None, 0.6, thin=0.18)
    ml, mr = m_paper('wk.book149_left', tone, 'PAGE_LEFT', 0.6), m_paper('wk.book149_right', tone, 'PAGE_RIGHT', 0.6)
    # the case: two boards flat on the bench, a hollow back between them
    parts = []
    hb, wb, tb = 0.2195, 0.1535, 0.0030
    for sx in (-1, 1):
        b = K.rbox('bd', (wb, hb, tb), 0.0011, mc, c, loc=(sx * (0.0305 + wb / 2), 0, tb / 2), seg=3)
        V = np.array([q.co for q in K.apply(b).data.vertices])
        ed = np.maximum(np.exp(-(wb / 2 - np.abs(V[:, 0])) / 0.0016), np.exp(-(hb / 2 - np.abs(V[:, 1])) / 0.0016))
        b.data.attributes.new('edge', 'FLOAT', 'POINT').data.foreach_set('value', ed.astype(np.float32))
        parts.append(b)
        # the paste-down, a hair proud of the cloth
        pd = K.rbox('pd', (wb - 0.009, hb - 0.008, 0.0004), 0.0001, mp, c, loc=(sx * (0.0305 + wb / 2 - 0.002), 0, tb + 0.0001), seg=1)
        parts.append(pd)
    xs = np.linspace(-0.0315, 0.0315, 33)
    zc = 0.0008 + 0.0022 * np.exp(-((np.abs(xs) - 0.0315) / 0.0035) ** 2) + 0.0006 * np.cos(xs / 0.0315 * math.pi / 2)
    mb = MB()
    ys = np.array([-hb / 2, -hb / 2 + .001, 0, hb / 2 - .001, hb / 2])
    X, Y = np.meshgrid(xs, ys)
    Va = np.stack([X, Y, np.tile(zc, (5, 1))], -1).reshape(-1, 3)
    mb.add(Va, grid(33, 5), edge=0.0)
    mb.add(Va - np.array([0, 0, .0007]), grid(33, 5)[:, ::-1], edge=0.0)
    parts.append(mb.build('sp', [mc], c, custom_normals=False))
    # the leaves: every one a sheet of its own length, bending out of the gutter and lying on the one below; between their edges
    # the block itself, a hair back, so what shows between two leaves is paper and not dark
    mb = MB()
    wall = MB()
    bk = K.Mat('wk.book149_block')
    bu, bv, _ = bk.sep(bk.uv('UVMap'))
    ln = bk.noise(bk.comb(bk.mul(bu, 14.0), bk.mul(bv, 2100.0), 0.0), 1.0, 4.0, rough=0.72)
    cl_ = bk.noise(bk.obj(), 40.0, 4.0)
    mbk = bk.done(bk.value(bk.rgb((0.62, 0.545, 0.415)), bk.add(bk.lin(ln, 0.25, 0.75, 0.70, 1.12), bk.mul(bk.sub(cl_, 0.5), 0.25))), 0.93)
    nv = 9
    vv = np.linspace(-.5, .5, nv)
    xx = np.concatenate([np.linspace(0, .012, 14), np.linspace(.012, .040, 12)[1:], np.linspace(.040, .200, 22)[1:]])
    for side, hs, N in ((-1, 0.0170, 48), (1, 0.0262, 70)):
        topz = 0.0032 + hs + (0.0020 if side < 0 else 0.0024) * np.exp(-((xx - 0.023) / 0.025) ** 2) - (hs + 0.0032 - 0.0125) * np.exp(-(xx / (0.0066 if side < 0 else 0.0072)) ** 1.15)
        base = np.where(xx < 0.028, 0.0036 + 0.0066 * (1 - (np.minimum(xx, .028) / 0.028) ** 1.6), 0.0036)
        rows = []
        for i in range(N):
            f = (i + 0.5) / N
            is_top = i == N - 1
            z = base + (topz - base) * f
            xa = (1 - f) * 0.0262 * (0.95 if side > 0 else 0.82)
            lift = 0.0
            k = N - 1 - i
            if k < 9:                    # the last few stand off one another
                amp = {-1: (0.0098, 0.0080, 0.0049, 0.0040, 0.0025, 0.0018, 0.0011, 0.0006, 0.0003), 1: (0.0020, 0.0014, 0.0010, 0.0008, 0.0006, 0.0004, 0.0003, 0.0002, 0.0001)}[side][k]
                lift = amp * (xx / W) ** 2.2
            z = z + lift + (0.00010 * np.sin(xx * 60 + i * 1.7) * f if k > 9 else 0.00022 * (1 - k / 10) * np.clip(xx / 0.02, 0, 1))
            m0 = xx >= xa - 1e-9
            x_, z_ = np.concatenate([[xa], xx[m0]]), np.concatenate([[np.interp(xa, xx, z)], z[m0]])
            L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x_), np.diff(z_)))])
            wl = W + (g.normal(0, 0.00016) if k < 7 else -0.0006)
            m = L < wl
            x_, z_, L = np.append(x_[m], np.interp(wl, L, x_)), np.append(z_[m], np.interp(wl, L, z_)), np.append(L[m], wl)
            tt = np.linspace(0, wl, 36)
            rows.append(np.stack([np.interp(tt, L, x_), np.interp(tt, L, z_)], -1))
            nu = len(x_)
            nvv = 25 if is_top or k < 3 else 5
            vl = np.linspace(-.5, .5, nvv)
            U, Vv = np.meshgrid(np.arange(nu), vl)
            Z = np.tile(z_, (nvv, 1))
            curl = 0.0
            if side < 0 and k < 3:
                curl = 0.0045 * (3 - k) / 3 * np.clip((Vv + .5) - .55, 0, 1) ** 2 * 4 * (np.tile(L, (nvv, 1)) / W) ** 4        # a corner that has been turned often
            if k < 3:
                Z = Z + 0.00035 * (1 + np.sin(Vv * 9 + 1 + side)) * (1 - k / 3) * (np.tile(L, (nvv, 1)) / W) ** 1.2
            Z = Z + curl
            hh = H + (g.normal(0, 0.00016) if k < 7 else -0.0012)
            yo = g.normal(0, 0.00012) if k < 7 else 0.0
            A = np.stack([side * np.tile(x_, (nvv, 1)), Vv * hh + yo, Z], -1).reshape(-1, 3)
            Fq = grid(nu, nvv)
            if side < 0:
                Fq = Fq[:, ::-1]
            u = np.tile(L / W, (nvv, 1))
            uv = np.stack([u if side > 0 else 1 - u, Vv + .5], -1).reshape(-1, 2)
            dl = np.minimum(W - np.tile(L, (nvv, 1)), H * (.5 - np.abs(Vv)))
            ed = np.exp(-dl / 0.0022).reshape(-1) * 0.8
            gut = np.exp(-np.tile(L, (nvv, 1)) / 0.006).reshape(-1) * 0.7
            mb.add(A, Fq, uv=uv, mat=(1 if side < 0 else 2) if is_top else 0, edge=np.maximum(ed, gut))
        R = np.array(rows)                                               # (leaves, along, xz)
        nl, nt_ = R.shape[:2]
        for yy_ in (-H / 2 + 0.00012, H / 2 - 0.00012):
            Vw = np.stack([side * R[..., 0], np.full((nl, nt_), yy_), R[..., 1]], -1).reshape(-1, 3)
            wall.add(Vw, grid(nt_, nl), uv=np.stack([np.tile(np.linspace(0, W, nt_), nl), np.repeat(np.arange(nl) * 0.00037, nt_)], -1))
        ex, ez = R[:, -1, 0] + 0.00045, R[:, -1, 1]
        Vw = np.stack([np.repeat(side * ex, 2), np.tile([-H / 2 + .0001, H / 2 - .0001], nl), np.repeat(ez, 2)], -1)
        wall.add(Vw, grid(2, nl), uv=np.stack([np.tile([0, H], nl), np.repeat(np.arange(nl) * 0.00037, 2)], -1))
    lv = mb.build('lv', [mp, ml, mr], c, custom_normals=False)
    wl_ = wall.build('wl', [mbk], c, custom_normals=False)
    # a ribbon laid down the gutter and out over the tail
    rb = K.Mat('wk.book149_ribbon')
    rm = rb.done(rb.rgb((0.24, 0.155, 0.055)), 0.55, 0.0, {'Sheen Weight': 0.5})
    p = K.catmull([(-0.004, H / 2 + 0.002, 0.0140), (-0.003, H / 2 - 0.01, 0.0148), (-0.002, 0.03, 0.0146), (-0.0035, -0.05, 0.0148), (-0.003, -H / 2 + 0.008, 0.0146), (-0.006, -H / 2 - 0.004, 0.0120), (-0.016, -H / 2 - 0.018, 0.0036), (-0.030, -H / 2 - 0.034, 0.0006), (-0.038, -H / 2 - 0.052, 0.0008)], 9)
    V, F, uv, _ = K.sweep_np(p, np.array([(-.0026, 0), (.0026, 0), (.0026, .00025), (-.0026, .00025)]), up=(0, 0, 1))
    mb = MB()
    mb.add(V, F, uv=uv)
    r = mb.build('rb', [rm], c, custom_normals=False)
    K.fix_normals(r)
    return K.join(parts + [lv, wl_, r], 'book_149', c)


# ----------------------------------------------------------------------------------------------------- newspaper ---

def newspaper(c):
    W, H = 0.372, 0.298
    g = np.random.default_rng(1221)
    nx, ny = 64, 46
    u = np.linspace(-.5, .5, nx)
    ph = g.uniform(0, 6.28, 10)

    def wave(x, y):
        return 0.0011 * np.sin(x * 23 + ph[0] + y * 7) + 0.0009 * np.sin(y * 31 + ph[1] - x * 11) + 0.0007 * np.sin(x * 61 + y * 40 + ph[2]) + 0.0016 * np.exp(-(x / 0.010) ** 2)
    front = m_paper('wk.news_front', (0.52, 0.475, 0.385), 'NEWS_FRONT', 1.2)
    leaf = m_paper('wk.news_leaf', (0.50, 0.455, 0.365), None, 1.2)
    K_ = 7
    mb = MB()
    for k in range(K_):
        # k 0 outermost: over the bench, round the fold, back over everything
        zt, zb = 0.0066 - k * 0.00048, 0.0004 + k * 0.00040
        r = (zt - zb) / 2
        sx, sy = g.normal(0, .0012), abs(g.normal(0, .0016))
        lb, lt = H - 0.004 - g.uniform(0, .003) + sy, H - g.uniform(0, .0035) * (k > 0)
        yb = np.linspace(lb, 0.004, 14)
        a = np.linspace(-math.pi / 2, math.pi / 2, 9)[1:-1]
        yt = np.linspace(0.004, lt, ny)
        y = np.concatenate([yb, 0.004 - (r + 0.0012) * np.cos(a), yt])
        z = np.concatenate([np.full(14, zb), (zt + zb) / 2 + r * np.sin(a), np.full(ny, zt)])
        X, Y = np.meshgrid(u * W + sx, y)
        Z = np.tile(z[:, None], (1, nx))
        top = np.arange(len(y)) >= 14 + len(a)
        wv = wave(X, Y) * np.where(top[:, None], 1.0, 0.0) * np.clip(Y / 0.03, 0, 1)
        edge_up = 0.0045 * np.clip((Y / H - .80) / .2, 0, 1) ** 2 * (0.6 + .4 * np.sin(X * 14 + k)) * (1 - k / K_ * .8) + 0.0040 * np.clip((X / W - .30) / .2, 0, 1) ** 2 * (1 - k / K_)
        Z = Z + np.maximum(wv, -0.0008) + np.where(top[:, None], edge_up, 0)
        V = np.stack([X, Y - H / 2, Z], -1).reshape(-1, 3)
        F = grid(nx, len(y))
        nF = len(F)
        rows = np.repeat(np.arange(len(y) - 1), nx - 1)
        mt = np.where((rows >= 14 + len(a)) & (k == 0), 0, 1)
        uv = np.stack([np.tile(u + .5, len(y)), np.repeat((y - 0.004 + 0.004) / H, nx)], -1)
        dl = np.minimum(W / 2 - np.abs(X - sx), np.abs(Y - lt))
        ed = np.exp(-dl / 0.003).reshape(-1)
        fold = np.exp(-(np.abs(Y) / 0.004)).reshape(-1) * 0.7
        mb.add(V, F, uv=uv, mat=mt, edge=np.maximum(ed, fold))
    o = mb.build('newspaper', [front, leaf], c, custom_normals=False, sharp=75)
    return o


# -------------------------------------------------------------------------------------------------------- pencils ---

def pencil_mesh(name, L, col, c, sharp=0.021, gilt=True, seed=0):
    """six-sided, its paint scalloped where the knife's cone cut it, a graphite point; lying along +X, point at x 0, axis at z = its flat"""
    ap, n = 0.0035, 96                                          # across-flats radius
    a = np.arange(n) * 2 * math.pi / n
    m = (a + math.pi / 6) % (math.pi / 3) - math.pi / 6
    hexr = np.minimum(ap / np.cos(m), ap * 1.105)
    xs = np.concatenate([np.linspace(0.0, 0.0060, 10), np.linspace(0.0060, sharp + 0.006, 60)[1:], np.linspace(sharp + 0.006, L - 0.0012, 26)[1:], [L - 0.0006, L - 0.0002, L]])
    tipr = 0.00032
    cone = tipr + xs * (ap * 1.03 - tipr) / sharp
    cap = np.where(xs > L - 0.0012, np.sqrt(np.clip(1 - ((xs - (L - 0.0012)) / 0.00125) ** 2, 0.02, 1)), 1.0)
    R = np.minimum(np.tile(cone[:, None], (1, n)), hexr[None] * cap[:, None])
    cutd = (np.tile(cone[:, None], (1, n)) - hexr[None]) * 1000                     # mm: below 0 the wood shows
    V = np.stack([np.tile(xs[:, None], (1, n)), R * np.cos(a), R * np.sin(a)], -1)
    V[..., 2] += ap
    i = np.arange(len(xs) * n).reshape(len(xs), n)
    F = np.stack([i[:-1], np.roll(i, -1, 1)[:-1], np.roll(i, -1, 1)[1:], i[1:]], -1).reshape(-1, 4)
    mb = MB()
    uv = np.stack([np.tile(xs[:, None], (1, n)), np.tile(a[None], (len(xs), 1))], -1).reshape(-1, 2)
    mb.add(V.reshape(-1, 3), F, uv=uv, cut=cutd.reshape(-1))
    e = V[-1]
    vc = np.concatenate([[e.mean(0)], e])
    mb.add(vc, np.array([(0, k + 1, (k + 1) % n + 1) for k in range(n)]), uv=np.tile((L, 0.), (n + 1, 1)), cut=np.concatenate([[-5], np.full(n, -4.0)]))
    M = K.Mat(name + '_mat')
    u, t, _ = M.sep(M.uv('UVMap'))
    P = M.obj()
    cut = M.fac('cut')
    nz = M.noise(P, 900.0, 3.0)
    ck = M.sm(M.add(cut, M.mul(M.sub(nz, 0.5), 0.14)), -0.010, 0.012)
    wood = M.mixc(M.noise(P, 500.0, 4.0, stretch=(0.05, 1, 1)), (0.46, 0.26, 0.135, 1), (0.31, 0.155, 0.075, 1))
    wd = M.N.new('ShaderNodeValue').outputs[0]
    paint = M.mixc(M.sm(M.noise(P, 340.0, 4.0), 0.60, 0.70), (*col, 1), (0.40, 0.25, 0.13, 1))
    if gilt:
        gl = M.mul(M.sm(u, L - 0.050, L - 0.0495), M.inv(M.sm(u, L - 0.0100, L - 0.0095)))
        lt = M.mul(M.sm(M.noise(M.comb(M.mul(u, 1400.0), M.mul(t, 7.0), 0.0), 1.0, 0.0), 0.50, 0.56), M.mul(M.sm(t, 1.32, 1.36), M.inv(M.sm(t, 1.78, 1.82))))
        paint = M.mixc(M.mul(M.mul(gl, lt), 0.8), paint, (0.55, 0.37, 0.13, 1))
        bd = M.mx(M.mul(M.sm(u, L - 0.0085, L - 0.0083), M.inv(M.sm(u, L - 0.0065, L - 0.0063))), M.mul(M.sm(u, L - 0.0055, L - 0.0053), M.inv(M.sm(u, L - 0.0047, L - 0.0045))))
        paint = M.mixc(bd, paint, (0.55, 0.38, 0.14, 1))
    gra = M.inv(M.sm(M.add(u, M.mul(M.sub(nz, 0.5), 0.0006)), 0.0062, 0.0067))
    endg = M.sm(cut, -4.4, -4.9)
    core = M.mul(M.sm(u, L - 0.0001, L), M.inv(M.sm(M.m('SQRT', M.add(M.m('POWER', M.sep(P)[1], 2.0), M.m('POWER', M.sub(M.sep(P)[2], ap), 2.0))), 0.00100, 0.00108)))
    c0 = M.mixc(ck, wood, paint)
    c0 = M.mixc(gra, c0, (0.034, 0.034, 0.037, 1))
    c0 = M.mixc(core, c0, (0.034, 0.034, 0.037, 1))
    del wd, endg
    M.bump(M.add(M.mul(ck, 1.0), M.mul(M.noise(P, 700.0, 3.0, stretch=(1, .2, .2)), M.mul(M.inv(ck), 0.6))), 0.00010, 0.8)
    m = M.done(c0, M.mixf(gra, M.mixf(ck, 0.75, 0.26), 0.34), M.mul(gra, 0.35), {'Coat Weight': M.mul(ck, 0.4), 'Coat Roughness': 0.12})
    return mb.build(name, [m], c, custom_normals=False, sharp=50)


def upright(o, x, y, z, tilt, az, spin=0.0):
    """a stick stood point up (its -X end up) in a pot, leaning `tilt` toward azimuth az, its foot at (x, y, z)"""
    L = max(v.co.x for v in o.data.vertices)
    d = Vector((math.sin(tilt) * math.cos(az), math.sin(tilt) * math.sin(az), math.cos(tilt)))
    X = -d
    Y = X.cross(Vector((0.3, 0.7, 0.1))).normalized()
    Z = X.cross(Y)
    M = Matrix((X, Y, Z)).transposed().to_4x4()
    o.matrix_world = Matrix.Translation(Vector((x, y, z)) + d * L) @ M @ Matrix.Rotation(spin, 4, 'X') @ Matrix.Translation((0, 0, -0.0035))
    return o


# ---------------------------------------------------------------------------------------------- the mug, the jar ---

def brush(name, L, r, hair, hr, hl, col, c, seed, flat=1.0):
    """a paintbrush along +X like the pencils: hairs at x 0, a seamed ferrule, a long turned handle"""
    g = np.random.default_rng(seed)
    x0 = hl
    fer = 0.030 + 0.6 * hr
    pr = [(0.0, L), (r * 0.42, L - 0.0008), (r * 0.52, L - 0.006), (r * 0.62, L - 0.05), (r * 1.0, x0 + fer + 0.055), (r * 1.18, x0 + fer + 0.024), (r * 1.02, x0 + fer + 0.004), (r * 0.95, x0 + fer - 0.004), (0.0, x0 + fer - 0.004)]
    Hd = K.Mat(name + '_handle')
    P = Hd.obj()
    n = Hd.noise(P, 110.0, 5.0)
    k = Hd.sm(n, 0.62, 0.68)
    hm = Hd.done(Hd.mixc(k, (*col, 1), (0.36, 0.22, 0.11, 1)), Hd.mixf(k, 0.22, 0.7), 0.0, {'Coat Weight': 0.5, 'Coat Roughness': 0.1})
    h = K.lathe('bh', pr, hm, c, seg=24, sharp=60)
    ni = K.Mat('wk.ferrule_nickel') if 'wk.ferrule_nickel' not in bpy.data.materials else None
    if ni:
        q = ni.noise(ni.obj(), 160.0, 5.0)
        nm = ni.done(ni.mixc(ni.sm(q, .4, .7), (0.46, 0.44, 0.40, 1), (0.20, 0.17, 0.14, 1)), ni.lin(q, .2, .8, .22, .48), 1.0)
    else:
        nm = bpy.data.materials['wk.ferrule_nickel']
    f = K.lathe('bf', [(r * 1.0, x0 + fer), (r * 1.03, x0 + fer - 0.0006), (r * 1.03, x0 + fer - 0.004), (r * 1.09, x0 + fer - 0.0048), (r * 1.09, x0 + fer - 0.0062), (r * 1.03, x0 + fer - 0.007), (r * 1.03, x0 + fer - 0.010), (r * 1.09, x0 + fer - 0.0108), (r * 1.09, x0 + fer - 0.0122), (r * 1.02, x0 + fer - 0.013), (hr * 1.04, x0 + 0.001), (hr * 1.0, x0), (hr * 0.8, x0 + 0.0004)], nm, c, seg=32, sharp=45)
    Hm = K.Mat(name + '_hair')
    ra = Hm.fac('rnd')
    tp = Hm.fac('tip')
    cc = Hm.mixc(ra, (*[v * 0.6 for v in hair], 1), (*[min(1, v * 1.45) for v in hair], 1))
    cc = Hm.mixc(Hm.mul(tp, 0.65), cc, (0.028, 0.040, 0.060, 1))
    m2 = Hm.done(cc, 0.42, 0.0, {'Specular IOR Level': 0.5})
    mb = MB()
    nh = int(260 * max(1, hr / 0.004))
    for i in range(nh):
        q, a = math.sqrt(g.random()), g.uniform(0, 6.283)
        y, z = q * hr * 0.94 * math.cos(a), q * hr * 0.94 * math.sin(a)
        ll = hl * (1 - 0.30 * q ** 2) * g.uniform(0.86, 1.02)
        pts = []
        for t in (0.0, .18, .45, .75, 1.0):                         # out of the ferrule's mouth, a belly, then in to the point
            k = (0.90 + 0.42 * math.sin(math.pi * min(1.0, t * 0.95 + 0.03)) ** 1.1) * (1 - 0.72 * t ** 2.4)
            pts.append((x0 + 0.004 - (ll + 0.004) * t, y * k + g.normal(0, .00012) * t * 2, z * k + g.normal(0, .00012) * t * 2))
        rad = 0.00011
        V = []
        for j, p in enumerate(pts):
            w = rad * (1 - 0.7 * j / 4)
            for b in range(3):
                V.append((p[0], p[1] + w * math.cos(b * 2.094), p[2] + w * math.sin(b * 2.094)))
        F = [(j * 3 + b, j * 3 + (b + 1) % 3, (j + 1) * 3 + (b + 1) % 3, (j + 1) * 3 + b) for j in range(4) for b in range(3)]
        mb.add(np.array(V), np.array(F), rnd=g.random(), tip=np.repeat([0, .1, .35, .8, 1.0], 3))
    hh = mb.build('hr', [m2], c, custom_normals=False)
    for o in (h, f):
        o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Y'))
        K.fix_normals(o)
    if flat != 1.0:
        for o in (hh, f):
            o.data.transform(Matrix.Diagonal((1, 1.5, flat, 1)))
    return K.join([h, f, hh], name, c)


def mug(c):
    M = K.Mat('wk.mug_enamel')
    P = M.obj()
    X, Y, Z = M.sep(P)
    n = M.noise(P, 60.0, 6.0, rough=0.6)
    m = M.noise(P, 14.0, 4.0)
    rim = M.sm(Z, 0.0818, 0.0824)
    r2 = M.m('SQRT', M.add(M.mul(X, X), M.mul(Y, Y)))
    hd = M.sm(r2, 0.0425, 0.0435)
    k = M.add(M.mul(n, 0.7), M.mul(m, 0.45))
    ch = M.mx(M.mul(M.mx(rim, M.inv(M.sm(Z, 0.001, 0.006))), M.sm(k, 0.60, 0.615)), M.sm(k, 0.79, 0.80))
    rs = M.mul(M.mx(M.mul(M.mx(rim, M.inv(M.sm(Z, 0.001, 0.008))), M.sm(k, 0.555, 0.60)), M.sm(k, 0.762, 0.79)), M.inv(ch))
    col = M.mixc(rim, (0.63, 0.60, 0.51, 1), (0.018, 0.034, 0.075, 1))
    drip = M.mul(M.sm(M.noise(P, 34.0, 4.0, stretch=(1, 1, 0.16)), 0.62, 0.66), M.inv(rim))
    col = M.mixc(M.mul(drip, 0.85), col, (0.050, 0.075, 0.11, 1))
    col = M.mixc(M.mul(M.sm(m, 0.45, 0.8), 0.35), col, M.mul3(col, (0.70, 0.60, 0.46)))
    col = M.mixc(rs, col, (0.19, 0.075, 0.032, 1))
    col = M.mixc(ch, col, (0.022, 0.017, 0.015, 1))
    del hd
    M.bump(M.inv(ch), 0.0004, 0.7)
    em = M.done(col, M.mixf(ch, M.lin(n, .2, .8, .10, .24), 0.75), 0.0, {'Coat Weight': 0.4, 'Coat Roughness': 0.05})
    R = 0.0400
    pr = [(0.0, 0.0012), (0.030, 0.0012), (0.0365, 0.0004), (0.0385, 0.0014), (0.0396, 0.0042), (R, 0.010), (R + 0.0008, 0.050), (R + 0.0012, 0.0795), (R + 0.0020, 0.0815), (R + 0.0030, 0.0830), (R + 0.0026, 0.0846), (R + 0.0012, 0.0850), (R + 0.0002, 0.0842), (R + 0.0000, 0.0820), (R - 0.0002, 0.0500), (R - 0.0012, 0.010), (R - 0.0040, 0.0042), (0.0, 0.0034)]
    b = K.lathe('mb', pr, em, c, seg=72, sharp=60)
    hp = K.catmull([(R + 0.0004, 0, 0.0700), (R + 0.0120, 0, 0.0735), (R + 0.0245, 0, 0.0640), (R + 0.0270, 0, 0.0450), (R + 0.0195, 0, 0.0265), (R + 0.0070, 0, 0.0170), (R - 0.0002, 0, 0.0160)], 9)
    V, F, uv, _ = K.sweep_np(hp, np.array([(math.cos(t) * .0062, math.sin(t) * .0022) for t in np.linspace(0, 2 * math.pi, 16, endpoint=False)]), up=(0, 1, 0))
    q = MB()
    q.add(V, F, uv=uv)
    h = q.build('mh', [em], c, custom_normals=False)
    K.fix_normals(h)
    parts = [b, h]
    spec = [('b1', 0.255, 0.0042, (0.16, 0.080, 0.035), 0.0034, 0.024, (0.012, 0.022, 0.050), 1.0), ('b2', 0.235, 0.0050, (0.42, 0.33, 0.21), 0.0060, 0.030, (0.32, 0.18, 0.075), 0.55),
            ('b3', 0.270, 0.0036, (0.10, 0.050, 0.025), 0.0024, 0.019, (0.030, 0.012, 0.010), 1.0), ('b4', 0.215, 0.0062, (0.36, 0.27, 0.16), 0.0085, 0.036, (0.22, 0.12, 0.05), 0.45), ('b5', 0.245, 0.0040, (0.20, 0.12, 0.06), 0.0040, 0.026, (0.014, 0.034, 0.026), 1.0)]
    for i, (nm, L, r, hair, hr, hl, col_, fl) in enumerate(spec):
        o = brush(nm, L, r, hair, hr, hl, col_, c, 40 + i, fl)
        az = 0.6 + i * 1.28
        tl = math.radians((13, 16, 9, 15, 12)[i])
        ft = 0.028
        upright(o, -ft * math.cos(az) * 0.80, -ft * math.sin(az) * 0.80, 0.0042, tl, az, i * 1.1)
        parts.append(o)
    return K.join(parts, 'mug_brushes', c)


def glass_mat(name, tint=(0.93, 0.97, 0.955)):
    """thin clear glass: what is behind it, and the room's reflections"""
    M = K.Mat(name)
    for q in list(M.N):
        if q.type != 'OUTPUT_MATERIAL':
            M.N.remove(q)
    tr, gl = M.N.new('ShaderNodeBsdfTransparent'), M.N.new('ShaderNodeBsdfGlossy')
    tr.inputs['Color'].default_value = (*tint, 1)
    gl.inputs['Roughness'].default_value = 0.035
    lw = M.N.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.18
    f = M.add(0.03, M.mul(M.m('POWER', lw.outputs['Facing'], 3.0), 0.62))
    sm = M.mul(M.sm(M.noise(M.obj(), 38.0, 5.0), 0.52, 0.8), 0.10)
    df = M.N.new('ShaderNodeBsdfDiffuse')
    df.inputs['Color'].default_value = (0.6, 0.56, 0.48, 1)
    a, b = M.N.new('ShaderNodeMixShader'), M.N.new('ShaderNodeMixShader')
    M.L.new(sm, a.inputs[0])
    M.L.new(tr.outputs[0], a.inputs[1])
    M.L.new(df.outputs[0], a.inputs[2])
    M.L.new(f, b.inputs[0])
    M.L.new(a.outputs[0], b.inputs[1])
    M.L.new(gl.outputs[0], b.inputs[2])
    M.L.new(b.outputs[0], M.out.inputs[0])
    M.mat.surface_render_method = 'BLENDED'
    M.mat.use_transparent_shadow = True
    return M.mat


def jar(c):
    g = np.random.default_rng(5)
    R = 0.0390
    pr = [(0.0, 0.0030), (0.026, 0.0020), (0.0340, 0.0002), (0.0375, 0.0014), (R, 0.0058), (R, 0.0880), (R - 0.0010, 0.0935), (R - 0.0048, 0.0985), (R - 0.0055, 0.1015), (R - 0.0040, 0.1030), (R - 0.0040, 0.1050), (R - 0.0052, 0.1062), (R - 0.0052, 0.1090), (R - 0.0038, 0.1102), (R - 0.0038, 0.1125), (R - 0.0055, 0.1145), (R - 0.0078, 0.1140), (R - 0.0085, 0.1115),
          (R - 0.0085, 0.0995), (R - 0.0048, 0.0925), (R - 0.0028, 0.0870), (R - 0.0028, 0.0085), (R - 0.0060, 0.0062), (0.0, 0.0070)]
    j = K.lathe('jar_glass', pr, glass_mat('wk.jar_glass'), c, seg=64, sharp=60)
    ps = []
    cols = [(0.010, 0.018, 0.040), (0.24, 0.155, 0.040), (0.012, 0.030, 0.022), (0.030, 0.010, 0.012), (0.014, 0.014, 0.016), (0.30, 0.20, 0.10), (0.020, 0.036, 0.062)]
    for i, col in enumerate(cols):
        L = g.uniform(0.112, 0.178)
        o = pencil_mesh(f'jp{i}', L, col, c, sharp=g.uniform(0.017, 0.025), gilt=i % 3 != 2, seed=i)
        az = 0.3 + i * 0.898 + g.normal(0, .1)
        tl = math.asin(min(.36, 0.056 / 0.112 * g.uniform(.55, .98)))
        upright(o, -0.029 * math.cos(az), -0.029 * math.sin(az), 0.0085, tl, az, g.uniform(0, 6))
        ps.append(o)
    p = K.join(ps, 'jar_pencils', c)
    j.parent = p
    return p


def ink(c):
    R = 0.0
    del R
    M = K.Mat('wk.ink')
    im = M.done(M.rgb((0.004, 0.006, 0.014)), 0.06, 0.0, {'Coat Weight': 0.6})
    gm = glass_mat('wk.ink_glass', (0.80, 0.90, 0.88))
    b = K.prism('ib', [(x, y) for x, y in ((-.0225, -.0225), (.0225, -.0225), (.0225, .0225), (-.0225, .0225))], 0.034, gm, c, bevel=0.0045, seg=4)
    nk = K.lathe('in', [(0.0135, 0.0325), (0.0118, 0.0355), (0.0112, 0.0380), (0.0112, 0.0440), (0.0128, 0.0452), (0.0128, 0.0470), (0.0112, 0.0480), (0.0096, 0.0475), (0.0092, 0.0360)], gm, c, seg=36)
    i = K.prism('ii', [(x, y) for x, y in ((-.0200, -.0200), (.0200, -.0200), (.0200, .0200), (-.0200, .0200))], 0.021, im, c, bevel=0.003, loc=(0, 0, 0.0030))
    ck = K.Mat('wk.cork')
    n = ck.noise(ck.obj(), 420.0, 4.0)
    ck.bump(n, 0.0006)
    cm = ck.done(ck.mixc(n, (0.36, 0.22, 0.11, 1), (0.14, 0.075, 0.035, 1)), 0.9)
    k = K.lathe('ik', [(0, 0.0), (0.0090, 0.0), (0.0104, 0.0010), (0.0110, 0.0135), (0.0102, 0.0146), (0, 0.0148)], cm, c, seg=28)
    k.rotation_euler, k.location = (0, math.radians(86), 0.5), (0.034, -0.012, 0.0108)
    o = K.join([i, k], 'ink_bottle', c)
    g_ = K.join([b, nk], 'ink_bottle_glass', c)
    g_.parent = o
    # the pen: a turned holder, a steel nib still black
    st = K.Mat('wk.nib')
    P = st.obj()
    q = st.sm(st.noise(P, 300.0, 3.0), .35, .6)
    nm = st.done(st.mixc(q, (0.010, 0.012, 0.018, 1), (0.35, 0.34, 0.32, 1)), 0.32, 0.8)
    hw = K.Mat('wk.penholder')
    n = hw.noise(hw.obj(), 260.0, 4.0, stretch=(0.06, 1, 1))
    hm = hw.done(hw.mixc(n, (0.055, 0.020, 0.012, 1), (0.018, 0.008, 0.006, 1)), 0.22, 0.0, {'Coat Weight': 0.5})
    h = K.lathe('ph', [(0, 0.026), (0.0034, 0.0262), (0.0040, 0.030), (0.0046, 0.048), (0.0040, 0.068), (0.0033, 0.090), (0.0026, 0.150), (0.0018, 0.176), (0, 0.178)], hm, c, seg=24)
    f = K.lathe('pf', [(0.0030, 0.0175), (0.0036, 0.0180), (0.0038, 0.0265), (0.0034, 0.0275)], nm, c, seg=24)
    V, F = [], []
    nu, nw = 14, 9
    for a in range(nu):
        t = a / (nu - 1)
        w = 0.0002 + 0.0026 * math.sin(min(1, t * 1.6) * math.pi / 2) ** 1.4
        for b_ in range(nw):
            s = b_ / (nw - 1) * 2 - 1
            an = s * 1.25
            V.append((0.0026 * math.sin(an) * w / 0.0028, 0.0028 * math.cos(an) - 0.0004 - 0.0011 * (1 - t), 0.022 * t))
    for a in range(nu - 1):
        for b_ in range(nw - 1):
            p = a * nw + b_
            F.append((p, p + 1, p + nw + 1, p + nw))
    me = bpy.data.meshes.new('nb')
    me.from_pydata(V, [], F)
    me.shade_smooth()
    me.materials.append(nm)
    nb = bpy.data.objects.new('nb', me)
    K.link(nb, c)
    sd = nb.modifiers.new('s', 'SOLIDIFY')
    sd.thickness = 0.00025
    pen = K.join([h, f, nb], 'dip_pen', c)
    pen.data.transform(Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Rotation(math.pi, 4, 'Z'))
    lo = min(v.co.z for v in pen.data.vertices)
    pen.data.transform(Matrix.Translation((0, 0, -lo)))
    return o, pen


def on_paper(c):
    """what holds the newspaper down"""
    import importlib.util
    sp = importlib.util.spec_from_file_location('tools_lib', os.path.join(K.HERE, 'tools_lib.py'))
    T = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(T)
    m = T.mats()
    p = T.wooden_plane(m, c)
    p.name = 'paper_plane'
    q = T.chisel(m, c, 0.025)
    q.name = 'paper_chisel'
    return p, q


def main():
    K.fresh()
    c = K.coll('on_bench')

    def at(o, x, y, rz=0.0, z=TOP, s=1.0):
        o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Diagonal((s, s, s, 1))
        return o
    at(book(c), -0.455, 0.375, -5)
    at(letter(c), -0.085, 0.300, 8)
    at(pencil_mesh('pencil', 0.168, (0.010, 0.018, 0.042), c), 0.158, 0.196, 171)
    at(newspaper(c), 0.355, 0.430, -9)
    at(mug(c), -1.075, 0.585, 35)
    at(jar(c), -1.185, 0.490, 0)
    b, pen = ink(c)
    at(b, -0.875, 0.515, 7)
    at(pen, -0.930, 0.420, 24)
    p, q = on_paper(c)
    at(p, 0.375, 0.505, 197, z=TOP + 0.0098)
    q.matrix_world = Matrix.Translation((0.385, 0.352, TOP + 0.0178)) @ Matrix.Rotation(math.radians(14), 4, 'Z') @ Matrix.Rotation(math.radians(86.7), 4, 'Y') @ Matrix.Rotation(math.radians(90), 4, 'Z')
    K.save_part('on_bench')


main()
