"""System Python: marches every shot's air and writes tex/<shot>_fog.exr + .json and tex/<shot>_sky.exr + .json.   bake.py [fog|sky|all] [shot ...] [--q 1.0] [--nt 6]
q scales the resolution (1.0 = the film's)."""
import sys, os, json, time, math
A = sys.argv[1:]
def opt(k, d): return type(d)(A[A.index(k) + 1]) if k in A else d
os.environ['NT'] = str(opt('--nt', 4)); sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
import numpy as np, air, fog as FG, clouds as CL, exr
from view import CAMS
from sky import win as cwin
Q = opt('--q', 1.0); what = A[0] if A and A[0] in ('fog', 'sky', 'all') else 'all'; TEX = air.TEX; os.makedirs(TEX, exist_ok=True); fr = lambda t: int(round(1 + 24 * t))
# shot: film seconds, where the fog is marched from, window (from -Y toward +X; the lowest row), columns, rows, seconds between moments
FOG = dict(ridge=((146, 153), (-38, 6, 5.2), (73, 120.5, -8.5), 1160, 144, 3.5), setdown=((153, 160), (-2.85, -2.22, 1.02), (92, 169, -8.5), 1080, 120, 3.5), alone=((160, 168), (0, 3.36, 1.345), (-29.5, 29.5, -9.0), 1080, 190, 2.0), stories=((175, 184), (0, 3.9, .92), (-40, 40, -9.6), 1120, 170, 2.25), wheel=((184, 192), (0, 3.9, .92), (-40, 40, -9.6), 1120, 170, 1.6),
           steps=((214, 220), (1.55, 1.7, 1.62), (-87, -1, -12.0), 1200, 200, 3.0), sun=((244, 256), (0, 3.5, 1.37), (-29.5, 29.5, -9.0), 1080, 190, 2.0),
           main192=((192, 194), (0, 3.36, 1.345), (-29.5, 29.5, -9.0), 1080, 190, 2.0), main220=((220, 222), (0, 3.36, 1.345), (-29.5, 29.5, -9.0), 1080, 190, 2.0))                    # the last two: test pictures of the main camera only
SKY = dict(door=(136, 141), gate=(141, 146), ridge=(146, 153), setdown=(153, 160), alone=(160, 168), snowface=(168, 175), stories=(175, 184), wheel=(184, 192), blue=(192, 198), sing=(198, 206), pulls=(206, 214), steps=(214, 220), tea=(228, 236), hold=(236, 244), sun=(244, 256), title=(256, 265), main192=(192, 198), main220=(220, 226))
LIT = lambda t: 30 if t < 184 else max(2, int(round(30 - 28 * (t - 184) / 8)))
def lay(K, na, ne, pad=2):
    """tiles, lowest row first, their edges carried on by two pixels -> one picture, top row first"""
    n = len(K); W, H = na + 2 * pad, ne + 2 * pad; cols = max(1, min(16384 // W, int(math.ceil(math.sqrt(n * H / W * 2.0))))); rows = int(math.ceil(n / cols)); im = np.zeros((rows * H, cols * W, 4), np.float32)
    for i, k in enumerate(K): r, c = divmod(i, cols); im[r * H:(r + 1) * H, c * W:(c + 1) * W] = np.pad(k, ((pad, pad), (pad, pad), (0, 0)), 'edge')
    return im[::-1], cols, rows
def fogs(s):
    (t0, t1), cen, w, na, ne, dt = FOG[s]; na, ne = int(na * Q), int(ne * Q); ns = 48; d0, d1 = 260.0, 15000.0; n = int(round((t1 - t0) / dt)) + 1; LD = FG.land(); K = []; T0 = time.time()
    for i in range(n):
        t = t0 + dt * i; P, seed = air.fog_state(t); L = air.fog_lights(t if t < 192 or s != 'wheel' else 191.9); f = FG.Fog(air.air_time(t), LD, P, seed=seed); a = w[:2]
        if s in ('ridge', 'setdown'): X, Y = np.meshgrid(FG.X0 + FG.CELL * np.arange(FG.NX), FG.Y0 + FG.CELL * np.arange(FG.NY)); g = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); f.L = (f.L - 17.0 * g(600, 1500, X) * g(-950, -300, Y) - 3.0 * g(900, 1800, X)).astype(np.float32)      # toward these two cameras the land lies open, as in the pictures that follow: no sea of fog behind the crest, only thin banks along the river and in the low places
        if L['kind'] == 'moon': st = air.cloud_state(min(t, 183.9)); sh = CL.shade(st['layers'], t, air.moon_dir(33.0)); F = FG.march(f, FG.Light(f, air.moon_dir(L['el']), octs=3, win=a), cen, w, (na, ne, ns, d0, d1), g0=L['g'], kd=.545 / math.sin(math.radians(L['el'])), lit=LIT(t), hz=5600.0, shade=(sh, CL.SMAP[:3]), land=.70 * (1 - air.ss(184, 187, t)))
        else: F = FG.march(f, FG.Light(f, air.toward(air.SUN_AZ, L['el']), octs=2, shade=.6, win=a), cen, w, (na, ne, ns, d0, d1), g0=L['g'], kd=.6, second=FG.Light(f, air.toward(air.SUN_AZ, L['sun']), octs=3, win=a), gg=.74)
        K += list(F); print('%s fog, moment %d of %d: %.0f s' % (s, i + 1, n, time.time() - T0), flush=True)
    im, cols, rows = lay(K, na, ne); exr.write(os.path.join(TEX, s + '_fog.exr'), im); json.dump(dict(cen=cen, win=w, na=na, ne=ne, ns=ns, d0=d0, d1=d1, pad=2, cols=cols, rows=rows, frames=[fr(t0 + dt * i) for i in range(n)], dt=dt), open(os.path.join(TEX, s + '_fog.json'), 'w')); print(s, 'fog', im.shape, '%.0f MB' % (os.path.getsize(os.path.join(TEX, s + '_fog.exr')) / 1e6), flush=True)
def skies(s):
    t0, t1 = SKY[s]; w = cwin(s, dict(tea=8.0, hold=4.0).get(s, 2.0)); w2 = cwin(dict(steps='steps0', setdown='setdown1')[s], 2.0) if s in ('steps', 'setdown') else w; w = (min(w[0], w2[0]), max(w[1], w2[1]), 0.0, max(w[3], w2[3])); lens = CAMS[s][2]; r = math.degrees(36 / lens / 1920) * (1.0 if s in ('alone', 'sun', 'ridge', 'main192', 'main220') else 1.3 if s in ('gate', 'setdown', 'door', 'steps', 'stories', 'wheel') else 1.9) / Q; na, ne = int((w[1] - w[0]) / r), int((w[3] - w[2]) / r); K = []; T0 = time.time()
    for t in (t0, t1 - .05): st = air.cloud_state(t); k, el = st['key']; ahead = k == 'moon' and s in ('alone', 'door', 'stories', 'wheel'); el = 16.0 if ahead else el; K.append(CL.march(w, (na, ne), st['layers'], t, air.moon_dir(el) if k == 'moon' else air.toward(air.SUN_AZ, el), air.toward(air.SUN_AZ, 3.5), gA=st['g'], low=t >= 192, det=4 if Q > .6 else 2, fine=.85)); K[-1][..., 2] *= 1.35 if ahead else 1.0                       # (the clouds the moon shines on from behind us: a lower moon models them)
    im, cols, rows = lay(K, na, ne); exr.write(os.path.join(TEX, s + '_sky.exr'), im); json.dump(dict(win=w, na=na, ne=ne, pad=2, cols=cols, rows=rows, frames=[fr(t0), fr(t1)], dt=float(t1 - t0), km=st['km'], wind=st['wind']), open(os.path.join(TEX, s + '_sky.json'), 'w')); print(s, 'sky', (na, ne), im.shape, '%.0f MB' % (os.path.getsize(os.path.join(TEX, s + '_sky.exr')) / 1e6), 'cover %.2f' % (K[0][..., 0] < .5).mean(), '%.0f s' % (time.time() - T0), flush=True)
if __name__ == '__main__':
    pick = [a for a in A if a in SKY]
    for s in FOG:
        if what in ('fog', 'all') and (not pick or s in pick): fogs(s)
    for s in SKY:
        if what in ('sky', 'all') and (not pick or s in pick): skies(s)
    also = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'also.txt')                              # skies to bake along with a job that is already in the line
    if os.path.exists(also): L_ = open(also).read().split(); os.remove(also); [skies(s) for s in L_]
    print('BAKED', flush=True)
