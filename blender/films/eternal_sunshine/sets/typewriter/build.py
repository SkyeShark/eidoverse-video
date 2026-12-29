"""builds the big machine -> tw_film.blend (collection tw_film).   Blender -P build.py -- [fast]
Millimetres. x to the right, the typist sits at -y, z up, 0 = table under the machine's middle. P = the point where every letter lands; d = the way a letter strikes (into the platen), u = up along the paper there.
In the P frame a shape is given as (x, q, u): q = depth along d, 0 = paper."""
import json, math, os, sys, time
import bpy, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import kit; from kit import *; import mats, typer as ty; from mathutils.bvhtree import BVHTree
FAST = 'fast' in sys.argv; LITE = kit.LITE = 'light' in sys.argv; NAME = 'tw_light' if LITE else 'tw_film'; t0 = time.time(); KEYS = json.load(open(os.path.join(H, 'keys.json'))); TYPE = json.load(open(os.path.join(H, 'tex/type.json'))); BARS = KEYS['bars']; CASE = {k['c']: k['C'] for k in KEYS['keys']}
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; COL = bpy.data.collections.new(NAME); sc.collection.children.link(COL); M = mats.all_mats()
P, D, U, C, r = ty.P, ty.D, ty.U, ty.C, ty.R_PAPER; X = np.array([1.0, 0, 0]); F = axes(X, D, U, P); LIE = F @ axes((1, 0, 0), (0, 0, 1), (0, -1, 0)); ALONG = axes((0, 1, 0), (0, 0, 1), (1, 0, 0))      # LIE: a plate drawn in (x, u), its thickness toward the typist; ALONG: a turned part whose axis is x
def pt(x, q, u): return (F @ np.array([x, q, u, 1.0]))[:3]
def empty(name, parent=None, at=(0, 0, 0)): o = bpy.data.objects.new(name, None); COL.objects.link(o); o.empty_display_size = .02; o.parent = parent; o.location = np.array(at) * .001; return o
root = empty('tw_root'); shake = empty('tw_shake', root); car = empty('tw_carriage', shake); S = lambda name, part, parent=None, **k: part.obj(COL, parent or shake, **k)
MIR = np.diag([-1.0, 1, 1, 1])

# ---------------------------------------------------------------- the pressed body: one field, then cut open
def body():
    h = 1.6 if FAST else .8; lo = np.array([0, -186, 4.0]); n = (np.array([178, 372, 130]) / h).astype(int); x, y, z = (np.arange(k) * h + o for k, o in zip(n, lo)); x = x + 0.0
    Yp, Zp = np.meshgrid(y, z, indexing='ij'); prof = rounded([(-230, -20), (-230, 25), (-182, 30), (-165, 37.5), (-69.5, 85), (-63, 89.5), (-55, 93), (-40, 100.5), (-20, 109.3), (5, 118), (27, 123.6), (47, 126.5), (48, 106), (150, 106), (180, 96), (230, 90), (230, -20)], [0, 0, 20, 12, 4, 8, 12, 30, 40, 40, 30, 4, 3, 26, 20, 0, 0], 6); dp = poly2(Yp, Zp, prof)[None]
    Xq, Yq = np.meshgrid(x, y, indexing='ij'); plan = poly2(Xq, Yq, rounded([(-170, -177), (170, -177), (170, 176), (-170, 176)], [26, 26, 18, 18], 10))[:, :, None]; well = poly2(Xq, Yq, rounded([(-89.5, -168), (89.5, -168), (89.5, -151), (134.5, -151), (134.5, -69), (-134.5, -69), (-134.5, -151), (-89.5, -151)], [5, 5, 4, 10, 6, 6, 10, 4], 6))[:, :, None]; mouth = poly2(Xq, Yq, rounded([(-123, 63), (-123, 16), (-95, -55.5), (95, -55.5), (123, 16), (123, 63)], [2, 26, 17, 17, 26, 2], 8))[:, :, None]
    A = smax(np.broadcast_to(dp, n), np.broadcast_to(plan, n), 11.0); zz = z[None, None]; yy = y[None, :, None]; cut = np.minimum(well, mouth); B = smax(smax(A, -well, 2.6), -mouth, 3.4); s = np.maximum(B, -(B + 1.8)); s = np.maximum(s, -np.maximum(A + 13.0, cut - 5.0)); s = np.maximum(s, 9.5 - zz); g = np.maximum(np.maximum(np.abs(zz - 79.0) - .5, -(A + 1.0)), -(yy + 72.0)); s = smax(s, -g, .5)
    s = np.concatenate([s[:0:-1], s], 0); B = np.concatenate([B[:0:-1], B], 0); lo2 = lo.copy(); lo2[0] = -x[-1]; from scipy.ndimage import laplace, gaussian_filter; lap = laplace(gaussian_filter(B, 1.0)) / h / h
    V, Fc, N = cast(s, lo2, h, .12 if FAST else .06); q = (V - lo2) / h; from kit import _tri; E = np.clip((_tri(lap, q) - .10) / .30, 0, 1); inside = _tri(B, q) < -.8; E[inside] = 0; p = Part('tw_body'); outer = [f for f in Fc if not all(inside[i] for i in f)]; inner = [f for f in Fc if all(inside[i] for i in f)]; p.add((V, outer, E), M['enamel']); p.F += inner; p.mats.append(M['dark']); p.m += [1] * len(inner); o = S('tw_body', p, weighted=False, angle=180); me = o.data; me.normals_split_custom_set_from_vertices(N.tolist()) if len(me.vertices) == len(N) else print('NOTE body: normals not set', len(me.vertices), len(N)); return o
def light_body():
    """the same cover drawn in quads: a net over the plan, lines where the openings have their rims"""
    Y_ = np.array([-177, -175.4, -171.5, -166.5, -151, -110, -69, -62.5, -55.5, -52.5, -47, -38, -15, 10, 34, 46.5, 48, 63, 106, 148, 164, 171, 174.4, 176.0]); zp = np.interp(Y_, [-177, -166, -69.5, -63, -55, -40, -20, 5, 27, 46.5, 48, 148, 176], [31, 37.0, 85, 89.5, 93, 100.5, 109.3, 118, 123.6, 126.4, 106, 106, 99.5]); rim = np.interp(Y_, [-166.5, -151, -110, -69, -62.5, -55.5, -52.5, -47, -38, -15, 10, 34], [89.5, 89.5, 90, 84, 80, 78, 87.5, 93, 98.5, 109.5, 119, 123]); fall = lambda d: 11 - math.sqrt(max(0, 121 - max(0, 11 - d) ** 2)); cols = [None, 134.5, 153, 159, 164.5, 168.4, 170.0]; nx, ny = 15, len(Y_); V, E = [], []
    for j, y in enumerate(Y_):
        h = [rim[j] if c is None else c for c in cols]
        for x in [-c for c in reversed(h)] + [0.0] + h:
            a, b = abs(x), y; R_ = 26 if y < 0 else 18; cx, cy = 170 - R_, (-177 + R_ if y < 0 else 176 - R_); u, v = (a - cx) / R_, (abs(y - cy) / R_ if (y < cy if y < 0 else y > cy) else 0)
            if u > 0 and v > 0: u, v = u * math.sqrt(1 - v * v / 2), v * math.sqrt(1 - u * u / 2); a = cx + u * R_; b = cy + math.copysign(v * R_, y - cy)
            d = min(170 - abs(x), y + 177, 176 - y); V.append((math.copysign(a, x), b, zp[j] - fall(d))); E.append(.05)
    def hole(i, j): k, y = min(abs(i - 7), abs(i + 1 - 7)), (Y_[j] + Y_[j + 1]) / 2; return (k < 2 and -151 < y < -69) or (k < 1 and (-166.5 < y < -151 or -55.5 < y < 63))
    F_ = []; I = lambda i, j: j * nx + i; keep = {(i, j) for i in range(nx - 1) for j in range(ny - 1) if not hole(i, j)}
    def down(a, b, z):                                                                                     # a rim turned down
        k = len(V); V.extend([(V[a][0], V[a][1], z(V[a][2])), (V[b][0], V[b][1], z(V[b][2]))]); E.extend([0, 0]); E[a] = E[b] = .42; F_.append((b, a, k, k + 1))
    for i, j in sorted(keep):
        F_.append((I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)))
        for a, b, n in (((i, j), (i + 1, j), (i, j - 1)), ((i + 1, j), (i + 1, j + 1), (i + 1, j)), ((i + 1, j + 1), (i, j + 1), (i, j + 1)), ((i, j + 1), (i, j), (i - 1, j))):
            if n not in keep: out = not (0 <= n[0] < nx - 1 and 0 <= n[1] < ny - 1); down(I(*a), I(*b), (lambda z: 9.5) if out else (lambda z: z - 13))
    p = Part('tw_body'); p.add((np.array(V), F_, np.array(E)), M['enamel']); S('tw_body', p, angle=50)
light_body() if LITE else body(); print('BUILT body', round(time.time() - t0, 1), flush=True)
def trims():
    p = Part('tw_trim'); a = rounded([(-171.2, -178.2), (171.2, -178.2), (171.2, 177.2), (-171.2, 177.2)], [27, 27, 19, 19], 12); a = np.r_[a, a[:1]]; p.add(sweep(np.c_[a, np.full(len(a), 12.5)], (0, 0, 1), 3.4, 1.4, .5), M['chrome'])
    e = [(-168.8, 0, 0), (168.8, 0, 0)]; q = np.array([[x, -69.8 - .8 * math.cos(x / 170 * pi / 2), 83.4] for x in np.linspace(-134, 134, 41)]); p.add(sweep(q, (0, 0, 1), 3.0, 1.3, .45), M['chrome'])
    for x in (-140, 140):
        for y in (-150, 145): p.add(lathe([(0, 10), (9, 10), (9.5, 9), (11.5, 1.2), (10.8, 0), (0, 0)], 32), M['rubber'], T(x, y))
    S('tw_trim', p)
trims()

# ---------------------------------------------------------------- frame inside
def inside():
    p = Part('tw_inside'); p.add(plate(rrect(326, 340, 14), 1.4, .3), M['dark'], T(0, 0, 14)); k = M['dull']
    for s in (-1, 1):
        p.add(plate(rounded([(-60, 15), (58, 15), (74, 60), (74, 104), (20, 104), (-20, 84), (-60, 66)], 6), 2.2, .35), k, T(s * 119) @ axes((0, 1, 0), (0, 0, 1), (1, 0, 0)))
        for y, z in ((-40, 52), (30, 90), (52, 60)): p.screw(M['steel'], T(s * 119 - (0 if s > 0 else 0) + (-.0 if s > 0 else 2.2)) @ T(0, y, z) @ axes((0, 1, 0), (0, 0, 1) if s < 0 else (0, 0, -1), (1, 0, 0) if s < 0 else (-1, 0, 0)), 3, 1.3, y * 3)
    for i in range(0 if LITE else 45): p.add(plate(rrect(3.0, 34, .5), 1.4, .25), k, T((i - 22) * 4.75, -47, 45) @ R(90, 'X'))                     # the comb in which the levers run
    p.add(plate(rrect(226, 7, 1.5), 3, .5), k, T(0, -45.5, 26) @ R(90, 'X')); p.add(plate(rrect(226, 6, 1.5), 3, .5), k, T(0, -45.5, 63.5) @ R(90, 'X')); p.add(tube([(-119, 100, 30), (119, 100, 30)], 3, 16), k)
    p.add(plate(rrect(236, 26, 3), 3.0, .5), M['steel'], T(0, 70, 95) @ R(90, 'X')); p.add(plate(rrect(244, 44, 3), 2.0, .4), k, T(0, 84, 103))                 # the bridge that carries the segment; the bed under the carriage
    for y in (68, 126): p.add(tube([(-159, y, 109.5), (159, y, 109.5)], 2.6, 14), M['chrome'])                                                             # the two rails
    for s in (-1, 1):
        p.add(plate(rrect(9, 74, 2.5), 7.5, .8), M['steel'], T(s * 156, 97, 105)); [p.screw(M['chrome'], T(s * 156, y, 112.5), 2.9, 1.2, y * 2) for y in (78, 97, 116)]
    for x in (-95, -52, 52, 95): p.screw(M['steel'], T(x, 67, 95) @ R(90, 'X'), 3.1, 1.5, x)
    S('tw_inside', p)
inside()

# ---------------------------------------------------------------- segment, guide, rest
Rp, Q0, TH = ty.R_PIVOT, ty.Q_BAR, ty.theta
def segment():
    p = Part('tw_segment'); X2 = [(54, 1.2), (54, -4.2), (54.35, -4.75), (58.2, -8.8), (58.9, -9.1), (71.2, -9.1), (72.2, -8.7), (73.2, -7.7), (73.5, -7.0), (73.5, 1.2)]; w = 1.28 / 2; ed = [.2, .5, 1, 1, .8, .8, 1, 1, .5, .2]; st = M['steel']; A = [TH(i) for i in range(44)]; step = A[1] - A[0]
    def side(a, off): return [(rho * math.sin(a) + off * math.cos(a), q, -rho * math.cos(a) + off * math.sin(a)) for rho, q in X2]
    for i in range(45):
        a, b = (A[i - 1] if i else A[0] - step * 2.3), (A[i] if i < 44 else A[43] + step * 2.3); bv = .16; L = side(a, w if i else 0), side(a, w + bv if i else bv), side(b, -(w + bv) if i < 44 else -bv), side(b, -w if i < 44 else 0); inn = []
        for j, (l, sgn) in enumerate(zip(L, (1, 0, 0, 1))):                                                              # the outer two outlines a hair smaller: bevelled teeth
            c = np.mean(l, 0); inn.append([np.array(v) + (c - v) / np.linalg.norm(c - v) * bv if sgn else np.array(v) for v in l])
        if LITE: q = [1, 3, 5, 8]; inn = [[L[k][m] for m in q] for k in (1, 2)]; V = np.array(sum(inn, [])); p.add((V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 2, 1, 0), (4, 5, 6, 7)], np.full(8, .8)), st, F); continue
        V = np.array(sum(inn, [])); n = len(X2); f = [(k * n + m, k * n + (m + 1) % n, (k + 1) * n + (m + 1) % n, (k + 1) * n + m) for k in range(3) for m in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(3 * n + m for m in range(n))]; E = np.array((ed + [.35] * n + [.35] * n + ed)); p.add((V, f, E), st, F)
    a0, a1 = A[0] - step * 2.3, A[43] + step * 2.3; back = lathe([(78, -7.6), (77.6, 1.2), (69.5, 1.2), (69.5, -7.6), (78, -7.6)][::-1], 72, [.5] * 5, a0 - pi / 2, a1 - pi / 2); p.add(back, M['dull'], F @ axes((1, 0, 0), (0, 0, 1), (0, 1, 0)))
    arc = np.linspace(a0, a1, 90 if not LITE else 14); p.add(tube([(Rp * math.sin(a), Q0, -Rp * math.cos(a)) for a in arc], .95, 8), M['chrome'], F)
    for s in (-1, 1):                                                                                                    # end blocks with their screws
        a = a1 * s; c = np.array([68.5 * math.sin(a), 0, -68.5 * math.cos(a)]); p.add(plate(rounded([(0, -13), (13, -13), (13, 7), (0, 7)] if s > 0 else [(-13, -13), (0, -13), (0, 7), (-13, 7)], 1.6), 6.2, .5), st, LIE @ T(c[0] + s * 1.2, c[2], 2.4)); p.screw(st, LIE @ T(c[0] + s * 7.5, c[2] - 3, 8.5), 3.2, 1.6, 40 * s + 10)
    disc = circle(53.3, 72, a0=-pi / 2); half = [(q[0], q[1]) for q in disc if q[1] < -19.5]; half.sort(key=lambda q: math.atan2(q[1], q[0]) % (2 * pi)); p.add(plate(np.array(half), 1.6, .3), st, LIE @ T(0, 0, 1.9))
    for s in (-1, 1): p.screw(M['chrome'], LIE @ T(s * 21, -31, 3.5), 3.5, 1.3, 25 + 50 * s)
    g = rounded([(-13, -30), (13, -30), (13, -22.5), (5.0, -19), (4.3, -9), (4.0, -5.6), (3.0, -4.1), (2.3, -4.1), (1.8, -6.2), (1.8, -10.5), (-1.8, -10.5), (-1.8, -6.2), (-2.3, -4.1), (-3.0, -4.1), (-4.0, -5.6), (-4.3, -9), (-5.0, -19), (-13, -22.5)], [2, 2, 2, 5, 2, 1.0, .3, .25, .8, 1.7, 1.7, .8, .25, .3, 1.0, 2, 5, 2], 7); p.add(plate(g, .9, .2, 3, .5), M['guide'], LIE @ T(0, 0, 3.0)); [p.screw(M['steel'], LIE @ T(s * 8.5, -25.5, 3.9), 1.7, .8, 80 * s) for s in (-1, 1)]      # the guide in which a bar finds the middle
    S('tw_segment', p)
    # the padded rest on which the bars lie
    q = Part('tw_rest'); L = 61.0; rest = []
    for a in np.linspace(A[0] - step * 1.5, A[43] + step * 1.5, 80 if not LITE else 12): B = ty.bar_matrix(a, ty.REST); rest.append((B @ np.array([0, -2.8, L, 1]))[:3])
    q.add(sweep(rest, np.gradient(np.array(rest), axis=0) * 0 + (0, .985, -.17), 11, 2.6, .8), M['felt']); q.add(sweep(np.array(rest) - (0, .3, 2.4), (0, .985, -.17), 13, 2.0, .5), M['dull']); S('tw_rest', q)
segment()

# ---------------------------------------------------------------- the forty-four bars with their type
def relief(c, C):
    """the face of a slug: small letter in the middle, capital above, raised .55 mm with sloping flanks; (x, u, height), height 0 = ground, 1 = printing line"""
    w, u0, u1 = 1.62, -5.2, 10.6; dy = -TYPE['BASE'] + TYPE['BASE'] - 1.0; P2, Ed = [], []; ring = rrect(2 * w, u1 - u0, .35, 3, 0, (u0 + u1) / 2)
    def loop(l): k = len(P2); P2.extend(Vector(p) for p in l); Ed.extend((k + i, k + (i + 1) % len(l)) for i in range(len(l)))
    loop(ring); kinds = [.42] * len(ring); wx = w - .05
    for ch, up in ((c, 0), (C, 5.9)):
        g = TYPE['glyphs'].get(ch)
        for lv in ('foot', 'top'):
            for l in g[lv]: l = [(min(wx, max(-wx, x)), y + dy + up) for x, y in l]; loop(l); kinds += [float(lv == 'top')] * len(l)
    q = np.array([tuple(p) for p in P2[len(ring):]]); gx, gu = np.meshgrid(np.arange(-w + .3, w - .2, .42), np.arange(u0 + .35, u1 - .3, .42)); free = [p for p in np.c_[gx.ravel(), gu.ravel()] if ((q - p) ** 2).sum(1).min() > .46 ** 2]; P2.extend(Vector(p) for p in free); kinds += [.42] * len(free)
    v, e, f, ov, oe, of = delaunay_2d_cdt(P2, Ed, [], 1, 1e-5); z = [max([kinds[i] for i in o] or [0]) for o in ov]; return np.array([(a.x, a.y) for a in v]), [tuple(t) for t in f], np.array(z), len(ring)
def bars():
    for i, c in enumerate(BARS):
        if LITE:                                                                                            # a bar and its block of type, nothing on it
            a = TH(i); L = ty.R_PIVOT; p = Part(f'tw_bar_{i:02d}'); p.add(sweep([(0, 0, 0), (.4 * math.copysign(1, a), 0, 16), (0, 0, L - 3)], (0, 1, 0), (3.3, 3.2, 2.3), 1.1, .2, .75), M['bar']); ca, sa = math.cos(a), math.sin(a); W = axes((ca, 0, -sa), (sa, 0, ca), (0, 1, 0), (0, -Q0, L)); V = np.array([(x * k, u, q) for q, k in ((-.3, 1.0), (-4.3, .75)) for x, u in ((-1.62, -5.2), (1.62, -5.2), (1.62, 10.6), (-1.62, 10.6))]); p.add((V, [(0, 1, 2, 3), (1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)], np.r_[[.42] * 4, [.9] * 4]), M['slug'], W)
            B = ty.bar_matrix(a, 0.0); hub = empty(f'tw_hub_{i:02d}', shake); m = Matrix(B.tolist()); m.translation *= .001; hub.matrix_local = m; o = p.obj(COL, hub, angle=28); o.rotation_euler = (ty.REST, 0, 0); o['char'] = c; continue
        a = TH(i); L = ty.R_PIVOT; p = Part(f'tw_bar_{i:02d}'); zs = np.r_[0, 4, 8, 11, 13, 15, 17, 20, 28, 36, 44, 50, 53, 56, 60, L - 1.5]; bend = np.interp(zs, [11, 17, 50, 56], [0, .55, .55, 0]) * math.copysign(1, a) * min(1, abs(a) * 1.6 + .25); hy = np.interp(zs, [0, 8, 15, 20, 50, L], [3.6, 3.3, 3.5, 3.1, 2.5, 2.2]); path = np.c_[bend, np.zeros(len(zs)), zs]
        p.add(sweep(path, (0, 1, 0), hy, np.interp(zs, [0, 11, 17, 60], [1.0, 1.0, 1.12, 1.0]), .2, .75), M['bar']); p.add(plate(np.r_[circle(3.1, 20)], 1.0, .2, 1, 0), M['bar'], T(-.5) @ axes((0, 1, 0), (0, 0, 1), (1, 0, 0))); p.add(plate(rounded([(-1.4, -13), (1.2, -13), (1.8, 0), (-1.8, 0)], .9), .9, .15, 1, 0), M['bar'], T(-.45) @ axes((0, 1, 0), (0, 0, 1), (1, 0, 0)))
        ca, sa = math.cos(a), math.sin(a); W = axes((ca, 0, -sa), (sa, 0, ca), (0, 1, 0), (0, -Q0, L))                       # slug frame (x, u, q) in the bar's frame (axis, strike, length)
        if np.linalg.det(W[:3, :3]) < 0: pass
        v, f, z, nr = relief(c, CASE[c]); V = np.c_[v, (z > .9) * .55 - .55]; bot = [rrect(3.24, 15.8, .35, 3, 0, 2.7), rrect(3.30, 15.9, .4, 3, 0, 2.7), rrect(2.5, 15.2, .5, 3, 0, 2.6), rrect(2.3, 14.8, .5, 3, 0, 2.6)]; hq = [-.55, -.85, -3.9, -4.3]; ring = np.concatenate([np.c_[l, np.full(len(l), q)] for l, q in zip(bot, hq)]); n = len(bot[0]); fb = [(k * n + j, (k + 1) * n + j, (k + 1) * n + (j + 1) % n, k * n + (j + 1) % n) for k in range(3) for j in range(n)] + [tuple(3 * n + j for j in range(n - 1, -1, -1))]
        p.add((V, f, z), M['slug'], W); p.add((ring, fb, np.repeat([1.0, .30, .25, .95], n)), M['slugside'], W); p.add(plate(rrect(2.6, .5, .1, 1), .5, .1, 1, 0), M['slugside'], W @ T(0, 9.7, -.6), e=.9); p.add(sweep([(0, 0, L - 9), (0, .1, L - 1)], (0, 1, 0), (2.6, 3.4), (1.5, 1.9), .3, .5), M['slugside'], e=.5)
        B = ty.bar_matrix(a, 0.0); hub = empty(f'tw_hub_{i:02d}', shake); m = Matrix(B.tolist()); m.translation *= .001; hub.matrix_local = m; o = p.obj(COL, hub, origin=(0, 0, 0), angle=28); o.rotation_euler = (ty.REST, 0, 0); o['char'] = c
bars(); print('BUILT bars', round(time.time() - t0, 1), flush=True)

# ---------------------------------------------------------------- keys, stems, levers
def cap(w, d, h=6.6, dish=.95, cr=4.4):
    """a moulded key top: dished, its rim rounded, the skirt a little wider"""
    base = rrect(w, d, cr, 10 if LITE else 6); n = len(base)
    if LITE:
        L = [(offset(base, 1.3), -.1, 0), (base, -1.0, .9), (offset(base, -.6), -h, .5)]; V = np.concatenate([np.c_[l, np.full(n, z)] for l, z, e in L]); return V, [tuple(range(n))] + [(k * n + j, (k + 1) * n + j, (k + 1) * n + (j + 1) % n, k * n + (j + 1) % n) for k in range(2) for j in range(n)], np.concatenate([np.full(n, e) for l, z, e in L])
    L = [(base * s, -dish * (1 - s * s) ** 1.0 - .02, 0) for s in (.18, .36, .54, .70, .83)] + [(offset(base, 1.05), -.13, .2), (offset(base, .62), .0, .6), (offset(base, .24), -.22, 1), (offset(base, .04), -.75, 1), (base, -1.4, .6), (offset(base, -.55), -h + .9, .2), (offset(base, -.62), -h + .25, .8), (offset(base, -.35), -h, .8), (offset(base, 1.0), -h, .2), (offset(base, 1.2), -h + 3.0, 0)]
    V = [np.array([[0, 0, -dish]])] + [np.c_[l, np.full(n, z)] for l, z, e in L]; E = [np.zeros(1)] + [np.full(n, e) for l, z, e in L]; f = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + k * n + j, 1 + (k + 1) * n + j, 1 + (k + 1) * n + (j + 1) % n, 1 + k * n + (j + 1) % n) for k in range(len(L) - 1) for j in range(n)]; f.append(tuple(1 + (len(L) - 1) * n + j for j in range(n))); return np.concatenate(V), f, np.concatenate(E)
PIV = ty.KEY_PIVOT
def keyboard():
    for k in KEYS['keys'] + [dict(c='space', C='', bar=-1, row=4, x=0, y=KEYS['space']['y'], z=KEYS['space']['z'], w=KEYS['space']['w'], legend=63)]:
        c, x, y, z, w = k['c'], k['x'], k['y'], k['z'], k['w']; p = Part(f'tw_key_{c}' if c.isalnum() else f'tw_key_{ord(c)}'); tilt = 9 if c != 'space' else 14; K = T(x, y, z) @ R(tilt, 'X'); sp = c == 'space'; V, f, E = cap(w, 14.4 if not sp else 13.0, 6.6, .95 if not sp else -.9, 4.4 if not sp else 5.0)
        g = k['legend']; cell = np.clip(V[:, :2] / 11.6 + .5, .02, .98); leg = np.c_[(g % 8 + cell[:, 0]) / 8, 1 - (g // 8 + 1 - cell[:, 1]) / 8]; p.add((V, f, E), M['key' if len(c) == 1 or sp else 'keyg'], K, legend=leg, cap=np.c_[V[:, 0] / (w / 2), V[:, 1] / 7.2])
        lx = [x] if not sp else [-62, 62]
        for j in lx:
            zl = 25.5; p.add(sweep([(j, y + .5, z - 5.5), (j, y + 1, z - 12 if z - 12 > zl + 4 else zl + 4.0), (j, y + 1, zl)], (0, 1, 0), 4.6, 1.3, .25, .5), M['dull']); q = np.array([(j, y - 1.5, zl), (j, y + 12, zl), (j, 0, zl + .5), (j, 60, zl + 2), (j, PIV[0], PIV[1])]); LITE or p.add(sweep(q, (0, 0, 1), 5.4, 1.3, .25, .5), M['dull'])
        o = p.obj(COL, shake, origin=(0, PIV[0], PIV[1]), angle=36); o['worn'] = {'e': .74, 'a': .70, 'space': 0.0, 's': .42, 't': .46, 'n': .38, 'i': .35, 'o': .4, 'r': .3, 'l': .3, 'h': .2}.get(c, .08); o['char'] = c; o['reach'] = float(PIV[0] - y)
keyboard(); print('BUILT keys', round(time.time() - t0, 1), flush=True)

# ---------------------------------------------------------------- ribbon, its fork, the white tape, reels
def hooks(p, m, x0, x1, u0, u1, qb, qf, t=.45):
    """two arms joined below; at the top and foot of each arm a small lip bends over the edge of the band"""
    g = rounded([(-x1, u0 - 5), (x1, u0 - 5), (x1, u1 + .9), (x0, u1 + .9), (x0, u0 - 1.2), (-x0, u0 - 1.2), (-x0, u1 + .9), (-x1, u1 + .9)], [2.2, 2.2, .7, .5, 1.6, 1.6, .5, .7], 5); p.add(plate(g, t, .12, 2, .3), m, LIE @ T(0, 0, -qb)); p.add(plate(rrect(5, 24, .8), t, .12, 1, .3), m, LIE @ T(0, u0 - 16, -qb))
    for s in (-1, 1):
        xm = s * (x0 + x1) / 2; w = x1 - x0
        for u, v in ((u1 + .9, -1), (u0 - .9, 1)): p.add(sweep([(xm, qb, u - v * .1), (xm, qf - .1, u - v * .1), (xm, qf - t, u + v * .5), (xm, qf - t, u + v * 1.9)], (1, 0, 0), w * .92, t, .1, .9), m, F)
def band(name, pts, wide, lift, mat, parent, half, n=40, centred=0.0, free=-3):
    n = 7 if LITE else n
    """one side of a ribbon from its reel to the fork: smooth through pts, `wide` its width direction at each; key `up` lifts the end by `lift`"""
    P_ = np.array(pts, float); W_ = unit(np.array(wide, float)); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P_, axis=0), axis=1))]; from scipy.interpolate import PchipInterpolator, CubicSpline; q = np.linspace(0, s[-1], n); c = CubicSpline(s, P_)(q); w = unit(PchipInterpolator(s, W_)(q)); k = 2 if LITE else 7; V = np.stack([c + w * half * (j / (k - 1) * 2 - 1) for j in range(k)], 1).reshape(-1, 3); f = [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(n - 1) for j in range(k - 1)]; sg = math.copysign(1, P_[-1][0]); mm = np.array([(P_[-1][0] + sg * (s[-1] - q[i]), (j / (k - 1)) * 2 * half - centred) for i in range(n) for j in range(k)]); p = Part(name); p.add((V, f, np.zeros(len(V))), mat, mm=mm); o = p.obj(COL, parent, weighted=False, angle=180)
    o.shape_key_add(name='Basis'); a = o.shape_key_add(name='up', from_mix=False); a.value = 0.0; f0 = s[free]; y = np.repeat(np.clip((q - f0) / (s[-1] - f0), 0, 1), k); co = V + np.outer(y, U) * lift; a.data.foreach_set('co', (co * .001).ravel().astype(np.float32)); return o
def strip(name, half_x, u0, u1, q, mat, parent, cells=False):
    """the straight piece of band between the hooks. Modifier `band`: Slide moves it along, Press pushes it to the paper"""
    p = Part(name); nx = 5 if LITE else 57; xs = np.linspace(-half_x, half_x, nx); k = 2 if LITE else 9; us = np.linspace(u0, u1, k); V = np.array([(F @ (a, q, b, 1))[:3] for a in xs for b in us]); f = [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1) for i in range(nx - 1) for j in range(k - 1)]; um = (u0 + u1) / 2; mm = np.array([(a, b - um if cells else b - u0) for a in xs for b in us]); p.add((V, f, np.zeros(len(V))), mat, mm=mm); o = p.obj(COL, parent, weighted=False, angle=180)
    md = o.modifiers.new('band', 'NODES'); md.node_group = ty.band_group(); ty.gn(md, 'Half').value = half_x * .001; return o
def ribbon():
    v = Part('tw_fork'); hooks(v, M['fork'], 9.4, 12.4, ty.RIB[0], ty.RIB[1], -1.15, -2.15); vo = S('tw_fork', v); strip('tw_ribbon_mid', 11.0, ty.RIB[0], ty.RIB[1], -1.9, M['ribbon'], vo)
    w = Part('tw_white'); hooks(w, M['chrome'], 6.9, 8.7, ty.WHITE[0], ty.WHITE[1], -2.35, -2.95, .4); wo = S('tw_white', w); strip('tw_tape_mid', 7.9, ty.WHITE[0], ty.WHITE[1], -2.72, M['tape'], wo, True); um, wm = sum(ty.RIB) / 2, sum(ty.WHITE) / 2; f = Part('tw_reels')
    for s, n in ((-1, 'L'), (1, 'R')):
        cx, cy, cz = s * 97.0, 29.5, 103.0; e = pt(s * 11.0, -1.9, um); post = pt(s * 71.0, -.9, -19.5); mid = pt(s * 47, -1.15, -12.6)
        band(f'tw_ribbon_{n}', [(cx + s * 1, cy + 19.5, cz), (s * 86, cy + 20.4, cz + 4.5), post, mid, e], [(0, 0, 1), (0, .08, 1), (s * .16, .2, 1), U, U], ty.LIFT, M['ribbon'], shake, 6.5); pin = pt(s * 73.5, .9, -19.5); f.add(tube([pin - (0, 0, 13), pin + (0, 0, 8.5)], 1.5, 14), M['chrome']); f.add(lathe([(0, 1.2), (2.4, 1.0), (2.9, .2), (2.9, -.6), (0, -.6)], 20), M['chrome'], T(*(pin + (0, 0, 9.0)))); f.add(plate(circle(3.2, 6), 2.2, .3), M['steel'], T(*(pin - (0, 0, 14)))); f.add(sweep([pin - (0, 0, 13.5), pin - (0, 4, 15)], X, 9, 1.4, .3, .5), M['steel'])
        sp = Part(f'tw_spool_{n}'); st = M['dull']
        for z in (-7.4, 6.6): holes = [circle(3.6, 18, 11.5 * math.cos(a), 11.5 * math.sin(a))[::-1] for a in np.arange(5) * 2 * pi / 5 + .3]; sp.add(plate([circle(21.5, 72), circle(2.2, 16)[::-1]] + holes, .8, .3, 2, .5), st, T(cx, cy, cz + z))
        sp.add(lathe([(19.2 if s < 0 else 14.5, 6.4), (19.4 if s < 0 else 14.8, 0), (19.2 if s < 0 else 14.5, -6.4)], 72, [0, 0, 0]), M['ribbon'], T(cx, cy, cz)); sp.add(lathe([(0, 11.2), (1.7, 11.0), (2.1, 10.4), (2.1, 7.4)], 20), M['chrome'], T(cx, cy, cz)); sp.add(plate(rrect(9, 1.6, .5), 1.0, .2, 1, 0), M['steel'], T(cx, cy, cz + 7.6) @ R(35 * s, 'Z')); S(f'tw_spool_{n}', sp, origin=(cx, cy, cz)); f.add(lathe([(24.5, 0), (24.5, -14), (0, -14)], 64, [1, .3, 0]), M['dull'], T(cx, cy, cz + 5.5)); f.add(lathe([(0, -12.8), (23.4, -12.8), (23.4, 0), (24.5, 0)], 64, [0, 0, .5, 1]), M['dull'], T(cx, cy, cz + 5.5)); f.add(tube([(cx, cy, 30), (cx, cy, cz - 9)], 4, 14), M['dull'])
        # the small reel of the white tape stands in front of the plane of the bars' last inch, clear of their way
        rx, rq = s * 43.5, -2.72 - 7.6; e2 = pt(s * 7.9, -2.72, wm); G = F @ T(rx, rq, wm) @ axes((1, 0, 0), (0, -1, 0), (0, 0, -1)); t2 = Part(f'tw_reel_{n}'); [t2.add(plate([circle(8.2, 40), circle(1.4, 12)[::-1]], .6, .2, 2, .4), M['chrome'], G @ T(0, 0, z)) for z in (-3.6, 3.0)]; t2.add(lathe([(6.6 if s < 0 else 4.9, 2.9), (6.6 if s < 0 else 4.9, -2.9)], 40, [0, 0]), M['tape'], G); t2.add(lathe([(0, 5.2), (1.2, 5.0), (1.4, 3.6)], 14), M['steel'], G); S(f'tw_reel_{n}', t2, M=G)
        band(f'tw_tape_{n}', [pt(rx - s * 1.0, -3.72, wm), pt(s * 24, -3.1, wm), e2], [U, U, U], ty.LIFT_W, M['tape'], shake, 2.6, 30, 2.6, 0); f.add(plate(rounded([(s * 38, wm - 5), (s * 49, wm - 5), (s * 66, -27), (s * 62, -34), (s * 52, -26)][::s], 2), 1.3, .3), M['steel'], LIE @ T(0, 0, 4.2)); f.add(tube([pt(rx, rq, wm - 7.5), pt(rx, rq, wm + 3)], 1.2, 10), M['steel']); f.add(sweep([pt(rx, -5.0, wm - 6.6), pt(rx, rq - 3, wm - 6.6)], X, 8, 1.2, .3, .5), M['steel'])
    S('tw_reels', f)
ribbon(); print('BUILT ribbon', round(time.time() - t0, 1), flush=True)

# ---------------------------------------------------------------- card holders of clear plastic, standing at the paper
def cards():
    p = Part('tw_cards')
    for s in (-1, 1):
        g = rounded([(s * 13.6, -8.6), (s * 53, -8.6), (s * 53, 9.6), (s * 19.6, 9.6)][::s], [1.2, 2, 5, 3.2], 6); hole = circle(1.25, 18, s * 22.0, 5.6)[::-1]; V, f, E = plate([g, hole], .9, .18, 2, .6); lim = r + .32; q = V.copy(); psi = V[:, 1] / r; rad = lim + V[:, 2]; W = np.c_[V[:, 0], r - rad * np.cos(psi), rad * np.sin(psi)]; p.add((W, f, E), M['acrylic'], F, mm=np.c_[V[:, 0], V[:, 1], (V[:, 2] > .4)])
    o = S('tw_cards', p, weighted=False, angle=40); o.visible_shadow = True; q = Part('tw_card_feet')
    for s in (-1, 1):
        L = [(s * 14, -13), (s * 52, -13), (s * 52, -7.4), (s * 14, -7.4)][::s]; V, f, E = plate(rounded(L, 1.0), .8, .2, 2, .5); psi = V[:, 1] / r; rad = r + 1.35 + V[:, 2]; q.add((np.c_[V[:, 0], r - rad * np.cos(psi), rad * np.sin(psi)], f, E), M['steel'], F)
        for x in (18, 33, 48): u_ = -10.4; q.add(lathe([(0, .7), (1.0, .55), (1.5, .1), (1.5, -.3)], 18), M['chrome'], F @ T(s * x, r - (r + 2.1) * math.cos(u_ / r), (r + 2.1) * math.sin(u_ / r)) @ axes((1, 0, 0), (0, 0, 1), (0, -1, 0)))
        q.add(sweep([pt(s * 47, 1.3, -11), pt(s * 47, 3.2, -20), pt(s * 47, 7, -34)], X, 7, 1.4, .3, .4), M['steel'])
    S('tw_card_feet', q)
cards()

# ---------------------------------------------------------------- the carriage
def carriage():
    st, ch = M['steel'], M['chrome']; AX = T(*C) @ ALONG; pl = Part('tw_platen'); Rr, half = r - (.42 if LITE else .15), 119.0;      # behind the paper by more than a dent is deep (.09), or the black rubber shows through every letter
    roll = lathe([(0, half - .4), (6, half - .4), (Rr - 1, half - .4), (Rr - .3, half - .1), (Rr, half - .8), (Rr, 40), (Rr, 0), (Rr, -40), (Rr, -half + .8), (Rr - .3, -half + .1), (Rr - 1, -half + .4), (6, -half + .4), (0, -half + .4)], 128, [.2, .2, .4, 1, .8, 0, 0, 0, .8, 1, .4, .2, .2]) if not LITE else lathe([(0, half), (Rr - .6, half), (Rr, half - .8), (Rr, -half + .8), (Rr - .6, -half), (0, -half)], 112, [.2, .5, .5, .5, .5, .2]); pl.add(roll, M['platen'], AX @ T()); pl.add(lathe([(0, 152), (4, 152), (4, -152), (0, -152)], 24), st, AX)
    for s in (-1, 1):
        n = 28 if not LITE else 3; a = np.arange(n * 6) * 2 * pi / (n * 6); rr = 16.6 + .75 * np.clip(np.cos(a * n) * 1.5, -1, 1); pl.add(plate(np.c_[rr * np.cos(a), rr * np.sin(a)], 13, 1.0, 3, 1.2), M['bakelite'], AX @ T(0, 0, 136 if s > 0 else -149)); pl.add(lathe([(0, 1.6), (7.5, 1.2), (9.0, .1), (9.2, -.6)], 32), ch, AX @ T(0, 0, s * 149.2) @ (np.eye(4) if s > 0 else R(180, 'X'))); pl.add(lathe([(8, 0), (8.6, -.6), (8.6, -8), (6, -10)], 28), ch, AX @ T(0, 0, s * 136) @ (np.eye(4) if s > 0 else R(180, 'X')))
    n = 34 if not LITE else 5; a = np.arange(n) * 2 * pi / n; g = np.concatenate([[(q * math.cos(b + e), q * math.sin(b + e)) for q, e in ((14.6, -.055), (16.4, -.03), (16.4, .015), (14.6, .06))] for b in a]); pl.add(plate(g, 2.4, .2, 1, .6), st, AX @ T(0, 0, -122.2)); po = pl.obj(COL, car, origin=C, angle=30)
    p = Part('tw_carriage_body'); en = M['enamel']; out = rounded([(58, 108), (134, 108), (139, 122), (136, 150), (118, 164), (100, 160), (90, 152), (66, 152), (57, 140), (56, 122)], [3, 5, 6, 8, 6, 8, 8, 8, 6, 5], 6)
    for s in (-1, 1):
        p.add(plate([out, circle(6.2, 24, C[1], C[2])[::-1]], 3.2, .7, 3), en, T(s * 126.2 - 1.6) @ axes((0, 1, 0), (0, 0, 1), (1, 0, 0))); p.add(plate([circle(8.6, 32, C[1], C[2]), circle(4.1, 20, C[1], C[2])[::-1]], 4.6, .5, 2), ch, T(s * 126.6 - 2.3) @ axes((0, 1, 0), (0, 0, 1), (1, 0, 0)))
        for y, z in ((66, 114), (126, 114), (122, 152)): p.screw(ch, T(s * 127.8, y, z) @ axes((0, s, 0), (0, 0, 1), (s, 0, 0)), 3.0, 1.4, y + z)
    pan = lambda a, b: (-122 + 244 * a, *(lambda t: (C[1] + 20.6 * math.sin(t), C[2] - 20.6 * math.cos(t)))(-.75 + 2.35 * b)); p.add(sheet(pan, 3, 26, 1.2), M['dull']); p.add(plate(rounded([(60, 109.5), (134, 109.5), (134, 113.5), (60, 113.5)], 1), 244, .3, 1, .5), M['dull'], T(-122) @ axes((0, 1, 0), (0, 0, 1), (1, 0, 0)))
    # the paper table: rises behind the platen, leans as the sheet does, its upper rim rolled back
    def table(a, b):
        s = 4 + b * 66; y, z, le = ty.tail_point(s, True); o = 2.6 + 1.0 * (1 - b); k = max(0, b - .9) / .1; return (-117 + 234 * a, y + o * math.cos(le) + 4.0 * k * k, z - o * math.sin(le) - 3.0 * k * k)
    p.add(sheet(table, 5, 30, 1.3), en); y, z, le = ty.tail_point(56, True)
    for x in (-60, 60): p.add(sweep([(x, y + 7, z - 16), (x, y + 13, z - 60), (x, 118, 114)], X, 9, 1.6, .4, .4), M['dull'])
    for x in (-40, 40): a = [ty.tail_point(s, True) for s in (52, 80, 110, 140)]; p.add(tube([(x + (12 if x > 0 else -12) * i / 3, q[0] + 3.4 * math.cos(q[2]), q[1] - 3.4 * math.sin(q[2])) for i, q in enumerate(a)], 1.1, 10), ch)            # two wires hold up the rest of the sheet
    q = ty.tail_point(55, True); W_ = np.array([(-50, q[0] + 5.0, q[1] - 1.2), (50, q[0] + 5.0, q[1] - 1.2)]); p.add(sweep(W_, (0, math.sin(q[2]), math.cos(q[2])), 9, 1.4, .4, .6), M['steel']); [p.screw(ch, T(x, q[0] + 5.7, q[1] - 1.4) @ R(-90 - math.degrees(q[2]), 'X'), 2.4, 1.1, x) for x in (-24, 24)]
    # margin bar behind the platen: strokes, two sliding stops
    ym, zm = 134.0, 143.0; W = np.array([(118, ym, zm), (-118, ym, zm)], float); mv, mf, me_ = sweep(W, (0, .25, .97), 7, 1.8, .3); p.add((mv, mf, me_), M['scale'], scale=scale_uv(mv * (-1, 1, 1), W[0], (0, .25, .97)))
    for x in (-74, 66): p.add(plate(rrect(9, 12, 1.4), 4.4, .7), ch, T(x, ym + 2.2, zm) @ R(90, 'X')); p.add(plate(rrect(6, 5, 1.2), 5, .8), M['bakelite'], T(x, ym, zm + 5.5))
    p.obj(COL, car, angle=32)
    # the line lever at the left end, a long bright spoon
    q = Part('tw_lever'); a = np.array([(-131, 74, 153), (-135, 66, 157), (-141, 50, 159), (-148, 28, 159), (-154, 4, 156), (-158, -18, 151), (-160, -30, 147)], float); from scipy.interpolate import PchipInterpolator; tt = np.linspace(0, 6, 34); a = PchipInterpolator(range(7), a)(tt); wd = np.interp(tt, [0, 1, 3, 5, 5.6, 6], [8, 8, 9, 11.5, 11, 6]); q.add(sweep(a, (.90, .12, .42), wd * 1.12, np.interp(tt, [0, 5, 6], [2.8, 2.2, 1.6]), .8, .8), ch); q.add(lathe([(0, 5.4), (4.8, 5), (5.6, 4), (5.6, -7), (0, -7)], 28), ch, T(-130, 75, 154)); q.screw(st, T(-130, 75, 159.2), 3.6, 1.2, 20); q.obj(COL, car, origin=(-130, 75, 154), angle=36)
    q = Part('tw_release'); a = np.array([(129.5, 104, 150), (131, 100, 160), (133, 94, 167), (135, 86, 170)], float); q.add(sweep(PchipInterpolator(range(4), a)(np.linspace(0, 3, 16)), (1, .2, 0), np.interp(np.linspace(0, 3, 16), [0, 2, 3], [6, 6, 10]), 1.8, .6, .8), ch); q.obj(COL, car, angle=36)
def scale_uv(V, o, wide):
    """coordinates on the strip of strokes: x in letters, 0 at the carriage's left end"""
    wide = unit(np.array(wide, float)); a = (V[:, 0] + 116.84) / (92 * 2.54); b = ((V - np.asarray(o)) @ wide + 3.5) / 7.0; n = np.zeros(len(V)); return np.c_[a, b, n]
def bail():
    """the bar with its two rubber rollers that holds the sheet to the platen; it turns about the empty tw_bail (up: rotation_euler.x < 0)"""
    piv = (0, 97, 148); e = empty('tw_bail', car, piv); psi = math.radians(ty.PSI_BAIL); n = -math.cos(psi) * D + math.sin(psi) * U; c = C + n * (r + 4.7); t = math.sin(psi) * D + math.cos(psi) * U; face = unit(-math.cos(psi - .42) * D + math.sin(psi - .42) * U); wide = np.cross(X, face); wide = wide if wide[2] > 0 else -wide
    p = Part('tw_bail_bar'); W = np.array([c - X * 119, c + X * 119]); V, f, E = sweep(W, wide, 5.6, 1.3, .3); uv = scale_uv(V, c, wide); uv[(V - c) @ face < 0, 1] = 0; p.add((V, f, E), M['scale'], scale=uv)
    for s in (-1, 1):
        p.add(lathe([(2.0, 8), (4.3, 8), (4.68, 7.4), (4.68, -7.4), (4.3, -8), (2.0, -8)], 40, [.3, .8, 1, 1, .8, .3]), M['rubber'], T(*(c + X * s * 56)) @ ALONG); p.add(lathe([(0, 9.4), (2.6, 9.2), (3, 8.7), (3, -8.7), (2.6, -9.2), (0, -9.4)], 24), M['chrome'], T(*(c + X * s * 56)) @ ALONG); a = np.array([c + X * s * 118, c + X * s * 119.5 + (0, 6, 5), (s * 119.8, 82, 156), (s * 119.8, piv[1], piv[2])]); p.add(sweep(a, np.array([0, 0, 1]), 5, 1.4, .35, .8), M['chrome']); p.screw(M['chrome'], T(s * 119.2, piv[1], piv[2]) @ axes((0, -s, 0), (0, 0, 1), (-s, 0, 0)), 3, 1.2, 40)
    p.obj(COL, e, origin=(0, 0, 0), angle=34).matrix_local = Matrix.Translation(np.array(piv) * -.001)
carriage(); bail(); print('BUILT carriage', round(time.time() - t0, 1), flush=True)

# ---------------------------------------------------------------- finish: modifiers applied, dirt cast, pictures relative, a sheet in the machine
def lint(on):
    """what settles where paper is struck all day: bits of fibre, dust, crumbs of ink, on everything that lies still round the guide"""
    bpy.context.view_layer.update(); V, F, n = [], [], 0
    for o in on: me = o.data; v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); m = np.array(o.matrix_world); V.append((v.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]) * 1000); F += [tuple(i + n for i in q.vertices) for q in me.polygons]; n += len(V[-1])
    t = BVHTree.FromPolygons(np.concatenate(V).tolist(), F); r_ = np.random.default_rng(21); p = Part('tw_lint'); k = 0
    while k < 1500:
        front = r_.random() < .38; x = r_.normal(0, 21) if r_.random() < .72 else r_.uniform(-75, 75); o_, d = ((x, -40, r_.uniform(96, 135)), (0, 1, -.12)) if front else ((x, r_.uniform(-12, 58), 175), (r_.normal(0, .1), .18, -1)); hit = t.ray_cast(Vector(o_), Vector(d).normalized()); k += 1
        if hit[0] is None or (front and r_.random() < .45): continue
        c, q = np.array(hit[0]), np.array(hit[1]); q = q if q @ np.array(d) < 0 else -q; a = unit(np.cross(q, r_.normal(size=3))); b = np.cross(q, a); dark_ = float(r_.random() < .20)
        if r_.random() < .40:                                                                       # a bit of fibre: curled, resting on two places
            L_ = float(np.clip(r_.lognormal(np.log(.95), .6), .25, 3.2)); s = np.linspace(-.5, .5, 9); h_ = r_.normal(0, .9) * s * 2 + r_.normal(0, .7) * np.sin(s * 7 + r_.uniform(0, 6)); st = np.c_[np.cumsum(np.cos(h_)), np.cumsum(np.sin(h_))] * L_ / 9; st -= st.mean(0); up_ = .018 + r_.uniform(.02, .30) * L_ * .35 * np.cos(s * math.pi) ** 2 * r_.random(); V_, F_, E_ = tube(c + st[:, :1] * a + st[:, 1:] * b + up_[:, None] * q, r_.uniform(.007, .013), 3, False); p.add((V_, F_, E_), M['lint'], kind=np.tile((dark_ * .8, 0, 0), (len(V_), 1)))
        else: w_ = float(np.clip(r_.lognormal(np.log(.045), .55), .015, .20)); an = np.sort(r_.uniform(0, 2 * math.pi, 5)); V_ = np.vstack([c + (np.cos(an)[:, None] * a + np.sin(an)[:, None] * b) * w_ * r_.uniform(.7, 1.2, (5, 1)) + q * .006, c + q * w_ * r_.uniform(.25, .7)]); p.add((V_, [(i, (i + 1) % 5, 5) for i in range(5)], np.zeros(6)), M['lint'], kind=np.tile((dark_, 0, 0), (6, 1)))
    S('tw_lint', p, weighted=False, angle=180)
if not LITE: lint([o for o in COL.objects if o.name in ('tw_segment', 'tw_card_feet', 'tw_reels', 'tw_inside', 'tw_trim')])
ty.path_curve(COL, shake); bpy.context.view_layer.update(); keep = ('tw_ribbon', 'tw_tape', 'tw_lint'); O = [o for o in COL.objects if o.type == 'MESH']; bake_mods([o for o in O if not o.name.startswith(keep)]); print('BUILT modifiers', round(time.time() - t0, 1), flush=True)
mov = lambda o: any(k in o.name for k in ('platen', 'carriage', 'tw_lever', 'release', 'bail')); rest_ = [o for o in O if not o.name.startswith(keep)]; occlusion([o for o in rest_ if not mov(o)], 10 if FAST else 26); occlusion([o for o in rest_ if mov(o)], 10 if FAST else 26); print('BUILT occlusion', round(time.time() - t0, 1), flush=True); [o.data.attributes.new('ao', 'FLOAT', 'POINT').data.foreach_set('value', np.ones(len(o.data.vertices), np.float32)) for o in O if o.name.startswith(keep)]
bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); n = 0
for o in O: me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles)
print('TRIANGLES', NAME, n, 'objects', len(COL.objects)); ty.finish_file(os.path.join(H, NAME + '.blend')); print('SAVED', NAME + '.blend', round(os.path.getsize(os.path.join(H, NAME + '.blend')) / 1e6, 1), 'MB', round(time.time() - t0, 1), 's')
