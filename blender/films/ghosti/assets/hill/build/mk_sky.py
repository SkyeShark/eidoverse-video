"""System Python: the sky's tables.  textures/sky_lut.tif  (24 sun heights side by side; each tile: azimuth from the sun x height
above the horizon), textures/sun_tint.tif (the colour of direct light at the ground and at 9 km against the sun's height),
textures/cirrus.png (the high cloud's thickness as a panorama), textures/moon_disc.png, data/stars.npz"""
import os; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import numpy as np, math, cv2, csv, time
import hk
from hk import noise, fbm, ss
from PIL import Image
T0 = time.time()
def log(*a): print('%.0fs' % (time.time() - T0), *a, flush=True)
# ---- the air: Rayleigh, ozone, a little winter haze; 400-700 nm in 16 bands (sun and ozone tables: Bruneton's reference values)
WL = np.arange(400, 701, 20.0)
SUN_T = [1.72765, 1.6887, 1.91198, 2.02042, 1.93377, 1.91686, 1.8685, 1.85149, 1.8341, 1.8147, 1.7533, 1.68194, 1.6048, 1.55622, 1.474, 1.41018]
O3 = np.array([1.527e-27, 5.52e-27, 1.582e-26, 3.669e-26, 7.752e-26, 1.48e-25, 2.139e-25, 3.091e-25, 4.266e-25, 4.398e-25, 5.019e-25, 3.74e-25, 2.662e-25, 1.852e-25, 1.209e-25, 7.455e-26])
E0 = np.array(SUN_T); BR = 1.24062e-6 * (WL / 1000) ** -4 * 1e3; BO = 330 * 2.687e20 / 15e3 * O3 * 1e3; BM = 0.021 * (WL / 550) ** -0.8; WM = 0.94
Rg, Rt = 6360.0, 6460.0; HR, HM = 8.0, 1.3; G = 0.80
def g_(x, m, a, b): return np.exp(-0.5 * ((x - m) * np.where(x < m, a, b)) ** 2)
XB = 1.056 * g_(WL, 599.8, 0.0264, 0.0323) + 0.362 * g_(WL, 442.0, 0.0624, 0.0374) - 0.065 * g_(WL, 501.1, 0.0490, 0.0382)
YB = 0.821 * g_(WL, 568.8, 0.0213, 0.0247) + 0.286 * g_(WL, 530.9, 0.0613, 0.0322); ZB = 1.217 * g_(WL, 437.0, 0.0845, 0.0278) + 0.681 * g_(WL, 459.0, 0.0385, 0.0725)
M = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]]) @ np.stack([XB, YB, ZB]); WP = M @ E0
def rgb(S, wb=0.55): c = S @ M.T; return c / (WP / WP[1]) ** wb                                                # (part white balance: a camera set a little under daylight)
def dens(h): h = np.maximum(h, 0); return np.exp(-h / HR), np.exp(-h / HM), np.maximum(0, 1 - np.abs(h - 25) / 15)
def to_top(r, mu): return -r * mu + np.sqrt(np.maximum(0, r * r * (mu * mu - 1) + Rt * Rt))
def hits(r, mu): return (mu < 0) & (r * r * (mu * mu - 1) + Rg * Rg >= 0)
def columns(r, mu, n=48):
    L = to_top(r, mu); u = ((np.arange(n) + 0.5) / n); t = u ** 1.6; dt = 1.6 * u ** 0.6 / n; c = [0, 0, 0]
    for i in range(n):
        d = L * t[i]; rr = np.sqrt(r * r + d * d + 2 * r * mu * d); D = dens(rr - Rg)
        for k in range(3): c[k] = c[k] + D[k] * L * dt[i]
    return c
def trans(c): return np.exp(-(c[0][..., None] * BR + c[1][..., None] * BM + c[2][..., None] * BO))
def tsun(r, mu): return trans(columns(r, mu)) * ss(-0.0045, 0.0045, mu + np.sqrt(np.maximum(0, 1 - (Rg / r) ** 2)))[..., None]
def phR(c): return 3 / (16 * math.pi) * (1 + c * c)
def phM(c, g=G): return 3 / (8 * math.pi) * ((1 - g * g) * (1 + c * c)) / ((2 + g * g) * np.power(1 + g * g - 2 * g * c, 1.5))
# ---- light scattered more than once (Hillaire 2020): a table over height and the sun's height
NH, NS = 24, 48; hh = (np.linspace(0, 1, NH) ** 2) * 99.5 + 0.02; ms_mu = np.sin(np.radians(np.concatenate([np.linspace(-20, 10, 32), np.linspace(13, 90, 16)])))
def psi():
    P = np.zeros((NH, NS, 16)); di = []
    for i in range(8):
        for j in range(8): z = 1 - 2 * (i + 0.5) / 8; a = 2 * math.pi * (j + 0.5) / 8; s = math.sqrt(1 - z * z); di.append((s * math.cos(a), s * math.sin(a), z))
    H_, S_ = np.meshgrid(hh, ms_mu, indexing='ij'); r0 = Rg + H_; sx = np.sqrt(1 - S_ ** 2); L2 = np.zeros((NH, NS, 16)); F = np.zeros((NH, NS, 16))
    for d in di:
        mu = np.full(H_.shape, d[2]); gh = hits(r0, mu); L = np.where(gh, -r0 * mu - np.sqrt(np.maximum(0, r0 * r0 * (mu * mu - 1) + Rg * Rg)), to_top(r0, mu)); T = np.ones((NH, NS, 16)); n = 24
        for i in range(n):
            a, b = (i / n) ** 2, ((i + 1) / n) ** 2; t = L * (a + b) / 2; dt = L * (b - a); r = np.sqrt(r0 ** 2 + t * t + 2 * r0 * mu * t); ms = (r0 * S_ + t * (d[0] * sx + d[2] * S_)) / r; D = dens(r - Rg)
            sc = D[0][..., None] * BR + D[1][..., None] * BM * WM; ex = D[0][..., None] * BR + D[1][..., None] * BM + D[2][..., None] * BO; st = np.exp(-ex * dt[..., None]); gi = T * (1 - st) / np.maximum(ex, 1e-12)
            L2 += gi * sc * tsun(r, ms) / (4 * math.pi) / 64; F += gi * sc / 64; T = T * st
        rg = np.full(H_.shape, Rg); msg = (r0 * S_ + L * (d[0] * sx + d[2] * S_)) / Rg; L2 += np.where(gh, 1, 0)[..., None] * T * 0.72 / math.pi * np.maximum(msg, 0)[..., None] * tsun(rg + 0.01, np.clip(msg, -1, 1)) / 64           # (snow on the ground)
    return L2 / (1 - np.minimum(F, 0.98))
PSI = psi(); log('multiple scattering')
def psi_at(h, mu):
    u = np.clip(np.sqrt(np.clip((h - 0.02) / 99.5, 0, 1)) * (NH - 1), 0, NH - 1.001); v = np.clip(np.interp(mu, ms_mu, np.arange(NS)), 0, NS - 1.001); i, j = u.astype(int), v.astype(int); a, b = (u - i)[..., None], (v - j)[..., None]
    return (PSI[i, j] * (1 - a) + PSI[i + 1, j] * a) * (1 - b) + (PSI[i, j + 1] * (1 - a) + PSI[i + 1, j + 1] * a) * b
SE = np.array([-18, -15, -12, -10, -8.5, -7, -6, -5, -4, -3, -2, -1.2, -0.6, 0, 0.6, 1.2, 2.5, 5, 10, 20, 35, 50, 70, 90.0])
W, H = 96, 128; ph = math.pi * ((np.arange(W) + 0.5) / W) ** 2; el = np.radians(90.0) * ((np.arange(H) + 0.5) / H) ** 2; E_, P_ = np.meshgrid(el, ph, indexing='ij'); out = np.zeros((H, W * len(SE), 3), np.float32); EN = []
for k, se in enumerate(np.radians(SE)):
    r0 = Rg + 0.08; mu = np.sin(E_); sm = math.sin(se); cg = np.sin(E_) * sm + np.cos(E_) * math.cos(se) * np.cos(P_); Lm = to_top(r0, mu); T = np.ones((H, W, 16)); S = np.zeros((H, W, 16)); n = 72
    for i in range(n):
        a, b = (i / n) ** 1.8, ((i + 1) / n) ** 1.8; t = Lm * (a + b) / 2; dt = Lm * (b - a); r = np.sqrt(r0 * r0 + t * t + 2 * r0 * mu * t); ms = np.clip((r0 * sm + t * cg) / r, -1, 1); D = dens(r - Rg)
        sR, sM = D[0][..., None] * BR, D[1][..., None] * BM * WM; ex = D[0][..., None] * BR + D[1][..., None] * BM + D[2][..., None] * BO; st = np.exp(-ex * dt[..., None]); gi = T * (1 - st) / np.maximum(ex, 1e-12)
        S += gi * (tsun(r, ms) * (sR * phR(cg)[..., None] + sM * phM(cg)[..., None]) + (sR + sM) * psi_at(r - Rg, ms)); T = T * st
    C = np.maximum(rgb(S * E0), 0); dA = np.gradient(np.degrees(el))[:, None] * np.gradient(np.degrees(ph))[None] * np.cos(E_) * np.sin(E_); Y = C @ np.array([0.2126, 0.7152, 0.0722]); m = (Y * dA).sum() / dA.sum(); EN.append(m); out[:, k * W:(k + 1) * W] = C / m
log('sky', ['%.2g' % e for e in EN]); np.save(os.path.join(hk.DATA, 'sky_lut.npy'), out); cv2.imwrite(os.path.join(hk.TEX, 'sky_lut.tif'), out[::-1, :, ::-1])                 # v = 0 at the horizon (bottom row)
te = np.linspace(-5, 15, 256); tint = np.zeros((2, 256, 3), np.float32)
for j, h in enumerate((0.08, 9.0)):
    c = rgb(tsun(np.full(256, Rg + h), np.sin(np.radians(te))) * E0); full = rgb(E0[None])[0] @ np.array([0.2126, 0.7152, 0.0722]); tint[j] = np.maximum(c, 0) / full
np.save(os.path.join(hk.DATA, 'sun_tint.npy'), tint); cv2.imwrite(os.path.join(hk.TEX, 'sun_tint.tif'), tint[::-1, :, ::-1])                                                       # bottom row: ground; top row: 9 km
for e in (-1.5, 0.5, 1, 3, 10): i = int((e + 5) / 20 * 255); print('  direct light at', e, 'ground', tint[0, i].round(4), '9 km', tint[1, i].round(3))
for e in (-7, -2, 0.6): k = int(np.argmin(np.abs(SE - e))); t = out[:, k * W:(k + 1) * W]; print('  sky at sun', SE[k], 'horizon sunward', t[4, 2].round(3), 'el 10', t[int((10 / 90) ** .5 * H), 2].round(3), 'away', t[4, -2].round(3), 'zenith', t[-2, 40].round(3))
# ---- the high cloud, as thickness seen from the hill (u: azimuth from -Y; v: height above the horizon, 0..40 deg, square law)
CW, CH = 8192, 1024; az = (np.arange(CW) + 0.5) / CW * 2 * math.pi - math.pi; ev = np.radians(40) * ((np.arange(CH) + 0.5) / CH) ** 1.6; A, E = np.meshgrid(az, ev); d = np.sqrt((6360 + 8.5) ** 2 - (6360 * np.cos(E)) ** 2) - 6360 * np.sin(E); x, y = d * np.sin(A), -d * np.cos(A)
ca, sa = math.cos(0.42), math.sin(0.42); u, v = x * ca + y * sa, -x * sa + y * ca; q1 = fbm(u / 95, v / 60, 3, 70); q2 = fbm(u / 95 + 5, v / 60 + 9, 3, 74); uu, vv = u + 26 * q1, v + 17 * q2
band = ss(-0.10, 0.34, fbm(uu / 150, vv / 52, 3, 78) + 0.04); fil = 0.5 + 0.5 * fbm(uu / 42, vv / 3.6, 5, 82, 0.62); fil2 = 0.5 + 0.5 * fbm(uu / 11 + vv / 30, vv / 1.7, 4, 88, 0.6); tuft = ss(0.0, 0.5, fbm(uu / 13, vv / 9, 4, 93))
c = band * np.clip(fil * 1.25 + 0.55 * fil2 + 0.35 * tuft - 0.62, 0, 1.4) ** 1.7; c = c * (0.35 + 0.65 * ss(0.0, 0.05, E)); c = np.clip(c / np.percentile(c, 99.7), 0, 1)
Image.fromarray((c[::-1] ** 0.6 * 255).astype(np.uint8)).save(os.path.join(hk.TEX, 'cirrus.png')); log('cirrus')
# ---- the moon, 93 per cent lit, as a disc
m = np.asarray(Image.open(os.path.join(hk.ROOT, '..', '..', '..', '..', '..', 'eidoverse', 'assets', 'sky', 'moon_color_1k.jpg')).convert('RGB')).astype(float) / 255; mh, mw = m.shape[:2]; N = 512
gx, gy = np.meshgrid((np.arange(N) + 0.5) / N * 2.04 - 1.02, 1.02 - (np.arange(N) + 0.5) / N * 2.04); rr = np.hypot(gx, gy); zz = np.sqrt(np.maximum(0, 1 - rr * rr)); lon = np.arctan2(gx, zz); lat = np.arcsin(np.clip(gy, -1, 1))
tex = cv2.remap(m.astype(np.float32), ((lon / (2 * math.pi) + 0.5) * mw - 0.5).astype(np.float32), ((0.5 - lat / math.pi) * mh - 0.5).astype(np.float32), cv2.INTER_CUBIC)
pa = math.acos(2 * 0.93 - 1); sd = np.array([math.sin(pa), 0.0, math.cos(pa)]); mu0 = np.clip(gx * sd[0] + zz * sd[2], 0, 1); lit = np.clip(mu0 / (mu0 + zz + 1e-3) * 2.0, 0, 1.2) ** 0.8; al = ss(1.0, 0.985, rr)
t = (np.clip(tex, 0, 1) ** 2.2); t = t / np.percentile(t[rr < 0.9], 90); im = np.clip(np.concatenate([(t * lit[..., None]), al[..., None]], -1), 0, 1); im[..., :3] = im[..., :3] ** (1 / 2.2); Image.fromarray((im * 255).astype(np.uint8)).save(os.path.join(hk.TEX, 'moon_disc.png'))
# ---- the stars themselves
rows = list(csv.DictReader(open(os.path.join(hk.DATA, 'hip8.csv')))); ra = np.radians([float(r['ra']) for r in rows]); de = np.radians([float(r['dec']) for r in rows]); mag = np.array([float(r['hp_mag']) for r in rows]); bv = np.array([float(r['b_v'] or 0.6) for r in rows]); print('ra max', np.degrees(ra.max()))
if np.degrees(ra.max()) > 400: ra, de = np.radians(ra), np.radians(de)
Tk = 4600 * (1 / (0.92 * np.clip(bv, -0.35, 1.9) + 1.7) + 1 / (0.92 * np.clip(bv, -0.35, 1.9) + 0.62)); lam = WL * 1e-9; B = 1 / (lam[None] ** 5 * (np.exp(0.014388 / (lam[None] * Tk[:, None])) - 1)); c = np.maximum(rgb(B, 0.75), 0.02); c = c / (c @ np.array([0.2126, 0.7152, 0.0722]))[:, None]
o = np.argsort(mag); np.savez(os.path.join(hk.DATA, 'stars.npz'), eq=np.stack([np.cos(de) * np.cos(ra), np.cos(de) * np.sin(ra), np.sin(de)], 1)[o].astype(np.float32), mag=mag[o].astype(np.float32), col=c[o].astype(np.float32)); log('stars', len(mag), 'brightest', mag.min(), 'colours', c[o][:3].round(2).tolist())
