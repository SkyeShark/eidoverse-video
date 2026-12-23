"""System Python: the hill's looks as numbers: the same scene properties hill.dress() writes, and the light of its sky in any direction (HILL Sky, from the same table)."""
import os, sys, types, math, re, numpy as np, cv2
from view import HILL, DATA
def _hill():
    """hill.py's tables without Blender (read, not edited)"""
    src = open(os.path.join(HILL, 'hill.py'), encoding='utf-8').read(); m = types.ModuleType('hill_numbers'); m.__file__ = os.path.join(HILL, 'hill.py')
    class V(np.ndarray):
        def __new__(c, v=(0, 0, 0)): return np.asarray(v, float).view(c)
        x = property(lambda s: float(s[0])); y = property(lambda s: float(s[1])); z = property(lambda s: float(s[2]))
        def normalized(s): return V(np.asarray(s) / np.linalg.norm(s))
    mu = types.ModuleType('mathutils'); mu.Vector = V; bp = types.ModuleType('bpy'); old = {k: sys.modules.get(k) for k in ('bpy', 'mathutils')}; sys.modules['bpy'] = bp; sys.modules['mathutils'] = mu
    try: exec(compile(src, m.__file__, 'exec'), m.__dict__)
    finally: [sys.modules.__setitem__(k, v) if v else sys.modules.pop(k, None) for k, v in old.items()]
    return m
HM = _hill(); LUT = np.load(os.path.join(HILL, 'data', 'sky_lut.npy')).astype(np.float32)                     # [height (0 = horizon), 24 tiles x azimuth, rgb]
def props(look, **ch): k = dict(HM.LOOKS[look]) if isinstance(look, str) else dict(look); k.update(ch); p = HM.props(k); p['_k'] = k; return p
def mixed(a, b, t):
    """the look between two, as hill.blend passes from one to the other"""
    A, B = dict(HM.LOOKS[a]), dict(HM.LOOKS[b]); k = {}
    for n, x in A.items(): y = B[n]; k[n] = (x if t < .5 else y) if isinstance(x, str) else tuple(HM._mix(p, q, t, n) for p, q in zip(x, y)) if isinstance(x, tuple) else HM._mix(x, y, t, n)
    p = HM.props(k); p['_k'] = k; return p
def _tex(u, v):
    x = np.clip(u * LUT.shape[1] - .5, 0, LUT.shape[1] - 1.001); y = np.clip(v * LUT.shape[0] - .5, 0, LUT.shape[0] - 1.001); i, j = x.astype(int), y.astype(int); a, b = (x - i)[..., None], (y - j)[..., None]; return (LUT[j, i] * (1 - a) + LUT[j, i + 1] * a) * (1 - b) + (LUT[j + 1, i] * (1 - a) + LUT[j + 1, i + 1] * a) * b
def lut(phi, el, row):
    u = np.clip(np.sqrt(np.clip(phi / math.pi, 0, 1)), .5 / 96, 1 - .5 / 96); v = np.clip(np.sqrt(np.clip(el / (math.pi / 2), 0, 1)), .5 / 128, 1 - .5 / 128); r = min(max(row, 0), 22.999); k = math.floor(r); f = r - k; return _tex((k + u) / 24, v) * (1 - f) + _tex((k + 1 + u) / 24, v) * f
LUM = np.array([.2126, .7152, .0722], np.float32)
def sky(p, d):
    """HILL Sky: the clear sky's light from the directions d"""
    d = np.asarray(d, np.float32); d = d / np.linalg.norm(d, axis=-1, keepdims=True); el = np.arcsin(np.maximum(d[..., 2], 0)); h = np.stack([d[..., 0], d[..., 1]], -1); h = h / (np.linalg.norm(h, axis=-1, keepdims=True) + 1e-9); tot = 0
    for b in ('sk', 'mn'):
        c = np.arccos(np.clip(h @ np.array(p[b + '_az'][:2], np.float32), -1, 1)); w = lut(c, el, p[b + '_row']) * p[b + '_gain']
        if b == 'mn': w = w * np.array([.66, .88, 1.18], np.float32)
        else: l = (w @ LUM)[..., None]; w = (l + (w - l) * p['sk_sat']) * np.array(p['sk_tint'], np.float32)
        tot = tot + w
    return tot / (1 + (tot @ LUM)[..., None] / p['sk_max']) + np.array(p['sk_floor'], np.float32)
if __name__ == '__main__':
    a = lambda az, el: HM.toward(az, el); np.set_printoptions(precision=4, suppress=True)
    for n in HM.LOOKS:
        p = props(n); D = np.array([a(.35, 3), a(0, 3), a(-.5, 3), a(math.pi, 3), a(0, 90)]); s = sky(p, D); q = np.random.RandomState(1).normal(size=(20000, 3)); q[:, 2] = np.abs(q[:, 2]); m = sky(p, q); print(n, 'sky: sunward', s[0], 'ahead', s[1], 'left', s[2], 'behind', s[3], 'zenith', s[4], 'mean', m.mean(0), '| key', np.array(p['key_col']) * math.pi, 'bounce', np.array(p['gr']))
def clear_sky(p, d, disc=True):
    """the hill's own world as the camera sees it, without its cirrus: sky, the village's glow, the sun and what is round it"""
    c = sky(p, d); el = np.arcsin(np.clip(d[..., 2], 0, 1)); az = np.arctan2(d[..., 0], -d[..., 1]); c = c + np.array(p['air'], np.float32) * (.35 + .65 * np.exp(el * -5.5))[..., None]; da = az - math.atan2(205.0, 1240.0); c = c + np.array(p['glow'], np.float32) * (np.exp(el * -9) * np.exp(da * da * -3.2))[..., None]
    if disc and p['disc'] > 0:
        a = np.degrees(np.arccos(np.clip(d @ np.array(p['sk_dir'], np.float32), -1, 1))); rr = np.clip(a / .2666, 0, 1); t = np.clip((a - .2730) / (.2600 - .2730), 0, 1); D = t * t * (3 - 2 * t) * (.35 + .65 * np.sqrt(np.clip(1 - rr * rr, 0, 1))) * p['disc']; au = (np.exp(a * -1.15) * .030 + np.exp(a * -.28) * .0060) * p['disc']; c = c + D[..., None] * np.array([1, .62, .26], np.float32) + au[..., None] * np.array([1, .52, .18], np.float32)
    return c
