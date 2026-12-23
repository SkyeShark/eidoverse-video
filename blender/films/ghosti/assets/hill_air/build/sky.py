"""System Python: a cloud picture through a film camera, over the hill's clear sky, land in front of it.  Look-development only."""
import sys, time; sys.path.insert(0, 'build')
from comp import *
import clouds as CL, air
from scipy.ndimage import map_coordinates
def through(cam, W, F, win):
    """the marched window seen by a camera -> (T, A, K1, K2) per pixel"""
    c = camera(cam, W, W * 9 // 16); d = rays(c); az = np.degrees(np.arctan2(d[..., 0], -d[..., 1])); az = win[0] + (az - win[0]) % 360; el = np.degrees(np.arcsin(d[..., 2])); ne, na, _ = F.shape; u = (az - win[0]) / (win[1] - win[0]) * na - .5; v = (el - win[2]) / (win[3] - win[2]) * ne - .5
    return c, d, np.stack([map_coordinates(F[..., i], [np.clip(v, 0, ne - 1), np.clip(u, 0, na - 1)], order=1) for i in range(4)], -1)
def light(p, d, S, C):
    """what AIR Clouds does"""
    h = np.stack([d[..., 0], d[..., 1], np.maximum(d[..., 2], .02)], -1); s = h.shape; amb = air.sky(p, h.reshape(-1, 3)).reshape(s) * C['airc_wv'] + np.array(C['airc_mean']) * (1 - C['airc_wv']); c = S[..., 1:2] * amb * C['airc_ga'] + S[..., 2:3] * np.array(C['airc_k1']) + S[..., 3:4] * np.array(C['airc_k2']); return (c / (1 + (c @ air.LUM)[..., None] / C['airc_knee'])).astype(np.float32)
def picture(cam, W, F, win, p, C, stars=None):
    c, d, S = through(cam, W, F, win); b = looks.clear_sky(p, d); 
    if stars is not None: b = b + stars
    return c, d, b * S[..., :1] + light(p, d, S, C)
def win(cam, m=1.5, lo=0.0):
    c = camera(cam, 480, 270); d = rays(c); f = c['f']; mid = math.degrees(math.atan2(f[0], -f[1])); a = np.degrees(np.arctan2(d[..., 0], -d[..., 1])); a = mid + (a - mid + 180) % 360 - 180; e = np.degrees(np.arcsin(d[..., 2])); u = e > -.5; return (float(a[u].min() - m), float(a[u].max() + m), lo, float(max(e.max() + m, 3)))
def key(st): k, el = st['key']; return air.moon_dir(el) if k == 'moon' else air.toward(.35, el)
def shot(cam, t, look, W=960, res=None, fine=1.0, stars=False, opt={}, layers=None, w=None):
    p = looks.props(look) if isinstance(look, str) else look; st = air.cloud_state(t); w = w or win(cam); c = camera(cam, W, W * 9 // 16); r = res or math.degrees(1 / c['fx']) * 1.35; nn = (int((w[1] - w[0]) / r), int((w[3] - w[2]) / r)); t0 = time.time(); F = CL.march(w, nn, layers or st['layers'], t, key(st), air.toward(.35, 3.5), gA=st['g'], fine=fine, low=t >= 192); C = air.colours(p, p['_k']['key'] == 'moon', st['km']); [C.__setitem__(k, tuple(np.array(C[k]) * v)) for k, v in opt.items()]
    st_ = None
    if stars: rs = np.random.RandomState(3); st_ = np.zeros((W * 9 // 16, W, 1), np.float32); n = W // 6; st_[rs.randint(0, W * 9 // 16, n), rs.randint(0, W, n), 0] = 10 ** rs.uniform(-1.6, .1, n)
    c, d, im = picture(cam, W, F, w, p, C, st_); u = agx(im); el = np.degrees(np.arcsin(d[..., 2])); u[el < 0] = (.10, .11, .13); print(cam, t, nn, '%.1fs' % (time.time() - t0), 'cover', (F[..., 0] < .5).mean().round(2), flush=True); return u
