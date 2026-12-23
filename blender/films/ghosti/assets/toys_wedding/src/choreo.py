"""choreo.py: the performance, on threes. A pose number k is the film second times eight; k -> film frame 1 + 3 k.
Everything here is stage-local millimetres and degrees and pure numpy / mathutils: positions of every piece at every pose."""
import math
import numpy as np
from mathutils import Matrix, Vector, Quaternion
import os
import geo as G, toys as Y
_B = np.load(os.path.join(Y.HERE, 'tex', 'bench_top.npz'))
def bench_z(x, y, r=8.):
    """the real bench's height (mm) under something r wide standing at x, y: its planks are old, a millimetre up here, down there"""
    X, Y_, H = _B['X'], _B['Y'], _B['H']; q = H[np.ix_((X >= x - r - 4) & (X <= x + r + 4), (Y_ >= y - r - 4) & (Y_ <= y + r + 4))]; q = q[np.isfinite(q)]; return float(q.max()) if q.size else 0.
K0, K1, STOP = 376, 501, 471                                                                                  # 47.0 s, 62.6 s, and 58.875 s: the last new pose
T = Matrix.Translation; R = lambda d, a: Matrix.Rotation(math.radians(d), 4, a)
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1., max(0., x)))
back = lambda x, s=1.7: (lambda t: t * t * ((s + 1) * t + s) + 1)(min(1., max(0., x)) - 1)
def K(t, *kv, e=sm):
    if t <= kv[0][0]: return kv[0][1]
    for (a, u), (b, v) in zip(kv, kv[1:]):
        if t <= b: q = e((t - a) / (b - a)); return u + (v - u) * q if np.isscalar(u) else tuple(p + (w - p) * q for p, w in zip(u, v))
    return kv[-1][1]
SETBACK = lambda k: 0. if k < 437 else (300. if k < 453 else 350.)                                            # the later scenes are played further back, so the lamp stands before their faces
rng = lambda *a: np.random.default_rng([int(q) & 0x7fffffff for q in a])
def floor_z(V, M):
    """how far to lift a shape turned by M so that it just stands on the table"""
    A = np.array(M)[:3, :3]; return -(V @ A.T)[:, 2].min()

# ------------------------------------------------------------------------------------------------ seven days
WORDS = (381, 383, 384, 385, 387, 389, 391)                                                                   # 47.625 47.875 48.0 48.125 48.375 48.625 48.875
def day(i, k, V):
    """cube i (star: 6) at pose k -> (visible, matrix)"""
    r = rng(7, i); a = (-96. + 32. * i, r.uniform(-1.6, 1.6)); yaw = float((-3.2, 2.4, -1.4, 3.6, -2.2, 1.8, 6.)[i]); b = (float(Y.CX + (-2.40 + .80 * i) * Y.S), float(Y.U(0, 3.38)[1])); L = WORDS[i]; ax = Matrix.Rotation(r.uniform(0, 6.28), 4, 'Z')
    if k < L - 1: return False, Matrix.Identity(4)
    if i < 6: tilt, h, dy, spin = {L - 1: (13., 44., 7., 9.), L: (3.2, 0., 0., 3.)}.get(k, (0., 0., 0., 0.))
    else: tilt, h, dy, spin = {L - 1: (30., 52., 9., -70.), L: (16.5, 0., 0., -24.), L + 1: (-10.5, 0, 0, -9.), L + 2: (5.6, 0, 0, -2.), L + 3: (-2.0, 0, 0, 0.)}.get(k, (0., 0., 0., 0.)); ax = Matrix.Rotation(1.1 + .8 * (k - L), 4, 'Z') @ Matrix.Identity(4)
    u = K(k, (394, 0.), (395, -.035), (396, .27), (397, .78), (398, 1.035), (399, 1.), e=lambda x: x); lean = {395: -2.5, 396: 7., 397: 3.5, 398: -3.}.get(k, 0.) * (1 if i < 6 else .6)
    x, y = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u; yy = yaw * (1 - min(1, max(0, u))) + r.uniform(-.8, .8) * (u > .5)
    d = Vector((b[1] - a[1], -(b[0] - a[0]), 0)).normalized(); A = R(yy + spin, 'Z') @ ax @ R(tilt, 'X') @ ax.inverted(); A = Matrix.Rotation(math.radians(-lean), 4, d) @ A
    out = pad_out(i, k)
    h += bench_z(x, y, 11.) * (1 if h == 0 else .5)
    if out: x += out[0]; y += out[1]; h += out[2]; A = R(out[3], 'Z') @ Matrix.Rotation(math.radians(out[4]), 4, Vector((math.cos(i), math.sin(i), 0))) @ A
    return True, T((x, y, floor_z(V, A) + h)) @ A
def leaves(i):
    """the first pose at which day i is no longer where it stood"""
    return next(k for k in range(K0, STOP) if pad_out(i, k))
def pad_out(i, k):
    """the row leaves upward, the star last"""
    t = k / 8 - (53.05 + .10 * i); return None if t <= 0 else (-14. * t ** 2 * (3 - i), 62. * t ** 2.1, 30. * t ** 1.5, -26. * t * (i - 2.5), 14. * t)

# ------------------------------------------------------------------------------------------------ the chip builds itself, and comes undone
CHIP_Z = .66
def piece(n, home, t0, how, k, V, idx):
    ks = int(round(t0 * 8)); r = rng(11, idx); x, y, z = home; h = 0.; A = Matrix.Identity(4)
    if how == 'slide':
        if k < ks: return False, A
        q = {ks: (-6., -212., 4.0), ks + 1: (1.5, -9., -.9), ks + 2: (0., 2.2, .25)}.get(k, (0., 0., 0.)); x += q[0]; y += q[1]; A = R(q[2], 'Z')
    elif n.startswith('frame') or n.startswith('pin'):
        d = {'N': (0, 1), 'S': (0, -1), 'E': (1, 0), 'W': (-1, 0)}[n.split('_')[1][0]]
        if k < ks - 1: return False, A
        q = {ks - 1: (34. if n.startswith('frame') else 17., 2.4), ks: (.7, -.5)}.get(k, (0., 0.)); x += d[0] * q[0]; y += d[1] * q[0]; A = R(q[1], 'Z')
    elif how == 'interlock':
        if k < ks: return False, A
        q = {ks: (-58., 2.), ks + 1: (-17., -.8), ks + 2: (1.2, 0.)}.get(k, (0., 0.)); y += q[0]; A = R(q[1], 'Z')
    else:
        big = how == 'heavy'
        if k < ks - 1: return False, A
        q = {ks - 1: (46. if big else 15., 9. if big else 7., 5.), ks: (0., 1.6 if big else 2.2, 1.2)}.get(k, (0., 0., 0.)); h, th, yw = q; ax = Vector((math.cos(idx * 1.7), math.sin(idx * 1.7), 0)); A = R(yw * (1 if idx % 2 else -1), 'Z') @ Matrix.Rotation(math.radians(th), 4, ax)
        if h == 0 and th: h = floor_z(V, A) + min(0, V[:, 2].min()) * 0
    # undone: it leaves to the left like a painting leaving the room
    d = undone(n, idx, k, home)
    if d: x += d[0]; y += d[1]; h += d[2]; A = d[3] @ A
    if k >= 437 or x < -420: return False, A                                                                 # out of the picture long ago
    return True, T((x, y, z + h + CHIP_Z)) @ A

# how the board comes apart: like ice on a river. What lies farthest left goes first and fastest, so nobody ever runs into his neighbour; every piece is lifted clear of
# everything before it drifts (in stop motion the first lifted pose is already over the others' heads). kind: (first pose that moves, height mm, turn, tilt, the tilt's axis), degrees at the end
LIFT = (0., .44, .80, .96, 1.); FLOW = 2.8
def going(n, idx, home):
    """-> first pose that has moved, height, drift (x, y), turn, tilt, the tilt's axis"""
    q = n.split('_'); kind, m = q[0], (int(''.join(c for c in q[1] if c.isdigit()) or 0) if len(q) > 1 else 0); r = rng(12, idx); x, y = home[0], home[1]; u, v = (x - Y.CX) / 132., (y - Y.CY) / 132.; j = lambda s: float(r.uniform(-s, s))
    k0 = 421 + int(round(1.45 * (1 + u))); up, rot, tl, az = 24. + j(8.), j(26.), 9. + j(5.), r.uniform(0, 6.28); dx, dy = -1.42 + .36 * u, .10 + .30 * v
    if n == 'slate': return 425, .9, (-1.95, -.10), -3., 0., 0.
    if kind == 'frame': k0, up, dx, dy, rot, tl, az = dict(W=(421, 40., -1.9, .05, 9., 3., 1.5), N=(423, 46., -1.75, .06, 2.0, 2., 1.6), S=(422, 40., -1.70, -.30, -4., 3., 1.6), E=(424, 46., -.98, .10, -6., -4., .1))[q[1]]
    elif kind == 'pin': s = q[1][0]; k0 = dict(W=423, S=424 + (m > 5), N=999)[s]; up = 11. + j(3.); rot, tl = j(22.), 10. + j(6.); dx, dy = dx - .1, dy + dict(W=0., S=-.22, N=0.)[s]                                        # (the far ones, N, leave with the days: build.py)
    elif kind == 'stud': up, rot, tl = 20. + j(9.), j(30.), 14. + j(8.); dx += j(.03); dy += j(.03)
    elif kind == 'dot': up = 10. + 3.2 * ((2 * (m % 10) + 3 * (m // 10)) % 7) + j(1.2); k0 = 423 + (m % 10) // 2; dx += .06 * ((m % 10) - 1.5) + j(.10); dy += j(.12)
    elif kind == 'track': k0, up, rot, tl, az = 421, 15. + 7.5 * m, -7. - 1.6 * m, 4.5, .5; dx, dy = -1.52 - .03 * m, .10 - .05 * m
    elif kind == 'spiral': k0, up, rot, tl, az = 421, 40. - 8.5 * m, 10. + 6. * m, 5., 2.2; dx, dy = -1.66 + .03 * m, -.12 + .03 * m
    elif kind == 'comb': k0, up, rot, tl, az = dict(a=(423, 15., 9., 5., .2), b=(422, 31., -12., 7., 3.4))[q[1]]; dx, dy = -1.40, -.16 + .10 * (q[1] == 'a')
    elif kind == 'block': k0, up, rot, tl, az = 422, 21., -11., 6., 2.4
    elif kind == 'blue': k0, up, rot, tl, az = 423, 26., 13., 8., .9
    elif kind == 'square': k0, up, rot, tl, az = 424, 33., 24., 13., 4.2
    elif kind == 'bar': k0, up, rot, tl, az = 423 + (m > 1), (27., 41., 24., 47.)[m], (16., -13., 21., -27.)[m], (10., 14., 9., 17.)[m], (.3, 2.8, 5.9, 3.6)[m]
    elif kind == 'ring': up, tl, rot = (40., 33., 27., 36., 46.)[m], 34. + 4 * m, 20.
    return k0, up, (dx, dy), rot, tl, az
def undone(n, idx, k, home):
    """what is added to a piece's place at pose k once the board comes apart (nothing before)"""
    k0, up, (dx, dy), rot, tl, az = going(n, idx, home); i = k - k0 + 1
    if i < 1: return None
    h = up * (LIFT[i] if i < len(LIFT) else 1. + .035 * (i - 4)); q = .50 * (max(0, i - 1) / 8.) ** 2.0; e = min(1., i / 3.); return dx * q * FLOW * Y.S, dy * q * FLOW * Y.S, h, R(rot * min(2.2, q), 'Z') @ Matrix.Rotation(math.radians(tl * (.10 * e + min(1.4, 1.15 * q))), 4, Vector((math.cos(az), math.sin(az), 0)))

def sheet_at(k):
    """the paper comes in from the far side, on the beat, and stays till the wedding"""
    q = {410: (14., 372., 5.), 411: (-2., 38., -1.6), 412: (.6, -2.6, .4)}.get(k, (0., 0., 0.)); return 410 <= k < 453, T((Y.SHEET[2] + q[0], Y.SHEET[3] + q[1], 0)) @ R(q[2], 'Z')

# ------------------------------------------------------------------------------------------------ four wires learn to write
PAPER = 1.32                                                                                                  # the sheet's thickness under the wire
DOLL = (128., 0.)                                                                                              # where she will stand
def run_out(v, k):
    """the straight wire: how far it has come out of the chip"""
    a = int(round((51.75 + .125 * v.i) * 8)); return None if k < a else (70., 190., 330., 372.)[min(3, k - a)]
def wrote(v, k):
    """how much of the wire is written (mm along it): it starts slowly, runs, and lands on the last letter"""
    a = 420 + v.i; u = (k - a) / 7.2; return None if k < a else (v.L + 60.) * (.55 * u + .45 * sm(u)) if u < 1 else v.L + 60.
def page(v, k):
    """the wire on the table (n, 3) at pose k"""
    x0 = Y.CX + Y.BOARD / 2 - 3.; s = v.s; n = v.n; W = v.W + (v.x0, v.y0, PAPER); front = wrote(v, k); r = rng(31, v.i, k); wv = K(k / 8, (52.375, 0.), (52.6, 1.), (54., 1.))
    def bench(x, y, z):                                                                                       # what is longer than the table hangs over its edge
        e = 333.; o = np.maximum(0, x - e); return np.where(o > 0, e + 4.5 * (1 - np.exp(-o / 5.)), x), y, z - np.minimum(o, 260.) * (o > 0) * np.clip(o / 6., 0, 1)
    if front is None:
        le = run_out(v, k); x = x0 + np.minimum(s, le); far = np.clip((x - x0) / 60., 0, 1); a = np.sin((x - x0) / 27. + 1.3 * v.i + .8 * k) * far * wv; z = Y.WR + PAPER + 3.6 * (1 - G.sstep(x - x0, 6., 26.)) + np.abs(np.sin((x - x0) / 41. + v.i + .5 * k)) * 5. * wv * far; return np.stack(bench(x, v.y0 + 4.5 * a, z), 1)
    w = 62.; u = G.sstep(front - s, -w * .35, w * .65); pen = np.interp(min(front, v.L), s, v.adv) + v.x0; rest = s - min(front, v.L); xs = pen + rest * (1. if front < v.L else .0)
    fade = np.clip(np.abs(rest) / 40., 0, 1); ys = v.y0 + 4. * np.sin(xs / 24. + 1.9 * k + v.i) * fade + 2.; zs = Y.WR + PAPER + 2. + 8. * np.exp(-((rest - 45.) / 50.) ** 2) + 3.6 * np.abs(np.sin(xs / 37. + .9 * k + v.i)) * fade; B = np.stack(bench(xs, ys, zs), 1); lift = 9. * np.sin(math.pi * np.clip(u, 0, 1)) ** 1.0
    P = B * (1 - u[:, None]) + W * u[:, None]; P[:, 2] += lift; return P
def shown(v, m, k): f = wrote(v, k); return f is not None and f > v.s[m] + 34.                                     # a bar or a dot is put on once its letter stands

SPREAD = [435] * 4; RISE = ((0., .08, .27, .52, .82, 1.), (0., .07, .25, .48, .78, 1.), (0., .06, .23, .40, .64, .90, 1.), (0., .05, .21, .35, .58, .86, 1.))
def hoop_state(v, k):
    """0 on the page ... 1 a hoop of her skirt"""
    q = RISE[v.i]; return q[max(0, min(len(q) - 1, k - SPREAD[v.i]))]
def to_hoop(v, px, py, pz, u, fl=0., dz=0., yaw=0., spread=0.):
    """the page bent round her: px along the line, py up the letters, pz off the page; u 0 page .. 1 hoop (doll-local once u = 1)"""
    H = Y.HOOPS; i = v.i; Rf = H['R'][i] * (1 + .17 * fl * (1 - .13 * i)); wd = v.width; su1 = 2 * math.pi * H['cover'] * Rf / wd; c = max(1e-3, sm(max(0, (u - .05) / .95)) ** 1.15); e = sm(min(1, u * 1.75)); q = sm(u); su, sv = 1 + (su1 - 1) * q, 1 + (H['sv'] - 1) * q
    X = (px - wd / 2) * su; Rc = wd * su / (2 * math.pi * H['cover'] * c); a = X / Rc; sa, ca = np.sin(a), np.cos(a); ep = math.radians(e * (90. - H['lean'] + 26. * fl)); bx, by = Rc * sa, Rc * (1 - ca) - Rf * sm(c); p0 = np.array((v.x0 + wd / 2, v.y0, 0.)); p1 = np.array((DOLL[0], DOLL[1], H['z'][i] + 8. * fl * (1 - .2 * i) + dz)); C = p0 * (1 - q) + p1 * q + np.array((0, 0, (54. + 45. * i) * max(0., math.sin(math.pi * min(1, u))) ** .8)); C[2] += PAPER * (1 - q); up, th = (-math.cos(ep), math.sin(ep)), (math.sin(ep), math.cos(ep))
    hy, hz = py * sv, pz; rad = up[0] * hy + th[0] * hz + np.maximum(0, -hy) * (.52 + .85 * fl) * q; P = np.stack([bx + sa * rad, by - ca * rad, up[1] * hy + th[1] * hz], -1)
    if yaw: s_, c_ = math.sin(math.radians(yaw)), math.cos(math.radians(yaw)); P = np.stack([P[..., 0] * c_ - P[..., 1] * s_, P[..., 0] * s_ + P[..., 1] * c_, P[..., 2]], -1)
    return P + C

# ------------------------------------------------------------------------------------------------ the daughter
# k: dz lean(+x) pitch yaw | head yaw pitch roll up | hands L R (x out, y, z) | skirt flare lift, hoops' lag | open, body, blink, curl
def girl(k):
    """her pose at k, in her own millimetres (170 mm tall)"""
    P = dict(dz=0., lean=0., pitch=0., yaw=0., hy=0., hp=0., hr=0., up=0., L=(20., -5., 110.), R=(20., -5., 110.), fl=0., lift=0., lag=0., open=1., body=0., head=True, arms=True, blink=False, curl=0., toe=0., on=True, phase=0.)
    q = {
     437: dict(open=.18, squat=.22, hem=.5, body=None, head=False, arms=False, legs=False), 438: dict(open=.46, squat=.68, hem=.5, body=None, head=False, arms=False, legs=False), 439: dict(open=.86, squat=1.14, hem=2.5, body=None, head=False, arms=False, legs=False),
     440: dict(open=1.05, body=-22., head=False, arms=False, fl=.15, dz=-13.), 441: dict(body=4., head=False, arms=False, dz=3., lag=-3.),
     442: dict(body=-1., up=11., dz=2., L=(27., -2., 128.), R=(27., -2., 128.), hp=-6., curl=-26., lag=2.), 443: dict(dz=-3.5, up=-1.6, L=(24., -6., 116.), R=(24., -6., 117.), hp=5., blink=True, curl=30., lag=-2.5),
     # she finds one hand, and the other, and looks up; then there is nothing for it but to jump
     444: dict(up=.6, L=(23., -15., 137.), R=(17., -15., 117.), hy=-29., hp=7., hr=-4., lean=-2., curl=-12.), 445: dict(up=.2, L=(25.5, -13., 143.5), R=(17., -15., 118.), hy=-37., hp=2., hr=-8., lean=-3., curl=5.),
     446: dict(up=.6, L=(17., -15., 119.), R=(23., -15., 137.), hy=28., hp=7., hr=4., lean=2., curl=-9.), 447: dict(up=.2, L=(17., -15., 118.), R=(25.5, -13., 143.5), hy=37., hp=2., hr=8., lean=3., curl=5.),
     448: dict(L=(25., -13., 138.), R=(25., -13., 139.), hp=-24., hr=3., up=2.2, dz=2., curl=9., lag=-1.), 449: dict(dz=-9., L=(23., 7., 111.), R=(23., 7., 111.), hp=11., blink=True, fl=.24, lag=-1., up=-.8, curl=16.),
     450: dict(dz=21., up=2.4, L=(21., -5., 156.), R=(21., -5., 156.), hp=-14., lag=-8., fl=.05, toe=27., curl=-24., lift=-.3), 451: dict(dz=-7., up=-1.4, L=(28., -7., 126.), R=(28., -7., 126.), hp=8., lag=7., fl=.50, lift=.6, curl=24.),
     452: dict(dz=21., up=1.8, yaw=128., L=(29.5, -2., 131.), R=(29.5, -2., 131.), hp=-6., lag=-3., fl=1.05, lift=.95, toe=22., curl=-18.),
     # the wedding
     453: dict(dz=-6., yaw=342., L=(28., -5., 128.), R=(28., -5., 128.), fl=.62, lift=.5, lag=5., hr=4.), 454: dict(dz=15., L=(22., -5., 154.), R=(22., -5., 154.), hp=-8., lag=-5., fl=.1, toe=24.), 455: dict(dz=-6., L=(26., -8., 126.), R=(26., -8., 126.), hp=6., lag=5., fl=.35), 456: dict(dz=17., L=(21., -5., 155.), R=(21., -5., 155.), hp=-9., lag=-5., toe=24.),
     457: dict(dz=-4., lean=-9., L=(28., -6., 122.), R=(21., -7., 155.), hr=9., lag=3., fl=.25, yaw=-14.), 458: dict(dz=7., lean=-3., L=(25., -6., 140.), R=(25., -6., 143.), toe=16., lag=-3.), 459: dict(dz=-4., lean=9., L=(21., -7., 155.), R=(28., -6., 122.), hr=-9., lag=3., fl=.25, yaw=14.), 460: dict(dz=7., lean=3., L=(25., -6., 143.), R=(25., -6., 140.), toe=16., lag=-3.),
     461: dict(dz=6., yaw=-80., L=(29., -2., 136.), R=(29., -2., 136.), fl=.7, lift=.6, toe=16.), 462: dict(dz=10., yaw=-185., L=(29., -2., 139.), R=(29., -2., 139.), fl=1., lift=1., toe=16.), 463: dict(dz=7., yaw=-285., L=(29., -2., 137.), R=(29., -2., 137.), fl=.95, lift=.9, toe=16.), 464: dict(dz=-3., yaw=-368., L=(27., -6., 126.), R=(27., -6., 126.), fl=.5, lift=.35, lag=4.),
     465: dict(dz=-12., L=(20., 6., 110.), R=(20., 6., 110.), hp=13., blink=True, up=-1., lag=-1., fl=.25), 466: dict(dz=34., up=2.5, L=(19., -6., 159.), R=(19., -6., 159.), hp=-17., lag=-10., toe=34., lift=-.4), 467: dict(dz=52., up=1.8, L=(24., -5., 154.), R=(24., -5., 154.), hp=-10., lag=4., fl=.4, lift=.4, toe=26.), 468: dict(dz=27., up=1., L=(28., -6., 141.), R=(28., -6., 141.), hp=-3., lag=8., fl=.7, lift=.7, toe=20.),
     469: dict(dz=-9., up=-1.4, L=(27., -7., 122.), R=(27., -7., 122.), hp=9., lag=8., fl=.5, lift=.4, blink=True), 470: dict(dz=8., L=(25., -8., 143.), R=(25., -8., 143.), hp=-3., lag=-4., fl=.1, hr=-3., toe=14.), 471: dict(dz=21., L=(23., -8., 154.), R=(20., -9., 157.), hp=-13., hy=5., hr=6., up=1.6, lag=-3., fl=.16, lift=.15, toe=24., lean=2., curl=-16.)}.get(min(k, STOP), {})
    if k < 437: P['on'] = False
    P.update(q); P.setdefault('squat', 1.); P.setdefault('legs', True); return P
WED = (0., -72., .58)                                                                                         # where she stands at the wedding, and her size there

# ------------------------------------------------------------------------------------------------ the wedding
def ik(S, H, a, b, pole):
    S, H, pole = Vector(S), Vector(H), Vector(pole); d = H - S; L = d.length; m = (a + b) * .998
    if L > m: H = S + d * (m / L); d = H - S; L = m
    u = d / L; x = (a * a - b * b + L * L) / (2 * L); h = math.sqrt(max(0, a * a - x * x)); p = pole - u * pole.dot(u); p = p.normalized() if p.length > 1e-6 else Vector((0, -1, 0)); return S + u * x + p * h, H
def limb(S, E, H, n=30, rd=7., S0=None):
    """a wire from S round the bend E to H, bent with pliers, not folded; S0: where it starts inside the body, before the hole at S"""
    P = [np.array(q, float) for q in ((S0,) if S0 is not None else ()) + (S, E, H)]; out = [P[0]]; cur = P[0]; nb = len(P) - 2; m = n // (2 * nb + 1)
    for i in range(1, len(P) - 1):
        a, b = P[i] - P[i - 1], P[i + 1] - P[i]; la, lb = np.linalg.norm(a) + 1e-9, np.linalg.norm(b) + 1e-9; r = min(rd if i == nb else 2.6, .45 * la if i > 1 or nb == 1 else .8 * la, .45 * lb); p, q = P[i] - a / la * r, P[i] + b / lb * r; out += [cur + (p - cur) * u for u in np.linspace(0, 1, m + 1)[1:]] + [(1 - u) ** 2 * p + 2 * u * (1 - u) * P[i] + u * u * q for u in np.linspace(0, 1, m + 1)[1:]]; cur = q
    k = n - len(out); return np.array(out + [cur + (P[-1] - cur) * u for u in np.linspace(0, 1, k + 1)[1:]])
# the one on the left; the other is its mirror. in = toward the middle. x: distance from the middle; hands (in, out): (u, y, z) from the body's foot; feet: (u, z, toe)
TOUCH = Y.DN['hand'] + .10                                                                                     # half the distance of two hands that touch
def step(j):
    A = lambda x, z=0., c=0., lean=0., hi=(26, -6, 146), ho=(26, -6, 146), fi=(8, 0, 0), fo=(8, 0, 0), y=0., yaw=0., hr=0., hp=0., up=0., bx=0., hw=0.: dict(x=x, z=z, c=c, lean=lean, hi=hi, ho=ho, fi=fi, fo=fo, y=y, yaw=yaw, hr=hr, hp=hp, up=up, bx=bx, hw=hw)
    return (
     # they hop in: down on the beat, up between
     A(212, 0, 12, -5, (58, -10, 74), (60, -8, 70), (11, 0, 0), (9, 0, 0), hr=6, up=-.8), A(176, 30, 0, 11, (62, -8, 104), (60, -6, 112), (17, 6, -12), (15, 11, 24), hr=-6, up=1.5), A(146, 0, 12, -4, (56, -12, 76), (59, -8, 72), (11, 0, 0), (9, 0, 0), hr=6, up=-.8), A(116, 32, 0, 11, (58, -8, 122), (56, -6, 116), (18, 7, -12), (15, 12, 24), hr=-6, up=1.5),
     # kick, kick
     A(92, 0, 0, 9, (27, -6, 147), (25, -6, 149), (7, 0, 0), (40, 23, 34), hr=-9, up=1.), A(92, 0, 8, 0, (48, -10, 120), (48, -10, 120), (9, 0, 0), (9, 0, 0), up=-.6), A(92, 0, 0, -9, (25, -6, 149), (27, -6, 147), (40, 23, -34), (7, 0, 0), hr=9, up=1.), A(90, 0, 9, 2, (48, -10, 112), (48, -10, 112), (9, 0, 0), (9, 0, 0), hp=5, up=-.6),
     A(58, 15, 0, 6, (52, -8, 112), (52, -8, 112), (13, 4, -8), (10, 7, 18), y=1., yaw=68.), A(14, 19, 0, 0, (56, -6, 106), (56, -6, 106), (9, 5, 14), (9, 5, 14), y=1.15, yaw=172.), A(-38, 15, 0, -4, (54, -8, 112), (54, -8, 112), (10, 6, 14), (12, 4, 8), y=.8, yaw=276.), A(-88, 0, 11, -6, (50, -12, 84), (52, -8, 80), (10, 0, 0), (10, 0, 0), y=0., yaw=353., up=-.8),
     # 58.125: down on the beat; up it goes; hang; falling toward each other; together on the beat; up, and
     A(88, 0, 17, 0, (34, 10, 44), (36, 10, 44), (12, 0, 0), (12, 0, 0), hp=9, up=-1.), A(86, 47, 0, 0, (30, -8, 148), (32, -8, 148), (19, -2, -26), (21, -2, 26), hp=-9, up=2.4), A(82, 63, 0, 0, (42, -8, 141), (44, -8, 141), (35, 13, -34), (37, 13, 34), hp=-6, up=1.6), A(68, 36, 0, 7, ('at', 17., -9., 197.), (52, -8, 128), (16, 5, -16), (19, 7, 24), hp=2, hr=-4, up=1.6),
     A(50, 0, 14, 5, ('at', 9.4, -14., 106.), (52, -12, 88), (11, 0, 0), (11, 0, 0), hp=6, hr=4, up=-1.), A(37, 6, 2, 3, ('at', 6.6, -10., 176.), (40, -8, 126), (9, 3, 0), (17, 7, 18), hr=-3, up=.8, hw=8.), A(28.5, 0, 0, 0, ('at', TOUCH, -7., 199.), (29, -7, 146), (8, 0, 0), (35, 17, 33), hr=-5, hp=-3, up=.8, hw=15.))[j]
def dancer(who, k):
    """who: 'black' starts on the left, 'red' on the right; they change places in the third bar -> {part: matrix (mm)}, {arm: (S, E, H)} in the body's space"""
    j = max(0, min(18, k - 453)); p = step(j); sd = -1 if who == 'black' else 1; sd = -sd if j >= 12 else sd; D = Y.DN; m = -sd                                                       # sd: which side it stands on; m: +1 when `in` is +x
    x = sd * p['x']; y = p['y'] * (18.5 if who == 'black' else -20.); yaw = p['yaw'] * m; lean = p['lean'] * m; B = T((x + p['bx'] * m, y, p['z'] + D['z0'] - p['c'])) @ R(yaw, 'Z') @ T((0, 0, -30)) @ R(lean, 'Y') @ T((0, 0, 30)); out = {'body': B}; arms = {}; top = D['body'][2]
    out['neck'] = B @ T((0, 0, top + p['up'] * .5)); out['head'] = B @ T((0, 0, top + 1.6 + p['up'])) @ R(p['hw'] * m, 'Z') @ R(p['hr'] * m, 'Y') @ R(p['hp'], 'X') @ T((0, 0, D['head'] - .6))
    for nm, s in (('L', -1), ('R', 1)):
        inn = s == m; h, f = (p['hi'], p['fi']) if inn else (p['ho'], p['fo']); S_ = Vector((s * (D['body'][0] / 2 + 2.6), 0, D['sh'][1]))
        if h[0] == 'at': H = B.inverted() @ Vector((sd * h[1], y + h[2], h[3]))                             # u from the middle, y from the body, z over the floor
        else: H = Vector((s * h[0], h[1], h[2]))
        out['eyelet_' + nm] = B @ T((s * (D['body'][0] / 2 * .985), 0, D['sh'][1])); E, H = ik(S_, H, *D['arm'], (s * 1., -.30, -.30 if H.z > 100 else -.8) if h[0] != 'at' or j >= 18 else (-s * .25, -1., -.25)); arms[nm] = (S_, E, H, S_ - Vector((s * 9., 0, 0))); out['hand_' + nm] = B @ T(H)
        hip = Vector((s * D['hip_x'], 0, D['hip_z'] - D['z0'])); sgn = s; ank = Vector((x, y, p['z'])) + R(yaw, 'Z').to_3x3() @ Vector((s * f[0], 0, f[1] + 6.)); a = B.inverted() @ ank; L1, L2 = D['leg']; d = Vector((a.x - hip.x, 0, a.z - hip.z)); L = min(d.length, (L1 + L2) * .999); th = math.atan2(d.x, -d.z); c1 = math.acos(max(-1, min(1, (L1 * L1 + L * L - L2 * L2) / (2 * L1 * L)))); c2 = math.acos(max(-1, min(1, (L1 * L1 + L2 * L2 - L * L) / (2 * L1 * L2)))); t1 = th + s * c1; t2 = -s * (math.pi - c2)
        TH = B @ T(hip) @ Matrix.Rotation(-t1, 4, 'Y'); SH = TH @ T((0, 0, -L1)) @ Matrix.Rotation(-t2, 4, 'Y'); out['thigh_' + nm] = TH; out['shin_' + nm] = SH; end = SH @ Vector((0, 0, -L2)); out['shoe_' + nm] = T((end.x, end.y, end.z - 5.6)) @ R(yaw, 'Z') @ T((0, 0, 5.6)) @ R(-f[2] * m, 'Y') @ T((0, 0, -5.6))
    return out, arms
WHEEL = (11.5, -14., 10.5, -8.)
def wheel_deg(r, k): j = max(0, min(18, k - 453)); return (17., 40., 8., 62.)[r] + WHEEL[r] * j
def flag_deg(i, k): j = max(0, min(18, k - 453)); return 9. * math.sin(1.9 * j * .9 + .8 * i) + 3. * math.sin(.7 * i), (13. if i not in (8, 9) else 7.) * math.sin(1.4 * j + 1.7 * i)

# ------------------------------------------------------------------------------------------------ paper in the air
FACES = [(-28.5, 0., 171., 31.), (28.5, 0., 171., 31.), (0., -72., 97., 29.), (0., -8., 203., 17.), (0., -70., 62., 24.), (0., -70., 38., 26.), (-28.5, 0, 125., 17.), (28.5, 0, 125., 17.), (-28.5, 0, 85., 17.), (28.5, 0, 85., 17.)]          # what no paper may cover: x, y, z, how wide
class Paper:
    """where every piece hangs at the end is chosen first, by the picture; its flight is worked out backwards from there"""
    def __init__(s, kinds, cam, seed=5, V=None):
        s.V = V; s.solid = {}
        r = np.random.default_rng(seed); n = len(kinds); s.n = n; s.kind = kinds; F = []; eyes = [np.array(cam(t)) for t in np.linspace(59., 62.6, 7)]; tries = 0
        while len(F) < n and tries < 60000:
            tries += 1; i = len(F); near = i % 6 == 0
            p = np.array((r.uniform(-85, 85), r.uniform(-560, -300), 0)) if near else np.array((r.triangular(-330, 0, 330) if i % 3 else r.uniform(-330, 330), r.uniform(-230, 210), 0.)); p[2] = r.uniform(60, 250) if near else (r.uniform(16, 345) if r.random() < .8 else r.uniform(150, 345))
            if near: p[0] = r.uniform(-190, 190)
            bad = any(np.linalg.norm((p - q) * (1, .55, 1)) < (15. if not near else 48.) for q in F)
            if not bad:
                for e in eyes:
                    for j, f in enumerate(FACES):
                        rad = f[3]; f = np.array(f[:3]); d = f - e; L = np.linalg.norm(d); d /= L; q = p - e; t = q @ d
                        if 0 < t < L + 20.: m = np.linalg.norm(q - d * t) * L / t; bad |= m < (rad if not near else max(rad, 60.))
                        if bad: break
                    if bad: break
            if not bad: F.append(p)
        F[1] = np.array((15.2, -79., 119.5))
        s.end = np.array(F + [np.array((r.uniform(-300, 300), r.uniform(-200, 200), 330.)) for _ in range(n - len(F))]); s.placed = len(F); s.q = [Quaternion(Vector(r.normal(0, 1, 3)).normalized(), r.uniform(0, 6.28)) for _ in range(n)]; s.q[1] = Quaternion((0, 0, 1), -.45) @ Quaternion((1, 0, 0), 1.15); s.ax = [Vector(r.normal(0, 1, 3)).normalized() for _ in range(n)]; s.sp = r.uniform(110, 420, n) * r.choice((-1, 1), n); s.fall = r.uniform(70, 150, n); s.sw = r.uniform(3, 11, n); s.ph = r.uniform(0, 6.28, n); s.fr = r.uniform(5, 10, n); s.burst = np.array([i % 10 not in (3, 6, 8) for i in range(n)]); s.src = np.stack([r.normal(0, 13, n), -66. + r.normal(0, 9, n), 128. + r.normal(0, 10, n)], 1); s.floor = np.zeros(n, bool)
    def round_them(s, p, m, k):
        """paper goes round the dancers, the wheel and the posts, never through them. m: how far the piece reaches along x, y, z"""
        if k not in s.solid: s.solid[k] = [dancer(w, k)[0] for w in ('black', 'red')]
        for O in s.solid[k]:
            c = np.array(O['head'].translation); d = p - c; r = Y.DN['head'] + 1.5 + m.max() * .8; q = np.hypot(d[0], d[2])
            if np.linalg.norm(d) < r: p[1] = c[1] + (-1 if d[1] <= 6. else 1) * math.sqrt(max(0., r * r - q * q))
            B = O['body']; q = np.array(B.inverted() @ Vector(p)); w, h, z = Y.DN['body']
            if abs(q[0]) < w / 2 + m[0] and abs(q[1]) < h / 2 + m[1] and -m[2] < q[2] < z + m[2]: q[1] = (-1 if q[1] <= 4. else 1) * (h / 2 + m[1] + .3); p = np.array(B @ Vector(q))
            for n in ('hand_L', 'hand_R'):
                c = np.array(O[n].translation); d = p - c; r = Y.DN['hand'] + 1. + m.max() * .8
                if np.linalg.norm(d) < r: p = c + d / (np.linalg.norm(d) + 1e-6) * r
        y0 = Y.WH['y']
        if np.hypot(p[0], p[2] - Y.WH['z']) < Y.WH['R'][3] + m[0] and y0 - 4.6 - m[1] < p[1] < y0 + 4.6 + m[1]: p[1] = y0 - 4.8 - m[1]
        for x in (-Y.SPAN, 0., Y.SPAN):
            y, r = (y0 - 9., 4.8) if x else (y0 + 11.6, 7.)
            if abs(p[0] - x) < r + m[0] and abs(p[1] - y) < r + m[1]: p[1] = y - r - m[1] - .3
        return p
    def at(s, i, k):
        """-> (visible, matrix in mm)"""
        k = min(k, STOP); t = (k - STOP) / 8.; e = s.end[i]
        if s.burst[i]:
            if k < 466: return False, Matrix.Identity(4)
            u = (k - 465.45) / (STOP - 465.45); w = 1 - math.exp(-3.6 * u); w /= 1 - math.exp(-3.6); p = s.src[i] + (e - s.src[i]) * w; p[2] += 95. * math.sin(math.pi * min(1, u)) ** 1.1 * (1 - .4 * u); spin = 1.6
        else: p = e + np.array((s.sw[i] * (math.sin(s.fr[i] * t + s.ph[i]) - math.sin(s.ph[i])), .6 * s.sw[i] * (math.cos(s.fr[i] * t) - 1), -s.fall[i] * t)); spin = 1.
        A = Quaternion(s.ax[i], math.radians(s.sp[i] * t * spin)).to_matrix().to_4x4() @ s.q[i].to_matrix().to_4x4(); p = s.round_them(np.array(p, float), np.abs(s.V[i] @ np.array(A)[:3, :3].T).max(0) + 1.2, max(453, k))
        if p[2] < 3.: A = R(s.ph[i] * 57., 'Z') @ (R(180, 'X') if s.V[i][len(s.V[i]) // 4, 2] < 0 else Matrix.Identity(4)); p[2] = floor_z(s.V[i], A) + .05 + bench_z(p[0], p[1] + SETBACK(460), 3.)                                   # it has come to lie on the bench
        return k >= 453, T(p) @ A

# ------------------------------------------------------------------------------------------------ the cameras (on ones). t film seconds -> position, aim, lens, focus point, f-stop
SHOTS = (('cam_w1', 1129, 1257), ('cam_w2', 1258, 1311), ('cam_w3', 1312, 1359), ('cam_w4', 1360, 1502))
io = lambda x: sm(x)
def orbit(at, dist, az, el): a, e = math.radians(az), math.radians(el); return (at[0] + dist * math.sin(a) * math.cos(e), at[1] - dist * math.cos(a) * math.cos(e), at[2] + dist * math.sin(e))
def cam_w1(t):
    u = K(t, (49.12, 0.), (49.95, 1.)); w = K(t, (51.45, 0.), (52.4, 1.)); at = (K(t, (47., 14.), (49.15, 4.)) * (1 - u) - 92. * u + 46. * w, 3. * (1 - u) + 1. * u, 6.); d = K(t, (47., 655.), (49.2, 625.)) * (1 - u) + 1385. * u - K(t, (50.1, 0.), (51.7, 75.)) + 30. * w; el = 50. + 14. * u; az = K(t, (47., -4.), (49.2, -1.)) * (1 - u) + K(t, (50.1, -2.0), (52.4, 1.5)) * u; return orbit(at, d, az, el), at, 80., (at[0], at[1], 8.), 7.1
def cam_w2(t):
    at = (K(t, (52.375, 24.), (53.35, 58.), (54.65, 108.)), K(t, (52.375, -6.), (53.35, 2.), (54.65, -2.)), 5.); d = K(t, (52.375, 780.), (53.35, 1235.), (54.65, 1040.)); el = K(t, (52.375, 25.), (53.35, 53.), (54.65, 57.)); az = K(t, (52.375, -15.), (53.35, -4.), (54.65, 0.)); return orbit(at, d, az, el), at, 80., (at[0] + 30., at[1] - 10., 2.), 8.
def cam_w3(t):
    at = (DOLL[0], DOLL[1], K(t, (54.6, 104.), (55.3, 95.), (56.0, 98.), (56.4, 107.))); d = K(t, (54.6, 1010.), (55.35, 895.), (56.6, 880.)); return orbit(at, d, K(t, (54.6, -7.), (56.6, 4.)), K(t, (54.6, 9.), (56.6, 5.))), at, 80., (DOLL[0], DOLL[1] - 20., 120.), 7.1
def cam_w4(t):
    """the front of the stage; it only begins to move when everything else has stopped"""
    u = K(t, (59., 0.), (62.6, 1.), e=lambda x: (x * x / .70 if x < .35 else x - .175) / .825); d, az, el, at = 1215. - 265. * u, 3. - 25. * u, 4.0 + 1.5 * u, (0. + 1. * u, -8. - 12. * u, 130. - 12. * u); return orbit(at, d, az, el), at, 75., (0., -32., 150.), 5.6
def _back(f, d):
    def g(t): p, a, l, fo, s = f(t); return (p[0], p[1] + d, p[2]), (a[0], a[1] + d, a[2]), l, (fo[0], fo[1] + d, fo[2]), s
    return g
CAM = dict(cam_w1=cam_w1, cam_w2=cam_w2, cam_w3=_back(cam_w3, SETBACK(440)), cam_w4=_back(cam_w4, SETBACK(460)))
