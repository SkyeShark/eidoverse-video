"""walking on the real snow: a path, the ground under it, steps that land on the music (three to a bar: one every 16 frames), prints left behind"""
import json, math, os
import numpy as np
from mathutils import Matrix, Vector
from acting import EASE, D2R
H = os.path.dirname(os.path.abspath(__file__)); Z_ = np.load(os.path.join(H, 'ground.npz')); GZ = Z_['z']; X0, Y0, ST = float(Z_['x0']), float(Z_['y0']), float(Z_['st'])
FLOOR_Z = -1.925 + .294                                                                                       # the shed's own floor
def ground(x, y):
    c, n = math.cos(.4487233), math.sin(.4487233); u, v_ = c * (x - 13) - n * (y - 27), n * (x - 13) + c * (y - 27)
    if abs(v_ + 2.2) < .14 and -2.12 < u < -1.12: return FLOOR_Z + .015                                       # the doorsill
    if abs(u) < 2.8 and abs(v_) < 2.26: return FLOOR_Z
    u, v = (x - X0) / ST - .5, (y - Y0) / ST - .5; i, j = max(0, min(GZ.shape[1] - 2, int(u))), max(0, min(GZ.shape[0] - 2, int(v))); a, b = u - i, v - j; return float((GZ[j, i] * (1 - a) + GZ[j, i + 1] * a) * (1 - b) + (GZ[j + 1, i] * (1 - a) + GZ[j + 1, i + 1] * a) * b)
def sunk(x, y, sink):
    """how far a foot goes in: into snow, not into floorboards"""
    c, n = math.cos(.4487233), math.sin(.4487233); u, v_ = c * (x - 13) - n * (y - 27), n * (x - 13) + c * (y - 27); return 0.0 if abs(u) < 2.8 and -2.34 < v_ < 2.3 else sink
class Path:
    def __init__(s, P): s.P = np.asarray(P, float); d = np.linalg.norm(np.diff(s.P, axis=0), axis=1); s.S = np.concatenate([[0], np.cumsum(d)]); s.L = s.S[-1]
    def at(s, q): return Vector((float(np.interp(q, s.S, s.P[:, 0])), float(np.interp(q, s.S, s.P[:, 1]))))
    def dir(s, q, e=.45): a, b = s.at(max(0, q - e)), s.at(min(s.L, q + e)); d = b - a; return d.normalized()
    def yaw(s, q): d = s.dir(q); return math.degrees(math.atan2(d.x, -d.y))                                   # yaw 0 faces -Y, + turns to my left
def sm(y, n=5): return np.convolve(y, np.ones(n) / n, 'same')
STEP, FR = .50, 16
SHOE = .0725                                                                                                  # my shoe's middle lies this far ahead of my ankle: that is where its print belongs
class Tread:
    """one foot of a steady walk, [(landing, x, y, z, yaw, frames over which the heel rises, how far)]: it comes down heel first and rolls flat, carries me, then its heel rises over the ball, which stays where it was pressed in (the toes bend), and only then does it leave the snow.
    x, y, z are where the ankle is over a flat foot; 'toe': how far the toes bend up against the foot (deg). over {landing: metres}: a step that has to clear something is lifted that much more"""
    BALL, HEEL, STRIKE = (.147, .064), (.058, .094), 11.0                                                    # from the ball back and up to the ankle; from the heel forward and up to it (m); how far the toes are up when the heel comes down (deg)
    def __init__(s, steps, dur=13, lift=.115, settle=5): s.steps, s.dur, s.lift, s.settle = steps, dur, lift, settle; s.over = {}; s.v0 = s.at(steps[0][0] + 6)
    def ankle(s, p):
        """how far the ankle has gone forward and up when the foot stands on its ball (p > 0) or on its heel (p < 0)"""
        c, n = math.cos(abs(p) * D2R), math.sin(abs(p) * D2R); (d, h) = s.BALL if p > 0 else s.HEEL; return (d - d * c + h * n, d * n + h * c - h) if p > 0 else (d * c - h * n - d, d * n + h * c - h)
    def put(s, k, p, toe=0.0):
        x, y, z, yw = k[1:5]; f, u = s.ankle(p); return dict(x=x + math.sin(yw * D2R) * f, y=y - math.cos(yw * D2R) * f, z=z + u - abs(math.sin(p * D2R)) * .06, yaw=yw, pitch=p, toe=toe)
    def at(s, q, upto=None):
        i = max([j for j, k in enumerate(s.steps) if k[0] <= q], default=0); k = s.steps[i]; nx = s.steps[i + 1] if i + 1 < len(s.steps) else None; off = nx[0] - s.dur if nx else 1e9
        if q <= off:
            if q < k[0] + s.settle: return s.put(k, -s.STRIKE * (1 - _mj((q - k[0]) / s.settle)))
            p = k[6] * max(0.0, (q - off + k[5]) / k[5]) ** 1.6; return s.put(k, p, p)                              # (faster and faster, until the foot is off the ground)
        u = (q - off) / s.dur; A, B = s.put(k, k[6]), s.put(nx, -s.STRIKE); h = (u ** 3 - 2 * u * u + u) * .62 + 3 * u * u - 2 * u ** 3 + (u ** 3 - u * u) * .30; o = {n: A[n] + (B[n] - A[n]) * h for n in ('x', 'y', 'yaw')}; p = _curve(u, (0, k[6]), (.16, k[6] + 6), (.55, 6), (.86, -s.STRIKE - 3), (1, -s.STRIKE)); za, zb = A['z'] + abs(math.sin(A['pitch'] * D2R)) * .06, B['z'] + abs(math.sin(B['pitch'] * D2R)) * .06
        return dict(o, z=za + (zb - za) * h + (s.lift + s.over.get(nx[0], 0.0)) * .62 * math.sin(math.pi * u ** .8) ** 1.2 - abs(math.sin(p * D2R)) * .06, pitch=p, toe=k[6] * (1 - _mj(u / .35)))
def walk(a, path, s0, f0, f1, first='right', sink=.045, lead=0, load=1.0, prints=None):
    """from arc length s0 at frame f0, one step (0.5 m) every 16 frames, both feet planted in real snow. returns s(f)"""
    v = STEP / FR; s = lambda q: s0 + (q - f0) * v; n0 = -3; sides = ('right', 'left') if first == 'right' else ('left', 'right'); G = lambda p: ground(p.x, p.y)
    def foot(k):
        q = s0 + lead + k * STEP + STEP * .5; c = path.at(q); d = path.dir(q); left = Vector((-d.y, d.x)) * -1; left = Vector((d.y, -d.x)) * -1; sd = sides[k % 2]; m = 1 if sd == 'left' else -1; lat = Vector((-d.y, d.x)); p = c + lat * (m * .085); return sd, p, path.yaw(q) + m * 8
    k = n0; way = {'left': [], 'right': []}
    while f0 + k * FR <= f1 + 2 * FR:
        sd, p, yw = foot(k); land = f0 + k * FR; z = G(p) - sunk(p.x, p.y, sink); nx = foot(k + 1)[1]; down = min(1.0, max(0.0, (z - G(nx) + sunk(nx.x, nx.y, sink) - .05) / .18)); way[sd].append((land, p.x, p.y, z, yw, 9 + 7 * down, (50.0 if sunk(p.x, p.y, sink) else 38.0) + 2 * down))      # (stepping down, the heel of the foot that stays behind rises sooner and further)
        if prints is not None and k >= n0 + 2 and land <= f1 + FR: prints.append((p.x + math.sin(yw * D2R) * SHOE, p.y - math.cos(yw * D2R) * SHOE, G(p), yw, sd, land))
        k += 1
    for sd in way: a.feet[sd] = Tread(way[sd])
    zs = {}
    def rise(q):
        """the height my hips are carried at: the ground under the last and the next step, smoothed over a third of a second (a doorsill is a slope to them, not a cliff)"""
        k = int(math.floor(q)); raw = lambda n: zs.setdefault(n, sum(ground(*path.at(s(n) + e)) - sunk(*path.at(s(n) + e), sink) for e in (-.36, -.24, -.12, 0, .12, .24, .36)) / 7); g = lambda n: sum(raw(n + i) * math.exp(-(i / 4.0) ** 2 / 2) for i in range(-12, 13)) / sum(math.exp(-(i / 4.0) ** 2 / 2) for i in range(-12, 13)); a_, b_ = g(k), g(k + 1); return a_ + (b_ - a_) * (q - k)
    def root(q):
        c = path.at(s(q)); return dict(x=c.x, y=c.y, z=rise(q), yaw=path.yaw(s(q)))
    class R:
        def at(s_, q, upto=None): return root(q)
    a.rootp = R()
    def body(q, st):
        ph = (q - f0) / FR; b = math.cos(2 * math.pi * ph); m = 1 if sides[int(math.floor(ph)) % 2] == 'left' else -1; sway = math.sin(math.pi * ph) * (1 if sides[0] == 'left' else -1)
        st['hips'].update(z=st['hips']['z'] - .034 - .018 * b, x=st['hips']['x'] + .030 * sway, yaw=st['hips']['yaw'] - 5.0 * math.cos(math.pi * ph) * (1 if sides[0] == 'left' else -1), roll=st['hips']['roll'] + 2.4 * sway, y=st['hips']['y'] + .012 * math.sin(2 * math.pi * ph))
        st['spine'].update(yaw=st['spine']['yaw'] + 4.0 * math.cos(math.pi * ph) * (1 if sides[0] == 'left' else -1) * (1 - .4 * load), pitch=st['spine']['pitch'] + 1.1 * math.sin(2 * math.pi * ph + .6), lean=st['spine']['lean'] - 1.6 * sway)
    a.extra.append(body); return s

# ------------------------------------------------------------------------------------------- single steps, laid out by hand (round a corner, on the spot)
def _mj(u): u = max(0.0, min(1.0, u)); return u * u * u * (10 - 15 * u + 6 * u * u)
def _curve(u, *kv):
    """a value through (u, value), eased from one to the next"""
    if u <= kv[0][0]: return kv[0][1]
    for (a, x), (b, y) in zip(kv, kv[1:]):
        if u <= b: q = (u - a) / (b - a); return x + (y - x) * q * q * (3 - 2 * q)
    return kv[-1][1]
class Foot:
    """one foot, step after step. It stands still until it is lifted; the heel leaves the ground first; in the air it goes round whatever stands in its way (by: how far to the side at half way); it comes down heel first"""
    def __init__(s, v0): s.v0 = dict(v0); s.steps = []
    def to(s, land, x, y, yaw, z, dur=10, lift=.10, by=(0.0, 0.0)): s.steps.append((land - dur, land, dict(x=x, y=y, z=z, yaw=yaw, pitch=0.0), lift, by)); return s
    def at(s, q, upto=None):
        p = s.v0; tip = 20.0                                                                                 # deg: how far the heel is up when the foot leaves the ground (the leg behind would be too short otherwise)
        for a, b, v, lift, by in s.steps:
            if q <= a: k = tip * _mj((q - a + 4) / 4); return dict(p, pitch=k, z=p['z'] + .085 * math.sin(k * D2R))
            if q >= b: p = v; continue
            u = (q - a) / (b - a); h = _mj(u); m = [(p[k] + v[k]) / 2 + 2 * d for k, d in zip('xy', by)]; o = {k: (1 - h) ** 2 * p[k] + 2 * h * (1 - h) * c + h * h * v[k] for k, c in zip('xy', m)}
            o['yaw'] = p['yaw'] + (v['yaw'] - p['yaw']) * h; o['z'] = p['z'] + (v['z'] - p['z']) * h + lift * math.sin(math.pi * u ** .82) ** 1.1; o['pitch'] = _curve(u, (0, tip), (.22, 21), (.55, 6), (.84, -8), (1, 0)); o['z'] += .085 * math.sin(max(0.0, o['pitch']) * D2R); return o
        return dict(p)
class Round:
    """my hips over a list of steps [(land, side, (x, y), yaw, by, dur, lift)]: half way between my feet when one lands, a little towards the foot I stand on in between, never at a constant distance from anything else. at(q) -> x, y, z, yaw"""
    def __init__(s, a, start, steps, yaws, end, sink=.035, z=0.0):
        s.a, s.steps, s.end = a, steps, end; feet = {sd: dict(a.feet[sd].at(1)) for sd in ('left', 'right')}; F_ = {sd: Foot(v) for sd, v in feet.items()}; now = {sd: Vector((v['x'], v['y'])) for sd, v in feet.items()}; K = [(-1e6, Vector(start)), (steps[0][0] - steps[0][5] - 3, Vector(start))]; mids = []
        for land, sd, (x, y), yw, by, dur, lift in steps: F_[sd].to(land, x, y, yw, ground(x, y) - sink, dur, lift, by); now[sd] = Vector((x, y)); mids.append((land, (now['left'] + now['right']) / 2, Vector((x, y))))
        first = steps[0]; st_ = 'left' if first[1] == 'right' else 'right'; K.append((first[0] - first[5] * .5, Vector(start).lerp(Vector((feet[st_]['x'], feet[st_]['y'])), .30)))
        for i, (land, c, p) in enumerate(mids):
            K.append((land, c))
            if i + 1 < len(mids): K.append(((land + mids[i + 1][0]) / 2, p * .33 + (c + mids[i + 1][1]) * .335))
        K.append((mids[-1][0] + 9, Vector(end))); K.append((1e6, Vector(end))); s.K, s.Y, s.z = K, yaws, z; a.feet = F_; s.memo = {}
    def raw(s, q):
        for (a, u), (b, v) in zip(s.K, s.K[1:]):
            if q <= b: return u + (v - u) * ((q - a) / (b - a))
        return s.K[-1][1]
    def at(s, q, upto=None):
        if q not in s.memo:
            w = [(i / 2, math.exp(-(i / 2 / 2.4) ** 2 / 2)) for i in range(-14, 15)]; t = sum(b for _, b in w); p = sum((s.raw(q + i) * b for i, b in w), Vector((0, 0))) / t; yw = sum(_curve(q + i, *s.Y) * b for i, b in w) / t; s.memo[q] = dict(x=p.x, y=p.y, z=s.z, yaw=yw)
        return dict(s.memo[q])
    def body(s, q, st):
        """what the hips and the back do over the steps: down when a foot lands, up over it, the side of the swinging leg sinks and comes forward, the shoulders go against it"""
        L = [k[0] for k in s.steps]; side = [k[1] for k in s.steps]; first = L[0] - 12
        if q <= first or q >= L[-1] + 6: return
        i = max([j for j, l in enumerate(L) if l <= q], default=-1); a, b = (L[i] if i >= 0 else first), (L[i + 1] if i + 1 < len(L) else L[-1] + 6); ph = (q - a) / (b - a); stance = side[i] if i >= 0 else ('left' if side[0] == 'right' else 'right'); m = 1 if stance == 'left' else -1; env = _mj((q - first) / 8) * (1 - _mj((q - L[-1] + 2) / 7)); sway = m * math.sin(math.pi * ph); c = math.cos(math.pi * ph) * m
        st['hips'].update(z=st['hips']['z'] + env * (-.020 - .013 * math.cos(2 * math.pi * ph)), roll=st['hips']['roll'] + env * 2.2 * sway, yaw=st['hips']['yaw'] - env * 4.5 * c); st['spine'].update(yaw=st['spine']['yaw'] + env * 5.0 * c, lean=st['spine']['lean'] - env * 1.4 * sway, pitch=st['spine']['pitch'] + env * (2.0 + 1.0 * math.sin(2 * math.pi * ph + .6)))
