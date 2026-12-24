"""_rooflayout.py: measures the drawn pages and the built roof share (plain python: read by _roofkit.py in Blender and by assets/pages/roof_pages.py outside). Pages in millimetres, y runs down; shapes in metres."""
import math
import numpy as np

KB = .057                                     # the module of the bracket sets ("mouth", 1.8 cun): an arm is 1 KB wide; sets stand 10 to 12 KB apart
PAINT_W = PAINT_H = 1400.                     # page roof_paint
PAINT = dict(line_b=(6, 14), line_g=(32, 14), rim_b=(58, 66), rim_g=(132, 66), field_b=(206, 200), field_g=(414, 200), tie_b=(622, 120), tie_g=(750, 120), rafter=(878, 146))      # strips over the whole width: (first mm, height)
BOARD = (6, 1040, 630, 350); EYES = [(705 + 108 * i, 1092) for i in range(6)]; EYE_R = 50.; SIGNS = [(655 + 92 * i, 1160) for i in range(8)]; SIGN = 84.; EAVE = (12, 1044, 470, 104)      # the red board behind the drip tiles, two tile rows long, with what the rain has left on it
ARM = dict(b=(652, 1259, 736, 62), g=(652, 1326, 736, 62))      # ARM: a painted face with its pale lines above and below, for the lightest level
GLAZE_W = GLAZE_H = 1200.                     # page roof_glaze
COVER = [(4 + 238 * i, 4) for i in range(5)]; COVER_S = (230, 300)          # a cover tile rolled out: foot to foot, back edge above, front edge below
PAN = [(4 + 240 * i, y) for y in (312, 440) for i in range(5)]; PAN_S = (232, 120)      # the part of a pan tile one sees; its front lip lies below
CAPS = [(84 + 164 * i, 650) for i in range(6)]; CAP_R = 74.                  # round eave ends: three with the flower, three with the swirl
DRIPS = [(4 + 262 * i, 740) for i in range(3)]; DRIP_S = (254, 150)          # eave drip tiles: the middle of the trough lies at (127, 46) of the cell
PLAIN = (796, 740, 398, 70); SCROLL = (796, 818, 398, 72); RIDGE = (898, 190); MOULD = (1096, 100)
BEAM_W, BEAM_H = 2000., 620.                  # page roof_beam: a painted beam, its end 1 m long (the beam's end at x = 0), its middle 1 m that repeats; below, the underside
BEAM = dict(end=(0, 10, 1000, 320), mid=(1000, 10, 1000, 320), under=(0, 350, 2000, 250))

TP, TL, RCOV = .235, .285, .0625               # pitch of the tile rows, length of a cover tile one sees, its radius
def pchip(xs, ys):
    """a smooth curve through points that never swings past them; straight on beyond both ends"""
    x, y = np.asarray(xs, float), np.asarray(ys, float); h = np.diff(x); d = np.diff(y) / h; m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1): m[i] = 0. if d[i - 1] * d[i] <= 0 else (h[i - 1] + h[i]) * 3 / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i])
    def f(q):
        q = np.asarray(q, float); i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, len(h) - 1); t = (q - x[i]) / h[i]; H = h[i]; a = (2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * H * m[i] + (-2 * t ** 3 + 3 * t ** 2) * y[i + 1] + (t ** 3 - t ** 2) * H * m[i + 1]
        return np.where(q < x[0], y[0] + (q - x[0]) * m[0], np.where(q > x[-1], y[-1] + (q - x[-1]) * m[-1], a))
    return f

# ---- drip tile: its outline in metres, x across, z up, the trough's middle at 0, 0
def drip_outline():
    h = [(.117, .036), (.115, .002), (.103, -.026), (.090, -.033), (.077, -.053), (.060, -.059), (.043, -.072), (.023, -.077), (0., -.100)]; top = [(-.117 + .234 * i / 10, .036 * (2 * (i / 10 - .5)) ** 2) for i in range(1, 10)]
    return h + [(-x, z) for x, z in h[-2::-1]] + top

# ---- bracket members: outlines in KB; x outward or along the wall, z up from the foot of their layer; counterclockwise
HEADN = 4                                     # facets of an arm's rounded head (the light levels set fewer)
def _head(x0, e=1.7, top=1.4, face=.75, n=None):
    """the rounded head of an arm that ends at x0: from its foot up to its top, in n facets"""
    n = n or HEADN; return [(x0 - e * (1 - math.sin(a)), face * (1 - math.cos(a))) for a in [math.pi / 2 * i / n for i in range(n + 1)]] + [(x0, top)]
def _mir(P): return [(-x, z) for x, z in P[::-1]]
def arm_single(L, seat=1.35):
    """a free arm, 1.4 high, its shoulders scooped out between the seats of the blocks"""
    a = L / 2
    if HEADN == 1: return [(-a + 1.1, 0.), (a - 1.1, 0.), (a, .75), (a, 1.4), (-a, 1.4), (-a, .75)]
    r = [(a - seat, 1.4), (a - seat - .15, 1.16), (a - seat - .55, 1.02), (1.35, 1.02), (.95, 1.16), (.8, 1.4)]; r = r if a - seat - .55 > 1.5 and HEADN > 2 else [(a - seat, 1.4), (a - seat - .2, 1.12), (1.05, 1.12), (.8, 1.4)]
    return _head(a) + r + _mir(r) + _mir(_head(a))
def arm_full(L, seat=1.35):
    """an arm on the wall line, 2 high: the blocks sit on its low ends"""
    a = L / 2
    if HEADN == 1: return [(-a + 1.1, 0.), (a - 1.1, 0.), (a, .75), (a, 1.4), (a - seat, 2.), (-a + seat, 2.), (-a, 1.4), (-a, .75)]
    r = [(a - seat, 1.4), (a - seat, 1.9), (a - seat - .1, 2.)]; return _head(a) + r + _mir(r) + _mir(_head(a))
def head_inner(L, top=1.4, seat=1.6): return _mir(_head(L) + [(L - seat, top), (L - seat, 2.)])
def beak(s, drop=1.05):
    """ang: carries a block at s, then its beak slopes down and out; the back hollowed, the tip cut upright"""
    if HEADN == 1: return [(s - 2.2, 0.), (s + 3.10, -drop), (s + 3.34, -drop + .62), (s + .95, 1.3), (s - .75, 2.)]
    return [(s - 2.2, 0.), (s + .4, -.12), (s + 3.10, -drop), (s + 3.30, -drop + .08), (s + 3.34, -drop + .62), (s + 2.6, -.02), (s + 1.7, .66), (s + 1.05, 1.16), (s + .85, 1.4), (s - .75, 1.4), (s - .75, 2.)]
def locust(s):
    """mazhatou: the outer end of the third layer"""
    return [(s + 2.3, 0.), (s + 2.75, .42), (s + 3.05, .95), (s + 2.7, 1.35), (s + 1.5, 1.62), (s + 1.1, 2.)]
def cloudhead(s):
    """mayetou: a cloud scroll at the inner end of the fourth layer"""
    return [(-s - 1.0, 2.)] + [(-s - 2.0 + 1.02 * math.cos(q), 1.05 + .98 * math.sin(q)) for q in [math.pi * (.5 + k / (2 * HEADN) * 1.05) for k in range(2 * HEADN + 1)]] + [(-s - 1.35, .35), (-s - .9, 0.)]
def qiao(s): return _head(s + .6, 1.6) + [(s - 1., 1.4), (s - 1., 2.)] + _mir([(s - 1., 1.4), (s - 1., 2.)]) + _mir(_head(s + .6, 1.6))

# ---- the roof as a surface. d: distance in from the eave in plan; bed: tile bed above the plate; raf: underside of the rafters above the plate; ge, gi: from an end's distance to a long side's and back
D_, E_ = (0., 1.35, 2.65, 3.95, 5.25), (0., 1.35, 2.65, 3.80, 4.70)      # the purlin lines counted from the long eaves and from the short ones: the ridge is pushed out over the ends, so the hips bend gently
bed = pchip((0., 1.35, 2.65, 3.95, 5.25), (.645, 1.085, 1.67, 2.42, 3.46)); ge = pchip(E_, D_); gi = pchip(D_, E_)
RO, RM, RG_, RR = .078, .100, .100, .110      # purlins: outer, wall, golden, ridge
U0 = 9.2 * KB + RO * .975 + RO * math.sqrt(1 + .45 ** 2)
_U = [(1.35 - 6 * KB, U0)]; _U = [(.0, U0 - .45 * _U[0][0])] + [(d, U0 + .45 * (d - _U[0][0])) for d in (1.35, 2.65)]; _U += [(3.95, _U[-1][1] + .58 * 1.30)]; _U += [(5.25, _U[-1][1] + .80 * 1.30)]
def raf(d, end=False): return np.interp(d, E_ if end else D_, [np.interp(q, [p[0] for p in _U], [p[1] for p in _U]) for q in D_])
CZ, LIFT, PUSH = 2.85, .50, .20
def fz(t): return np.clip(1 - np.asarray(t, float) / CZ, 0., 1.06) ** 2.2
def lift(a, b): return LIFT * fz(a) * fz(b)
