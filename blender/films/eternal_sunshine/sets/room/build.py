"""builds room.blend: the shell, the things, the marks (Blender, no card needed). Measures: plan_room.py.   blender -b --factory-startup -P build.py"""
import math, os, random, sys
import bpy, numpy as np
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import plan_room as P, mats, shapes; from shapes import Shape, T, R, arc, RND, ring, fine
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; mats.all_(); X, Y, Z, B = P.X, P.Y, P.Z, P.BOARD; CC = os.environ.get('CC0M', os.path.join(HERE, 'cc0', 'mod'))
def coll(name, parent=None): c = bpy.data.collections.new(name); (parent or sc.collection).children.link(c); return c
room = coll('room'); shell = coll('shell', room); C = {'shell': shell}; body, wall_e_, west_, east_ = [coll(n, shell) for n in ('shell_body', 'shell_wall_e', 'shell_west', 'shell_east')]      # apart, so that rooms can stand in a row and share a wall
def own(name, parent=None): C[name] = coll(name, parent or room); return C[name]
# ---------------------------------------------------------------- boards: walls, ceiling, floor
PROF = [(0, .0050), (.0012, .0044), (.0030, .0020), (.0046, .0006), (.0064, .00008), (.0085, 0)]
def boards(s, mat, u0, u1, z0, z1, place, U, pitch=B, holes=(), tile=1.9, prof=PROF, tilt=.006, cup=.0004, rows=5, joints=None, ends=.0):
    """boards side by side across u, running along z. place(u, z, depth) -> point; holes = (ua, ub, za, zb)"""
    n = int(round((u1 - u0) / pitch)); edge = [(a, d) for a, d in prof] + [(pitch / 2, None)] + [(pitch - a, d) for a, d in reversed(prof)]; xs = [x for x, _ in edge]
    for i in range(n):
        ua = u0 + i * pitch; ti, cu, row, off, ch, lift = RND.gauss(0, tilt), RND.gauss(cup, cup * .6), RND.randrange(12), RND.uniform(0, 6), RND.random(), RND.gauss(0, .00012)
        full = [(-cu if dd is None else dd) + ti * (x - pitch / 2) + lift for x, dd in edge]; f = lambda x: float(np.interp(x, xs, full))
        cutsu = sorted({ua, ua + pitch} | {max(ua, min(ua + pitch, q)) for h in holes for q in h[:2]})
        for a, b in zip(cutsu, cutsu[1:]):
            if b - a < 1e-5: continue
            mid = (a + b) / 2; spans = [(z0, z1)]
            for ha, hb, za, zb in holes:
                if ha <= mid <= hb: spans = [q for s0, s1 in spans for q in ((s0, min(s1, za)), (max(s0, zb), s1)) if q[1] - q[0] > 1e-4]
            pts = [(a - ua, f(a - ua))] + [(x, d) for x, d in zip(xs, full) if a - ua + 1e-6 < x < b - ua - 1e-6] + [(b - ua, f(b - ua))]; m = len(pts)
            for s0, s1 in spans:
                cut = sorted({s0, s1} | {j for j in (joints[i % len(joints)] if joints else []) if s0 < j < s1})
                for p0, p1 in zip(cut, cut[1:]):
                    k = max(1, int(rows * (p1 - p0) / (z1 - z0) + .5)); V, G, W, Uv, F = [], [], [], [], []; wob = [RND.gauss(0, .00016) for q in range(k + 1)]
                    if len(cut) > 2: row, off = RND.randrange(12), RND.uniform(0, 6)
                    for q in range(k + 1):
                        z = p0 + (p1 - p0) * q / k; z += ends if q == 0 and p0 > s0 else -ends if q == k and p1 < s1 else 0
                        for x, dd in pts: jx = min(x, pitch - x); V.append(place(ua + x, z, dd + wob[q])); G.append((off + z, row * tile / 12 + x - pitch / 2)); W.append((max(0, 1 - abs(jx - .0066) / .004) * .8, max(0, 1 - jx / .0034), ch)); Uv.append(U(ua + x, z))
                    for q in range(k):
                        for j in range(m - 1): F.append((q * m + j, q * m + j + 1, (q + 1) * m + j + 1, (q + 1) * m + j))
                    s.put(V, F, G, W, mat, None, Uv)
    return s
def flip(s): s.f = [f[::-1] for f in s.f]; return s
def nails(s, mat, u0, u1, pitch, place, U, holes=(), rows=(.10, .93, 1.74, 2.42)):
    """painted-over nail heads where the boards are nailed to the battens"""
    for i in range(int(round((u1 - u0) / pitch))):
        for z in rows:
            for e in (.024, pitch - .024):
                u, zz = u0 + i * pitch + e + RND.gauss(0, .003), z + RND.gauss(0, .006)
                if any(a - .02 < u < b + .02 and c - .02 < zz < d + .02 for a, b, c, d in holes): continue
                r_ = RND.uniform(.0024, .0031); h_ = RND.choice((-.0004, .0003, .0004)); V, F, W = [place(u, zz, -.00035 - h_)], [], [(.2, .1, .5)]
                for q, dd, jn in ((.62, -.0003 - h_ * .8, .1), (1.0, .0002, .22)): V += [place(u + r_ * q * math.cos(a), zz + r_ * q * math.sin(a), dd) for a in np.linspace(0, 2 * math.pi, 11)[:-1]]; W += [(.3, jn, .5)] * 10
                for k in range(10): j = (k + 1) % 10; F += [(0, 1 + k, 1 + j), (1 + k, 11 + k, 11 + j, 1 + j)]
                s.put(V, F, [(5 + zz, u) for q in V], W, mat, None, [U(u, zz)] * len(V))
    return s
WIN = [(cx - P.WIN_W / 2 - .004, cx + P.WIN_W / 2 + .004, P.SILL - .03, P.HEAD + .004) for cx in P.WIN_X]; DOOR = (P.DOOR_Y - P.DOOR_W / 2 - .004, P.DOOR_Y + P.DOOR_W / 2 + .004, -.01, P.DOOR_H + .004)
Ux = lambda u, z: ((u + X) / (2 * X), z / Z); Uy = lambda u, z: ((u + Y) / (2 * Y), z / Z)
def south(name, u0, u1, c): pl = lambda u, z, d: (u, -Y - d, z); return flip(nails(boards(Shape(name), 'wall_s', u0, u1, 0, Z, pl, Ux), 'wall_s', u0, u1, B, pl, Ux)).done(c)
def north(name, u0, u1, c): pl = lambda u, z, d: (u, Y + d, z); return nails(boards(Shape(name), 'wall_n', u0, u1, 0, Z, pl, Ux, holes=WIN), 'wall_n', u0, u1, B, pl, Ux, holes=WIN).done(c)
def side(name, sx, mat, c):
    pl = lambda u, z, d: (sx * (X + d), u, z); s = nails(boards(Shape(name), mat, -Y, Y, 0, Z, pl, Uy, pitch=2 * Y / 38, holes=[DOOR]), mat, -Y, Y, 2 * Y / 38, pl, Uy, holes=[DOOR]); return (flip(s) if sx > 0 else s).done(c)
CP = [(0, .004), (.0012, .0035), (.003, .0014), (.0046, .0004), (.0064, 0), (.009, 0)]; FP = [(0, .011), (.0011, .011), (.0013, .0022), (.0024, .0007), (.0045, .00012), (.010, 0)]
def ceiling(name, u0, u1, c): return boards(Shape(name), 'ceiling', -Y, Y, u0, u1, lambda y, x, d: (x, y, Z + d), lambda y, x: (0, 0), pitch=2 * Y / 32, prof=CP, rows=6).done(c)
def floor(name, u0, u1, c, seed):
    r = random.Random(seed); L = u1 - u0; k_ = 2 if L > 3 else 1; J = [[u0 + L * ((q + r.uniform(.12, .88)) / k_) for q in range(k_)] for i in range(P.FLOOR_BOARDS)]
    s = flip(boards(Shape(name), 'floor', -Y, Y, u0, u1, lambda y, x, d: (x, y, -d), lambda y, x: ((x + X) / (2 * X), (y + Y) / (2 * Y)), pitch=2 * Y / P.FLOOR_BOARDS, prof=FP, tile=2.12, tilt=.004, cup=.0005, rows=6, joints=J, ends=.0007)); w = 2 * Y / P.FLOOR_BOARDS
    for i in range(P.FLOOR_BOARDS):                                                                      # nail heads over the joists
        for xj in [q for q in np.arange(-X + .16, 60, .52) if u0 < q < u1] + [q + e for q in J[i] for e in (-.022, .022)]:
            for e in (.032, w - .032):                                                          # sunk a little, with a dark ring of dirt round it, some with paint still on
                cx, cy, rn, an = xj + r.gauss(0, .003), -Y + i * w + e + r.gauss(0, .002), r.uniform(.0030, .0037), np.linspace(0, 2 * math.pi, 13)[:-1]; el = r.uniform(.82, 1.0); at_ = lambda q, h: [(cx + rn * q * math.cos(a), cy + rn * q * el * math.sin(a), h) for a in an]; F_ = [(0, 1 + k, 1 + (k + 1) % 12) for k in range(12)] + [(1 + 12 * j + k, 13 + 12 * j + k, 13 + 12 * j + (k + 1) % 12, 1 + 12 * j + (k + 1) % 12) for j in (0, 1) for k in range(12)]
                s.put([(cx, cy, .00016)] + at_(.80, .00020) + at_(1.02, .00012) + at_(1.42, .00006), F_, [(cx, cy)] * 37, [(.0, .15, r.random())] * 13 + [(0, 1, .5)] * 12 + [(0, 0, .5)] * 12, 'nail')
    return s.done(c, angle=50)
def trims(name, u0, u1, c, ends=True):
    """skirting and picture rail"""
    s = Shape(name); sk = [(0, 0), (.018, 0), (.018, .098), (.0165, .104), (.012, .108), (.0105, .114), (.0105, .126), (.008, .131), (.003, .134), (0, .134)]; pr = [(0, 0), (.010, 0), (.016, .004), (.020, .012), (.021, .020), (.018, .026), (.024, .031), (.026, .036), (.024, .040), (0, .040)]; j = lambda i, p: .55 if p.y < .003 else .35 if p.x < .001 else 0
    for z, pf in ((0, sk), (2.232, pr)):
        s.sweep(pf, (u0, -Y, z), (u1, -Y, z), 'trim', out=(0, 1, 0), joint=j); s.sweep(pf, (u1, Y, z), (u0, Y, z), 'trim', out=(0, -1, 0), joint=j)
        if ends:
            for sx in (-1, 1):
                for a, b in ([(-Y, Y)] if z else [(-Y, DOOR[0] - .088), (DOOR[1] + .088, Y)]):
                    if sx < 0: s.sweep(pf, (-X, b, z), (-X, a, z), 'trim', out=(1, 0, 0), joint=j)
                    else: s.sweep(pf, (X, a, z), (X, b, z), 'trim', out=(-1, 0, 0), joint=j)
    return s.done(c)
south('wall_south', -X, X, body); north('wall_north', -X, X, body); side('wall_east', 1, 'wall_e', wall_e_); side('wall_west', -1, 'wall_w', west_); ceiling('ceiling', -X, X, body); floor('floor', -X, X, body, 4); trims('trims', -X, X, body); print('BUILT walls, floor, ceiling', flush=True)
# ---------------------------------------------------------------- windows
def window(name, cx, c):
    s = Shape(name); W2, z0, z1 = P.WIN_W / 2, P.SILL, P.HEAD; yo = Y + P.WALL; tr = 'trim'
    for sx in (-1, 1):
        s.box((.022, .165, z1 - z0 + .03), (cx + sx * (W2 + .011), Y + .0825, (z0 + z1) / 2), tr, .002); s.box((.090, .021, z1 - z0 + .002), (cx + sx * (W2 + .047), Y - .0095, (z0 + z1) / 2), tr, .004, cuts=(1, 1, 6)); s.box((.012, .010, z1 - z0), (cx + sx * (W2 + .010), Y - .023, (z0 + z1) / 2), tr, .004)
        s.box((.015, .013, z1 - z0), (cx + sx * (W2 - .0075), Y + .0775, (z0 + z1) / 2), tr, .005)                                                  # the bead that keeps the sash in its track
    s.box((P.WIN_W + .06, .165, .022), (cx, Y + .0825, z1 + .011), tr, .002); s.box((P.WIN_W + .235, .024, .094), (cx, Y - .011, z1 + .047), tr, .004, cuts=(8, 1, 1)); s.box((P.WIN_W + .262, .036, .014), (cx, Y - .014, z1 + .101), tr, .005); s.box((P.WIN_W, .013, .015), (cx, Y + .0775, z1 - .0075), tr, .005)
    s.box((P.WIN_W + .262, .165, .030), (cx, Y + .0055, z0 - .015), 'sill', .011, seg=4, cuts=(14, 3, 1)); s.box((P.WIN_W + .19, .017, .078), (cx, Y - .008, z0 - .069), tr, .005); s.box((P.WIN_W + .10, .115, .034), (cx, yo + .010, z0 - .030), 'sill', .006, M=T(cx, yo, z0) @ R(-7, 'X') @ T(-cx, -yo, -z0))
    zm = (z0 + z1) / 2; g = Shape(name.replace('window', 'glass'))
    def sash(y, a, b, bottom, top):
        d = .034; st = .046
        for sx in (-1, 1): s.box((st, d, b - a), (cx + sx * (W2 - st / 2 - .002), y, (a + b) / 2), tr, .003, cuts=(1, 1, 4))
        s.box((P.WIN_W - 2 * st - .002, d, bottom), (cx, y, a + bottom / 2), tr, .003, cuts=(6, 1, 1)); s.box((P.WIN_W - 2 * st - .002, d, top), (cx, y, b - top / 2), tr, .003, cuts=(6, 1, 1)); iw = P.WIN_W - 2 * st - .004
        for k in (1, 2): x = cx - iw / 2 + iw * k / 3; s.box((.019, .020, b - a - bottom - top + .002), (x, y + .004, (a + bottom + b - top) / 2), tr, .004); s.box((.0085, .030, b - a - bottom - top + .002), (x, y - .001, (a + bottom + b - top) / 2), tr, .003)
        for k in range(3):                                                                                        # putty, outside, a slant round every pane
            xa, xb = cx - iw / 2 + iw * k / 3 + (.0095 if k else 0), cx - iw / 2 + iw * (k + 1) / 3 - (.0095 if k < 2 else 0); za, zb = a + bottom, b - top; q = .009; y1, y2 = y + .0045, y + .0165
            for p, d_, o_ in (((xa, za), (xb, za), (0, 1)), ((xb, zb), (xa, zb), (0, -1)), ((xb, za), (xb, zb), (-1, 0)), ((xa, zb), (xa, za), (1, 0))): s.put([(p[0], y2, p[1]), (d_[0], y2, d_[1]), (d_[0] + o_[0] * q, y1, d_[1] + o_[1] * q), (p[0] + o_[0] * q, y1, p[1] + o_[1] * q)], [(0, 1, 2, 3)], [(0, 0), (.4, 0), (.4, .01), (0, .01)], [(.3, .2, .4)] * 4, 'sill')
        g.put([(cx - iw / 2, y + .0045, a + bottom), (cx + iw / 2, y + .0045, a + bottom), (cx + iw / 2, y + .0045, b - top), (cx - iw / 2, y + .0045, b - top)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], [(0, 0, .5)] * 4, 'glass', None, [((q - cx + W2) / P.WIN_W, (w - z0) / (z1 - z0)) for q, w in ((cx - iw / 2, a + bottom), (cx + iw / 2, a + bottom), (cx + iw / 2, b - top), (cx - iw / 2, b - top))])
    sash(Y + .102, z0 + .001, zm + .017, .074, .034); sash(Y + .139, zm - .017, z1 - .001, .034, .046)
    b = 'brass'; y = Y + .102; s.box((.062, .026, .004), (cx, y + .002, zm + .019), b, .0015, chance=.4); s.lathe([(0, 0), (.0085, 0), (.0085, .007), (.006, .010), (0, .011)], b, T(cx, y, zm + .021), 20, touch=.5); s.box((.052, .012, .005), (cx + .018, y + .004, zm + .029), b, .002, chance=.9, M=T(cx, y, 0) @ R(12) @ T(-cx, -y, 0)); s.lathe([(0, -.002), (.007, 0), (.0085, .005), (.006, .010), (0, .011)], b, T(cx + .043, y + .010, zm + .030), 16, touch=.9)
    for sx in (-1, 1): x = cx + sx * .36; s.box((.040, .003, .026), (x, y - .0185, z0 + .038), b, .001, chance=.3); s.sweep([(0, 0), (.004, -.001), (.012, .001), (.018, .008), (.0165, .0095), (.011, .004), (.004, .002), (0, .002)], (x + .016, y - .019, z0 + .030), (x - .016, y - .019, z0 + .030), b, out=(0, -1, 0), closed=True)
    o = s.done(c); gl = g.done(c, smooth=False); gl.visible_shadow = False; return o
window('window_w', P.WIN_X[0], body); window('window_e', P.WIN_X[1], body); print('BUILT windows', flush=True)
# ---------------------------------------------------------------- the solid of the walls (keeps the light out), door frames
def core(name, c, x0=-X, x1=X, ends=True, wins=P.WIN_X):
    s = Shape(name); y = Y + P.WALL / 2 + .003; d = P.WALL - .006; k = 'core'; q = lambda a, b, z0, z1, yy: s.box((b - a, d, z1 - z0), ((a + b) / 2, yy, (z0 + z1) / 2), k, .001, seg=1); ZT = Z + .003
    e = P.WALL if ends else 0; q(x0 - e, x1 + e, -.2, ZT, -y); xs = [x0 - e] + [v for cx in wins if x0 < cx < x1 for v in (cx - P.WIN_W / 2 - .020, cx + P.WIN_W / 2 + .020)] + [x1 + e]
    for a, b in zip(xs[::2], xs[1::2]): q(a, b, -.2, ZT, y)
    for a, b in zip(xs[1::2], xs[2::2]): q(a, b, -.2, P.SILL - .062, y); q(a, b, P.HEAD + .020, ZT, y)
    t = Shape(name + '_top'); t.box((x1 - x0 + 2 * e, 2 * Y + .3, .15), ((x0 + x1) / 2, 0, Z + .097), k, .001, seg=1); t.done(c, smooth=False)
    s.box((x1 - x0 + 2 * e, 2 * Y + .3, .15), ((x0 + x1) / 2, 0, -.092), k, .001, seg=1); return s.done(c, smooth=False)
def core_side(name, sx, c):
    s = Shape(name); x = sx * (X + P.WALL / 2); d = P.WALL - .014; a, b = DOOR[0] - .018, DOOR[1] + .018
    for y0, y1, z0, z1 in ((-Y, a, -.1, Z + .003), (b, Y, -.1, Z + .003), (a, b, P.DOOR_H + .022, Z + .003), (a, b, -.1, -.012)): s.box((d, y1 - y0, z1 - z0), (x, (y0 + y1) / 2, (z0 + z1) / 2), 'core', .001, seg=1)
    return s.done(c, smooth=False)
# ---------------------------------------------------------------- the tops of the walls, seen only when the ceiling is gone: ends of the boards, lath and plaster, the plate on which the joists lay, clean where they lay
JOIST = .52
def tops(c):
    s = Shape('wall_tops'); q = random.Random(41); z0 = Z + .0052; W_ = P.WALL
    def wall(ax, a, b, t0, pitch):
        """one wall: runs along ax from a to b, t0 = its lower side"""
        at = (lambda u, t, z: (u, t, z)) if ax == 'x' else (lambda u, t, z: (t, u, z)); al = 0 if ax == 'x' else 1; tm = t0 + W_ / 2; top = z0 + .0062
        for i in range(int(round((b - a) / pitch))):                                           # the boards of both rooms, sawn off by hand
            for sd in (.0090, W_ - .0090): h = z0 - .0008 + q.gauss(0, .0011); s.box(at(pitch - .0011, .0168, .05), at(a + (i + .5) * pitch, t0 + sd + q.gauss(0, .0003), h - .025), 'board_end', .0011, seg=1, along=al)
        for sd, side in ((.0235, 1), (W_ - .0235, -1)):                                        # a ragged line of plaster, a lath in it here and there
            m = int((b - a) / .016); ph = [q.uniform(0, 6) for k in range(2)]; low = [min(0.0, -.010 * (math.sin(k * .031 + ph[0]) + math.sin(k * .0137 + ph[1]) - .9)) for k in range(m + 1)]
            V = [at(a + (b - a) * k / m, t0 + sd + (j - 1) * .0058 + q.gauss(0, .0006), z0 - .0016 + low[k] * .5 + q.gauss(0, .0007) + (.0008 if j == 1 else -.0010)) for k in range(m + 1) for j in range(3)]; F = [(k * 3 + j, k * 3 + j + 1, (k + 1) * 3 + j + 1, (k + 1) * 3 + j) for k in range(m) for j in range(2)]
            s.put(V, F if ax == 'y' else [f[::-1] for f in F], [((b - a) * k / m, j * .006) for k in range(m + 1) for j in range(3)], [(0, .25 if j == 1 else .7, q.random()) for k in range(m + 1) for j in range(3)], 'plaster'); u = a + q.uniform(0, .4)
            while u < b - .1: L = min(b - u - .01, q.uniform(.35, 1.1)); s.box(at(L, .0062, .030), at(u + L / 2, t0 + sd + side * .0042, z0 - .015 + q.gauss(.0004, .0009)), 'raw_old', .0010, seg=1, along=al); u += L + q.uniform(.02, .5)
        u = a
        while u < b - 1e-6:                                                                    # the plate, in lengths, nailed down
            L = q.uniform(1.25, 2.3); L = b - u if b - u - L < .5 else L; dz = q.gauss(0, .0010); s.box(at(L - .0022, .0995, .042), at(u + L / 2, tm + q.gauss(0, .0011), top - .021 + dz), 'raw_top', .0022, seg=2, along=al, cuts=(12, 1, 1) if ax == 'x' else (1, 12, 1))
            for e in (.045, L - .045):
                for w in (-.028, .026): s.lathe([(.0044, -.0006), (.0042, .0004), (.0030, .0011), (0, .0012)], 'steel', T(*at(u + e + q.gauss(0, .006), tm + w + q.gauss(0, .005), top + dz)), 9)
            u += L
        for i in range(int((b - a) / JOIST) + 1):
            u = a + .22 + i * JOIST + q.gauss(0, .006)
            if u > b - .06: break
            if q.random() < .17: h, L = q.uniform(.035, .085), q.uniform(.075, .112); s.box(at(.045, L, h), at(u, tm + q.uniform(-.012, .012), top + h / 2 + .0006), 'raw_old', .0018, seg=2, along=1 - al, M=T(*at(u, tm, 0)) @ R(q.gauss(0, 2.2)) @ T(*[-v for v in at(u, tm, 0)])); continue       # one was sawn off and left lying in its place
            s.box(at(.0455, .0962, .0012), at(u, tm, top + .0009), 'raw_clean', .0004, seg=1, along=1 - al)
            for w in (-.022, .024): s.lathe([(.0021, .0002), (0, .0002)], 'black', T(*at(u + q.gauss(0, .004), tm + w + q.gauss(0, .004), top + .0015)), 8)
            if q.random() < .5: a_ = q.uniform(0, 6.28); s.tube([at(u + .01 + r_ * math.cos(a_ + r_ * 3), tm - .02 + r_ * math.sin(a_ + r_ * 3), top + .0030 + r_ * .03) for r_ in (0, .036, .058)], .0015, 'steel', 6)       # a drawn nail
        for k in range(int((b - a) * 95)): r_ = min(.011, .0012 + q.expovariate(1 / .0016)); s.lathe([(r_, r_ * .25), (r_ * .8, r_ * .8), (0, r_ * 1.05)], q.choice(('plaster', 'plaster', 'raw_old', 'dust_bits')), T(*at(q.uniform(a, b), t0 + W_ * q.betavariate(1.2, 1.2), top - .001)) @ R(q.uniform(0, 360)) @ R(q.uniform(-35, 35), 'X'), q.choice((4, 5, 6)))
    for sy in (-1, 1): wall('x', -X - W_, X + W_, -Y - W_ if sy < 0 else Y, B)
    for sx in (-1, 1): wall('y', -Y, Y, -X - W_ if sx < 0 else X, 2 * Y / 38)
    o = s.done(c, angle=40); o.hide_render = o.hide_viewport = True; return o
core('core', body); core_side('core_west', -1, west_); core_side('core_east', 1, east_); tops(body); print('BUILT tops of the walls', flush=True)
def door_frame(name, sx, c):
    s = Shape(name); tr = 'trim'; xm = sx * (X + P.WALL / 2); y0, y1 = P.DOOR_Y - P.DOOR_W / 2, P.DOOR_Y + P.DOOR_W / 2; H = P.DOOR_H
    for y, e in ((y0, -1), (y1, 1)):
        s.box((P.WALL + .002, .024, H + .02), (xm, y + e * .012, H / 2 + .01), tr, .002, cuts=(1, 1, 8)); s.box((.100, .012, H), (xm + sx * .029, y - e * .006, H / 2), tr, .003)                                                  # lining and stop
        for f in (0, 1): x = sx * (X - .010) if f == 0 else sx * (X + P.WALL + .010); s.box((.021, .086, H + .004), (x, y + e * .049, H / 2), tr, .004, cuts=(1, 1, 8)); s.box((.010, .012, H), (x - sx * (.013 if f == 0 else -.013), y + e * .012, H / 2), tr, .004)
    s.box((P.WALL + .002, P.DOOR_W + .048, .024), (xm, P.DOOR_Y, H + .012), tr, .002); s.box((.100, P.DOOR_W, .012), (xm + sx * .029, P.DOOR_Y, H - .006), tr, .003)
    for f in (0, 1): x = sx * (X - .012) if f == 0 else sx * (X + P.WALL + .012); s.box((.024, P.DOOR_W + .226, .092), (x, P.DOOR_Y, H + .048), tr, .004); s.box((.036, P.DOOR_W + .25, .013), (x - sx * (.004 if f == 0 else -.004), P.DOOR_Y, H + .100), tr, .005)
    s.box((P.WALL + .03, P.DOOR_W, .016), (xm, P.DOOR_Y, .003), 'desk', .006, seg=3, cuts=(1, 6, 1)); return s.done(c)
door_frame('frame_west', -1, west_); door_frame('frame_east', 1, east_)
# ---------------------------------------------------------------- doors: panels, knobs, hinges, the slot for letters
KNOB = [(0, 0), (.027, 0), (.027, .003), (.020, .006), (.012, .009), (.0095, .016), (.010, .024), (.0165, .031), (.0245, .040), (.0265, .048), (.0245, .056), (.017, .0625), (.008, .0645), (0, .065)]
SLOT = dict(z=.95, w=.216, h=.040, plate=(.268, .082))
def door(name, sx, c, slot=False):
    """the leaf, shut; origin on its hinge line. Its room side lies level with the wall"""
    s = Shape(name); th = .042; xm = sx * (X + .003 + th / 2); W, H, z0 = P.DOOR_W - .007, P.DOOR_H - .010, .008; y0, y1 = P.DOOR_Y - W / 2, P.DOOR_Y + W / 2; d = 'door'; st, mu = .112, .098; rails = [(z0, .215), (.850, 1.050), (z0 + H - .112, z0 + H)]
    for a, b in ((y0, y0 + st), (y1 - st, y1)): s.box((th, b - a, H), (xm, (a + b) / 2, z0 + H / 2), d, .0022, cuts=(1, 1, 10))
    for i, (a, b) in enumerate(rails):
        ya, yb = y0 + st, y1 - st
        if slot and i == 1:
            sa, sb, za, zb = P.DOOR_Y - SLOT['w'] / 2, P.DOOR_Y + SLOT['w'] / 2, SLOT['z'] - SLOT['h'] / 2, SLOT['z'] + SLOT['h'] / 2
            gy = sorted({ya, sa, sb, yb} | {ya + (yb - ya) * k / 8 for k in range(9)}); gz = [a, za, zb, b]; row = 5 * 1.9 / 12
            for f in (-1, 1):                                                                                                                                    # one plank, cut through: its two faces without the hole
                V = [(xm + f * th / 2, y, z) for y in gy for z in gz]; F = [(i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + j + 1, i * 4 + j + 1) for i in range(len(gy) - 1) for j in range(3) if not (j == 1 and sa - 1e-6 <= gy[i] and gy[i + 1] <= sb + 1e-6)]; s.put(V, F if f > 0 else [q[::-1] for q in F], [(3 + y, row + z - .95) for x_, y, z in V], [(0, 0, .4)] * len(V), d)
            for q in (((ya, a), (yb, a)), ((yb, b), (ya, b))): V = [(xm - th / 2, q[0][0], q[0][1]), (xm + th / 2, q[0][0], q[0][1]), (xm + th / 2, q[1][0], q[1][1]), (xm - th / 2, q[1][0], q[1][1])]; s.put(V, [(0, 1, 2, 3)], [(0, 0)] * 4, [(0, 0, .4)] * 4, d)
        else: s.box((th, yb - ya, b - a), (xm, (ya + yb) / 2, (a + b) / 2), d, .0018, cuts=(1, 6, 1))
    jm = lambda i, p_: .7 if p_.x > .0155 else .4 if p_.x < .0005 else 0
    for a, b in ((rails[0][1], rails[1][0]), (rails[1][1], rails[2][0])):
        s.box((th, mu, b - a), (xm, P.DOOR_Y, (a + b) / 2), d, .0018, cuts=(1, 1, 5))
        for ya, yb in ((y0 + st, P.DOOR_Y - mu / 2), (P.DOOR_Y + mu / 2, y1 - st)):
            s.box((.012, yb - ya, b - a), (xm, (ya + yb) / 2, (a + b) / 2), d, .001, along=2)
            for f in (-1, 1):                                                                                                                                    # the moulding round the panel, mitred
                x = xm + f * th / 2; pf = [(0, -.0145), (.0165, -.0145), (.0150, -.0105), (.0115, -.0075), (.0095, -.0045), (.0080, -.0010), (.0055, .0012), (.0025, .0014), (0, .0004)]
                for p, q, o in (((x, ya, a), (x, yb, a), (0, 0, 1)), ((x, yb, a), (x, yb, b), (0, -1, 0)), ((x, yb, b), (x, ya, b), (0, 0, -1)), ((x, ya, b), (x, ya, a), (0, 1, 0))): n0 = len(s.f); s.sweep(pf, p, q, d, up=(f, 0, 0), out=o, miter=(1, -1), joint=jm); s.f[n0:] = [g_[::-1] for g_ in s.f[n0:]] if f > 0 else s.f[n0:]
    ky = y0 + .058
    for f in (-1, 1):                                                                                                                                             # knobs on both sides, a keyhole with its plate
        s.lathe(fine(KNOB, 3), 'brass', T(xm + f * th / 2, ky, .985) @ R(90 * f, 'Y'), 28, touch=.75, joint=lambda r, z: .8 if z < .004 else 0); s.box((.003, .024, .052), (xm + f * (th / 2 + .001), ky, .880), 'brass', .0012, chance=.2)
        s.lathe([(0, 0), (.0042, 0)], 'black', T(xm + f * (th / 2 + .0028), ky, .884) @ R(90 * f, 'Y'), 12); s.box((.0006, .0032, .014), (xm + f * (th / 2 + .0026), ky, .876), 'black', .0002, seg=1)
    hx, hy = sx * (X - .001), y1 + .004
    for z in (.27, 1.02, 1.76): s.tube([(hx, hy, z - .044), (hx, hy, z + .044)], .0062, 'steel', 14, joint=.3); s.lathe([(0, 0), (.0045, .002), (.0045, .005), (0, .009)], 'steel', T(hx, hy, z + .043), 12); [s.box((.0132, .0132, .0012), (hx, hy, z + q), 'black', .0004, seg=1) for q in (-.026, -.009, .009, .026)]
    return s.done(c, at=(hx, hy, 0))
dw = own('door_w'); de = own('door_e'); door_w = door('door_west', -1, dw); door_e = door('door_east', 1, de, True)
def slot_parts(c):
    xf = X + .003; w, h, z, (pw, ph) = SLOT['w'], SLOT['h'], SLOT['z'], SLOT['plate']; yc = P.DOOR_Y; b = 'brass'; s = Shape('slot_frame'); t = .0042
    for f, x in ((-1, xf), (1, xf + .042)):                                                                                                                          # a plate inside and one outside, four sides each, bevelled
        xx = x + f * t / 2
        ring(s, b, lambda u, v, q, x=x, f=f: (x + f * q, yc + u * f, z + v), (pw / 2, ph / 2), (w / 2, h / 2), [('o', 0, 0, .1, 1), ('o', 0, t - .0016, .8, .3), ('o', .0004, t - .0007, 1), ('o', .0012, t - .0001, .8), ('o', .0028, t, .1), ('o', .0100, t, .0, .10), ('i', .0060, t, .0, .30), ('i', .0020, t, .1, .55), ('i', .0008, t - .0002, .7, .2), ('i', .0002, t - .0008, .7, .4), ('i', 0, t - .0014, .3, .8), ('i', 0, -.001, 0, 1)])
        for sy in (-1, 1): ys = yc + sy * (pw / 2 - .0125); s.lathe([(0, .0016), (.003, .0012), (.0040, .0002), (.0043, -.001)], b, T(x + f * t, ys, z) @ R(90 * f, 'Y'), 16, joint=lambda r, q: .5 if r > .0039 else 0); s.box((.0004, .0068, .0009), (x + f * (t + .0016), ys, z), 'black', .0001, seg=1, M=T(0, ys, z) @ R(38 * sy, 'X') @ T(0, -ys, -z))
    for q in ((yc, z + h / 2 + .0006, w, .0012), (yc, z - h / 2 - .0006, w, .0012)): s.box((.050, q[2], q[3]), (xf + .021, q[0], q[1]), b, .0004, seg=1, chance=.1)                                        # brass lining of the cut
    for sy in (-1, 1): s.box((.050, .0012, h), (xf + .021, yc + sy * (w / 2 + .0006), z), b, .0004, seg=1, chance=.1); s.box((.010, .006, .012), (xf - t - .005, yc + sy * (w / 2 + .010), z + h / 2 + .006), b, .0015, chance=.2)
    pv = (xf - t - .0062, yc, z + h / 2 + .0060); fl = Shape('slot_flap'); fw, fh = w + .010, h + .013; nn = 14
    def f_(u, v, off): return (pv[0] + .0024 - .0030 * math.sin(v * 1.5) - off + .0028 * v * v, yc + (u - .5) * fw, pv[2] - v * fh)                                                             # slightly bowed plate hanging from its pin
    for off, turn in ((0, False), (.0017, True)):
        V = [f_(i / nn, j / 8, off) for i in range(nn + 1) for j in range(9)]; F = [(i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j) for i in range(nn) for j in range(8)]; F = F if not turn else [q[::-1] for q in F]; touch = [(.0, .55 * (1 - j / 8) ** 4, (.22 + .78 * math.exp(-((i / nn - .5) / .30) ** 2)) * min(1, j / 6.5)) for i in range(nn + 1) for j in range(9)]; fl.put(V, F, [(p[1], p[2]) for p in V], touch, b)
    fl.tube([f_(i / nn, 1.0, .0009) for i in range(nn + 1)], .0016, b, 8, touch=1.0)
    for sy in (0, 1): fl.tube([f_(sy, j / 8, .0009) for j in range(9)], .0011, b, 6, touch=.4)
    fl.tube([(pv[0], yc - fw / 2 + .004, pv[2]), (pv[0], yc + fw / 2 - .004, pv[2])], .0030, b, 12, touch=.2); s.tube([(pv[0], yc - w / 2 - .013, pv[2]), (pv[0], yc + w / 2 + .013, pv[2])], .0015, 'steel', 8)
    s.tube([(pv[0] + .0042 * math.cos(a), yc - .020 + .040 * a / (2 * math.pi * 11), pv[2] + .0042 * math.sin(a)) for a in np.linspace(0, 2 * math.pi * 11, 11 * 12)], .00055, 'steel', 5)                         # the spring on the pin
    a, b_ = s.done(c), fl.done(c, at=pv)
    for o in (a, b_): o.parent = door_e; o.matrix_parent_inverse = door_e.matrix_world.inverted()
bpy.context.view_layer.update(); slot_parts(de); print('BUILT doors, slot', flush=True)
exec(compile(open(os.path.join(HERE, 'build_things.py'), encoding='utf8').read(), 'build_things.py', 'exec'))
