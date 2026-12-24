"""plume.py <rose|jade> <t0> <t1> <out dir> [key=value ...]: steam over a cup of hot tea, really computed: air of true viscosity, warm above the tea, rising, drawn in over the cup's lip, stirred by the faint air of an evening; millions of droplets
ride on it and dry up where the plume thins. Each has its own temper: rose quick and playful, jade slow and long. One picture a frame (24 a second, picture n = second (n - 1) / 24), seen from the side: 192 mm wide, 432 mm high (the air it moves in is wider) from 6 mm under the tea.
Brightness = square root of the droplets on the line of sight. The same command gives the same pictures. When several share a card: GPU_LOCK=<a common file>, it is then held only in short turns. No smoke library, only cupy."""
import math, os, sys, time, concurrent.futures as CF
import cupy as cp, numpy as np
from cupyx.scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image
who, t0, t1, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]; kv = dict(a.split('=') for a in sys.argv[5:]); os.makedirs(out, exist_ok=True)
P = dict(rose=dict(B=.66, up=.040, stir=.050, wind=.016, tau=1.75, life=4.2, rate=1.9e6, seed=5, rim=.0445, r=.0300, cell=.0085, lively=1.35, norm=4.2e-5), jade=dict(B=.29, up=.036, stir=.024, wind=.010, tau=2.0, life=4.8, rate=1.2e6, seed=9, rim=.0385, r=.0270, cell=.0095, lively=.65, norm=4.6e-5))[who]; P.update({k: float(v) for k, v in kv.items() if k in P}); P['seed'] = int(P['seed'])
NX, NY, NZ, dx = 160, 160, 320, .0015; Z0 = 4; dt = 1 / 48.; rng = np.random.default_rng(P['seed']); cp.random.seed(P['seed']); f4 = cp.float32
x, y, z = [cp.asarray(a.astype('f4')) for a in np.meshgrid((np.arange(NX) - NX / 2 + .5) * dx, (np.arange(NY) - NY / 2 + .5) * dx, (np.arange(NZ) - Z0) * dx, indexing='ij')]; r = cp.hypot(x, y); I = cp.stack(cp.meshgrid(cp.arange(NX, dtype=f4), cp.arange(NY, dtype=f4), cp.arange(NZ, dtype=f4), indexing='ij'))
kx, ky, kz = cp.meshgrid(cp.fft.fftfreq(NX, dx) * 2 * np.pi, cp.fft.fftfreq(NY, dx) * 2 * np.pi, cp.fft.rfftfreq(NZ, dx) * 2 * np.pi, indexing='ij'); k2 = kx ** 2 + ky ** 2 + kz ** 2; k2[0, 0, 0] = 1; visc = cp.exp(-1.2e-5 * dt * k2).astype(f4); kx, ky, kz, k2 = (a.astype(f4) for a in (kx, ky, kz, k2))
solid = ((r < P['rim'] + .002) & (z < 0)) | ((cp.abs(r - P['rim'] - .001) < .0016) & (z < .0095)); sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(cp.clip((v - a) / (b - a), 0, 1)); edge = cp.maximum(sm(.095, .118, cp.maximum(cp.abs(x), cp.abs(y))), cp.maximum(sm(.40, .46, z), sm(-.001, -.006, z))); damp = cp.exp(-edge * dt * 14).astype(f4); hot = (sm(P['r'] + .002, P['r'] - .003, r) * sm(.0045, .001, z) * (z >= 0)).astype(f4)
U = cp.zeros((3, NX, NY, NZ), f4); T = cp.zeros((NX, NY, NZ), f4); lat = cp.asarray(rng.standard_normal((32, 32, 32)).astype('f4'))
def sample(f, q, mode='grid-wrap'): return map_coordinates(f, q, order=1, mode=mode)
def adv(f, U, s): return sample(f, I - s * dt / dx * U)
def advect(f, U): a = adv(f, U, 1.); b = adv(a, U, -1.); c = a + .5 * (f - b); return cp.where(cp.abs(c - a) > .35 * (cp.abs(a) + .02), a, c)
def free(U):      # what flows in must flow out
    h = [cp.fft.rfftn(u) * visc for u in U]; d = (kx * h[0] + ky * h[1] + kz * h[2]) / k2; return cp.stack([cp.fft.irfftn(a - k * d, s=(NX, NY, NZ)).astype(f4) for a, k in zip(h, (kx, ky, kz))])
modes = []      # the faint stirring of the air: slow eddies 5 to 12 cm wide
for _ in range(14): k = rng.normal(size=3); k /= np.linalg.norm(k); e = np.cross(k, rng.normal(size=3)); e /= np.linalg.norm(e); modes.append((k * 2 * np.pi / rng.uniform(.05, .13), e, rng.uniform(0, 6.28), rng.normal() * 1.6 * P['lively'], rng.uniform(.6, 1.3)))
def stir(t): F = cp.zeros_like(U); [F.__iadd__(cp.asarray(e.astype('f4'))[:, None, None, None] * (a * cp.sin(k[0] * x + k[1] * y + k[2] * z + p + w * t))[None]) for k, e, p, w, a in modes]; return F * (P['stir'] / 2.6 * sm(-.01, .05, z))
wob = [(rng.uniform(.25, 1.7) * P['lively'], rng.uniform(0, 6.28), rng.uniform(0, 6.28), 1 / (1 + i * .4)) for i in range(6)]; wind = lambda t: (P['wind'] * sum(a * math.sin(w * t + p) for w, p, _, a in wob) / 1.6, P['wind'] * sum(a * math.sin(w * 1.13 * t + q) for w, _, q, a in wob) / 1.6)
n_new = int(P['rate'] * dt); n_all = n_new * int(P['life'] / dt); D = cp.full((3, n_all), -1., f4); age = cp.full(n_all, 99., f4); wt = cp.zeros(n_all, f4); ptr = 0
def noise2(a, b, c, l): q = cp.stack([a / l, b / l, c]); i = cp.floor(q); f = q - i; return sample(lat, i + f * f * (3 - 2 * f))
def emit(t):      # droplets leave the tea in cells and streaks that wander, as the white skin on hot tea tears open and closes
    global ptr
    n = int(n_new * 2.6); a = cp.random.random(n, dtype=f4) * math.tau; q = P['r'] * cp.sqrt(cp.random.random(n, dtype=f4)); X, Y = q * cp.cos(a), q * cp.sin(a); c = noise2(X + .3, Y + .1, cp.full(n, t * .9 * P['lively'], f4), P['cell']) + .5 * noise2(X, Y + .5, cp.full(n, 9 + t * 1.6 * P['lively'], f4), P['cell'] * .45); p = cp.clip(.02 + .95 * c, .012, 1.) * cp.clip(1.25 - q / P['r'], 0, 1); ok = cp.where(cp.random.random(n, dtype=f4) < p)[0][:n_new]; m = len(ok); s = slice(ptr, ptr + m); D[0, s], D[1, s] = X[ok] / dx + NX / 2 - .5, Y[ok] / dx + NY / 2 - .5; D[2, s] = Z0 + .4 + 1.6 * cp.random.random(m, dtype=f4); D[:, s] += sample(U[2], D[:, s]) * cp.asarray([[0.], [0.], [1.]], f4) * (dt / dx * cp.random.random(m, dtype=f4)); age[s] = cp.random.random(m, dtype=f4) * dt; wt[s] = 1.; wt[ptr + m:ptr + n_new] = 0; ptr = (ptr + n_new) % n_all
def carry():
    global D
    v = lambda q: cp.stack([sample(U[i], q) for i in range(3)]) * (dt / dx); a = v(D); D += v(D + .5 * a); age.__iadd__(dt)
S = 4 / 1.5      # texels a cell: 2.67 a mm
W_, H_ = 512, 1152
def picture():
    h = sample(T, D); w = wt * (.12 + .88 * sm(.03, .42, age)) * cp.exp(-age / P['tau']) * sm(.012, .060, h) * (age < P['life'] - .05); u, v = (D[0] - NX / 2 + .5) * dx * 2666.7 + W_ / 2, H_ - 1 - D[2] * dx * 2666.7; ok = cp.where((w > 1e-4) & (u > 1) & (u < W_ - 2) & (v > 1) & (v < H_ - 2))[0]; u, v, w = u[ok], v[ok], w[ok]; i, j = cp.floor(u).astype(cp.int32), cp.floor(v).astype(cp.int32); a, b = u - i, v - j; o = cp.zeros(W_ * H_)
    for di, dj, q in ((0, 0, (1 - a) * (1 - b)), (1, 0, a * (1 - b)), (0, 1, (1 - a) * b), (1, 1, a * b)): o += cp.bincount((j + dj) * W_ + i + di, weights=w * q, minlength=W_ * H_)
    return gaussian_filter(o.reshape(H_, W_), .85) / (P["rate"] * P["norm"])
try: import fcntl; lock = open(os.environ['GPU_LOCK'], 'a')
except Exception: lock = None      # alone on the card
def card(on): lock and fcntl.flock(lock, fcntl.LOCK_EX if on else fcntl.LOCK_UN)
pool = CF.ThreadPoolExecutor(8); warm = 5.; n0 = int(round((t0 - warm) / dt)); n1 = int(round(t1 / dt)); turn = time.time(); card(True); T0 = time.time(); jobs = []; F = None; peak = []
def write(a, n): v = np.sqrt(np.clip(a, 0, 1)); d = np.random.default_rng(n).random(v.shape, 'f4') - .5; Image.fromarray(np.clip(v * 255 + d, 0, 255).astype(np.uint8)).save(f'{out}/{who}_{n:04d}.jpg', quality=93)
for n in range(n0, n1 + 1):
    t = n * dt
    if n % 4 == 0 or F is None: F = stir(t)
    U, T = cp.stack([advect(u, U) for u in U]), cp.clip(advect(T, U), 0, 1.05); T = cp.maximum(T * cp.where(edge > 0, cp.exp(-edge * dt * 6), 1.) * math.exp(-dt * .22), hot * (.72 + .28 * noise2(x[:, :, 0] + .2, y[:, :, 0], cp.full((NX, NY), t * 1.1, f4), .02)[:, :, None])); U[2] += dt * P['B'] * T; U += dt * F; U *= damp; U[:, solid] = 0; U = free(U); w_ = wind(t); U[0] += w_[0] - U[0].mean(); U[1] += w_[1] - U[1].mean(); U[2] += P['up'] - U[2].mean(); emit(t); carry()
    if n % 2 == 0 and t >= t0 - 1e-6: a = cp.asnumpy(picture().astype(f4)); peak.append(float(np.percentile(a, 99.8))); jobs.append(pool.submit(write, a, n // 2 + 1))
    if time.time() - turn > 45: cp.cuda.Device().synchronize(); card(False); time.sleep(.6); card(True); turn = time.time(); print(who, round(t, 1), 's of the film,', round(time.time() - T0), 's of work', flush=True)
[j.result() for j in jobs]; print('STEAM', who, len(jobs), 'pictures; 99.8 % brightness', round(float(np.mean(peak)), 2), 'max', round(float(np.max(peak)), 2), 'speed up', round(float(U[2].max()), 2), 'm/s;', round(time.time() - T0), 's', flush=True)
