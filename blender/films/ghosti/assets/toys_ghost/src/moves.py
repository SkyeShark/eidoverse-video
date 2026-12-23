"""THE GHOST'S ACTING. The hidden core, posed. Scene one is posed on threes (t = k/8 s), scene two moves on ones.
Lengths in millimetres here, degrees; seen from the camera: x right, z up. yaw: 0 faces us, + turns to the right. roll: + tips the top to the right."""
import numpy as np
from scipy.interpolate import PchipInterpolator
import cloth as C
R = np.radians
DEF = dict(x=0, y=0, z=0, yaw=0, roll=0, pitch=0, h=1.0, w=1.0, lx=0, ly=0, a0x=-6, a0y=0, a0z=36, a0r=3, a1x=6, a1y=0, a1z=36, a1r=3, ex=0, ey=0, blink=0, wide=0, smile=0, tilt=0, rs=1.0, glue=1.0, wx=0, wy=0, wz=0, g=4.5, mu=.45, piv=30, mem=420, carry=11, even=0)
ARMS = ('a0x', 'a0y', 'a0z', 'a0r', 'a1x', 'a1y', 'a1z', 'a1r')
OFF = dict(a0x=-6, a0y=0, a0z=36, a0r=2.5, a1x=6, a1y=0, a1z=36, a1r=2.5)
def arm(s, x=None, y=0, z=0, r=2.5):
    """s 0 its left as we see it, 1 its right; none: the hand goes back into the cloth"""
    k = f'a{s}'
    return {q: OFF[q] for q in OFF if q.startswith(k)} if x is None else {k + 'x': x, k + 'y': y, k + 'z': z, k + 'r': r}
class Poses:
    def __init__(s): s.k = {q: [] for q in DEF}; s.last = dict(DEF)
    def __call__(s, t, *ds, **kw):
        for d in ds: kw = {**d, **kw}
        if 'w' not in kw and 'h' in kw: kw['w'] = kw['h'] ** -.55                                                        # it keeps its volume
        for q, v in kw.items():
            if q in ('a0x', 'a1x', 'blink', 'smile', 'wide'): pass
            s.k[q].append((t, float(v)))
        return s
    def hold(s, t, *names):
        for q in names or DEF: s.k[q] and s.k[q].append((t, s.k[q][-1][1]))
    def track(s, q, T):
        k = s.k[q]
        if not k: return np.full(len(T), float(DEF[q]))
        k = sorted(dict(k).items()); a = np.array([i[0] for i in k]); v = np.array([i[1] for i in k])
        if q in ('blink', 'smile') and not hasattr(s, 'scene'): i = np.searchsorted(a, T + 1e-6) - 1; return np.where(i < 0, 0.0, v[np.maximum(i, 0)])         # on threes a lid is open or shut
        return np.full(len(T), v[0]) if len(k) == 1 else PchipInterpolator(a, v)(np.clip(T, a[0], a[-1]))
    def core(s, T):
        """the moments T -> P (len, NP), face (len, 7): eyes' look (deg), blink, wide, smile, tilt, yaw"""
        T = np.asarray(T, float); q = {k: s.track(k, T) for k in DEF}; n = len(T); P = np.zeros((n, C.NP)); mm = .001
        if hasattr(s, 'scene'): br = np.sin(2 * np.pi * .36 * (T - 258)); q['h'] = q['h'] * (1 + .006 * br); q['w'] = q['w'] * (1 - .003 * br); q['lx'] = q['lx'] + .6 * np.sin(2 * np.pi * .21 * T)          # it breathes
        P[:, 0], P[:, 1], P[:, 2] = q['x'] * mm, q['y'] * mm, q['z'] * mm
        if hasattr(s, 'scene'): P[:, 1] += GROW * mm; P[:, 2] += TOP
        y, r, p = R(q['yaw']), R(q['roll']), R(q['pitch']); I = np.zeros((n, 3, 3)); I[:] = np.eye(3)
        A, B, D = I.copy(), I.copy(), I.copy(); A[:, 0, 0] = np.cos(r); A[:, 0, 2] = np.sin(r); A[:, 2, 0] = -np.sin(r); A[:, 2, 2] = np.cos(r); B[:, 1, 1] = np.cos(p); B[:, 1, 2] = -np.sin(p); B[:, 2, 1] = np.sin(p); B[:, 2, 2] = np.cos(p); D[:, 0, 0] = np.cos(y); D[:, 0, 1] = -np.sin(y); D[:, 1, 0] = np.sin(y); D[:, 1, 1] = np.cos(y)
        P[:, 3:12] = (A @ B @ D).reshape(n, 9); P[:, 12] = P[:, 13] = q['w']; P[:, 14] = q['h']; P[:, 15] = (np.cos(y) * q['lx'] + np.sin(y) * q['ly']) * mm; P[:, 16] = (-np.sin(y) * q['lx'] + np.cos(y) * q['ly']) * mm; P[:, 17] = q['piv'] * mm; P[:, 18] = q['rs']; P[:, 19] = q['glue']
        for i, k in enumerate(ARMS): P[:, 20 + i] = q[k] * mm
        P[:, 23] = P[:, 27] = 0.                                                                              # a hand is only where its piece of cloth is drawn to: as a solid finger it went through between two threads and tore the net open
        P[:, 28], P[:, 29], P[:, 30] = q['wx'], q['wy'], q['wz']; P[:, 31] = q['g']; P[:, 32] = q['mu']; P[:, 33] = q['mem']; P[:, 34] = q['carry']; P[:, 35] = q['even']; return P, np.stack([q[k] for k in ('ex', 'ey', 'blink', 'wide', 'smile', 'tilt', 'yaw')], 1)

# ================================================================================================ the toy stage (mm)
XC, TILT, ZS, LEN, DEEP = 5.0, 7.5, 58.0, 250.0, 60.0                                    # the machine's middle; the seat: slope, height of its middle, length, depth
WX, WB, WH = (-68.5, 0.0, 68.5), 13.0, 45.0                                              # the wedges: places, half base, height
LEAN, UPON = -.20, .78                                                                   # the table is not flat: standing on it, the bench leans this much (deg) and its middle is this much higher (mm)
seat = lambda x: ZS + UPON - np.tan(R(TILT + LEAN)) * (x - XC)
_tb = {}
def table(x, y):
    """the real bench top under the toys (mm over the stage's floor): old planks, a little up here, a little down there"""
    if not _tb:
        import os; from scipy.interpolate import RegularGridInterpolator; d = np.load(os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'toys_wedding', 'tex', 'bench_top.npz')); H = np.where(np.nan_to_num(d['H'], nan=-99.) > -3., np.nan_to_num(d['H']), 0.); _tb['f'] = RegularGridInterpolator((d['X'], d['Y']), H, bounds_error=False, fill_value=0.)
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); return _tb['f'](np.stack([x, y], -1))
def seat_planes():
    """what the ghost can touch: the seat's slab and the three wedges, as half spaces (m)"""
    c, s = np.cos(R(TILT + LEAN)), np.sin(R(TILT + LEAN)); n = np.array([s, 0, c]); u = np.array([c, 0, -s]); o = np.array([XC, 0, ZS + UPON]) * .001; P = []; hl, hd = LEN / 2000, DEEP / 2000
    P.append([(*n, n @ o), (*-n, -n @ o + .026), (*u, u @ o + hl), (*-u, -u @ o + hl), (0, 1, 0, hd), (0, -1, 0, hd)])
    for w in WX:
        q = o + u * w * .001; tip = q + n * (WH + 2.6) * .001; a = np.arctan2(WH, WB); f = u * np.sin(a) + n * np.cos(a); b = -u * np.sin(a) + n * np.cos(a); P.append([(*f, f @ tip), (*b, b @ tip), (*n, n @ (q + n * (WH + .1) * .001)), (*-n, -n @ q + .003), (0, 1, 0, hd - .0002), (0, -1, 0, hd - .0002)])     # its ridge is blunt and a little wider than a mesh of the cloth, or the thread between two points would lie in it
    return [np.array(p) for p in P]

def scene1():
    p = Poses(); E = lambda x, y=0: dict(ex=x, ey=y); S = lambda x: float(seat(x))
    # ---- it comes along, hopping: contact on the pizzicato, in the air between
    p(68.0, x=-352, yaw=42, h=1, **E(5, 4)); p(69.125, x=-352)
    for t, x in ((69.25, -326), (69.5, -272), (69.75, -216), (70.0, -160)): p(t, x=x, z=15, h=1.09, lx=3, roll=5, yaw=40)
    for t, x in ((69.375, -300), (69.625, -244), (69.875, -189), (70.125, -138)): p(t, x=x, z=-6, h=.91, lx=9, roll=3, yaw=44)
    p(69.625, E(5, 2)); p(69.875, E(6, 8)); p(70.125, E(6, 14))
    p(70.25, x=-114, z=0, h=1.06, lx=-5, roll=-3, yaw=44, wide=.2, **E(5, 16)); p(70.375, x=-104, h=1.10, lx=-3, roll=0, wide=1, **E(5, 20))                    # it stops: how tall it is
    p(70.5, x=-101, h=1.0, lx=16, roll=2, tilt=6, wide=.4, yaw=42, **E(6, 10)); p(70.5, arm(1, 22, -20, 36)); p(70.375, arm(1))
    p(70.625, x=-99, h=.98, lx=26, roll=3, tilt=10, wide=.2, smile=.3, yaw=42, **E(7, 0)); p(70.625, arm(1, 41, -36, 50))                                      # charmed: a hand comes out to touch one
    # ---- the spikes: flung back
    p(70.75, x=-131, z=20, h=1.12, lx=-20, roll=-24, yaw=40, wide=1, smile=0, tilt=0, **E(12, 2)); p(70.75, arm(1, 36, -26, 50)); p(70.75, arm(0))
    p(70.875, x=-168, z=33, h=1.02, lx=-10, roll=-62, yaw=20, wide=1, **E(8, 4)); p(70.875, arm(1, 31, -27, 52)); p(70.875, arm(0, -31, -27, 50))
    p(71.0, x=-196, z=16, h=.98, lx=0, roll=-74, yaw=8, wide=1); p(71.0, arm(1, 32, -27, 54)); p(71.0, arm(0, -32, -27, 52))
    p(71.125, x=-207, z=-12, h=.74, lx=0, roll=-30, yaw=10, wide=0, blink=1, **E(0, 0)); p(71.125, arm(1, 33, -28, 34)); p(71.125, arm(0, -33, -28, 32))        # plop
    p(71.25, x=-208, z=-11, h=.80, roll=-12, blink=1); p(71.25, arm(1)); p(71.25, arm(0))
    p(71.375, z=0, h=1.0, roll=5, blink=1, yaw=-18, lx=2); p(71.5, h=1.07, roll=-2, blink=0, wide=.7, yaw=20, lx=0, **E(-4, 2)); p(71.625, h=.99, roll=0, yaw=2, blink=1, wide=0, **E(0, 0)); p(71.75, h=1.0, blink=0, yaw=26, **E(8, 6)); p(71.875, h=1.0, yaw=36, lx=-2, **E(6, 10))
    # ---- the machine folds
    p(72.0, h=.97, z=0, lx=-8, roll=-3, yaw=37, wide=.6, **E(6, 14)); p(72.125, x=-210, z=-7, h=.95, lx=-15, roll=-6, wide=1, **E(6, 10)); p(72.25, x=-212, z=-8, h=.95, lx=-16, roll=-6, wide=1, **E(6, 2)); p(72.375, x=-208, z=0, h=1.07, lx=-2, roll=0, wide=.8, yaw=36, **E(6, -2)); p(72.375, arm(0)); p(72.375, arm(1))
    p(72.5, x=-204, h=.90, lx=12, roll=6, yaw=36, wide=.3, z=-13, **E(6, 8))                                                                                 # a bench! crouch ...
    p(72.69, z=80, x=-128); p(72.625, x=-160, z=46, h=1.12, lx=4, roll=10, yaw=28, smile=.4, wide=0, **E(6, -4)); p(72.5, arm(0)); p(72.5, arm(1)); p(72.625, arm(0)); p(72.625, arm(1))
    xs = XC - 104
    p(72.75, x=xs, z=S(xs) - 9, h=.86, lx=0, roll=5, yaw=8, **E(0, 0)); p(72.75, arm(0)); p(72.75, arm(1))                                                       # ... up onto the high end
    p(72.875, x=xs, z=S(xs) - 1, h=.98, lx=0, roll=3, yaw=0, blink=1, smile=1, **E(0, 0)); p(73.0, x=xs + 4, z=S(xs + 4) + 1, h=.94, lx=4, roll=9, yaw=0, blink=0, smile=0, wide=.8, **E(3, -4))
    # ---- and down over all three
    for t, w, r, yaw in ((73.125, 0, 32, 10), (73.25, 1, -20, -14), (73.375, 2, 36, 18)):
        x = XC + WX[w] + 3; p(t, x=x, z=S(x) + WH - (15, 17, 13)[w], h=(1.04, .90, 1.06)[w], roll=r, yaw=yaw, lx=(-9, 6, -10)[w], wide=1, smile=0, **E(4, 0)); p(t, arm(0, -31, -26, 49)); p(t, arm(1, 31, -26, 51))
    p(73.0, arm(0)); p(73.0, arm(1))
    x2 = XC + 125 + 49
    p(73.5, x=x2, z=-15, h=.68, roll=8, yaw=0, lx=0, wide=0, blink=1, **E(0, 0)); p(73.5, arm(0, -34, -28, 24)); p(73.5, arm(1, 34, -28, 24)); p(73.625, z=-13, h=.76, roll=4, blink=1); p(73.625, arm(0)); p(73.625, arm(1)); p(73.75, z=0, h=1.0, roll=-3, blink=0, wide=.2, **E(0, 4)); p(73.875, h=1.08, roll=0, blink=0, wide=.5, **E(0, 2)); p(74.0, h=1.0, blink=1, wide=0, yaw=-10)
    p(74.125, x=x2, z=0, h=1.03, blink=0, yaw=-38, lx=-7, **E(-6, 6)); p(74.25, x=x2, z=-13, h=.90, yaw=-38, lx=-12, roll=-6, **E(-6, 14))                                       # once more
    p(74.375, x=x2 - 40, z=58, h=1.12, lx=-4, roll=-12, yaw=-30, **E(-6, 0)); p(74.25, arm(0)); p(74.25, arm(1)); p(74.375, arm(0)); p(74.375, arm(1))
    xm = XC + 34.5
    p(74.5, x=xm + 34, z=101, h=1.0, lx=0, roll=-5, yaw=-14, **E(-3, -10)); p(74.5, arm(0, -30, -26, 49)); p(74.5, arm(1, 30, -26, 49))
    p(74.625, x=xm, z=S(xm) + 1, h=.92, w=.84, lx=0, roll=0, yaw=0, rs=1.0, blink=1, **E(0, 0)); p(74.625, arm(0)); p(74.625, arm(1))                                    # in between two of them
    p(74.75, x=xm, z=S(xm) + 1, h=1.18, w=.80, rs=1.02, blink=0, wide=.5, **E(-6, 6)); p(74.875, h=1.30, w=.75, rs=1.07, wide=.6, **E(0, 14)); p(75.0, x=xm, z=S(xm) + 1, h=1.42, w=.72, rs=1.11, wide=.9, roll=0, **E(0, 22))
    p(75.125, x=xm + 18, z=90, h=1.22, w=.84, rs=1.06, roll=30, lx=-8, wide=1, **E(0, 6)); p(75.125, arm(0, -29, -25, 58)); p(75.125, arm(1, 29, -25, 58)); p(75.0, arm(0)); p(75.0, arm(1))                         # pop
    p(75.25, x=xm + 70, z=112, h=1.0, rs=1.0, roll=165, lx=0, wide=1); p(75.25, arm(0, -31, -26, 51)); p(75.25, arm(1, 31, -26, 51)); p(75.375, x=xm + 112, z=62, h=1.0, roll=292, wide=1, yaw=0); p(75.375, arm(0, -31, -26, 52)); p(75.375, arm(1, 31, -26, 52))
    p(75.5, x=x2 + 2, z=-16, h=.66, roll=360, wide=0, blink=1, **E(0, 0)); p(75.5, arm(0, -34, -28, 22)); p(75.5, arm(1, 34, -28, 22)); p(75.625, z=-14, h=.75, blink=1); p(75.625, arm(0)); p(75.625, arm(1))
    p(75.75, x=x2 + 2, z=-6, h=.90, blink=0, yaw=-30, roll=358, wide=.1, lx=-3, tilt=0, **E(-7, 6)); p(75.875, x=x2 + 2, z=-9, h=.88, yaw=-3, roll=356, tilt=-5, wide=.5, smile=0, lx=-2, **E(0, 6)); p(76.4, x=x2 + 2, z=-10, h=.88, yaw=-3, roll=356, wide=.45)
    for a, b, m, c in ((69.2, 70.1, 560, 15), (70.70, 71.02, 620, 17), (72.52, 72.78, 700, 17), (73.02, 73.40, 620, 18), (74.28, 74.62, 700, 17), (75.03, 75.40, 720, 20)): p(a - .04, mem=420, carry=11, even=0); p(a, mem=m, carry=c); p(b, mem=m, carry=c); p(b + .05, mem=420, carry=11, even=0)          # in the air it holds together
    return p

# ================================================================================================ the title beam on the bench on the hill
# the six letters stand on a beam 38 mm high that lies on the wooden seat, the g's tail in a mortise at its front (letters.blend, tb_*). Here the beam's top is at 0.4425 m, where the seat's
# top is in bench.blend; the film lifts the whole last shot by LIFT, so that the beam lies on the seat. mm from the seat's middle, z from the beam's top
XG = -345.0; STAR = XG - 8 - 22.5; SIT, SIDE = STAR - 8, STAR - 61                       # the g's left edge; where the star belongs; the ghost's two seats
ROW, GROW = -60.0, -54.0                                                                 # the letters' line, y; the ghost's
TOP, LIFT, BEAM = .4425, .038, (-.752, .125, -.0725, -.0240)                             # m: x0, x1, y0, y1
def beam_planes():
    """the beam as half spaces, its long top edges and its end's top edge rounded off"""
    x0, x1, y0, y1 = BEAM; c = np.sqrt(.5); r = .0022; return np.array([(0, 0, 1, TOP), (0, 0, -1, -(TOP - LIFT)), (-1, 0, 0, -x0), (0, -1, 0, -y0), (0, 1, 0, y1), (0, -c, c, c * (-(y0 + r) + TOP - r) + r), (0, c, c, c * (y1 - r + TOP - r) + r), (-c, 0, c, c * (-(x0 + r) + TOP - r) + r)])
_seat = {}
def seat_z(x, y):
    """the wooden seat's height (m) under a place (m): LIFT below the beam's top"""
    if not _seat:
        import os, warnings; warnings.simplefilter('ignore'); from scipy.interpolate import RegularGridInterpolator; from scipy.ndimage import gaussian_filter; d = np.load(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'sim', 'seat.npz')); H = d['H'].copy(); ok = np.isfinite(H) & (H > .43); H[~ok] = np.nan
        for _ in range(60): n = np.nanmean(np.stack([np.roll(H, 1, 0), np.roll(H, -1, 0), np.roll(H, 1, 1), np.roll(H, -1, 1)]), 0); H = np.where(np.isfinite(H), H, n)
        _seat['f'] = RegularGridInterpolator((d['x'], d['y']), gaussian_filter(np.nan_to_num(H, nan=.444), 1.2), bounds_error=False, fill_value=None)
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); z = _seat['f'](np.stack([np.clip(x, -.746, .045), np.clip(y, -.19, .17)], -1)) - LIFT; return float(np.ravel(z)[0]) if x.ndim == 0 else z
def land_z(x, y):
    """what something falling comes down on: the beam's top, or beside it the seat (m)"""
    x, y = np.asarray(x, float), np.asarray(y, float); on = (x > BEAM[0]) & (y > BEAM[2]) & (y < BEAM[3]) & ~((x > -.3485) & (x < -.2815) & (y < -.0495)); return np.where(on, TOP, seat_z(x, y))
def ez(t, a, b, u, v, kind='sm'):
    q = np.clip((t - a) / (b - a), 0, 1); q = {'sm': q * q * (3 - 2 * q), 'in': q * q, 'out': 1 - (1 - q) ** 2, 'lin': q, 'back': (lambda x: x * x * (2.7 * x + 1.7) + 1)(q - 1)}[kind]; return u + (v - u) * q
def scene2():
    p = Poses(); E = lambda x, y=0: dict(ex=x, ey=y); p.scene = 2; g = dict(g=5.5, mem=540, carry=31, even=1); L = -752.0; p(255.0, y=5, blink=0, smile=0, tilt=0, roll=0, ly=0, wx=0)
    # ---- two hands on the end of the seat, then two eyes
    p(255.0, x=L - 34, z=-270, h=1.0, yaw=40, lx=0, wide=.3, **E(5, 14), **g); p(256.66, z=-270, x=L - 34, h=1.0, lx=0); p(256.80, z=-188, h=1.10, lx=2); p(256.92, z=-62, x=L - 29, h=1.08, lx=5)          # up out of the snow in one leap
    def H0(t, z, yaw=40, x=L - 26, y=5):                                                                      # both hands stay where they are on the end's top edge
        c, q = np.cos(R(yaw)), np.sin(R(yaw))
        for k, Y in enumerate((-67, -37)): dx, dy = L + 5 - x, Y - (GROW + y); p(t, arm(k, c * dx + q * dy, -q * dx + c * dy, -z + 3))
    p(257.00, z=-25, x=L - 26, lx=7, h=1.02); p(257.10, z=-41, h=.98, roll=-3); p(257.24, z=-32, h=1.0, roll=0); p(257.5, z=-32); p(255.0, arm(0, -12, -30, 56)); p(255.0, arm(1, 22, -20, 58)); p(256.86, arm(0, -12, -30, 56)); p(256.86, arm(1, 22, -20, 58)); H0(257.00, -25); H0(257.10, -41); H0(257.24, -32); H0(257.60, -33); H0(257.70, -36, 29); H0(257.78, -41, 18)
    p(257.18, E(5, 6)); p(257.3, E(8, 8)); p(257.52, E(8, 8)); p(257.60, yaw=40); p(257.62, E(-6, 2)); p(257.78, yaw=18); p(257.55, blink=0); p(257.62, blink=1); p(257.70, blink=0)
    # ---- up
    p(257.80, z=-42, h=.92, lx=6, x=L - 26, y=5); p(257.98, z=8, x=L + 4, h=1.12, lx=10, roll=8, yaw=30); p(258.12, z=-8, x=L + 28, y=0, h=.92, lx=4, roll=2, yaw=44); p(257.86, arm(0, -4, -36, 52, 4)); p(257.86, arm(1, 26, -14, 50, 4)); p(258.04, arm(0)); p(258.04, arm(1)); p(258.26, h=1.04, z=0, roll=0, x=L + 30); p(258.36, h=1.0, **E(8, 6), wide=.3, z=0)
    a = [L + 30, L + 92, L + 192, SIT]; T0 = (258.60, 259.27, 259.94); D = (.36, .40, .50); Hh = (20, 34, 62)
    for k in range(3):
        t, d, x0, x1, hh = T0[k], D[k], a[k], a[k + 1], Hh[k]
        (k == 0 and p(t - .24, h=1.0, lx=2, x=x0, z=0, roll=0)); p(t - .09, h=(.93, .92, .90)[k], lx=(8, 10, 13)[k], x=x0, z=(-6, -9, -14)[k], roll=4); p(t, h=.98, x=x0, z=0)
        for u in (.12, .25, .5, .75, .9): p(t + d * u, x=x0 + (x1 - x0) * u, z=hh * 4 * u * (1 - u))
        p(t + .3 * d, h=1.10, lx=2, roll=(6, 7, 10)[k]); p(t + .8 * d, h=1.05, lx=-3, roll=(-2, -3, -5)[k]); p(t + d, x=x1, z=0, h=.96); p(t + d + .08, h=(.91, .90, .85)[k], lx=(4, 5, 0)[k], roll=0, x=x1, z=(-7, -9, -15)[k]); (p((t + d + .08 + T0[k + 1] - .09) / 2, h=.935, z=(-5, -8)[k], lx=7, x=x1) if k < 2 else p(t + d + .26, h=1.03, lx=0, z=0))
    p(259.0, yaw=46); p(259.6, yaw=48); p(260.1, yaw=40); p(260.42, yaw=2); p(260.02, arm(0)); p(260.02, arm(1)); p(260.22, arm(0, -31, -20, 47)); p(260.22, arm(1, 31, -20, 47)); p(260.34, arm(0, -31, -20, 45)); p(260.34, arm(1, 31, -20, 45)); p(260.48, arm(0)); p(260.48, arm(1))
    p(259.05, E(8, 4)); p(259.8, E(8, 4)); p(260.2, E(4, -10)); p(260.5, E(0, 0)); p(260.44, blink=0); p(260.62, blink=0, smile=1); p(260.70, blink=1, smile=1); p(260.94, blink=1, smile=1); p(261.02, blink=0, smile=0)
    p(260.80, h=.98, lx=0, ly=0, x=SIT, z=0, yaw=2, wide=0, **E(0, 2))
    # ---- something is coming down (it has come to rest and squints, content; then it looks up)
    p(260.96, wide=0, **E(0, 2)); p(260.98, h=1.03, ly=5); p(261.10, h=1.03); p(261.06, wide=.8, **E(3, 26)); p(261.12, wide=.8, **E(3, 26)); p(261.20, h=.97, ly=0, lx=0, wide=.3, x=SIT, z=0, **E(6, -14))
    for k, (t, x) in enumerate(((261.32, SIT - 20), (261.46, SIT - 39), (261.60, SIDE))): p(t - .07, z=2.5, roll=-4, h=.99); p(t, x=x, z=-1.5, roll=0, h=.97)                        # room
    p(261.22, arm(1)); p(261.34, arm(1, 33, -24, 33)); p(261.52, arm(1, 35, -26, 25)); p(261.60, arm(1, 34, -26, 30)); p(261.68, arm(1, 35, -26, 24)); p(261.84, arm(1))
    p(261.46, E(6, -10)); p(261.72, h=1.0, wide=.6, **E(7, 18)); p(261.90, h=1.02, lx=-3, wide=.8, tilt=0, **E(7, 8)); p(262.42, tilt=0)
    # ---- *
    p(261.72, yaw=5); p(261.97, h=1.0, lx=-3, wx=0, yaw=8); p(262.06, h=.95, z=-3, lx=-8, roll=-3, wide=1, yaw=11, **E(7, 0)); p(262.25, h=1.0, z=0, lx=-3, roll=0, wide=.5, yaw=12); p(262.42, lx=0, yaw=15, **E(7, 1)); p(262.62, lx=11, roll=4, yaw=22, tilt=5, wide=.1, h=.97); p(262.9, lx=13, roll=5, yaw=21, tilt=6, **E(7, -1)); p(263.02, yaw=19, **E(6, 0)); p(263.14, yaw=5, **E(0, 2))
    p(263.27, blink=0, h=.97); p(263.34, blink=1); p(263.42, blink=1); p(263.50, blink=0, wide=.1); p(264.0, lx=13, roll=5, yaw=5, tilt=6, h=.98, **E(0, 2)); p(265.4, lx=13, roll=5, yaw=5, h=.97)
    return p
