"""THE ROBIN'S ACTIONS, 24 fps, on robin_rig: land, perch, sing, look_left_up, hop, hop_right, leave.
    run_blender.sh motion.py [--file f.blend]          (adds or replaces the actions and saves the file)
Timing read off films of wild robins, frame by frame (refs/video): a head turn is 2-3 frames and then stillness; a hop or a
wing flick 3-5; a take-off 4, its wings already raised in the crouch; the head holds its place while the body moves.
Every clip begins and ends in the same pose (P0), so they chain; 'leave' ends in the air."""
import json, os, sys
import bpy
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
from robin_geo import *
import solver as V, parts as P
av = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
P0 = dict(hyaw=9.0, hpitch=-1.5, hroll=0.0)
S = lambda a, b, x: float(sstep(a, b, x))


def held(t, keys, col):
    """a value that jumps and holds: keys (frame it starts to move, frames it takes, value...)"""
    v = keys[0][2 + col]
    for k in keys[1:]: v = v + (k[2 + col] - v) * snap(t, k[0], k[1])
    return v


def snap(t, t0, d):
    """a saccade: off at once, a crisp arrival"""
    x = np.clip((t - t0) / d, 0, 1); return float(x * x * (3 - 2 * x) * .55 + (1 - (1 - x) ** 3) * .45) if x > 0 else 0.0


def pulse(t, t0, up, hold, dn):
    return S(t0, t0 + up, t) * (1 - S(t0 + up + hold, t0 + up + hold + dn, t))


def spring(t, t0, amp, hz, damp):
    x = (t - t0) / 24.0; return amp * np.exp(-damp * x) * np.sin(TAU * hz * x) if x > 0 else 0.0


def n1(x, seed): return float(vnoise(np.array([x, seed * 7.31, .5]), seed))


def breathe(t, rate=15.0, lvl=.38, amp=.34): return lvl + amp * np.sin(TAU * (t - 1) / rate - .78)              # in phase at every clip's ends


def gaze(t, keys):
    return dict(hyaw=held(t, keys, 0), hpitch=held(t, keys, 1), hroll=held(t, keys, 2))


def body_after(t, keys, lag=3.5, ease=9.0):
    """the body turns a little after the head, slowly"""
    k2 = [keys[0]] + [(k[0] + lag, ease, *k[2:]) for k in keys[1:]]; y, p = held(t, k2, 0), held(t, k2, 1); return dict(yaw=.13 * (y - P0['hyaw']), pitch=-.10 * (p - P0['hpitch']), roll=.05 * (y - P0['hyaw']))


def still(t): return dict(breathe=breathe(t))


# ------------------------------------------------------------------------------------------------ perch: 240 frames
PERCH = [(0, 1, 9.0, -1.5, 0), (20, 2.8, -40, 3, 0), (49, 2, -31, -9, 7), (64, 2.4, 6, -2, 0), (111, 3, 47, 4, 0), (143, 2.2, 53, 13, -9), (167, 3, -11, -15, 0), (184, 2, -17, -5, 11), (207, 3, 30, 6, 0), (228, 2.6, 9.0, -1.5, 0)]


def perch(t):
    g = gaze(t, PERCH); b = body_after(t, PERCH); st = {**g, **b}
    # a rouse: every feather up, a shake, and all of it settles again
    r = S(66, 73, t) * (1 - S(88, 104, t)); sh = S(71, 75, t) * (1 - S(86, 93, t)); w = TAU * 6.6 * (t - 71) / 24.0
    st['roll'] += 8.5 * sh * np.sin(w); st['yaw'] += 5 * sh * np.sin(w + 1.1); st['hroll'] += 15 * sh * np.sin(w - .8); st['hyaw'] += 9 * sh * np.sin(w - .3); st['pitch'] += 5 * r - 5 * S(93, 97, t) * (1 - S(99, 108, t)); st['hpitch'] += -7 * r + 8 * S(93, 97, t) * (1 - S(99, 108, t))
    st['tyaw'] = 13 * sh * np.sin(w - 1.5) + 0 * r; st['fan'] = .26 * r; st['tilt'] = -4 * r; st['ruffle'] = r * (.75 + .25 * np.sin(w * 1.0)); st['fluff'] = -.42 * S(88, 100, t) * (1 - S(118, 190, t)) - .12 * r
    st['fold'] = (.055 * r + .03 * sh * np.sin(w), .055 * r - .03 * sh * np.sin(w)); st['droop'] = (4 * r + 3 * sh * np.sin(w), 4 * r - 3 * sh * np.sin(w)); st['flick'] = (4 * r, 4 * r)
    # the robin's bob: a dip, wingtips and tail flicked, and up
    for t0, a in ((33, .45), (152, 1.0), (192, .35)):
        d = pulse(t, t0, 2.4, .4, 3.6); st['pitch'] += 11 * a * d; z = st.get('pos', (0, 0, 0)); st['pos'] = (z[0], z[1] - 1.6 * a * d, z[2] - 4.2 * a * d); f = pulse(t, t0 + .8, 1.8, 0, 3.4); st['flick'] = tuple(x + 8.5 * a * f for x in st['flick']); st['fold'] = tuple(x + .05 * a * f for x in st['fold'])
        st['tilt'] += -8 * a * pulse(t, t0, 1.8, 0, 1.8) + 19 * a * pulse(t, t0 + 2.0, 2.0, .3, 5.0); st['fan'] += .22 * a * f; st['hpitch'] += -2 * a * d
    sx = 1.5 * (S(114, 122, t) - S(170, 180, t)) - 1.2 * S(24, 34, t) * (1 - S(66, 72, t)); z = st['pos']; st['pos'] = (z[0] + sx, z[1], z[2]); st['blink'] = pulse(t, 56.5, 2.0, .8, 2.6) + pulse(t, 160.5, 1.8, .4, 2.4); st['breathe'] = breathe(t); st['follow'] = .06 + .6 * sh; return st


# ------------------------------------------------------------------------------------------------ sing: 256 frames, on the recording
TIM = json.load(open(os.path.join(ROOT, 'sing_timing.json'))); FN = np.arange(len(TIM['fine']['bill'])) / 480.0 * 24 + 1
SING = [(0, 1, 9.0, -1.5, 0), (2.0, 2.4, -32, 18, 0), (55.5, 2.6, 24, 2, 9), (69.0, 2.6, -18, 21, 0), (134.5, 2.6, 13, 1, -8), (146.0, 2.8, 58, 18, 0), (199.0, 2.4, 6, 2, 9), (206.0, 2.4, -38, 17, 0), (252.4, 2.4, 9.0, -1.5, 0)]
PHR = [(p['start_frame'], p['end_frame']) for p in TIM['phrases']]


def sing(t):
    bl, th, en = (float(np.interp(t, FN, TIM['fine'][k])) for k in ('bill', 'throat', 'energy')); g = gaze(t, SING); st = {**g, **body_after(t, SING, .4, 3.1)}
    on = max(S(a - 4, a - .5, t) * (1 - S(b, b + 4.5, t)) for a, b in PHR); up = max(S(a - 4, a + .5, t) * (1 - S(b, b + 4.8, t)) for a, b in PHR)
    st['jaw'] = bl; st['tongue'] = .6 * bl; st['throat'] = .45 * on + 1.25 * th; st['hpitch'] += 3.4 * bl - 1.6 * th; st['hoff'] = (0, -2.0 * up, 2.8 * up + .35 * bl)
    # the breath: filled before a phrase, spent through it, snatched back between notes
    ph = 0.0
    for a, b in PHR: ph = max(ph, S(a - 4, a - 1, t) if t < a - 1 else (1 - .75 * np.clip((t - a + 1) / (b - a), 0, 1)) * (1 - S(b, b + 4, t)) if t < b + 4 else 0)
    st['breathe'] = lerp(breathe(t), .15 + 1.15 * ph - .28 * bl, on)
    tr = en * on; a = 11.0; jit = lambda sd, k=1.0: k * tr * n1(t * .93, sd); st['pitch'] = st.get('pitch', 0) - 7.5 * up + 1.9 * bl * on + jit(21, 1.3); st['roll'] += jit(22, 1.5); st['yaw'] += jit(23, 1.0); st['pos'] = (jit(24, .7), -1.2 * up + jit(25, .6), 2.6 * up - .8 * bl * on + jit(26, .55))
    st['tilt'] = -6 * up + 5.5 * bl * on + jit(27, 3.6); st['fan'] = .11 * up + jit(28, .05); st['droop'] = (4.6 * up + jit(29, 3.0), 4.6 * up + jit(30, 3.0)); st['flick'] = (2.4 * up + jit(31, 1.8), 2.4 * up + jit(32, 1.8)); st['ruffle'] = .05 * tr + .08 * th * on; st['follow'] = .06; st['blink'] = pulse(t, 60.5, 1.6, .5, 2.2) + pulse(t, 203.0, 1.6, .3, 1.8); return st


# ------------------------------------------------------------------------------------------------ look_left_up: 72 frames
LOOK = [(0, 1, 9.0, -1.5, 0), (8, 2.8, 50, 24, 0), (19, 2.2, 34, 17, -27), (43, 2, 40, 21, -20), (59, 2.8, 9.0, -1.5, 0)]


def look(t): g = gaze(t, LOOK); st = {**g, **body_after(t, LOOK, 2.5, 7.0)}; st['roll'] += -2.2 * S(20, 27, t) * (1 - S(59, 66, t)); st['breathe'] = breathe(t, 71 / 5); st['blink'] = pulse(t, 36.0, 1.8, .6, 2.4); st['hoff'] = (0, 0, 1.2 * S(8, 11, t) * (1 - S(59, 62, t))); st['tilt'] = -3 * pulse(t, 9, 2, 0, 4) + 5 * pulse(t, 60, 1.6, 0, 4); return st


# ------------------------------------------------------------------------------------------------ hop: 12 cm along the rail in two hops, 28 frames
def hop_(t, sg):
    H = ((4.0, 8.2), (13.0, 17.2)); x = 0.0; lift = 0.0; crouch = 0.0; air = 0.0; land_ = 0.0
    for a, b in H: u = np.clip((t - a) / (b - a), 0, 1); x += 60 * u; lift += 13.0 * 4 * u * (1 - u); air += (a < t < b) * np.sin(np.pi * u); crouch += pulse(t, a - 3, 2.6, 0, 1.0); land_ += pulse(t, b - .2, 1.5, .2, 4.2)
    g = gaze(t, [(0, 1, 9.0, -1.5, 0), (1, 2.4, 40 * sg, -9, 0), (20.5, 2.6, 9.0, -1.5, 0)]); T = [V.tf(None, (sg * x + dx * air * sg, 0, lift * .92 * k)) for dx, k in ((2.0 * sg, 1.0), (-2.0 * sg, 1.0))]
    st = dict(**g, root=(0, 0, 0), pos=(sg * (x + 5 * crouch - 2 * land_), 0, lift - 5.5 * crouch - 5.0 * land_), roll=sg * (5 * crouch + 3 * air - 4 * land_), pitch=5 * crouch - 3 * air + 6 * land_, yaw=5 * sg * air + 3 * sg * crouch, footL=T[0], footR=T[1], toesL=.75 * air, toesR=.75 * air, follow=.86, tilt=-7 * crouch + 9 * air + 8 * land_, fan=.26 * air + .14 * land_,
              fold=(.13 * air + .03 * land_,) * 2, flick=(9 * air + 5 * land_,) * 2, breathe=breathe(t, 27 / 2), fluff=.22 * S(0, 4, t) * (1 - S(18, 27, t))); return st


hop = lambda t: hop_(t, 1.0)
hop_right = lambda t: hop_(t, -1.0)


# ------------------------------------------------------------------------------------------------ flight
def beat(th, k=1.0, high=0.0):
    """a wing-beat at phase th: down and forward with the wing spread, up with the wrist flexed; the hand trails the arm"""
    d = np.cos(th); up = max(0.0, -np.sin(th - .35)) * k; v = np.sin(th)
    return dict(elev=(high + 10 + 47 * k * d,) * 2, tip=(24 * k * np.cos(th - 1.15) + 4,) * 2, sweep=(-6 - 25 * k * np.cos(th + .25),) * 2, twist=((-15 * max(v, 0) + 26 * max(-v, 0)) * k,) * 2, fold=(1.0 - .30 * up,) * 2, spread=(1.0 - .35 * up,) * 2)


def reach(TB, k, fwd, down, turn):
    """feet carried by the body: k 0 = drawn up under the tail, 1 = thrown forward for the rail"""
    return [TB @ V.about(V.rot((1, 0, 0), lerp(62, turn, k)), P.on_rail(sg * P.FOOT_X, np.array(0.0), 1.75)[0]) for sg in (1.0, -1.0)], (fwd, down)


CON = 15.0                                              # land: the feet take the rail


def land(t):
    u = np.clip((t - 1) / (CON - 1), 0, 1); s_ = (1 - u) ** 1.75; x = 640 * s_; z = 205 * (1 - u) ** 1.35 - 26 * np.sin(np.pi * u ** 1.4) * (u < 1); y = 46 * np.sin(np.pi * .5 * (1 - u)) ** 2
    yaw = -80 * (1 - S(5.5, CON + 2.2, t)); fl = S(4, 11, t) * (1 - S(CON - 1, CON + 1.5, t)); st = dict(yaw=yaw)
    # pitch: level on the glide, flared to brake, tipped forward by the landing, back, still
    st['pitch'] = 17 * (1 - S(3, 10, t)) - 21 * fl + 17 * pulse(t, CON - .3, 2.6, 0, 4.2) + spring(t, CON + 6.2, -5, 2.6, 7); st['roll'] = -20 * pulse(t, 1.0, 5, 0, 7) + 5 * pulse(t, CON, 2, 0, 5)
    gl = pulse(t, CON, 1.8, .2, 5.0); st['pos'] = (x + 2.5 * gl, y - 5.5 * gl, z + 3.0 * (1 - S(CON - 1, CON + 1, t)) - 7.5 * gl + spring(t, CON + 5.5, 1.6, 2.4, 8))
    ph = TAU * (16.6 * (t - 2.2) / 24.0 + .012 * (t - 2.2) ** 2 / 24.0); k = S(1.6, 3.0, t) * (1 - S(CON + .8, CON + 2.6, t)); B_ = beat(ph, 1.0, 6 * fl); G_ = dict(elev=(15, 15), tip=(5, 5), sweep=(-10, -10), twist=(4, 4), fold=(.94, .94), spread=(.9, .9))
    for q in B_: st[q] = tuple(lerp(a, b, k) for a, b in zip(G_[q], B_[q]))
    c = S(CON + .6, CON + 2.0, t); hi = 52 * c; f = S(CON + 2.0, CON + 6.6, t); st['elev'] = tuple(lerp(a, hi + 6, c) * (1 - .5 * f) for a in st['elev']); st['fold'] = tuple(a * (1 - f ** .8) for a in st['fold']); st['sweep'] = tuple(a * (1 - c) - 8 * c for a in st['sweep']); st['twist'] = tuple(a * (1 - c) for a in st['twist']); st['tip'] = tuple(a * (1 - c) + 6 * c for a in st['tip'])
    e = pulse(t, CON + 7.2, 1.5, 0, 3.4); st['flick'] = (5.5 * e, 5.5 * e); st['fold'] = tuple(a + .045 * e for a in st['fold'])
    st['tilt'] = -20 * fl + 23 * pulse(t, CON + .6, 2.2, .3, 4.2) + spring(t, CON + 7.0, -8, 2.8, 6); st['fan'] = 1.02 * S(2, 9, t) * (1 - S(CON + 1, CON + 6, t)) + .10 * (1 - S(CON, CON + 5, t))
    TB = V.tf(None, st['pos']) @ V.about(V.rot((0, 0, 1), yaw) @ V.rot((1, 0, 0), st['pitch']) @ V.rot((0, 1, 0), st['roll']), V.PV); r = S(4.5, 11.5, t); w = S(CON - 3.6, CON - .1, t)
    for sd, sg in (('L', 1.0), ('R', -1.0)):
        F0 = P.on_rail(sg * P.FOOT_X, np.array(0.0), 1.75)[0]; tuck = V.tf(None, (0, 15, 14)) @ V.about(V.rot((1, 0, 0), -52), F0); out = V.tf(None, (0, -15, 7)) @ V.about(V.rot((1, 0, 0), 30), F0); A = TB @ tuck; O = TB @ out
        C = blend(A, O, r); st['foot' + sd] = blend(C, np.eye(4), w); st['toes' + sd] = lerp(-.8, 1.0, r) * (1 - S(CON - .4, CON + 1.4, t))
    g = gaze(t, [(0, 1, -74, -4, 0), (7, 3, -38, -20, 0), (12, 2.6, -4, -13, 0), (CON + 4.5, 2.4, 24, 5, 0), (CON + 14, 2.4, 9.0, -1.5, 0)]); st.update(g); st['follow'] = lerp(1.0, .30, S(CON, CON + 2, t)); st['fluff'] = 1.0 - S(CON + 3.5, CON + 19, t) - .32 * pulse(t, CON + 11, 7, 0, 4.0) ; st['ruffle'] = .22 * pulse(t, CON + 9, 5, 1, 7); st['breathe'] = lerp(.2, breathe(t - 37), S(CON + 6, CON + 16, t)); return st


def blend(A, B, w):
    if w <= 0: return A
    if w >= 1: return B
    q0, q1 = V.quat(A[:3, :3]), V.quat(B[:3, :3]); q1 = q1 if q0 @ q1 >= 0 else -q1; q = nrm(lerp(q0, q1, w)); W, X, Y, Z = q
    R = np.array([[1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - Z * W), 2 * (X * Z + Y * W)], [2 * (X * Y + Z * W), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - X * W)], [2 * (X * Z - Y * W), 2 * (Y * Z + X * W), 1 - 2 * (X * X + Y * Y)]]); f = np.array([0, 0, 2.0]); p = lerp((A @ [*f, 1])[:3], (B @ [*f, 1])[:3], w); return V.tf(R, p - R @ f)


OFF = 11.0                                              # leave: the feet let go


def leave(t):
    a = max(t - OFF, 0) / 24.0; c = pulse(t, 5.0, 3.6, .3, 2.4); push = S(8.8, OFF + .2, t); v = 1.30 * a + 4.1 * a * a; st = dict(yaw=-13 * S(4, 8, t) - 62 * S(9, 15, t), pitch=11 * c - 15 * pulse(t, 9.4, 2.2, 0, 5) + 14 * S(14, 22, t), roll=-14 * pulse(t, 10, 5, 0, 9))
    st['pos'] = (-1000 * v - 11 * push - 3 * c, -9 * c * .5 - 150 * a * .5, 1000 * (.92 * a - .30 * a * a) + 15 * push - 10.5 * c); ph = TAU * 16.4 * (t - (OFF - 1.35)) / 24.0; k = S(OFF - 1.6, OFF - .8, t); B_ = beat(ph, 1.08, 4); op = S(6.6, 9.3, t)
    U = dict(elev=(62, 62), tip=(14, 14), sweep=(-22, -22), twist=(6, 6), fold=(1, 1), spread=(1, 1))
    for q in B_: st[q] = tuple(lerp(x, y, k) for x, y in zip(U[q], B_[q]))
    st['fold'] = tuple(x * op for x in st['fold']); st['fluff'] = S(3, 7.5, t); st['tilt'] = -9 * c + 15 * pulse(t, 8, 2, 0, 4) - 4 * S(12, 16, t); st['fan'] = .80 * pulse(t, 8, 3, 2, 9) + .10 * S(8, 12, t)
    TB = V.tf(None, st['pos']) @ V.about(V.rot((0, 0, 1), st['yaw']) @ V.rot((1, 0, 0), st['pitch']) @ V.rot((0, 1, 0), st['roll']), V.PV); r = S(OFF + .6, OFF + 6, t)
    for sd, sg in (('L', 1.0), ('R', -1.0)):
        if t <= OFF: st['foot' + sd] = np.eye(4); st['toes' + sd] = 0
        else:
            F0 = P.on_rail(sg * P.FOOT_X, np.array(0.0), 1.75)[0]; trail = V.tf(None, (0, 13, -11)) @ V.about(V.rot((1, 0, 0), -38), F0); tuck = V.tf(None, (0, 15, 14)) @ V.about(V.rot((1, 0, 0), -52), F0)
            st['foot' + sd] = blend(np.eye(4), blend(TB @ trail, TB @ tuck, r), S(OFF, OFF + 1.6, t)) if t < OFF + 1.6 else blend(TB @ trail, TB @ tuck, r); st['toes' + sd] = -.7 * S(OFF, OFF + 3, t)
    st.update(gaze(t, [(0, 1, 9.0, -1.5, 0), (2, 2.6, -58, 7, 0), (9.5, 3, -76, 10, 0)])); st['follow'] = lerp(.55, 1.0, S(8.5, OFF, t)); st['breathe'] = breathe(t) * (1 - S(4, 8, t)); return st


ACTIONS = {   # name: (function, last frame, the frames that need keys between frames)
    'land': (land, 38, (1, 24)), 'perch': (perch, 240, (66, 94)), 'sing': (sing, 256, (3, 252)), 'look_left_up': (look, 72, None), 'hop': (hop, 28, (3, 18)), 'hop_right': (hop_right, 28, (3, 18)), 'leave': (leave, 32, (6, 32))}
SUB = {'land': 12, 'leave': 12, 'perch': 3, 'sing': 3, 'hop': 3, 'hop_right': 3}


def bake(rig, so, name):
    fn, last, dense = ACTIONS[name]; ts = np.arange(1, last + 1, dtype=float)
    if dense: ts = np.unique(np.round(np.concatenate([ts, np.arange(dense[0] * SUB[name], dense[1] * SUB[name] + 1) / SUB[name]]), 5))
    B = np.array([so(**fn(t))[1] for t in ts]); sc_ = np.linalg.norm(B[:, :, :3, 0], axis=-1); q = V.quat(B[:, :, :3, :3] / sc_[..., None, None]); loc = B[:, :, :3, 3] * .001; sc3 = np.repeat(sc_[..., None], 3, -1)
    for i in range(1, len(ts)): q[i] *= np.where((q[i] * q[i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    old = bpy.data.actions.get(name)
    if old: bpy.data.actions.remove(old)
    ac = bpy.data.actions.new(name); ac.use_fake_user = True; sl = ac.slots.new(id_type='OBJECT', name='robin_rig'); cb = ac.layers.new('Layer').strips.new(type='KEYFRAME').channelbag(sl, ensure=True); nk = 0
    lin = bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value
    for i, b in enumerate(so.n):
        gr = cb.groups.new(b)
        for path, Y in (('location', loc[:, i]), ('rotation_quaternion', q[:, i]), ('scale', sc3[:, i])):       # every channel, so that no clip leaks into the next
            for k in range(Y.shape[1]):
                y = Y[:, k]; flat = np.ptp(y) < (2e-7 if path == 'location' else 2e-6); x, y = (ts[:1], y[:1]) if flat else (ts, y); fc = cb.fcurves.new(f'pose.bones["{b}"].{path}', index=k); fc.group = gr; fc.keyframe_points.add(len(x))
                fc.keyframe_points.foreach_set('co', np.stack([x, y], -1).astype(np.float32).ravel()); fc.keyframe_points.foreach_set('interpolation', np.full(len(x), lin, np.int32)); nk += len(x)
    ac.use_frame_range = True; ac.frame_start, ac.frame_end = 1, last; print(f'[robin] action {name}: {last} frames, {nk} keys', flush=True); return ac


def solver_of(rig):
    bs = rig.data.bones; n = [b.name for b in bs]; M0 = np.array([np.array(b.matrix_local) for b in bs]); M0[:, :3, 3] *= 1000; return V.Solver(n, [n.index(b.parent.name) if b.parent else -1 for b in bs], M0)


if __name__ == '__main__':
    f = av[av.index('--file') + 1] if '--file' in av else os.path.join(ROOT, 'robin.blend'); bpy.ops.wm.open_mainfile(filepath=f); rig = bpy.data.objects['robin_rig']; so = solver_of(rig)
    M, B = so(); e = np.abs(M - so.M0).max((1, 2)); bad = [(so.n[i], round(float(e[i]), 3)) for i in np.argsort(-e)[:6] if e[i] > .02]; print('[robin] check rest pose error', round(float(e.max()), 4), bad, flush=True)
    for name in (av[av.index('--only') + 1].split(',') if '--only' in av else ACTIONS): bake(rig, so, name)
    ends = {n: np.array([so(**ACTIONS[n][0](t))[0] for t in (1, ACTIONS[n][1])]) for n in ACTIONS}; r = ends['perch'][0]
    for n, e in ends.items(): print(f'[robin] check {n}: first pose off P0 by {np.abs(e[0] - r).max():.3f} mm, last by {np.abs(e[1] - r).max():.3f} mm', flush=True)
    rig.animation_data_create(); rig.animation_data.action = bpy.data.actions['perch']; rig.animation_data.action_slot = bpy.data.actions['perch'].slots[0]; sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, 240; sc.frame_set(1); bpy.ops.wm.save_mainfile(compress=True); print('[robin] saved', flush=True)
