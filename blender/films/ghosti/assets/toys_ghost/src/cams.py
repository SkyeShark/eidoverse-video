"""the cameras of scene one, as plain functions of the time (stage metres). used by the previews and by Blender"""
import numpy as np
fr = lambda t: int(round(1 + 24 * t))
def E(t, *kv):
    """keys (time, value), eased"""
    if t <= kv[0][0]: return np.array(kv[0][1], float)
    for (a, u), (b, v) in zip(kv, kv[1:]):
        if t <= b: q = (t - a) / (b - a); q = q * q * (3 - 2 * q); return np.array(u, float) * (1 - q) + np.array(v, float) * q
    return np.array(kv[-1][1], float)
_PC = {}
def path(t, kv):
    """keys (time, value) joined by one smooth path, no stop at any of them; it starts and ends at rest"""
    from scipy.interpolate import CubicHermiteSpline, PchipInterpolator
    if kv not in _PC:
        a = np.array([k[0] for k in kv], float); v = np.array([k[1] for k in kv], float); m = PchipInterpolator(a, v).derivative()(a); m[0] = m[-1] = 0; _PC[kv] = CubicHermiteSpline(a, v, m)
    return _PC[kv](np.clip(t, kv[0][0], kv[-1][0]))
def view(c, width, az, el, lens):
    """a camera that shows `width` metres across at the point c, from az degrees round (+ from the right), el degrees above"""
    D = width * lens / 36; a, e = np.radians(az), np.radians(el); return np.array(c) + D * np.array([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)])
class Shot:
    """framing: keys of (x, z, width, azimuth, elevation); focus: keys of a point, or 'ghost'"""
    def __init__(s, name, t0, t1, keys, lens, fstop, focus): s.name, s.f0, s.f1, s.k, s.l, s.n, s.foc = name, fr(t0), fr(t1) - 1, keys, lens, fstop, focus
    def at(s, t): v = path(t, s.k); return np.array([v[0], 0, v[1]])
    def pos(s, t): v = path(t, s.k); return view(s.at(t), v[2], v[3], v[4], s.l)
    def focus(s, t, ghost): v = [(a, (np.array(b) if not isinstance(b, str) else np.array(ghost(t)) + (s.pos(t) - np.array(ghost(t))) / np.linalg.norm(s.pos(t) - np.array(ghost(t))) * .019)) for a, b in s.foc]; return E(t, *v)
SHOTS = [                                                                                  # (a cut falls on a new pose, frame 1 + 3 k: then the first pose after it stands three frames like all others)
 Shot('cam_g1', 68.2, 70.25, ((68.2, (-.002, .031, .158, -13, 7)), (68.75, (-.006, .040, .182, -13, 7)), (69.10, (-.026, .056, .235, -12.5, 6.6)), (69.65, (-.078, .083, .352, -11, 6.0)), (70.25, (-.080, .083, .344, -10, 5.6))), 85, 5.6, ((68.2, (0, -.03, .03)), (69.3, (0, -.03, .08)), (69.75, (-.03, -.025, .06)))),
 Shot('cam_g2', 70.25, 71.875, ((70.25, (-.078, .058, .222, -9, 5)), (70.68, (-.082, .057, .216, -9, 5)), (71.02, (-.142, .055, .246, -8, 5)), (71.95, (-.156, .046, .204, -5, 4.4))), 85, 4.5, ((70.25, 'ghost'), (71.95, 'ghost'))),
 Shot('cam_g3', 71.875, 74.125, ((71.95, (-.062, .070, .425, -8, 9)), (72.55, (-.052, .078, .420, -7, 9)), (72.95, (-.020, .086, .385, -5, 8.5)), (73.50, (.050, .072, .360, -1, 8)), (74.17, (.072, .056, .310, 1, 7.5))), 85, 5.6, ((71.95, (0, -.03, .06)), (72.5, (0, -.03, .06)), (72.8, 'ghost'), (74.17, 'ghost'))),
 Shot('cam_g4', 74.125, 76.0, ((74.17, (.100, .070, .345, 8, 6.0)), (74.52, (.080, .106, .322, 8, 6.0)), (74.66, (.074, .104, .305, 8, 6.0)), (75.05, (.066, .100, .290, 9, 5.5)), (75.27, (.092, .110, .345, 11, 5.5)), (75.60, (.066, .062, .385, 13, 5.5)), (76.0, (.062, .060, .392, 13, 5.5))), 85, 5.6, ((74.17, 'ghost'), (76.0, 'ghost'))),
]
def shot_at(f): return next((s for s in SHOTS if s.f0 <= f <= s.f1), SHOTS[-1] if f > SHOTS[-1].f1 else SHOTS[0])
def scene1(root, col, camera, ghost):
    for s in SHOTS: camera(s.name, col, root, s.f0, s.f1, s.pos, s.at, lambda t, s=s: s.l, s.n, lambda t, s=s: s.focus(t, ghost))
