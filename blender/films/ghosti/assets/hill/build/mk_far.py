"""System Python: the valley. A polar skin (even in screen space from the hill), its painted map, the river, hedges, woods,
the village plan. Writes data/far.npz, textures/land_map.png"""
import numpy as np, math, time, os
from scipy.spatial import cKDTree
import hk
from hk import ss, noise, fbm
from PIL import Image
T0 = time.time(); R = np.random.RandomState(5)
def log(*a): print('%.0fs' % (time.time() - T0), *a, flush=True)
z0 = float(np.load(os.path.join(hk.DATA, 'near.npz'))['z0']); RIV = hk.river(); KV = cKDTree(hk.VAXIS); KR = cKDTree(RIV)
def q(K, x, y): d, i = K.query(np.stack([np.ravel(x), np.ravel(y)], 1), workers=4); return d.reshape(np.shape(x)), i.reshape(np.shape(x))
def land(x, y):
    vd = q(KV, x, y)[0]; rd = q(KR, x, y)[0]; return hk.macro(x, y, vdist=vd) + hk.valley_cut(rd) * ss(300, 500, np.hypot(x, y)) - z0, vd, rd
V = hk.VILLAGE
LANES = [hk.catmull(np.array(p, float), 4.0) for p in (
    [[-330, -1255], [-120, -1232], [60, -1212], [215, -1222], [380, -1250], [620, -1236], [1000, -1330]],                  # the village street
    [[232, -1222], [246, -1120], [262, -1010], [250, -900], [330, -700], [520, -520]],                                   # over the bridge, toward us
    [[180, -1220], [150, -1330], [210, -1480], [120, -1750], [300, -2100], [180, -2600]])]                              # and up the far side
KL = cKDTree(np.vstack(LANES))
# ------------------------------------------------------------------ fields: a parish divided and divided again
nodes, leaves, segs = [], [], []
def clip(P, n, c):
    out = []; d = P @ n - c
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]; da, db = d[i], d[(i + 1) % len(P)]
        if da >= 0: out.append(a)
        if da * db < 0: out.append(a + (b - a) * da / (da - db))
    return np.array(out)
def area(P): x, y = P[:, 0], P[:, 1]; return 0.5 * abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1)))
def split(P, depth=0):
    c = P.mean(0); r = np.hypot(*c); A = area(P); tgt = 2.5e4 * max(1.0, r / 2600) ** 1.45 * R.uniform(0.65, 1.7)
    if A < tgt or len(P) < 3:
        leaves.append((c[0], c[1], A)); nodes.append((0, 0, 0, 0, -1, -len(leaves))); return len(nodes) - 1
    M = np.cov((P - c).T); w, U = np.linalg.eigh(M); n = U[:, 1]; a = R.normal() * 0.11; n = np.array([n[0] * math.cos(a) - n[1] * math.sin(a), n[0] * math.sin(a) + n[1] * math.cos(a)])
    pr = P @ n; t = pr.min() + (pr.max() - pr.min()) * R.uniform(0.37, 0.63); hd = 1 if (R.rand() < 0.80) else 0
    L, Q = clip(P, n, t), clip(P, -n, -t)
    if len(L) < 3 or len(Q) < 3: leaves.append((c[0], c[1], A)); nodes.append((0, 0, 0, 0, -1, -len(leaves))); return len(nodes) - 1
    on = [p for p in L if abs(p @ n - t) < 1e-6 * max(1, abs(t)) + 1e-3]
    if len(on) >= 2 and hd: segs.append((*on[0], *on[-1]))
    k = len(nodes); nodes.append(None); a_ = split(L, depth + 1); b_ = split(Q, depth + 1); nodes[k] = (n[0], n[1], t, hd, a_, b_); return k
a = math.radians(27); c, s = math.cos(a), math.sin(a); S = 9500.0
import sys; sys.setrecursionlimit(10000)
root = split(np.array([[c * u - s * v - 900, s * u + c * v - 4600] for u, v in ((-S, -S), (S, -S), (S, S), (-S, S))])); LV = np.array(leaves); SG = np.array(segs)
log('fields', len(LV), 'hedges', len(SG))
zc, vc, rc = land(LV[:, 0], LV[:, 1]); rr = np.hypot(LV[:, 0], LV[:, 1]); up = ss(-72, -30, zc)
e = 30.0; sl = np.hypot(land(LV[:, 0] + e, LV[:, 1])[0] - zc, land(LV[:, 0], LV[:, 1] + e)[0] - zc) / e
pw = 0.03 + 0.30 * up + 0.45 * ss(0.12, 0.30, sl) + 0.25 * (noise(LV[:, 0] / 1500, LV[:, 1] / 1500, 61) > 0.16); pw[(rc < 70) | (np.hypot(LV[:, 0] - V[0], LV[:, 1] - V[1]) < 330) | (rr < 520)] = 0
ftype = np.where(R.rand(len(LV)) < pw, 4, R.choice([0, 1, 2, 3], len(LV), p=[0.50, 0.24, 0.12, 0.14])); ftone = R.uniform(-1, 1, len(LV)); fang = R.rand(len(LV)) * math.pi
def fields(x, y):
    n = x.size; leaf = np.zeros(n, np.int32); hd = np.full(n, 1e3, np.float32); X = x.ravel().astype(np.float32); Y = y.ravel().astype(np.float32); st = [(root, np.arange(n))]
    while st:
        k, idx = st.pop(); nx, ny, t, h, l, r_ = nodes[k]
        if l == -1: leaf[idx] = -r_ - 1; continue
        d = X[idx] * nx + Y[idx] * ny - t; g = d >= 0
        if h: hd[idx] = np.minimum(hd[idx], np.abs(d))
        if g.any(): st.append((l, idx[g]))
        if not g.all(): st.append((r_, idx[~g]))
    return leaf.reshape(x.shape), hd.reshape(x.shape)
# ------------------------------------------------------------------ the polar skin
rows = [84.0]
while rows[-1] < 17500: r = rows[-1]; rows.append(r + float(np.clip(r * r / 79 * 0.00050, 0.0060 * r, 0.020 * r)))
rows = np.array(rows); NR = len(rows)
seg = [(-math.pi, -1.31, 0.0050), (-1.31, 1.31, 0.00165), (1.31, math.pi, 0.0050)]; ang = np.concatenate([np.linspace(a, b, int((b - a) / d), endpoint=False) for a, b, d in seg])          # from -Y toward +X
log('polar', NR, 'x', len(ang))
def pol(r, a): return r * np.sin(a), -r * np.cos(a)
RR, AA = np.meshgrid(rows, ang, indexing='ij'); X, Y = pol(RR, AA); Z, VD, RD = land(X, Y); lf, hd = fields(X, Y); wood = (ftype[lf] == 4) * 1.0
Z = Z + wood * ss(3000, 4800, RR) * (9.0 + 5.0 * noise(X / 30, Y / 30, 62) + 3 * noise(X / 90, Y / 90, 63)) * ss(0, 26, hd + 20 * (hd > 900))
mist = hk.ridge_bank(X, Y)
# ------------------------------------------------------------------ the painted map
TW, TH = 16384, 1536; vr = np.interp(np.linspace(0, NR - 1, TH), np.arange(NR), rows); ua = (np.arange(TW) + 0.5) / TW * 2 * math.pi - math.pi; IMG = np.zeros((TH, TW, 4), np.uint8)
def srgb(v): v = np.clip(v, 0, 1); return np.where(v < 0.0031308, 12.92 * v, 1.055 * v ** (1 / 2.4) - 0.055)
for a in range(0, TW, 2048):
    A_, R_ = np.meshgrid(ua[a:a + 2048], vr); x, y = pol(R_, A_); lf_, h_ = fields(x, y); t = ftype[lf_]; tone = ftone[lf_].astype(np.float32); fa = fang[lf_]
    rd = q(KR, x, y)[0]; ld = q(KL, x, y)[0]; al = x * np.cos(fa) + y * np.sin(fa); n1 = noise(x / 34, y / 34, 64); n2 = noise(x / 9, y / 9, 65); n3 = fbm(x / 130, y / 130, 3, 66)
    pix = R_ * 0.0006                                                                                     # what a pixel spans: finer marks average away
    f = lambda w: np.exp(-(pix / w) ** 2)
    row = 0.5 + 0.5 * np.sin(al * 2 * math.pi / 3.2) * f(1.3); tram = np.exp(-(((al % 24.0) - 12.0 - 0.9) / 0.5) ** 2) + np.exp(-(((al % 24.0) - 12.0 + 0.9) / 0.5) ** 2); tram = tram * f(1.6) + 0.075 * (1 - f(1.6))
    snow = np.full(x.shape, 1.0, np.float32)
    snow -= (t == 0) * (0.05 + 0.10 * np.clip(n1 + 0.1, 0, 1) + 0.05 * tone) + (t == 1) * (0.34 + 0.12 * tone + 0.22 * (row - 0.5) + 0.35 * n3 - 0.30 * tram) + (t == 2) * (0.40 + 0.10 * tone + 0.50 * (row - 0.5) + 0.35 * n3) + (t == 3) * (0.18 + 0.55 * np.clip(n2 + 0.35 * n1, 0, 1) + 0.05 * tone)
    snow -= (t == 4) * (0.50 + 0.35 * n2)
    down = ss(620, 380, R_); snow = snow * (1 - down) + down * (0.97 - 0.28 * np.clip(n2 * 1.2 + 0.5 * n1 - 0.12, 0, 1))                                                       # our own open down, tussocks through it
    snow = np.clip(snow - 0.35 * np.exp(-(h_ / 1.6) ** 2) + 0.08 * np.exp(-((h_ - 4) / 2.0) ** 2), 0.05, 1.0)
    gc = np.where((t == 1)[..., None], [0.36, 0.28, 0.17], np.where((t == 2)[..., None], [0.13, 0.10, 0.075], [0.22, 0.20, 0.12])); C = np.array([0.80, 0.825, 0.86]) * snow[..., None] + gc * (1 - snow[..., None])
    C = np.where((t == 4)[..., None] & (R_ > 3000)[..., None], C * (1 - 0.86 * ss(2600, 4200, R_)[..., None]) + np.array([0.050, 0.052, 0.050]) * (0.9 + 1.6 * np.clip(n2 + n1, 0, 1))[..., None] * 0.86 * ss(2600, 4200, R_)[..., None], C)
    w = 2.1 + pix; lane = np.exp(-(ld / w) ** 4) * np.clip(2.1 / w, 0.3, 1); C = C * (1 - 0.30 * lane[..., None]) - 0.10 * (np.exp(-((ld - 0.95) / 0.28) ** 2) * f(0.5))[..., None]
    bank = np.exp(-((rd - 15.5) / 2.2) ** 2) * (0.5 + 0.9 * np.clip(n2 + 0.3, 0, 1)); C = C * (1 - 0.55 * bank[..., None])
    IMG[:, a:a + 2048, :3] = (srgb(C) * 255 + 0.5).astype(np.uint8); IMG[:, a:a + 2048, 3] = (np.clip(snow, 0, 1) * 255).astype(np.uint8)
Image.fromarray(IMG).save(os.path.join(hk.TEX, 'land_map.png'), compress_level=4); log('map')
# ------------------------------------------------------------------ what stands on it
trees, bush = [], []                                                                                     # x, y, h, kind (0 oak 1 tall 2 fir 3 round 4 clump bare 5 clump fir)
nogo = lambda x, y, m=0.0: (np.hypot(x - V[0], (y - V[1]) * 1.25) < 60)
for x0, y0, x1, y1 in SG:
    L = math.hypot(x1 - x0, y1 - y0); m = np.array([(x0 + x1) / 2, (y0 + y1) / 2]); r = np.hypot(*m)
    side = abs(math.atan2(m[0], -m[1])) > 1.25
    if r > (2600 if side else 4300) or r < 560: continue
    st = (2.0 if r < 1700 else 3.2 if r < 2700 else 6.0) * (2.2 if side else 1.0); n = int(L / st); t = (np.arange(n) + 0.5) / max(n, 1); x = x0 + (x1 - x0) * t; y = y0 + (y1 - y0) * t
    gap = np.zeros(n, bool)
    for _ in range(1 + int(L / 160)): g = R.rand() * L; gap |= np.abs(t * L - g) < R.uniform(2.5, 7)
    kind = R.rand(); hh = R.uniform(1.3, 2.4) * (1 + 0.5 * noise(t * L / 26 + r, t * 0 + 3, 67)); wild = ss(0.0, 0.35, noise(t * L / 60 + r, t * 0 + 9, 68)); ok = ~gap & (hh > 0.7)
    for i in np.nonzero(ok)[0]: bush.append((x[i] + R.normal() * 0.35, y[i] + R.normal() * 0.35, hh[i] * (1 + 0.9 * wild[i] * R.rand()) * (1.45 if st > 5 else 1.15 if st > 3 else 1)))
    for i in np.nonzero(R.rand(n) < st / (34 if kind < 0.45 else 120))[0]: trees.append((x[i], y[i], R.uniform(8, 17), R.choice([0, 0, 0, 1, 3])))
for ln in LANES:
    T = np.gradient(ln, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    for sd in (-4.2, 4.2):
        P = ln + np.stack([-T[:, 1], T[:, 0]], 1) * sd
        for i in range(0, len(P) - 1):
            if np.hypot(P[i, 0] - V[0], P[i, 1] - V[1]) < 260: continue
            for f_ in (0.2, 0.7):
                p = P[i] + (P[i + 1] - P[i]) * f_; r = np.hypot(*p)
                if r < 560 or q(KR, p[:1], p[1:])[0][0] < 24 or R.rand() < 0.06: continue
                bush.append((p[0] + R.normal() * 0.3, p[1] + R.normal() * 0.3, R.uniform(1.2, 2.2)))
        for i in np.nonzero(R.rand(len(P)) < 0.05)[0]: trees.append((*P[i], R.uniform(8, 15), R.choice([0, 1, 3])))
s = 0
while s < len(RIV):                                                                                       # willows and alders keep the river company
    p = RIV[s]; r = np.hypot(*p)
    if 500 < r < 6000:
        i2 = min(s + 1, len(RIV) - 1); d = RIV[i2] - RIV[max(s - 1, 0)]; d = d / (np.linalg.norm(d) + 1e-9); n = np.array([-d[1], d[0]])
        for sd in (-1, 1):
            if R.rand() < 0.62:
                w = R.uniform(17, 23); trees.append((*(p + n * sd * w), R.uniform(6, 13), R.choice([0, 3, 3])))
                if R.rand() < 0.5: bush.append((*(p + n * sd * (w - 2.5)), R.uniform(1.4, 3.0)))
    s += int(R.uniform(1, 7))
def fill(leafsel, step, far):
    for k in leafsel:
        A = LV[k, 2]; rad = math.sqrt(A) * 0.95; n = int(4 * rad * rad / step ** 2); x = LV[k, 0] + R.uniform(-rad, rad, n); y = LV[k, 1] + R.uniform(-rad, rad, n); l, h = fields(x, y); ok = (l == k) & (h > (2 if not far else 8)); con = R.rand() < 0.38
        d = noise(x / 45, y / 45, 69) > -0.42; ok &= d
        for i in np.nonzero(ok)[0]:
            if far: trees.append((x[i], y[i], R.uniform(12, 19), 5 if con else 4))
            else: trees.append((x[i], y[i], R.uniform(10, 20), 2 if (con and R.rand() < 0.93) or R.rand() < 0.04 else R.choice([0, 1, 1, 3])))
azl = np.abs(np.arctan2(LV[:, 0], -LV[:, 1])); W4 = ftype == 4
fill(np.nonzero(W4 & (rr < 2300) & (azl < 1.4))[0], 7.4, False); fill(np.nonzero(W4 & (rr < 2300) & (azl >= 1.4))[0], 13, False); fill(np.nonzero(W4 & (rr >= 2300) & (rr < 5200) & (azl < 1.3))[0], 34, True)
trees = np.array(trees); bush = np.array(bush); trees = trees[hk.ridge_bank(trees[:, 0], trees[:, 1]) < 0.2]; bush = bush[hk.ridge_bank(bush[:, 0], bush[:, 1]) < 0.2]; trees = trees[np.hypot(trees[:, 0], trees[:, 1]) > 480]; log('trees', len(trees), 'bushes', len(bush))
# ------------------------------------------------------------------ the village
H = []                                                                                                   # x y yaw length width eaves pitch kind(0 house 1 barn)
def along(ln, step, off, lo, hi, side):
    s_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(ln, axis=0), axis=1))]); t = lo
    while t < hi:
        L = R.uniform(8.5, 15.5); W_ = R.uniform(5.6, 7.2); p = np.array([np.interp(t + L / 2, s_, ln[:, k]) for k in (0, 1)]); q_ = np.array([np.interp(t + L / 2 + 2, s_, ln[:, k]) for k in (0, 1)]); d = (q_ - p) / 2; n = np.array([-d[1], d[0]])
        y_ = math.atan2(d[1], d[0]) + R.normal() * 0.05 + (math.pi / 2 if R.rand() < 0.22 else 0); H.append((*(p + n * side * (off + W_ / 2 + R.uniform(0, 5))), y_, L, W_, R.uniform(4.6, 5.8), R.uniform(0.78, 0.95), 0)); t += L + R.uniform(2, step)
st = LANES[0]; s_ = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(st, axis=0), axis=1))]); mid = s_[np.argmin(np.hypot(st[:, 0] - V[0], st[:, 1] - V[1]))]
along(st, 11, 4.5, mid - 235, mid - 26, 1); along(st, 11, 4.5, mid + 18, mid + 220, 1); along(st, 13, 4.5, mid - 200, mid - 30, -1); along(st, 15, 4.5, mid + 26, mid + 200, -1)
along(LANES[1], 14, 4.5, 30, 150, 1); along(LANES[1], 14, 4.5, 24, 140, -1); along(LANES[2], 12, 4.5, 30, 170, 1); along(LANES[2], 12, 4.5, 40, 150, -1)
for p in ((515, -1170), (548, -1192), (520, -1210), (-300, -1290), (-338, -1268)): H.append((*p, R.uniform(-0.4, 0.4), R.uniform(16, 26), R.uniform(8, 10), 4.6, 0.62, 1))
CH = np.array([188.0, -1262.0]); H = np.array([h for h in H if np.hypot(h[0] - CH[0], (h[1] - CH[1])) > 26 and q(KL, np.array([h[0]]), np.array([h[1]]))[0][0] > h[4] / 2 + 1.6 and q(KR, np.array([h[0]]), np.array([h[1]]))[0][0] > 40])
keep = []
for i, h in enumerate(H):
    if all(np.hypot(h[0] - H[j][0], h[1] - H[j][1]) > 0.62 * (h[3] + H[j][3]) * 0.72 for j in keep): keep.append(i)
H = H[keep]; log('houses', len(H))
for k in range(70):
    a_ = R.rand() * 2 * math.pi; r_ = R.uniform(30, 300); p = V + np.array([math.cos(a_) * r_, math.sin(a_) * r_ * 0.55])
    if np.min(np.hypot(H[:, 0] - p[0], H[:, 1] - p[1])) > 11 and q(KL, p[:1], p[1:])[0][0] > 7: trees = np.vstack([trees, [*p, R.uniform(6, 14), R.choice([0, 1, 3])]])
near_h = np.array([np.min(np.hypot(H[:, 0] - t[0], H[:, 1] - t[1])) if np.hypot(t[0] - V[0], t[1] - V[1]) < 420 else 99 for t in trees]); trees = trees[near_h > 8]
nb = np.array([np.min(np.hypot(H[:, 0] - t[0], H[:, 1] - t[1])) if np.hypot(t[0] - V[0], t[1] - V[1]) < 420 else 99 for t in bush]); bush = bush[nb > 9]
rt = q(KR, trees[:, 0], trees[:, 1])[0]; trees = trees[rt > 14.5]; bush = bush[q(KR, bush[:, 0], bush[:, 1])[0] > 14.5]; trees = trees[q(KL, trees[:, 0], trees[:, 1])[0] > 3.4]
tz = land(trees[:, 0], trees[:, 1])[0]; bz = land(bush[:, 0], bush[:, 1])[0]; hz = land(H[:, 0], H[:, 1])[0]
rs = land(RIV[:, 0], RIV[:, 1])[0]; k_ = np.ones(41) / 41; rz = np.convolve(np.pad(rs, 20, 'edge'), k_, 'valid')
np.savez(os.path.join(hk.DATA, 'far.npz'), rows=rows, ang=ang, Z=Z.astype(np.float32), mist=mist.astype(np.float32), trees=np.column_stack([trees, tz]), bush=np.column_stack([bush, bz]), houses=np.column_stack([H, hz]), church=[*CH, float(land(CH[:1], CH[1:])[0][0])],
         river=np.column_stack([RIV, rz]), lanes=np.vstack(LANES), bridge=[*LANES[1][np.argmin(q(KR, LANES[1][:, 0], LANES[1][:, 1])[0])]])
P_ = (np.arange(1024) + 0.5) / 1024 * 7200; gx, gy = np.meshgrid(P_ - 3600, P_ - 6200); rd = q(KR, gx, gy)[0]; mm = 0.10 + np.exp(-(rd / 200.0) ** 1.6) * (0.80 + 0.95 * fbm(gx / 260, gy / 260, 3, 71)) + 0.30 * ss(0.0, 0.4, fbm(gx / 700, gy / 420, 3, 73)) * ss(900, 300, q(KV, gx, gy)[0])
Image.fromarray((np.clip(mm / 1.4, 0, 1)[::-1] * 255).astype(np.uint8)).convert('RGB').save(os.path.join(hk.TEX, 'mist_map.png'))
log('done', 'kinds', np.bincount(trees[:, 3].astype(int)))
# a north-up proof
import colorsys
P = np.linspace(-2600, 2600, 1200); gx, gy = np.meshgrid(P, np.linspace(200, -5000, 1200)); r = np.hypot(gx, gy); a_ = np.arctan2(gx, -gy); u = ((a_ + math.pi) / (2 * math.pi) * TW).astype(int) % TW; v = np.clip(np.interp(r, vr, np.arange(TH)), 0, TH - 1).astype(int)
im = IMG[v, u, :3].copy(); im[r < 88] = (255, 120, 60)
for t in trees:
    i, j = int((200 - t[1]) / 5200 * 1200), int((t[0] + 2600) / 5200 * 1200)
    if 0 <= i < 1200 and 0 <= j < 1200: im[i, j] = (30, 60, 40)
for t in bush:
    i, j = int((200 - t[1]) / 5200 * 1200), int((t[0] + 2600) / 5200 * 1200)
    if 0 <= i < 1200 and 0 <= j < 1200: im[i, j] = (70, 50, 40)
rm = q(KR, gx, gy)[0] < 13; im[rm] = (110, 160, 200)
for h in H:
    i, j = int((200 - h[1]) / 5200 * 1200), int((h[0] + 2600) / 5200 * 1200); im[i - 1:i + 2, j - 1:j + 2] = (220, 60, 40)
Image.fromarray(im).save(os.path.join(hk.ROOT, 'data', 'plan.png'))
