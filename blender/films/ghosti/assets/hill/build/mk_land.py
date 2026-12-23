"""System Python: the land's arrays. Snow levels near the bench (true relief to 1 cm), the polar far land, its painted map,
and every placement (hedges, trees, houses, near conifers). Writes data/*.npz and textures/land_map.png."""
import numpy as np, math, sys, time, os
from scipy.spatial import cKDTree
import hk
from hk import ss, noise, fbm, softplus
from PIL import Image
T0 = time.time(); R = np.random.RandomState(77)
def log(*a): print('%.0fs' % (time.time() - T0), *a, flush=True)
os.makedirs(hk.DATA, exist_ok=True); os.makedirs(hk.TEX, exist_ok=True)
RIV = hk.river(); KV = cKDTree(hk.VAXIS); KR = cKDTree(RIV); KP = cKDTree(hk.PATHC)
def q(K, x, y): d, i = K.query(np.stack([np.ravel(x), np.ravel(y)], 1), workers=4); return d.reshape(np.shape(x)), i.reshape(np.shape(x))
def land(x, y):
    vd = q(KV, x, y)[0]; rd = q(KR, x, y)[0]; z = hk.macro(x, y, vdist=vd); return z + hk.valley_cut(rd) * ss(300, 500, np.hypot(x, y)), vd, rd

# ------------------------------------------------------------------ near trees (conifers): loose groups, the crest and the valley view kept bare
G = [(19, 37, 5, 7), (9, 39, 5, 6), (27, 33, 4, 6), (0, 37, 5, 6), (17, 48, 6, 8), (32, 43, 6, 7), (-9, 30, 4, 6), (-14, 42, 6, 8), (-23, 33, 5, 6), (-31, 45, 7, 8), (-40, 30, 6, 6),
     (-52, 18, 6, 5), (42, 34, 6, 6), (52, 45, 8, 8), (3, 55, 9, 9), (-55, 40, 9, 8), (40, -27, 6, 5), (52, -38, 8, 6), (-58, -14, 6, 4), (-70, -26, 8, 5), (66, 36, 9, 7), (25, 62, 10, 9), (-25, 62, 10, 9)]
def near_ok(x, y, rad):
    if math.hypot(x, y) < 14: return False
    if q(KP, np.array([x]), np.array([y]))[0][0] < 3.0 + rad * 0.55: return False
    lx, ly = x - hk.SHED[0], y - hk.SHED[1]; c, s = math.cos(-hk.SHED_ROT), math.sin(-hk.SHED_ROT); u, v = c * lx - s * ly, s * lx + c * ly
    if abs(u) < 2.8 + 1.0 + rad * 0.62 and abs(v) < 2.2 + 1.0 + rad * 0.62: return False
    a = math.degrees(math.atan2(y - 6, x + 38)); m = math.degrees(math.atan2(rad, math.hypot(x + 38, y - 6)))
    if x > -38 and -17.6 - m < a < 17.6 + m: return False                          # the ridge shot's sky
    az = abs(math.degrees(math.atan2(x, -(y - 3.4))))
    if az < 40: return False                                                       # never between the bench and the valley
    for W in (hk.WALLA, hk.WALLB):
        if np.min(np.hypot(W[:, 0] - x, W[:, 1] - y)) < 1.1: return False
    # the window's light and the way from the shed to the hill stay open
    t = np.linspace(0, 1, 40); P = hk.shed_local(hk.WIN_U, -2.2)[None] * (1 - t[:, None])
    return np.min(np.hypot(P[:, 0] - x, P[:, 1] - y)) > 1.6 + rad * 0.6
near = []
for gx, gy, sp, n in G:
    tries = 0; k = 0
    while k < n and tries < 400:
        tries += 1; x, y = gx + R.normal() * sp * 0.75, gy + R.normal() * sp * 0.75; h = np.clip(R.normal(11.5, 2.9), 4.2, 17.0)
        if R.rand() < 0.2: h = R.uniform(2.6, 4.6)
        rad = 0.19 * h + 0.35
        if not near_ok(x, y, rad): continue
        if any(math.hypot(x - a, y - b) < 0.62 * (rad + c) for a, b, _, c, _ in near): continue
        near.append((x, y, h, rad, R.rand() * 2 * math.pi)); k += 1
near = np.array(near); log('near conifers', len(near))

# ------------------------------------------------------------------ the snow close to us
W = np.array([0.50, -0.866])                                                     # where the wind blows to: over the hill toward the valley
OBST = [(hk.OAK[0], hk.OAK[1], 0.42)] + [(p[0], p[1], 0.14) for p in (hk.GATE + hk.WALL_DIR * (hk.GATE_W / 2 + 0.13), hk.GATE - hk.WALL_DIR * (hk.GATE_W / 2 + 0.13))]
KA, KB = cKDTree(hk.WALLA), cKDTree(hk.WALLB)
def tracks():
    """fox: one straight line of single prints; rabbit: bounding groups of four"""
    P = []
    F = hk.catmull(np.array([[-9.5, 13.0], [-6.2, 7.4], [-4.9, 3.6], [-5.6, -0.8], [-4.2, -4.6], [-1.2, -8.0], [3.0, -12.5]]), 0.31)
    for i in range(1, len(F) - 1):
        d = F[i + 1] - F[i - 1]; a = math.atan2(d[1], d[0]); n = np.array([-math.sin(a), math.cos(a)]); o = 0.018 if i % 2 else -0.018
        P.append((*(F[i] + n * o + R.normal(size=2) * 0.008), a + R.normal() * 0.08, 0.029, 0.021, 0.042, 0))
    B = hk.catmull(np.array([[14.0, 9.5], [11.2, 7.9], [9.6, 5.4], [6.9, 5.0], [5.2, 2.4], [5.8, -1.4], [8.6, -4.2], [12.5, -6.0]]), 0.02); s = 0.0; i = 0
    while i < len(B) - 40:
        d = B[min(i + 30, len(B) - 1)] - B[i]; a = math.atan2(d[1], d[0]) + R.normal() * 0.05; f = np.array([math.cos(a), math.sin(a)]); n = np.array([-f[1], f[0]]); c = B[i]
        for (u, v, l, w, dp) in [(0.0, 0.012, 0.02, 0.015, 0.03), (0.095, -0.016, 0.02, 0.015, 0.03), (0.235, 0.052, 0.047, 0.018, 0.04), (0.215, -0.055, 0.047, 0.018, 0.04)]:
            P.append((*(c + f * u + n * v + R.normal(size=2) * 0.006), a + R.normal() * 0.1, l, w, dp, 1))
        i += int(R.uniform(0.62, 0.98) / 0.02)
    return np.array(P)
TR = tracks(); KT = cKDTree(TR[:, :2])
PITS = []
for x, y, h, rad, _ in near:                                                     # clumps shed by the boughs
    for _ in range(int(R.poisson(7 if h > 5 else 2))):
        a = R.rand() * 2 * math.pi; rr = rad * R.uniform(0.75, 1.25); PITS.append((x + rr * math.cos(a), y + rr * math.sin(a), R.uniform(0.05, 0.16)))
for _ in range(26): a = R.rand() * 2 * math.pi; rr = R.uniform(1.0, 4.6); PITS.append((hk.OAK[0] + rr * math.cos(a), hk.OAK[1] + rr * math.sin(a), R.uniform(0.03, 0.07)))
PITS = np.array(PITS); KPIT = cKDTree(PITS[:, :2]); KN = cKDTree(near[:, :2])
STEPS = []                                                                       # yesterday's prints on the path, half filled
s = np.arange(0.4, len(hk.PATHC) * 0.05 - 3.0, 0.63)
for k, t in enumerate(s):
    i = min(int(t / 0.05), len(hk.PATHC) - 3); p = hk.PATHC[i]; d = hk.PATHC[i + 2] - p; d = d / np.linalg.norm(d); n = np.array([-d[1], d[0]])
    if R.rand() < 0.9: STEPS.append((*(p + n * (0.12 if k % 2 else -0.12) + R.normal(size=2) * 0.05), math.atan2(d[1], d[0]), R.uniform(0.014, 0.034)))
    if R.rand() < 0.55: STEPS.append((*(p + n * (0.30 if k % 2 else -0.27) + R.normal(size=2) * 0.08), math.atan2(d[1], d[0]), R.uniform(0.008, 0.024)))
STEPS = np.array(STEPS); KS = cKDTree(STEPS[:, :2])
def shed_uv(x, y):
    c, s = math.cos(-hk.SHED_ROT), math.sin(-hk.SHED_ROT); lx, ly = x - hk.SHED[0], y - hk.SHED[1]; return c * lx - s * ly, s * lx + c * ly
def snow(x, y, fine=1.0):
    """height of the snow's surface; attributes: trod (packed), rough (crust texture), dirt (needles and bark crumbs)"""
    r = np.hypot(x, y); z = land(x, y)[0]; al = x * W[0] + y * W[1]; ac = -x * W[1] + y * W[0]
    calm = 1 - np.exp(-(r / 1.9) ** 2); dp, ip = q(KP, x, y); onpath = np.exp(-(dp / 0.52) ** 4)
    z = z + calm * (0.058 * noise(al / 5.2, ac / 3.1, 41) + 0.030 * noise(al / 2.1, ac / 1.15, 42) + 0.011 * noise(al / 0.85, ac / 0.42, 43)) * (1 - 0.6 * onpath)
    # sastrugi where the crest lies open to the wind, in patches, combed along it, steep to windward
    M = ss(4.6, 7.5, r + 1.3 * noise(x / 2.2, y / 2.2, 44)) * ss(-0.12, 0.22, noise(x / 5.0, y / 5.0, 45) + 0.10) * ss(1.2, 2.6, dp) * np.exp(-(np.maximum(r - 26, 0) / 10) ** 2) * ss(16.5, 11.0, y)
    wv = al + 0.55 * noise(x / 1.3, y / 1.3, 46); c1 = noise(wv / 1.55, ac / 0.40, 47); ridge = np.clip(1 - np.abs(c1) * 3.1, 0, 1)
    z = z + M * (0.034 * ridge ** 1.4 * (0.6 + 0.8 * noise(al / 3, ac / 3, 48) + 0.3) + 0.006 * noise(al / 0.5, ac / 0.09, 49))
    # crust
    z = z + fine * (0.0070 * fbm(x / 0.21, y / 0.21, 3, 50) + 0.0034 * fbm(x / 0.060, y / 0.060, 2, 55))
    # the trodden way, sunk and softened by the last fall
    z = z - 0.052 * onpath * (1 - np.exp(-(r / 1.4) ** 2)) + 0.016 * np.exp(-((dp - 0.72) / 0.17) ** 2) * (0.7 + 0.9 * noise(x / 0.5, y / 0.5, 56))
    for k in range(2):
        d, i = KS.query(np.stack([x.ravel(), y.ravel()], 1), k=[k + 1], distance_upper_bound=0.4, workers=4); d = d[:, 0]; i = np.minimum(i[:, 0], len(STEPS) - 1); S = STEPS[i]
        dx, dy = x.ravel() - S[:, 0], y.ravel() - S[:, 1]; c, s_ = np.cos(S[:, 2]), np.sin(S[:, 2]); u, v = (c * dx + s_ * dy) / 0.155, (-s_ * dx + c * dy) / 0.078
        z = z - np.where(np.isfinite(d), S[:, 3] * np.exp(-(u * u + v * v) ** 1.5), 0).reshape(x.shape)
    # drifts: a lee bank below the wall, a wind scour above it
    for K, C in ((KA, hk.WALLA), (KB, hk.WALLB)):
        d, i = q(K, x, y); i2 = np.clip(i, 1, len(C) - 2); t = C[i2 + 1] - C[i2 - 1]; n = np.stack([-t[..., 1], t[..., 0]], -1); n /= np.linalg.norm(n, axis=-1)[..., None] + 1e-9
        sd = (x - C[i, 0]) * n[..., 0] + (y - C[i, 1]) * n[..., 1]; lee = np.where((n[..., 0] * W[0] + n[..., 1] * W[1]) * sd > 0, 1.0, 0.0)
        end = ss(0.0, 1.2, np.minimum(i, len(C) - 1 - i) * 0.1 + 0.15); var = 0.75 + 0.6 * noise(x / 2.4, y / 2.4, 57)
        z = z + end * var * (lee * 0.34 * np.exp(-(np.maximum(d - 0.2, 0) / 0.95) ** 1.6) + (1 - lee) * (0.15 * np.exp(-((d - 1.35) / 0.7) ** 2) - 0.06 * np.exp(-((d - 0.42) / 0.2) ** 2)) + (1 - lee) * 0.10 * np.exp(-(d / 0.3) ** 2))
    for ox, oy, rad in OBST:
        dx, dy = x - ox, y - oy; d = np.hypot(dx, dy); a = (dx * W[0] + dy * W[1]) / np.maximum(d, 1e-3)
        z = z + (-0.10 * np.exp(-((d - rad * 1.35) / (rad * 0.7)) ** 2) * ss(0.35, -0.5, a) + 0.13 * np.exp(-((d - rad * 1.2) / (rad * 2.6)) ** 2) * ss(0.2, 0.9, a)) * min(1.0, rad * 3.2)
    # the shed: banked walls, the doorway dug out, the spoil thrown to its sides
    u, v = shed_uv(x, y); d = np.hypot(np.maximum(np.abs(u) - 2.8, 0), np.maximum(np.abs(v) - 2.2, 0)); front = ss(-1.4, -2.3, v)
    dug = np.exp(-((u - hk.DOOR_U) / 0.95) ** 4) * front * np.exp(-(np.maximum(-v - 2.2, 0) / 1.9) ** 4)
    z = z + 0.36 * np.exp(-(d / 0.75) ** 1.5) * (0.8 + 0.6 * noise(x / 1.7, y / 1.7, 58)) * (1 - dug) - 0.17 * dug
    z = z + 0.23 * front * np.exp(-((np.abs(u - hk.DOOR_U) - 1.35) / 0.42) ** 2) * np.exp(-((-v - 3.25) / 0.75) ** 2) * (0.8 + 0.9 * noise(x / 0.33, y / 0.33, 59))
    z = z - 1.1 * (np.abs(u) < 2.74) * (np.abs(v) < 2.14)                      # no weather indoors
    # wells round the conifers and what their boughs let fall
    d, i = q(KN, x, y); rad = near[i, 3]; hN = near[i, 2]
    z = z - 0.30 * np.clip(hN / 11, 0.3, 1.1) * np.exp(-(d / (0.30 * rad + 0.22)) ** 2.2) + 0.05 * np.exp(-((d - rad * 0.95) / 0.4) ** 2)
    dk, ik = KPIT.query(np.stack([x.ravel(), y.ravel()], 1), k=1, distance_upper_bound=0.8, workers=4); ik = np.minimum(ik, len(PITS) - 1); pr = PITS[ik, 2]; e = np.where(np.isfinite(dk), dk / pr, 9.0)
    z = z + (pr * (-0.42 * np.exp(-(e / 0.95) ** 4) + 0.16 * np.exp(-((e - 1.3) / 0.3) ** 2) + 0.12 * np.exp(-(e / 0.45) ** 2))).reshape(x.shape)
    # beasts
    dt, it = KT.query(np.stack([x.ravel(), y.ravel()], 1), k=1, distance_upper_bound=0.12, workers=4); it = np.minimum(it, len(TR) - 1); S = TR[it]; dx, dy = x.ravel() - S[:, 0], y.ravel() - S[:, 1]
    c, s_ = np.cos(S[:, 2]), np.sin(S[:, 2]); e = np.sqrt(((c * dx + s_ * dy) / S[:, 3]) ** 2 + ((-s_ * dx + c * dy) / S[:, 4]) ** 2)
    ps = np.where(np.isfinite(dt), -S[:, 5] * (1 - ss(0.72, 1.12, e)) + 0.007 * np.exp(-((e - 1.42) / 0.26) ** 2), 0).reshape(x.shape); z = z + ps
    dirt = np.clip(np.exp(-(d / (rad * 0.62)) ** 2) * 0.9, 0, 1) + 0.25 * np.exp(-((np.hypot(x - hk.OAK[0], y - hk.OAK[1])) / 3.6) ** 4)
    return z, np.clip(onpath, 0, 1), dirt
if __name__ == '__main__':
    z0 = snow(np.array([0.0]), np.array([0.0]))[0][0]; log('bench ground', z0)
    fox = hk.catmull(TR[TR[:, 6] == 0][:, :2], 0.05); rab = TR[TR[:, 6] == 1][:, :2]; KF = cKDTree(np.vstack([fox, rab]))
    def region(level, x, y):
        r = np.hypot(x, y); dp = q(KP, x, y)[0]; u, v = shed_uv(x, y); ds = np.hypot(np.maximum(np.abs(u) - 2.8, 0), np.maximum(np.abs(v) - 2.2, 0))
        L0 = np.minimum(np.minimum(dp - 0.78, r - 2.75), np.minimum(q(KF, x, y)[0] - 0.14, 9))
        L1 = np.minimum(np.minimum(r - 12.4, dp - 3.3), 99); L2 = np.minimum(np.minimum(r - 32, dp - 9), ds - 9); L3 = r - 95
        return (L0, L1, L2, L3)[level]
    cells = [0.01, 0.02, 0.05, 0.2]
    for L, cell in enumerate(cells):
        ext = [(-10.5, -13.5, 15.5, 28.5), (-13, -13, 17, 31), (-34, -34, 34, 42), (-97, -97, 97, 97)][L]; nx = int((ext[2] - ext[0]) / cell) + 1; ny = int((ext[3] - ext[1]) / cell) + 1
        coarse = 8; cx = ext[0] + (np.arange(0, nx, coarse)) * cell; cy = ext[1] + np.arange(0, ny, coarse) * cell; X, Y = np.meshgrid(cx, cy)
        def upsample(a): return np.asarray(Image.fromarray(a.astype(np.float32)).resize((X.shape[1] * coarse, X.shape[0] * coarse), Image.BILINEAR))[:ny, :nx]
        # (distances are smooth: judged on every eighth sample; a cell's margin is far wider than the error)
        out = region(L, X, Y); inn = region(L - 1, X, Y) if L else np.full(X.shape, 9.0)
        o = np.repeat(np.repeat(out, coarse, 0), coarse, 1)[:ny, :nx]; n_ = np.repeat(np.repeat(inn, coarse, 0), coarse, 1)[:ny, :nx]
        pad = 6 * coarse * cell * 0.25 + 3 * cell; hole = -(3 * cells[max(L - 1, 0)] * 2 + 5 * cell)
        keep = (o < pad) & (n_ > hole); iy, ix = np.nonzero(keep); x = ext[0] + ix * cell; y = ext[1] + iy * cell
        z = np.empty(len(x), np.float32); tr = np.empty(len(x), np.float32); di = np.empty(len(x), np.float32)
        for a in range(0, len(x), 600000):
            b = a + 600000; z[a:b], tr[a:b], di[a:b] = snow(x[a:b], y[a:b], 1.0 if cell < 0.03 else 0.6 if cell < 0.1 else 0.0)
        z -= z0; oo, nn = o[iy, ix], n_[iy, ix]
        z -= 0.10 * cell ** 0.5 * 0.12 * ss(0, pad, oo) + (0.004 + cell * 0.12) * ss(0, hole, nn)       # both skins dip under each other past the border
        np.savez(os.path.join(hk.DATA, 'snow_L%d.npz' % L), ix=ix.astype(np.int32), iy=iy.astype(np.int32), z=z, trod=tr, dirt=di, nx=nx, ny=ny, cell=cell, ox=ext[0], oy=ext[1])
        log('level', L, len(x))
    zn = snow(near[:, 0], near[:, 1], 0)[0] - z0
    pts = {k: float(snow(np.array([p[0]]), np.array([p[1]]), 0)[0][0] - z0) for k, p in dict(shed=hk.SHED, door=hk.DOOR, gate=hk.GATE, oak=hk.OAK, ridge=(-38, 6)).items()}; pts['shed'] += 1.1; log(pts)                                  # (the shed stands on the ground, not on its cleared floor)
    wz = [snow(W_[:, 0], W_[:, 1], 0)[0] - z0 for W_ in (hk.WALLA, hk.WALLB)]; pz = snow(hk.PATHC[:, 0], hk.PATHC[:, 1], 0.0)[0] - z0
    gw = [hk.macro(W_[:, 0], W_[:, 1]) - z0 for W_ in (hk.WALLA, hk.WALLB)]
    np.savez(os.path.join(hk.DATA, 'near.npz'), trees=np.column_stack([near, zn]), wallA=np.column_stack([hk.WALLA, gw[0], wz[0]]), wallB=np.column_stack([hk.WALLB, gw[1], wz[1]]), path=np.column_stack([hk.PATHC, pz]), z0=z0, **{'z_' + k: v for k, v in pts.items()})
