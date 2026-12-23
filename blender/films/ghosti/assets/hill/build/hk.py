"""The hill's one source of truth: where things stand and how high the ground is. Pure numpy (used in system Python and
in Blender). World metres, Z up, the bench at the origin facing -Y; +X is on a sitter's left hand."""
import math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, 'data'); PARTS = os.path.join(ROOT, 'parts'); TEX = os.path.join(ROOT, 'textures'); LOOKS = os.path.join(ROOT, 'looks')
SUN_AZ = 0.35                                    # from -Y toward -X
def sun_dir(elev_deg, az=SUN_AZ):
    e = math.radians(elev_deg); return np.array([-math.sin(az) * math.cos(e), -math.cos(az) * math.cos(e), math.sin(e)])
NORTH = math.radians(18.0)                       # math angle of true north in this set, so that the winter sun rises where it must

# --- placements ------------------------------------------------------------------------------------------------
SHED = np.array([13.0, 27.0]); SHED_ROT = -math.atan2(13.0, 27.0); SHED_L, SHED_W = 5.6, 4.4     # local -Y faces the hill
DOOR_U, DOOR_W, DOOR_H = -1.62, 0.96, 1.92                                                       # centre along the front wall
WIN_U, WIN_W, WIN_H, WIN_Z = 0.86, 1.90, 1.16, 0.92
def shed_local(u, v):                            # shed-local (u right along the front seen from the hill's side = +x local, v = +y local)
    c, s = math.cos(SHED_ROT), math.sin(SHED_ROT); return np.array([SHED[0] + c * u - s * v, SHED[1] + s * u + c * v])
DOOR = shed_local(DOOR_U, -SHED_W / 2)
GATE = np.array([3.9, 8.7]); GATE_W = 1.25       # the gap's clear width
OAK = np.array([9.0, 2.9])
_p0 = DOOR; _n = np.array([-13.0, -27.0]) / math.hypot(13, 27)
PATH = np.array([_p0, _p0 + _n * 1.6, [8.9, 21.0], [7.35, 17.0], [5.6, 12.6], GATE, [2.75, 6.0], [1.75, 3.4], [1.35, 1.6], [1.3, 0.0], [0.9, -0.95], [0.0, -1.15]])
WALL_DIR = np.array([0.91, -0.4146]); WALL_DIR /= np.linalg.norm(WALL_DIR)
def _wall_line(side):                            # polyline of the wall's centre away from the gate; side +1 to +X, -1 to -X
    if side > 0: return np.array([GATE + WALL_DIR * (GATE_W / 2 + 0.22), [8.6, 6.9], [14.5, 4.9], [22.0, 1.2], [31.0, -5.0], [40.0, -13.0]])
    return np.array([GATE - WALL_DIR * (GATE_W / 2 + 0.22), [-0.6, 10.9], [-5.2, 13.9], [-10.5, 18.8], [-17.0, 26.5], [-24.0, 37.0]])
def catmull(P, step=0.1):
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]; n = max(2, int(np.linalg.norm(p2 - p1) / step)); t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    return np.vstack(out + [P[-1:]])
PATHC = catmull(PATH, 0.05); WALLA = catmull(_wall_line(1), 0.1); WALLB = catmull(_wall_line(-1), 0.1)

def dist_poly(x, y, C, chunk=400000):            # distance to a dense polyline, and the index of its nearest sample
    from numpy import float32 as f4
    sh = np.shape(x); X = np.ravel(x).astype(f4); Y = np.ravel(y).astype(f4); D = np.empty(X.shape, f4); I = np.empty(X.shape, np.int32)
    try:
        from scipy.spatial import cKDTree
        d, i = cKDTree(C).query(np.stack([X, Y], 1), workers=4); return d.reshape(sh), i.reshape(sh)
    except ImportError: pass
    from mathutils.kdtree import KDTree          # (Blender's Python has no scipy)
    raise RuntimeError('run the landform step in system Python')

# --- noise -----------------------------------------------------------------------------------------------------
_rng = np.random.RandomState(2112); _PERM = _rng.permutation(4096).astype(np.int32); _a = _rng.rand(4096) * 2 * np.pi
_GX, _GY = np.cos(_a).astype(np.float32), np.sin(_a).astype(np.float32)
def noise(x, y, seed=0):                         # gradient noise, about -0.7..0.7, wavelength 1
    x = np.asarray(x, np.float64); y = np.asarray(y, np.float64); xi = np.floor(x); yi = np.floor(y)
    fx = (x - xi).astype(np.float32); fy = (y - yi).astype(np.float32); xi = xi.astype(np.int64); yi = yi.astype(np.int64)
    def h(i, j): return _PERM[(_PERM[((i + 71 * seed) & 4095)] + j + 131 * seed) & 4095]
    u = fx * fx * fx * (fx * (fx * 6 - 15) + 10); v = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    def g(i, j, dx, dy): k = h(i, j); return _GX[k] * dx + _GY[k] * dy
    a = g(xi, yi, fx, fy); b = g(xi + 1, yi, fx - 1, fy); c = g(xi, yi + 1, fx, fy - 1); d = g(xi + 1, yi + 1, fx - 1, fy - 1)
    return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v
def fbm(x, y, octaves=4, seed=0, gain=0.5, lac=2.03):
    s = 0.0; a = 1.0; f = 1.0
    for o in range(octaves): s = s + a * noise(x * f + 13.7 * o, y * f - 7.1 * o, seed + o); a *= gain; f *= lac
    return s
def ss(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def smax(a, b, k): h = np.clip(0.5 + 0.5 * (a - b) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h)
def softplus(x, k): return k * np.logaddexp(0, x / k)

# --- the macro landform -----------------------------------------------------------------------------------------
FLOOR = -78.0
VAXIS = catmull(np.array([[5200, 1100], [3000, -20], [1500, -560], [420, -850], [-420, -1340], [-930, -2400], [-1500, -3900], [-2350, -6300], [-3900, -10500], [-6200, -17000]], float), 25.0)
VILLAGE = np.array([205.0, -1240.0])
RIVER_RAW = None
def river():                                     # the river's own meanders about the valley's axis
    global RIVER_RAW
    if RIVER_RAW is None:
        A = VAXIS; s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(A, axis=0), axis=1))]); T = np.gradient(A, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1)
        off = 165 * np.sin(s / 128 + 1.1 * np.sin(s / 690)) * (0.55 + 0.45 * np.sin(s / 1130 + 0.6)) + 40 * np.sin(s / 57 + 2)
        RIVER_RAW = catmull((A + N * off[:, None])[::3], 6.0)
    return RIVER_RAW
def knoll(x, y):
    """the ground within about 120 m of the bench, before its snow detail: level for 3 m, a crest that runs back toward the gate"""
    x = np.asarray(x, float); y = np.asarray(y, float)
    f = softplus(-y - 3.6, 1.3); front = -0.0155 * f * f / (1 + 0.0575 * f)                                  # falls to a 15 degree slope to the front
    b = softplus(y - 4.0, 2.0); back = -2.35 * (1 - np.exp(-(b / 21.0) ** 1.45))                             # a gentle fall back to the shed
    e = softplus(x - 7.5, 2.5); east = -0.0078 * e * e / (1 + 0.038 * e)
    w = softplus(-x - 4.2, 1.6); west = -1.75 * (1 - np.exp(-(w / 9.5) ** 1.7)) + 0.95 * ss(20, 36, -x) * ss(-18, 2, y) - 0.0042 * softplus(-x - 44, 4) ** 1.75
    return front + back + east + west
def ridge_bank(x, y):                            # the quarter behind the crest in the ridge shot: open low ground under freezing fog
    a = np.arctan2(y - 6, x + 38); r = np.hypot(x, y); return ss(0.52, 0.36, np.abs(a)) * ss(260, 620, r) * (x > 0)
def macro(x, y, rdist=None, vdist=None):
    """the land at any distance; vdist = distance to the valley axis (dist_poly(x, y, VAXIS)), rdist = to the river"""
    x = np.asarray(x, float); y = np.asarray(y, float); r = np.hypot(x, y)
    if vdist is None: vdist = dist_poly(x, y, VAXIS)[0]
    side = ss(-30, 90, -y - 0.24 * x)                                                                        # 1 on the valley's side of our hill
    wx = x + 260 * noise(x / 900, y / 900, 3); wy = y + 260 * noise(x / 900, y / 900, 4)
    hills = 0.5 + 0.8 * noise(wx / 2300, wy / 2300, 11) + 0.42 * noise(wx / 1050, wy / 1050, 12) + 0.17 * noise(wx / 480, wy / 480, 13)
    combe = np.abs(noise(wx / 760, wy / 760, 15))
    rise = ss(430, 1900, vdist)
    far = ss(2500, 9000, r)
    az_ = np.arctan2(x, -y); notch = 1 - 0.40 * np.exp(-((az_ + SUN_AZ + 0.02) / 0.13) ** 2); H = FLOOR + rise * (56 + 66 * np.clip(hills, 0, 1.4) + 150 * far * np.clip(hills, 0.12, 1.4) * notch - 30 * (1 - ss(0, 0.16, combe)) * (1 - 0.4 * far)) + 34 * ss(1600, 5200, vdist) + 95 * ss(8500, 13500, r) * (0.55 + 0.9 * noise(x / 4200, y / 4200, 17)) * notch; bank = ridge_bank(x, y); H = H * (1 - bank) + (FLOOR - 6) * bank
    H = H + 1.6 * noise(x / 210, y / 210, 21) + 0.5 * noise(x / 63, y / 63, 22)
    # our own hill: the knoll carried down to the floor
    k = knoll(x, y); k = np.where(k < -40, -40 + (k + 40) * 0.92, k)
    own = np.maximum(k, FLOOR + 0.0); t = ss(FLOOR + 34, FLOOR - 4, k)                                       # its foot eases into the valley
    foot = k * (1 - t) + (FLOOR + 3.5 * (1 - ss(300, 640, r))) * t
    back = -3.2 + 5.0 * ss(90, 420, r) * (0.5 + noise(x / 240, y / 240, 31)) - 7 * ss(300, 900, r)
    sb = ss(0.56, 0.40, np.abs(np.arctan2(y - 6, x + 38))) * (x > 0); plat = np.maximum(k, back) * (1 - sb) + np.maximum(k, FLOOR - 4) * sb; own = foot * side + (1 - side) * np.where(r < 60, k, plat * ss(40, 110, r) + k * (1 - ss(40, 110, r)))
    H = H + 6.0 * np.exp(-((x - VILLAGE[0]) / 330) ** 2 - ((y - VILLAGE[1] - 20) / 170) ** 2)
    m = ss(330, 760, r + 90 * noise(x / 300, y / 300, 33))
    return own * (1 - m) + H * m
def valley_cut(rdist): return -2.6 * (1 - ss(13, 27, rdist)) - 1.0 * (1 - ss(20, 90, rdist))
if __name__ == '__main__':
    for p in [(0, 0), (0, -3), (0, -8), (0, -20), (0, -60), (0, -200), (0, -400), (0, -900), (13, 27), tuple(GATE), tuple(OAK), (-38, 6), (-20, 6), (-10, 6), (30, 6), (80, 6), (0, 60), (30, 60), (188, -1185)]:
        print(p, round(float(macro(np.array([p[0]]), np.array([p[1]]))[0]), 2))
    print('door', DOOR, 'path length', len(PATHC) * 0.05)
