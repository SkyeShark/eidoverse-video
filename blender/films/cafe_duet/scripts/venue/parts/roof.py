"""roof.py: the hipped roof, raised in the order a carpenter and a tiler would raise it: bracket sets on the plate, ties and purlins, the frame of great beams, short posts and king posts over the open stage, round rafters and flying rafters
that fan out at the corners, corner beams, boards, single glazed tiles, ridges in courses, figures, bells. Measures: dims.py, _rooflayout.py; pieces: _roofkit.py; what stands on the ridges: _rooftop.py."""
use('_roofkit')
Z0 = L2; WX, WY = X, (YB - YA) / 2; hx, hy = WX + EV, WY + EV; YR = (YB + YA) / 2; xr = hx - E_[-1]; OUTD = EV - 6 * KB; PAINTM, GLAZEM, RD = M_('PAINT'), M_('GLAZE'), M_('ROOFRED'); up = lambda z: Vector((0, 0, z)); S45 = math.sqrt(1 + .45 ** 2)
def wave(x, y, k):
    """how far an old roof has settled: k = 0 the eaves (up to 9 mm), 1 the bed of the tiles (up to 17 mm)"""
    return .0040 * np.sin(1.13 * x + .7 * y + .4) + .0030 * np.sin(2.31 * x - 1.9 * y + 2.2) + .0020 * np.sin(4.7 * x + 3.1 * y + 5.) + (k and .0050 * np.sin(.74 * x - 1.21 * y + 1.1) + .0030 * np.sin(3.3 * x + 2.6 * y))
def S(side, u, d, kind='bed'):
    """a point of the roof. side 0 front, 1 right, 2 back, 3 left; u along the eave from its middle, d in from it. kind: 'bed' (where the tiles lie), 'raf' (underside of the rafters) or a height above the plate, to which the lift of the corners is added"""
    u, d = np.broadcast_arrays(np.asarray(u, float), np.asarray(d, float)); end = side % 2; A, B = (hy, hx) if end else (hx, hy); l = fz(d) * fz(A - np.abs(u)); z = (bed(ge(d)) if end else bed(d)) if kind == 'bed' else raf(d, bool(end)) if kind == 'raf' else np.full(u.shape, float(kind)); z = Z0 + z + LIFT * l; a, o = u + np.sign(u) * PUSH * l, B - d + PUSH * l
    x, y = ((a, -o), (o, a), (-a, o), (-o, -a))[side]; e = np.clip(1 - d / .9, 0., 1.) ** 1.5; z = z + (wave(x, y, 1) if kind == 'bed' else wave(x, y, 0) * e); return np.stack([x, YR + y, z], -1)
def reach(side, u): b = (hy if side % 2 else hx) - abs(u); return min(E_[-1], float(gi(b))) if side % 2 else min(D_[-1], float(ge(b)))      # how far up a row runs before it meets the hip or the ridge

# ================================================================================================ bracket sets, the painted boards between them, the ties over them
LONG = [(a + (b - a) * i / n, i == 0) for a, b, n in ((-X, -XI, 4), (-XI, -2.4, 4), (-2.4, 2.4, 8), (2.4, XI, 4), (XI, X, 4)) for i in range(n)][1:]; SHORT = [(a + (b - a) * i / 4, i == 0) for a, b in ((YA, YM), (YM, YW), (YW, YB)) for i in range(4)][1:]
def gap(w):
    """the board that closes the wall line between two sets: a green border with its lines, a red field, a flower on clouds"""
    k = f'gap{round(w * 1000)}'
    if k in PARTS: return k
    h, t = ZB[2] - .001, .008; V, F, W = [], [], []; bx, by, bw, bh = BOARD; ly = PAINT['line_g'][0]; fy = PAINT['field_g'][0]; R_ = [(0., fy + 40, fy + 52), (.012, ly + 13.5, ly + 1.2), (.0245, None, None)] if not GAME else [(0., None, None)]
    rc = lambda d, y: [(-w / 2 + d, y, d), (w / 2 - d, y, d), (w / 2 - d, y, h - d), (-w / 2 + d, y, h - d)]
    for sg in (-1, 1):
        for j in range(len(R_) - 1):
            i = len(V); V += rc(R_[j][0], sg * t) + rc(R_[j + 1][0], sg * t)
            for q in range(4): r = (q + 1) % 4; L_ = (w if q % 2 == 0 else h) * 1000; f = (i + q, i + r, i + 4 + r, i + 4 + q); uv = [puv(40, R_[j][1]), puv(40 + L_, R_[j][1]), puv(40 + L_, R_[j][2]), puv(40, R_[j][2])]; F.append(f if sg < 0 else f[::-1]); W += uv if sg < 0 else uv[::-1]
        i = len(V); V += rc(R_[-1][0], sg * t); f = (i, i + 1, i + 2, i + 3); uv = [puv(bx + bw / 2 + x * 1000, by + bh - z * 1000) for x, _, z in V[i:]]; F.append(f if sg < 0 else f[::-1]); W += uv if sg < 0 else uv[::-1]
    join([solid('gapboard', V, F, W, PAINTM, .5)], k); return k
def wall(seq, place, rz):
    for i, (p, c) in enumerate(seq):
        if 0 < i < len(seq) - 1: put('setcol' if c else ('set_g', 'set_b')[i % 2], (*place(p), Z0), rz)
    for (p, c), (q, e) in zip(seq, seq[1:]): a, b = p + (1.7 if c else 1.5) * KB, q - (1.7 if e else 1.5) * KB; put(gap(b - a), (*place((a + b) / 2), Z0 + .0005), rz)
FULL = [(-X, True)] + LONG + [(X, True)]; FULS = [(YA, True)] + SHORT + [(YB, True)]
wall(FULL, lambda p: (p, YA), 0); wall(FULL, lambda p: (p, YB), math.pi); wall(FULS, lambda p: (X, p), math.pi / 2); wall(FULS, lambda p: (-X, p), -math.pi / 2)
for x, y, rz in ((X, YA, 0), (X, YB, math.pi / 2), (-X, YB, math.pi), (-X, YA, -math.pi / 2)): put('setcorner', (x, y, Z0), rz)
def tie(a, b, z, h, t, side='tie_b', under='rim_b', name='tie', m=None):
    """a squared timber from a to b (x, y), z its underside above the plate: the drawn strip on both faces, true to size"""
    a, b = Vector((*a, 0)), Vector((*b, 0)); d = b - a; L = d.length; d /= L; n = Vector((d.y, -d.x, 0)) * t / 2; ys, hs = PAINT[side]; yu, hu = PAINT[under]; y0, y1 = ys + hs / 2 + h * 500, ys + hs / 2 - h * 500; yu += 4; u0 = RND.random() * 1400; V, F, W = [], [], []; k = max(1, round(L / 1.4)) if not GAME else 1
    for i in range(k + 1): p = a + d * L * i / k + up(Z0 + z); V += [tuple(p + n), tuple(p + n + up(h)), tuple(p - n + up(h)), tuple(p - n)]
    for i in range(k):
        s0, s1 = u0 + L * 1000 * i / k, u0 + L * 1000 * (i + 1) / k; q = i * 4; e = q + 4; w = lambda v0, v1: [puv(s0, v0), puv(s1, v0), puv(s1, v1), puv(s0, v1)]; r = lambda v0, v1: [puv(s1, v0), puv(s0, v0), puv(s0, v1), puv(s1, v1)]
        F += [(q, e, e + 1, q + 1), (q + 1, e + 1, e + 2, q + 2), (e + 3, q + 3, q + 2, e + 2), (q + 3, e + 3, e, q)]; W += w(y0, y1) + w(yu, yu + t * 1000) + r(y0, y1) + w(yu, yu + t * 1000)
    for f in ((3, 0, 1, 2), (4 * k, 4 * k + 3, 4 * k + 2, 4 * k + 1)): F.append(f); W += [puv(u0, yu + 2), puv(u0 + t * 1000, yu + 2), puv(u0 + t * 1000, yu + 2 + min(h * 1000, 56)), puv(u0, yu + 2 + min(h * 1000, 56))]
    return solid(name, V, F, W, m or PAINTM, .5)
def ring(off, z, h, t, over, **k):
    """four ties round the hall, off outside the wall line, crossing at the corners"""
    ax, ay = WX + off, WY + off; [tie((-ax - over, YR + s * ay), (ax + over, YR + s * ay), z, h, t, **k) for s in (-1, 1)]; [tie((s * ax, YR - ay - over), (s * ax, YR + ay + over), z, h, t, **k) for s in (-1, 1)]
ring(6 * KB, ZB[3], 2 * KB, KB, 2.2 * KB, side='tie_b', under='rim_b'); ring(3 * KB, ZB[3], 2 * KB, KB * .9, 1.6 * KB, side='tie_g', under='rim_g'); ring(-3 * KB, ZB[3], 2 * KB, KB * .9, -.02, side='tie_g', under='rim_g'); ring(-6 * KB, ZB[3], 2 * KB, KB, -.02, side='tie_b', under='rim_b')
CP = float(raf(1.35)) - RM * S45; ring(0, ZB[2], 2 * KB, KB * .95, .10, side='tie_g', under='rim_g'); ring(0, ZB[3], CP - RM + .006 - ZB[3], KB * .95, .08, side='tie_b', under='rim_b')

# ================================================================================================ purlins and the frame that carries them (heights above the plate)
def purlin(d, r, over):
    z = float(raf(d)) - r * S45; ax, ay = hx - float(gi(d)), hy - d; N_ = 20
    for s in ((-1, 1) if ay > .01 else (1,)): rod((-ax - over, YR + s * ay, Z0 + z), (ax + over, YR + s * ay, Z0 + z), r, RD, N_, name='purlin')
    if ay > .01: [rod((s * ax, YR - ay - over, Z0 + z), (s * ax, YR + ay + over, Z0 + z), r, RD, N_, name='purlin') for s in (-1, 1)]
    return z
ZO, ZM, ZL, ZU, ZR = purlin(OUTD, RO, .15), purlin(1.35, RM, .22), purlin(2.65, RG_, .13), purlin(3.95, RG_, .12), purlin(5.25, RR, .08)
def beam(a, b, z, h, t, name='beam', w=.022): a, b = Vector((*a, 0)), Vector((*b, 0)); c = (a + b) / 2; d = b - a; return box((c.x, c.y, Z0 + z + h / 2), (d.length, t, h), RD, name, math.atan2(d.y, d.x), w=w)
def great(a, b, z, h, t): return painted_beam((*a, Z0 + z), (*b, Z0 + z), h, t)
def cut(P, t, at, rz, c='g', name='cloudfoot'): return moved(member([(x / KB, z / KB) for x, z in P], t, c, name), (at[0], at[1], Z0 + at[2]), rz)[0]
def hump(w, h, t, at, rz, c='b'):
    """a camel's hump: the carved pier between two beams"""
    P = [(w * .52, 0.), (w * .56, h * .16), (w * .50, h * .34), (w * .40, h * .36), (w * .37, h * .52), (w * .42, h * .66), (w * .36, h * .82), (w * .26, h * .84), (w * .22, h)]; return cut(P + [(-x, z) for x, z in P[::-1]], t, at, rz, c, 'hump')
def cloudfoot(w, h, t, r, at, rz, c='g'):
    """two cloud braces tenoned into the foot of a post"""
    r0 = r - .022; P = [(r0, 0.), (w * .5, 0.), (w * .54, h * .13), (w * .49, h * .30), (w * .40, h * .30), (w * .36, h * .22), (w * .33, h * .40), (w * .35, h * .54), (w * .28, h * .66), (w * .20, h * .62), (w * .17, h * .76), (r0 + .035, h), (r0, h)]; cut(P, t, at, rz, c); cut(P, t, at, rz + math.pi, c)
def post(x, y, z0, z1, r=.085): return rod((x, y, Z0 + z0 - .012), (x, y, Z0 + z1 + .012), r, RD, 20, r * .94, 'shortpost')
B1, T1 = ZB[3], .240; TOP1 = B1 + .300; B2 = ZL - RG_ + .07 - .32; TOP2 = B2 + .32; B3 = ZU - RG_ + .07 - .28; TOP3 = B3 + .28; y1, y2 = hy - 2.65, hy - 3.95; HEAD = 9.5 * KB - .02; ZE = ZM + RM - .03; ZT = ZU + RG_ - .02
for sx in (-1, 1):
    for x in (2.4 * sx, XI * sx):
        end = abs(x) > 3; great((x, YA + HEAD), (x, YB - HEAD), B1, .300, T1); great((x, YR - y1 - .17), (x, YR + y1 + .17), B2, .32, .21)
        for sy in (-1, 1): hump(.62, B2 - TOP1, .15, (x, YR + sy * y1, TOP1), math.pi / 2); q = YR + sy * y2; post(x, q, TOP2, B3 if not end else ZU - RG_ + .02); cloudfoot(.70, .21, .05, .085, (x, q, TOP2), math.pi / 2)
        if not end: great((x, YR - y2 - .15), (x, YR + y2 + .15), B3, .28, .19); post(x, YR, TOP3, ZR - RR + .02, .08); cloudfoot(.98, .32, .055, .08, (x, YR, TOP3), math.pi / 2); cloudfoot(.76, .25, .05, .08, (x, YR, TOP3), 0, 'b')
        put('gejia', (x, YW, Z0), math.pi / 2)      # small sets on the inner columns and beams carry the great beams
    put('gejia', (sx * XI, YM, Z0), math.pi / 2)
    # the hipped end: two beams lie from the pier to the wall purlin and carry the end purlin; a short beam over the golden purlins carries the post of the ridge end
    for sy in (-1, 1): y = YR + sy * y1; beam((sx * (XI + .055), y), (sx * (WX - .02), y), ZE, .20, .17, 'endbeam'); hump(.46, ZL - RG_ + .02 - (ZE + .20), .13, (sx * (WX - 1.3), y, ZE + .20), 0)
    cut([(1.33, 0.), (1.30, .03), (1.05, .20), (-1.05, .20), (-1.30, .03), (-1.33, 0.)], .16, (sx * xr, YR, ZT), math.pi / 2, 'g', 'ridgeendbeam'); post(sx * xr, YR, ZT + .20, ZR - RR + .02, .075); cloudfoot(.70, .22, .05, .075, (sx * xr, YR, ZT + .20), math.pi / 2)
    for y in (YM, YW): beam((sx * (XI + T1 / 2 - .02), y), (sx * (WX - HEAD), y), B1, .24, .17, 'endbeam')
for a_, b_ in ((-XI, -2.4), (-2.4, 2.4), (2.4, XI)):      # under the golden purlins and the ridge: a board and a tie, tenoned into beams and posts
    for sy in (-1, 1):
        for zz, y, t in ((ZL, y1, .21), (ZU, y2, .19)): a, b = a_ + t / 2 - TE, b_ - t / 2 + TE; tie((a, YR + sy * y), (b, YR + sy * y), zz - RG_ - .108, .114, .028, 'rim_g', 'rim_g', 'tieboard'); tie((a, YR + sy * y), (b, YR + sy * y), zz - RG_ - .222, .114, .07, 'tie_b', 'rim_b', 'innertie')
    if a_ + b_ == 0: tie((a_ + .06, YR), (b_ - .06, YR), ZR - RR - .110, .114, .07, 'tie_b', 'rim_b', 'innertie')
for sx in (-1, 1):      # hip rafters: from the crossing of the golden purlins up to the ridge
    for sy in (-1, 1):
        P = [Vector((sx * (hx - e), YR + sy * (hy - d), Z0 + float(raf(d)) + .034)) for e, d in zip(E_[2:], D_[2:])]
        P[-1] = P[-1] + (P[-2] - P[-1]).normalized() * .07
        for a, b in zip(P, P[1:]): d = b - a; o = box((a + b) / 2, (d.length + .02, .11, .118), RD, 'hiprafter', w=.01); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('X', 'Z')

# ================================================================================================ rafters, flying rafters, boards
RR_, PITCH, TF, BD = .045, .19, 2.65, .018; UPR = RR_ * S45 * 2; FB = float(raf(.45)) + UPR + BD; fly = lambda d: FB - .30 * (.45 - d) if d < .45 else float(raf(d)) + UPR + BD; NF = 13
def strip_board(rows, name):
    """boards over a row of timbers: rows = for each timber the points of its upper side; the planks run across the timbers"""
    P = np.array(rows, float); n, k = P.shape[:2]; V = P.reshape(-1, 3); F, W = [], []; xs = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, k // 2], axis=0), axis=1))]; sh = [RND.random() for _ in range(k)]
    for i in range(n - 1):
        for j in range(k - 1): F.append((i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j)); u0, u1 = xs[i] / 2 + sh[j], xs[i + 1] / 2 + sh[j]; W += [(u0, .748), (u0, .582), (u1, .582), (u1, .748)]
    return solid(name, V, F, W, RD, .4)
NB, NU = (13, 7) if not GAME else (4, 2)
for side in range(4):
    A, B = (hy, hx) if side % 2 else (hx, hy); inner = A - TF; n = int(round(2 * inner / PITCH)); inw = Vector(S(side, 0, 1., 0.)) - Vector(S(side, 0, 0., 0.)); inw.z = 0; inw.normalize(); alo = Vector(S(side, 1., 3., 0.)) - Vector(S(side, 0, 3., 0.)); alo.z = 0; alo.normalize(); lines = []
    for i in range(n): u = -inner + 2 * inner * (i + .5) / n; lines.append((u, Vector(S(side, u, .45, 'raf')), Vector(S(side, u, 2.69, 'raf'))))
    for sg in (-1, 1):      # the fan: heads evenly along the eave, tails close together along the corner beam
        for i in range(NF): b = TF - (TF - .655) * (i + .5) / NF; t = TF - .02 - .62 * (i + .5) / NF; lines.append((sg * (A - b), Vector(S(side, sg * (A - b), .45, 'raf')), Vector(S(side, sg * (A - t), t, 'raf')) - alo * sg * .150))
    lines.sort(key=lambda l: l[0]); tops, heads = [], []
    for u, p, q in lines:
        rafter(p, q); d = q - p; tops.append([tuple(p + d * (.012 + .988 * e / NB) + up(UPR)) for e in range(NB + 1)])
        h_ = Vector((d.x, d.y, 0)).normalized(); k = 1 / max(.5, h_.dot(inw)); b = A - abs(u) - (.43 * math.sqrt(max(0., k * k - 1)) if abs(u) > inner else 0.); v = math.copysign(A - b, u); hd = Vector(S(side, v, .02, fly(.02))); ac = Vector(S(side, v + .02, .02, 0.)) - Vector(S(side, v - .02, .02, 0.)); r_ = .36 / d.length; P3 = [hd, p + up(UPR + BD), p + d * r_ + up(UPR + BD - .001)]; flying(P3, ac)
        heads.append([tuple(P3[0] + (P3[1] - P3[0]) * .03 + up(.078)), tuple(P3[1] + up(.078)), tuple(P3[2] + up(.0165))])
    strip_board(tops, 'roofboards'); strip_board(heads, 'flyingboards')
    for i0, k0 in ((2, .5), (3, 0.)):      # the upper rafters, each step set over by half a pitch
        d0, d1 = (E_ if side % 2 else D_)[i0:i0 + 2]
        for i in range(n + 1):
            u = -inner + 2 * inner * (i + k0) / n; m = reach(side, u); m > d0 + .15 and rafter(S(side, u, d0, 'raf'), S(side, u, min(d1, m - .09), 'raf'), plain=True)
        f_ = ge if side % 2 else gi; w0, w1 = max(A - float(f_(d0)), .001), max(A - float(f_(d1)), .001); N_ = max(4, round(w0 / .8)); strip_board([[tuple(S(side, v * (w0 + (w1 - w0) * e / NU), d0 + (d1 - d0) * e / NU, 'raf') + np.array([0, 0, UPR])) for e in range(NU + 1)] for v in np.linspace(-1, 1, N_ + 1)], 'roofboards')
    # a long red strip closes the eave and holds the last tiles
    N_ = round(2 * A / TP); us = [-A + 2 * A * i / N_ for i in range(N_ + 1)]; lo, hi = fly(.02) + .078 + BD * .4, .645 - .004; V, F, W = [], [], []; ex, ey, ew, eh = EAVE; K_ = 2 if not GAME else 1
    for i in range(N_ * K_ + 1): u = -A + 2 * A * i / (N_ * K_); a, b = S(side, u, .010, lo), S(side, u, .050, lo); V += [tuple(a), tuple(a + [0, 0, hi - lo]), tuple(b + [0, 0, hi - lo]), tuple(b)]
    for i in range(N_ * K_):
        q, e = 4 * i, 4 * i + 4; t0 = ex + 235 * ((i // K_) % 2) + 235 * (i % K_) / K_; t1 = t0 + 235 / K_; F.append((q, e, e + 1, q + 1)); W += [puv(t0, ey + eh), puv(t1, ey + eh), puv(t1, ey), puv(t0, ey)]
        if not GAME or i % 6 == 0:      # its under and upper side, in long pieces for the light levels
            j = min(i + (1 if not GAME else 6), N_ * K_); f = 4 * j; ry = PAINT['rafter'][0]; F += [(q + 1, f + 1, f + 2, q + 2), (q + 3, f + 3, f, q)]; W += [puv(t0, ry + 10), puv(t0 + 200, ry + 10), puv(t0 + 200, ry + 50), puv(t0, ry + 50)] * 2
    solid('eaveboard', V, F, W, PAINTM, .5)
    for sg in (-1, 1):      # a wedge under each fan lifts its rafters off the outer purlin
        ref = Vector(S(side, 0, OUTD, 0.)); zb = Z0 + ZO + RO - .010; Q = [p + (q - p) * min(1., max(0., (ref - p).dot(inw) / (q - p).dot(inw))) for u, p, q in lines if sg * u > inner - .05]; Q = [c for c in (Q if sg > 0 else Q[::-1]) if c.z > zb + .004]
        if len(Q) < 3: continue
        V, F, W = [], [], []
        for c in Q: a, b = c - inw * .03, c + inw * .03; V += [(a.x, a.y, a.z + .002), (b.x, b.y, b.z + .002), (b.x, b.y, zb), (a.x, a.y, zb)]
        for i in range(len(Q) - 1): q, e = 4 * i, 4 * i + 4; F += [(q, e, e + 1, q + 1), (q + 1, e + 1, e + 2, q + 2), (q + 2, e + 2, e + 3, q + 3), (q + 3, e + 3, e, q)]; W += [(.1 * i, .45), (.1 * i + .1, .45), (.1 * i + .1, .5), (.1 * i, .5)] * 4
        F += [(0, 1, 2, 3), tuple(4 * len(Q) - 4 + k for k in (3, 2, 1, 0))]; W += [(.1, .4), (.13, .4), (.13, .45), (.1, .45)] * 2; solid('wedge', V, F, W, RD, .5)
# ---- corner beams: the lower one lies on the crossing purlins, the upper one on its back rises to the tip of the eave
def prism(P, t, name):
    """a timber along a line: P = [(point of its underside, height), ...]; painted blue and green like the brackets, clouds along its underside"""
    d = Vector(P[-1][0]) - Vector(P[0][0]); n = Vector((d.y, -d.x, 0)).normalized() * t / 2; V, F, W = [], [], []; s = [0.]; [s.append(s[-1] + (Vector(b[0]) - Vector(a[0])).length) for a, b in zip(P, P[1:])]; yf = PAINT['tie_b'][0]; yg = PAINT['rim_g'][0]; yy = PAINT['field_g'][0] + 194; u0 = RND.random() * 900
    for p, h in P: p = Vector(p); V += [tuple(p + n), tuple(p + n + up(h)), tuple(p - n + up(h)), tuple(p - n)]
    for i in range(len(P) - 1):
        q, e = 4 * i, 4 * i + 4; a, b = u0 + s[i] * 1000, u0 + s[i + 1] * 1000; h0, h1 = min(188, P[i][1] * 1000), min(188, P[i + 1][1] * 1000); F += [(q, e, e + 1, q + 1), (q + 1, e + 1, e + 2, q + 2), (q + 2, e + 2, e + 3, q + 3), (q + 3, e + 3, e, q)]
        W += [puv(a, yy), puv(b, yy), puv(b, yy - h1), puv(a, yy - h0), puv(a, yg), puv(b, yg), puv(b, yg + 60), puv(a, yg + 60), puv(a, yy - h0), puv(b, yy - h1), puv(b, yy), puv(a, yy), puv(a, yf + 118), puv(b, yf + 118), puv(b, yf + 2), puv(a, yf + 2)]
    F += [(3, 0, 1, 2), tuple(4 * len(P) - 4 + k for k in (0, 3, 2, 1))]; W += [puv(100, yg), puv(160, yg), puv(160, yg + 60), puv(100, yg + 60)] * 2
    if not GAME:      # a pale and a dark line along every edge, a gilt sign on the nose: thin skins of paint
        ly = PAINT['line_g'][0]; e_, lw = .0006, .0095
        def skin(a, b, c, d_, L_): i = len(V); V.extend([tuple(a), tuple(b), tuple(c), tuple(d_)]); F.append((i, i + 1, i + 2, i + 3)); W.extend([puv(u0, ly + .8), puv(u0 + L_, ly + .8), puv(u0 + L_, ly + 9), puv(u0, ly + 9)])
        for (p, h0), (q, h1), l0 in zip(P, P[1:], [(Vector(b[0]) - Vector(a[0])).length for a, b in zip(P, P[1:])]):
            p, q = Vector(p), Vector(q); L_ = l0 * 1000
            if min(h0, h1) < .03: continue
            for g in (1, -1): m_ = n * g * (1 + e_ / n.length); A = [(p + m_, q + m_, q + m_ + up(lw), p + m_ + up(lw)), (q + m_ + up(h1), p + m_ + up(h0), p + m_ + up(h0 - lw), q + m_ + up(h1 - lw))]; [skin(*(a if g > 0 else (a[1], a[0], a[3], a[2])), L_) for a in A]
            for g in (1, -1): w_ = n.normalized() * lw * g; o_ = up(-e_); a = (p + n * g + o_, q + n * g + o_, q + n * g - w_ + o_, p + n * g - w_ + o_); skin(*(a if g < 0 else (a[1], a[0], a[3], a[2])), L_)
        p, h0 = Vector(P[0][0]), P[0][1]; o_ = (Vector(P[0][0]) - Vector(P[1][0])); o_.z = 0; o_ = o_.normalized() * e_; c = [p - n + o_, p + n + o_, p + n + up(h0) + o_, p - n + up(h0) + o_]; m_ = sum(c, Vector()) / 4
        for i in range(4): a, b = c[i], c[(i + 1) % 4]; f_ = lambda v: v + Vector([math.copysign(min(abs(x), lw), x) if abs(x) > 1e-5 else 0. for x in (m_ - v)]) ; ia, ib = [v + (m_ - v).normalized() * lw * 1.35 for v in (a, b)]; skin(b, a, ia, ib, (b - a).length * 1000)
        r_ = n.normalized() * .040; x, y = SIGNS[4]; i = len(V); V.extend([tuple(m_ - r_ - up(.040) + o_), tuple(m_ + r_ - up(.040) + o_), tuple(m_ + r_ + up(.040) + o_), tuple(m_ - r_ + up(.040) + o_)]); F.append((i + 3, i + 2, i + 1, i)); W.extend([puv(x + 2, y + 2), puv(x + 82, y + 2), puv(x + 82, y + 82), puv(x + 2, y + 82)])
    return solid(name, V, F, W, PAINTM, .5)
TIP = {}
for c_, (sx, sy) in enumerate(((1, -1), (1, 1), (-1, 1), (-1, -1))):
    side, sg = (0, sx) if sy < 0 else (2, -sx); D = lambda a: Vector(S(side, sg * (hx - a), a, 0.)); low = lambda a: ZO + RO - .03 + (a - OUTD) * .2205; topb = lambda a: (fly(a) + .078 if a < .45 else float(raf(a)) + UPR + BD + max(.0, .078 - (a - .45) * .177)) + BD * .3 + LIFT * float(fz(a)) ** 2; P = []
    for a in ((.33, .36, .8, 1.35, 2.0, 2.62) if not GAME else (.33, 1.35, 2.62)): p = D(a); p.z = Z0 + low(a) + (.035 if a == .33 else 0.); P.append((p, .195 if a == .33 else .23))
    prism(P, .165, 'cornerbeam'); P = []
    for a in ((.0, .06, .20, .36, .60, .95) if not GAME else (.0, .20, .60, .95)): p = D(a); t_ = topb(max(a, .02)); z = min(max(low(a) + .229, t_ - .20) if a >= .36 else t_ - .19, t_ - .012); p.z = Z0 + z; P.append((p, t_ - z))
    prism(P, .15, 'cornerbeam'); TIP[c_] = (P[0], (P[0][0] - P[1][0]).normalized(), sx, sy)

# ================================================================================================ tiles
def rowpath(side, u, d0=-.055): m = reach(side, u); d = np.linspace(d0, m + .35, 60); P = S(side, u, d); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return m, d, P, s, float(np.interp(m, d, s))
def frame(side, u, R, s0, length):
    """the place of a tile s0 up its row: x across, y up the roof, z out of it"""
    m, d, P, s, _ = R; at = lambda q: np.array([np.interp(q, s, P[:, i]) for i in range(3)]); a, b = at(s0), at(s0 + length); dd = float(np.interp(s0, s, d)); ey = (b - a) / np.linalg.norm(b - a); e1 = S(side, u + .05, dd) - S(side, u - .05, dd); ez = np.cross(e1, ey); ez /= np.linalg.norm(ez); e1 = np.cross(ey, ez); return Matrix([[float(e1[i]), float(ey[i]), float(ez[i]), float(a[i])] for i in range(3)] + [[0, 0, 0, 1]])
rt = random.Random(5)
def shake(z=.0016, a=.008): return Matrix.Translation((rt.gauss(0, z), rt.gauss(0, z * 1.5), rt.gauss(0, z) + .001)) @ Matrix.Rotation(rt.gauss(0, a), 4, 'Z')
for side in range(4):
    A = hy if side % 2 else hx; n = round(2 * A / TP); tp = 2 * A / n; GV, GF, GW = [], [], []
    def quad(pts, uv): i = len(GV); GV.extend(pts); GF.append((i, i + 1, i + 2, i + 3)); GW.extend(uv)
    for i in range(n):      # cover rows
        u = -A + (i + .5) * tp; R = rowpath(side, u); k = 0; put(f'cap{rt.choice((0, 0, 1, 1, 2, 3, 3, 4, 4, 5))}', None, matrix=frame(side, u, R, 0., TL) @ shake(.001, .01))
        while k * TL < R[4] - .06:
            left = min(1., max(.15, (R[4] - .01 - k * TL) / TL))      # the last tile of a row is cut to meet the hip or the ridge
            if not GAME:
                M = frame(side, u, R, k * TL, TL) @ shake() @ Matrix.Diagonal((1, left, 1, 1)); q = rt.random(); wear_ = noise.noise(Vector((u * .45, k * TL * .45, side * 7.3))); nm = f'cover{3 if rt.random() < .012 + .16 * max(0., wear_ - .28) else rt.choice((0, 1, 2, 4))}'
                if q < .006 and k: M = M @ Matrix.Translation((rt.uniform(-.006, .006), -rt.uniform(.012, .035), .002)) @ Matrix.Rotation(rt.uniform(-.06, .06), 4, 'Z')      # slipped
                elif q < .012 and k: nm = rt.choice(('cover_broken', 'cover_broken2'))
                put(nm, None, matrix=M); k += 1; continue
            m_, st = (2, 2) if VR else (3, 1); a, b = frame(side, u, R, k * TL, TL), frame(side, u, R, min((k + st) * TL, R[4]), TL); x0, y0 = COVER[3 if rt.random() < .025 else rt.choice((0, 1, 2, 4))]; w, h = COVER_S; sec = [Vector((-RCOV * math.cos(math.pi * e / m_), 0, .010 + RCOV * math.sin(math.pi * e / m_) - (.02 if e in (0, m_) else 0))) for e in range(m_ + 1)]
            i0 = len(GV); GV.extend([tuple(q @ v) for q in (a, b) for v in sec])      # points shared across the tile, so that it is shaded round
            for e in range(m_): GF.append((i0 + e, i0 + e + 1, i0 + m_ + 2 + e, i0 + m_ + 1 + e)); GW.extend([guv(x0 + w * e / m_, y0 + h - 1), guv(x0 + w * (e + 1) / m_, y0 + h - 1), guv(x0 + w * (e + 1) / m_, y0 + 2), guv(x0 + w * e / m_, y0 + 2)])
            k += st
    for i in range(1, n):      # pan rows between them
        u = -A + i * tp; R = rowpath(side, u, -.048); k = 0; put(f'drip{rt.randrange(3)}', None, matrix=frame(side, u, R, 0., TL) @ shake(.001, .01))
        while k * PE < R[4] - .05:
            if not GAME: put(f'pan{rt.randrange(10)}', None, matrix=frame(side, u, R, k * PE + .004, TL) @ shake(.0012, .010)); k += 1; continue
            st = 6 if VR else 1; a, b = frame(side, u, R, k * PE, TL), frame(side, u, R, min((k + st) * PE, R[4]), TL); x0, y0 = PAN[rt.randrange(10)]; w, h = PAN_S; quad([tuple(a @ Vector((-.07, 0, .009))), tuple(a @ Vector((.07, 0, .009))), tuple(b @ Vector((.07, 0, .009))), tuple(b @ Vector((-.07, 0, .009)))], [guv(x0 + 46, y0 + h - 1), guv(x0 + 186, y0 + h - 1), guv(x0 + 186, y0 + 26), guv(x0 + 46, y0 + 26)]); k += st
    if GAME: solid('tilerows', GV, GF, GW, GLAZEM, 1.75)

# ================================================================================================ ridges in courses, their ends, the figures
CREST = float(bed(5.25)); ARC = lambda x: .045 * (abs(x) / xr) ** 3 - .012 * (1 - (x / xr) ** 2) + float(wave(x, 0., 1)) * .7; Lr = [Vector((x, YR, Z0 + CREST + ARC(x))) for x in np.linspace(-xr + .10, xr - .10, 25)]
RIDGEC = [([(.126, .075), (.141, .084), (.141, .106), (.118, .116)], MOULD, .30), ([(.104, .116), (.113, .125), (.113, .150), (.090, .164)], MOULD, .30), ([(.080, .164), (.076, .176), (.074, .342), (.078, .354)], RIDGE, .60), ([(.094, .354), (.108, .364), (.108, .390), (.088, .401)], MOULD, .30), ([(.076, .401), (.075, .418), (.066, .446), (.047, .468), (.022, .481), (.004, .484)], MOULD, .30)]
tongues(Lr, (.138, -.030), (.131, .0755), 'ridge', MOULD, .30 if not VR else 1.2)
for i, (p, r_, sg_) in enumerate(RIDGEC): course(Lr, p, 'ridge', r_, sg_ if not VR else 1.2, 0. if GAME else .003, k0=i)
FT = .142      # how high the tongue tiles stand along the hips
HIPB = [([(.110, FT), (.122, FT + .008), (.122, FT + .027), (.100, FT + .036)], MOULD, .30), ([(.068, FT + .036), (.064, FT + .139)], MOULD, .30), ([(.080, FT + .139), (.092, FT + .148), (.092, FT + .167), (.076, FT + .176)], MOULD, .30), ([(.070, FT + .176), (.069, FT + .193), (.058, FT + .219), (.038, FT + .236), (.016, FT + .244), (.003, FT + .246)], MOULD, .30)]
HIPF = HIPB[:1] + [([(.072, FT + .036), (.071, FT + .053), (.060, FT + .079), (.039, FT + .096), (.017, FT + .104), (.003, FT + .106)], MOULD, .30)]
A_BEAST = 1.62; HIPS = []
for c_, (sx, sy) in enumerate(((1, -1), (1, 1), (-1, 1), (-1, -1))):
    side, sg = (0, sx) if sy < 0 else (2, -sx); hp = lambda a, side=side, sg=sg: Vector(S(side, sg * (hx - float(gi(a))), a)); fr = [hp(a) for a in np.linspace(.005, A_BEAST - .02, 17)]; bk = [hp(a) for a in np.linspace(A_BEAST, D_[-1] - .16, 22)]; HIPS.append((fr, bk, hp))
    q0 = .34; ln = np.r_[0, np.cumsum([(b - a).length for a, b in zip(fr, fr[1:])])]; cutp = lambda q: Vector([float(np.interp(q, ln, [p[i] for p in fr])) for i in range(3)]); fr_ = [cutp(q) for q in np.linspace(q0, ln[-1], 14)]; top_ = [cutp(q) for q in np.linspace(0., ln[-1] - .372, 16)]; tongues(fr_, (.122, -.030), (.114, FT + .0005), 'hip', MOULD, .30 if not VR else .8); tongues(bk, (.122, -.030), (.114, FT + .0005), 'hip', MOULD, .30 if not VR else 1.)
    for i, (p, r_, sg_) in enumerate(HIPF): course(top_ if i == 1 else fr_, p, 'hip', r_, sg_ if not GAME else .5 if not VR else .8, 0. if GAME else .003, k0=i)
    for i, (p, r_, sg_) in enumerate(HIPB): course(bk, p, 'hip', r_, sg_ if not GAME else .5 if not VR else 1., 0. if GAME else .003, k0=i)
    if not VR: lime(fr_, .078, FT + .030, FT + .050); lime(fr_, .114, FT - .010, FT + .004); lime(bk, .070, FT + .031, FT + .049); lime(bk, .114, FT - .010, FT + .004); lime(bk, .072, FT + .172, FT + .189)
if not VR: lime(Lr, .131, .066, .080); lime(Lr, .086, .158, .172); lime(Lr, .080, .395, .412)
use('_rooftop')
