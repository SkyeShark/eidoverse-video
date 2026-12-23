"""books.py: the west wall: the case, 507 books, ten gaps, nine OUT cards. -> parts/books.blend

Each book is built as it is bound: boards and a rounded spine in one skin (joints, raised bands, the headcaps turned in), the
block of leaves inset three millimetres at the head, a headband. Its spine carries its own painted picture (tex_books.py).
Objects: books_covers, books_leaves (one mesh each), shelf_case, card_1..card_9, empties gap_I, gap_1..gap_9."""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import mats as MT  # noqa: E402
from books_plan import BAY, BAYS, BT, GAPS, IGAP, ROWS, UP, XB, XF, XS, YA, YB  # noqa: E402
from kit import MB, board, frame, place  # noqa: E402

PLAN = json.load(open(os.path.join(K.OWN, 'books_plan.json')))
PAGES = PLAN['pages']


# ----------------------------------------------------------------------------------------------------- materials ---

def m_spines(at):
    M = K.Mat('wk.books_' + at)
    uv = M.uv('UVMap')
    P = M.obj()
    col = M.own(f'books_{at}_diff.jpg', uv, color=True).outputs[0]
    orm = M.sep(M.own(f'books_{at}_orm.jpg', uv).outputs[0])
    M.nmap(M.own(f'books_{at}_normal.jpg', uv).outputs[0], 'UVMap', 1.0)
    f = M.noise(P, 1400.0, 2.0)
    M.bump(f, 0.00005, 0.4)
    ao = M.fac('shade')
    col = M.value(col, M.lin(ao, 0, 1, 0.45, 1.0))
    return M.done(col, orm[0], M.mul(orm[1], 0.85), {'Sheen Weight': 0.06, 'Specular IOR Level': 0.45})


def m_sides():
    """the boards' sides: each book's own cloth, leather or paper, seen only in the gaps and over the tops"""
    M = K.Mat('wk.book_sides')
    uv = M.uv('UVMap')
    r, g, b, a = M.rgba('btint')
    c = M.attr('btint').outputs['Color']
    d = M.gray(M.set('book_pattern_2k', 'disp', M.mapping(uv, (3.33, 3.33, 3.33))))
    n = M.noise(M.obj(), 14.0, 5.0)
    col = M.value(c, M.add(M.lin(d, 0.3, 0.7, 0.85, 1.12), M.mul(M.sub(n, 0.5), 0.5)))
    e = M.fac('edge')
    col = M.mixc(M.mul(e, M.sm(M.noise(M.obj(), 160.0, 4.0), 0.42, 0.62)), col, (0.20, 0.155, 0.10, 1))
    X = M.sep(M.obj())[0]
    deep = M.sm(X, XB + 0.05, XS + 0.004)
    col = M.value(col, M.lin(deep, 0, 1, 0.06, 1.0))
    M.bump(d, 0.0002, 0.5)
    return M.done(col, 0.72, 0.0, {'Specular IOR Level': M.mul(deep, 0.5)})


def m_leaves():
    """the leaves' edges at the head: hundreds of lines, browned toward the air, dust along the middle"""
    M = K.Mat('wk.book_leaves')
    uv = M.uv('UVMap')
    u, v, _ = M.sep(uv)
    r, g, b, a = M.rgba('bvar')
    w = M.noise(M.comb(M.mul(u, 1000.0), M.mul(v, 9.0), M.mul(r, 91.0)), 2.6, 3.0, rough=0.75)
    w2 = M.noise(M.comb(M.mul(u, 1000.0), M.mul(v, 3.0), M.mul(g, 37.0)), 0.7, 3.0)
    base = M.mixc(M.sm(r, 0.1, 0.95), (0.47, 0.385, 0.26, 1), (0.29, 0.205, 0.12, 1))
    col = M.value(base, M.add(M.lin(w, 0.25, 0.75, 0.62, 1.16), M.mul(M.sub(w2, 0.5), 0.5)))
    du = M.mul(M.sm(M.noise(M.obj(), 26.0, 5.0), 0.35, 0.72), 0.45)
    col = M.mixc(du, col, (0.17, 0.145, 0.115, 1))
    deep = M.sm(M.sep(M.obj())[0], XB + 0.05, XS - 0.01)
    col = M.value(col, M.lin(deep, 0, 1, 0.10, 1.0))
    M.bump(w, 0.0005, 0.5)
    return M.done(col, 0.93)


def m_headband():
    M = K.Mat('wk.book_headband')
    u, v, _ = M.sep(M.uv('UVMap'))
    s = M.sm(M.m('SINE', M.mul(u, 3200.0)), -0.2, 0.2)
    r, g, b, a = M.rgba('bvar')
    return M.done(M.mixc(s, (0.42, 0.34, 0.22, 1), M.mixc(M.sm(g, 0.45, 0.55), (0.07, 0.02, 0.02, 1), (0.02, 0.035, 0.05, 1))), 0.8)


def m_case():
    """the case: old dark pine, waxed once, its boards' front edges worn round and pale by hands, dust where no one reaches;
    and in each gap the clean oblong where a book stood until today"""
    M = K.Mat('wk.shelf_wood')
    P = M.obj()
    X, Y, Z = M.sep(P)
    uv = M.uv('UVMap')
    r, g, b, a = M.rgba('bvar')
    v = M.mapping(uv, (2.1, 2.1, 1.0))
    gr = M.set('Wood060_4k', 'diff', v)
    wt = M.gray(M.set('wood_table_worn_4k', 'diff', M.mapping(uv, (1 / 0.55, 1 / 0.55, 1.0))))
    col = M.value(M.mul3(M.hsv(gr.outputs[0], 0.5, 0.72, 0.92), (1.0, 0.90, 0.78)), M.mul(M.lin(wt, 0.02, 0.12, 0.82, 1.16, clamp=True), M.lin(b, 0, 1, 0.78, 1.18)))
    M.nmap(M.set('Wood060_4k', 'normal', v).outputs[0], 'UVMap', 0.22)
    n = M.noise(P, 70.0, 5.0, rough=0.62)
    e = M.fac('edge')
    front = M.sm(X, XF - 0.006, XF - 0.001)
    rub = M.mul(M.add(M.mul(e, 0.7), M.mul(front, 0.40)), M.sm(n, 0.36, 0.66))
    col = M.mixc(M.mul(rub, 0.42), col, (0.205, 0.120, 0.064, 1))
    nx, ny, nz = M.world_nrm()
    du = M.mul(M.mul(M.sm(nz, 0.7, 0.96), M.lin(M.noise(P, 18.0, 6.0, rough=0.65), 0.28, 0.72, 0.35, 1.0)), M.inv(M.sm(X, XF - 0.012, XF - 0.002)))
    clean = 0.0
    for q in GAPS + [IGAP]:
        z = dict((k, zz) for k, zz, c in ROWS)[q['row']]
        dep = 0.125 if q['name'] != 'gap_I' else 0.17
        inx = M.mul(M.sm(X, XS - dep, XS - dep + 0.003), M.inv(M.sm(X, XS - 0.002, XS + 0.0015)))
        iny = M.mul(M.sm(Y, q['y'] - q['w'] / 2 + 0.002, q['y'] - q['w'] / 2 + 0.006), M.inv(M.sm(Y, q['y'] + q['w'] / 2 - 0.006, q['y'] + q['w'] / 2 - 0.002)))
        inz = M.inv(M.sm(M.m('ABSOLUTE', M.sub(Z, z)), 0.01, 0.02))
        clean = M.mx(clean, M.mul(M.mul(inx, iny), inz)) if not isinstance(clean, float) else M.mul(M.mul(inx, iny), inz)
    du = M.mul(du, M.inv(M.mul(clean, 0.9)))
    col = M.mixc(M.mul(du, 0.62), col, (0.215, 0.180, 0.135, 1))
    deep = M.m('POWER', M.sm(X, XB + 0.03, XS + 0.012), 1.35)
    col = M.value(col, M.lin(deep, 0, 1, 0.045, 1.0))
    rough = M.add(M.sub(0.50, M.mul(rub, 0.14)), M.add(M.mul(du, 0.42), M.mul(M.sub(n, 0.5), 0.15)))
    return M.done(col, rough, 0.0, {'Coat Weight': M.mul(deep, 0.12), 'Coat Roughness': 0.25, 'Specular IOR Level': M.mul(deep, 0.5)})


# ------------------------------------------------------------------------------------------------------ one book ---

def section(q):
    """the skin's outline across the book, mm: right half from the crown out, (u, v, arc length), then the board to its fore edge"""
    a, s = q['t'] / 2, q['rnd'] * q['t']
    n = 14 if q.get('hero') else (9 if q['t'] > 22 else 6)
    pts = [(a * math.sin(th), s * (1 - math.cos(th))) for th in np.linspace(0, math.pi / 2, n + 1)]
    gd = 1.15 if q['kind'] in ('cloth', 'victorian', 'label') else (0.35 if q['kind'] != 'wrap' else 0.0)
    pts += [(a - 0.02, s + 0.8), (a - gd * 0.55, s + 2.2), (a - gd, s + 3.6), (a - gd * 0.75, s + 5.0), (a - gd * 0.15, s + 6.3), (a, s + 7.6)]
    ln = [0.0]
    for p, r in zip(pts, pts[1:]):
        ln.append(ln[-1] + math.hypot(r[0] - p[0], r[1] - p[1]))
    return np.array(pts), np.array(ln), n


def book(q, C, L, sides_i):
    g = np.random.default_rng(q['seed'] + 31 * q['i'])
    pts, ln, ns = section(q)
    h, a, d = q['h'], q['t'] / 2, q['depth']
    s = q['rnd'] * q['t']
    # the outline: left fore edge ... crown ... right fore edge
    P = np.concatenate([[(-a, d)], pts[:0:-1] * np.array([-1, 1]), pts, [(a, d)]])
    AL = np.concatenate([[-ln[-1] - 1], -ln[:0:-1], ln, [ln[-1] + 1]])
    m = len(P)
    ic = m // 2
    # outward directions
    T = np.gradient(P, axis=0)
    N2 = np.stack([T[:, 1], -T[:, 0]], -1)
    N2 /= np.maximum(np.linalg.norm(N2, axis=1, keepdims=True), 1e-9)
    onsp = np.zeros(m)
    k0 = 1 + len(pts) - 1 - ns
    th = np.linspace(-1, 1, 2 * ns + 1)
    onsp[k0:k0 + 2 * ns + 1] = np.clip(1 - np.abs(th) ** 7, 0, 1)
    # stations up the book
    st = {0.0: (0, -0.9), 0.7: (0, -0.25), 1.8: (0, 0.0), h - 1.9: (0, 0.0), h - 0.8: (0, -0.3), h: (0, -1.05)}
    hb = 2.0 if q['kind'] != 'vellum' else 1.5
    for z in q['bandz']:
        for dz, k in ((-4.6, 0), (-3.2, .06), (-2.35, .52), (-1.35, .93), (0, 1.0), (1.35, .93), (2.35, .52), (3.2, .06), (4.6, 0)):
            st[z + dz] = (k * hb, 0.0)
    zs = sorted(st)
    out = [zs[0]]
    for z in zs[1:]:
        gap = z - out[-1]
        mx = 8.0 if q.get('hero') else 24.0
        if gap > mx:
            k = int(math.ceil(gap / mx))
            out += [out[-1] + gap * i / k for i in range(1, k)]
        out.append(z)
    zs = out
    kk = len(zs)
    ph = g.uniform(0, 6.28, 6)
    cock = g.normal(0, 0.55)
    V = np.zeros((kk, m, 3))
    for i, z in enumerate(zs):
        b, r = st.get(z, (0.0, 0.0))
        t = z / h
        dent = 0.22 * (np.sin(t * 7 + ph[0] + 2.2 * P[:, 0] / a) + 0.6 * np.sin(t * 17 + ph[1] - 1.4 * P[:, 0] / a) + 0.4 * np.sin(t * 31 + ph[2]))
        off = (b + r + dent) * onsp + (r * 0.4) * (1 - onsp)
        V[i, :, 0] = P[:, 0] + N2[:, 0] * off + cock * (t - 0.5) * onsp
        V[i, :, 1] = P[:, 1] + N2[:, 1] * off
        V[i, :, 2] = z
    idx = np.arange(kk * m).reshape(kk, m)
    F = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1)
    x0, y0, w, hh = q['rect']
    W_, H_ = PAGES[q['atlas']]
    px = q['px']
    uc = x0 + w / 2
    U = (uc + np.clip(AL, -(w / 2 - 1) / px, (w / 2 - 1) / px)[None, :] * px) / W_
    Zv = 1 - (y0 + (h - np.array(zs))[:, None] * (hh - 1) / h) / H_
    uv = np.stack([np.repeat(U, kk, 0), np.repeat(Zv, m, 1)], -1).reshape(-1, 2)
    Fs, Fb = F[:, 1:-1].reshape(-1, 4), np.concatenate([F[:, :1], F[:, -1:]], 1).reshape(-1, 4)
    X = tform(q)
    A = X(V.reshape(-1, 3))
    # shade: the joints and the band roots sit a little in the dark
    sh = np.ones((kk, m))
    jt = np.exp(-((np.abs(AL) - ln[ns] - 3.6) / 2.6) ** 2)
    sh -= 0.35 * jt[None, :]
    at = sorted(PAGES).index(q['atlas'])
    C.add(A, Fs, uv=uv, mat=at, shade=sh.reshape(-1), edge=0.0, btint=np.array([*q['col'], 1.0]))
    # the boards' sides, their own material, metres
    side = np.stack([np.where(P[:, 0][None, :] < 0, 1, -1) * V[:, :, 1] / 1000 + q['i'] * 0.37, V[:, :, 2] / 1000], -1).reshape(-1, 2)
    e = np.zeros((kk, m))
    e[-1] = e[0] = 1.0
    C.add(A, Fb, uv=side, mat=sides_i, shade=1.0, edge=e.reshape(-1), btint=np.array([*q['col'], 1.0]))
    # over the head: the boards' and the headcap's thickness, then down to the leaves
    bt = 2.6 if q['kind'] != 'wrap' else 0.5
    sq = 3.0 if q['kind'] != 'wrap' else 0.15
    inn = P - N2 * np.where(onsp > 0.02, 1.5 if bt > 1 else 0.4, bt)[:, None]
    inn[0], inn[-1] = (-a + bt, d), (a - bt, d)
    inn[:, 0] = np.clip(inn[:, 0], -a + bt, a - bt)
    top, tz = V[-1], h
    R1 = np.concatenate([inn, np.full((m, 1), tz - 0.35)], 1)
    R2 = np.concatenate([inn, np.full((m, 1), tz - sq)], 1)
    Vt = np.concatenate([top, R1, R2])
    j = np.arange(3 * m).reshape(3, m)
    Ft = np.concatenate([np.stack([j[i, :-1], j[i, 1:], j[i + 1, 1:], j[i + 1, :-1]], -1) for i in (0, 1)])
    uvt = np.stack([Vt[:, 0] / 1000 + q['i'] * 0.11, Vt[:, 1] / 1000], -1)
    C.add(X(Vt), Ft, uv=uvt, mat=sides_i, shade=np.concatenate([np.ones(m), np.full(m, .8), np.full(m, .4)]), edge=np.concatenate([np.full(m, .8), np.full(m, .5), np.zeros(m)]), btint=np.array([*q['col'], 1.0]))
    # the leaves' head: strips from the left inner line to the right
    half = ic + 1
    li, ri = inn[:half], inn[::-1][:half]
    nc = 5
    grid = np.zeros((half, nc, 3))
    bu = g.normal(0, 0.35, nc)
    for c in range(nc):
        t = c / (nc - 1)
        grid[:, c, :2] = li * (1 - t) + ri * t
        grid[:, c, 2] = h - sq - 0.15 + bu[c] * 0.5 - 0.7 * (4 * t * (1 - t)) * (sq > 1)
    grid[0, :, 1] = d - (2.8 if sq > 1 else 0.0)
    gi = np.arange(half * nc).reshape(half, nc)
    Fg = np.stack([gi[:-1, :-1], gi[:-1, 1:], gi[1:, 1:], gi[1:, :-1]], -1).reshape(-1, 4)
    Vg = grid.reshape(-1, 3)
    age = g.random(4)
    L.add(X(Vg), Fg, uv=Vg[:, :2] / 1000 + q['i'] * 0.05, mat=0, bvar=age)
    if sq > 1 and q['row'] in 'CDE' and not q.get('flat'):
        # the headband: a wound cord across the back of the leaves
        c0, c1 = k0 + 1, k0 + 2 * ns
        line = inn[c0:c1] + np.array([0, 0.9])
        path = np.concatenate([line, np.full((len(line), 1), h - sq + 0.35)], 1)
        Vb, Fb2, uvb, _ = K.sweep_np(path, K.circle(0.95, 6))
        L.add(X(Vb), Fb2, uv=uvb / 1000, mat=1, bvar=age)


def tform(q):
    """book mm (across, depth into the shelf, up) -> the room, metres"""
    y, z, x, h, t = q['y'], q['z'], q['x'], q['h'], q['t']
    if q.get('flat'):
        def f(V):
            return np.stack([x - V[:, 1] / 1000 - 0.004, y + (V[:, 2] - h / 2) / 1000, z + (V[:, 0] + t / 2) / 1000], -1)
    elif q.get('lean'):
        an = math.radians(q['lean'])
        c, s = math.cos(an), math.sin(an)
        yb = y + h / 1000 * s

        def f(V):
            u = V[:, 0] + t / 2
            return np.stack([x - V[:, 1] / 1000, yb + (u * c - V[:, 2] * s) / 1000, z + (u * s + V[:, 2] * c) / 1000], -1)
    else:
        def f(V):
            return np.stack([x - V[:, 1] / 1000, y + V[:, 0] / 1000, z + V[:, 2] / 1000], -1)
    return f


# ------------------------------------------------------------------------------------------------------ the case ---

def case(c):
    g = np.random.default_rng(8)
    mb = MB()
    dep = XF - XB
    wood = m_case()

    def add(L, W, T, M, **kw):
        d = place(board(L, W, T, seed=int(g.integers(1 << 30)), **kw), M)
        uv = np.stack([d['along'] + g.uniform(0, 7), d['across'] + g.uniform(0, 7)], -1)
        mb.add(d['V'], d['F'], d['N'], uv=uv, mat=0, edge=d['edge'], endg=d['endg'], bvar=g.random(4))
    # boards: seven rows and the top, each bay its own, housed in the uprights
    tops = [z for _, z, _ in ROWS] + [ROWS[-1][1] + ROWS[-1][2] + BT]
    for z in tops:
        for ya, yb in BAYS:
            add(yb - ya + 0.012, dep - 0.004, BT, frame((XB + dep / 2, ya - 0.006, z), (0, 1, 0), (0, 0, 1)), r=0.0042, du=0.03, arc=4, wander=0.0005, bow=0.0004, cup=0.0004, chips=30, chip_depth=0.0024, uneven=0.0003, step=0.03)
    zt = tops[-1]
    for i in range(4):
        y = YA + UP / 2 + i * (BAY + UP)
        add(zt + 0.012, UP, dep, frame((XF + 0.002, y, 0.0), (0, 0, 1), (1, 0, 0)), r=0.0042, du=0.03, arc=4, wander=0.0005, bow=0.0008, cup=0.0, chips=70, chip_depth=0.0024, uneven=0.0004, step=0.012)
    # back boards, upright; the plinth; a small cornice
    y = YA
    while y < YB:
        w = float(g.uniform(0.12, 0.19))
        add(zt, min(w, YB - y) - 0.0015, 0.012, frame((XB + 0.013, y + min(w, YB - y) / 2, 0), (0, 0, 1), (1, 0, 0)), r=0.0015, du=0.2, bow=0.001)
        y += w
    add(YB - YA, ROWS[0][1] - BT + 0.001, 0.018, frame((XF - 0.012, YA, (ROWS[0][1] - BT) / 2), (0, 1, 0), (1, 0, 0)), r=0.004, du=0.03, chips=24, chip_depth=0.005)
    add(YB - YA + 0.05, 0.030, 0.30, frame((XF + 0.020, YA - 0.025, zt + 0.014), (0, 1, 0), (1, 0, 0)), r=0.009, du=0.03, arc=5, chips=14)
    mb.build('shelf_case', [wood], c)


def cards(c):
    """an OUT card standing in each gap: thin board, a little bowed, one of three printings"""
    M = K.Mat('wk.card_out')
    uv = M.uv('UVMap')
    col = M.own('card_out_diff.jpg', uv, color=True).outputs[0]
    M.nmap(M.own('card_out_normal.jpg', uv).outputs[0], 'UVMap', 0.8)
    m = M.done(col, 0.85, 0.0, {'Specular IOR Level': 0.3})
    g = np.random.default_rng(99)
    zr = dict((k, z) for k, z, _ in ROWS)
    for i, q in enumerate(GAPS):
        w, h, t = 0.120, 0.180, 0.0006
        def steps(L, k):
            e_ = np.array([0, .0004, .0009, .0015, .0022, .0030]) / L
            return np.concatenate([e_, np.linspace(.0030 / L, 1 - .0030 / L, k)[1:-1], 1 - e_[::-1]])
        su, sv = steps(w, 11), steps(h, 15)
        nx, nz = len(su), len(sv)
        u, v = np.meshgrid(su, sv)
        bow = g.uniform(-0.006, 0.006)
        tw = g.uniform(-0.004, 0.004)
        X = bow * (1 - (2 * u - 1) ** 2) + tw * (u - .5) * (v - .5) * 4
        # rounded corners
        rc = 0.0030
        ux, vz = (u - .5) * w, v * h
        cx, cz = np.sign(ux) * (w / 2 - rc), np.where(v < .5, rc, h - rc)
        inc = (np.abs(ux) > w / 2 - rc) & ((vz < rc) | (vz > h - rc))
        dx, dz = ux - cx, vz - cz
        far = np.maximum(np.hypot(dx, dz), 1e-9)
        cheb = np.maximum(np.abs(dx), np.abs(dz))
        ux = np.where(inc, cx + dx / far * cheb, ux)
        vz = np.where(inc, cz + dz / far * cheb, vz)
        A = np.stack([X, ux, vz], -1).reshape(-1, 3)
        B = A - np.array([t, 0, 0])
        ids = np.arange(nx * nz).reshape(nz, nx)
        F = np.stack([ids[:-1, :-1], ids[:-1, 1:], ids[1:, 1:], ids[1:, :-1]], -1).reshape(-1, 4)
        ring = np.concatenate([ids[0, :-1], ids[:-1, -1], ids[-1, :0:-1], ids[:0:-1, 0]])
        n = nx * nz
        E = np.stack([ring, np.roll(ring, -1), np.roll(ring, -1) + n, ring + n], -1)
        E = E[:, ::-1]
        k = i % 3
        uv0 = np.stack([(k + 0.004 + 0.992 * u) / 3, 0.003 + 0.994 * v], -1).reshape(-1, 2)
        mb = MB()
        mb.add(np.concatenate([A, B]), np.concatenate([F, F[:, ::-1] + n, E]), uv=np.concatenate([uv0, uv0 * 0 + np.array([(k + .5) / 3, .02])]))
        o = mb.build(f'card_{i + 1}', [m], c, custom_normals=False, sharp=60)
        free = q['w'] - w
        yaw = math.radians(g.choice((-1, 1)) * min(22, 4 + g.uniform(0, 5)))
        o.location = (XS - 0.018 - g.uniform(0, 0.012), q['y'] + g.uniform(-.35, .35) * free, zr[q['row']] + 0.0004)
        o.rotation_euler = (math.radians(g.uniform(-0.7, 0.7)), -math.radians(g.uniform(2.5, 6.0)), yaw)
        K.empty(q['name'], (XS, q['y'], zr[q['row']] + 0.10), c, 0.04)['width'] = q['w']
    e = K.empty('gap_I', (XS, IGAP['y'], 1.42), c, 0.05)
    e['width'], e['height'] = 0.034, 0.240


def main():
    K.fresh()
    c = K.coll('books')
    C, L = MB(), MB()
    order = sorted(PAGES)
    mats = [m_spines(a) for a in order] + [m_sides()]
    for q in PLAN['books']:
        book(q, C, L, len(order))
    C.build('books_covers', mats, c, custom_normals=False, sharp=48)
    L.build('books_leaves', [m_leaves(), m_headband()], c, custom_normals=False, sharp=48)
    case(c)
    cards(c)
    K.save_part('books')


main()
