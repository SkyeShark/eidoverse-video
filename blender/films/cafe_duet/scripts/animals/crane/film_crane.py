"""film_crane.py: the crane in the film's three shots.   import film_crane; film_crane.setup(bpy.context.scene, 'crane' | 'gate' | 'last')      -> what it made; every key is there when it returns, nothing is left to call in a frame
film_crane.where('crane', t) -> his place (m) at second t of the song, for the camera and the focus.   Seconds and pictures as in film/score.py: 24 a second, picture 1 = second 0
'crane'  he stands on the terrace's edge, his head turned back to the table (39.42), looks ahead (39.6 to 40.5), bends his knees, runs three steps on the stone (from 41.0), his feet leave it at 42.30, he goes over the rim between two lantern pillars and in one bend to the left over the water
'gate'   30 m behind the round gate from right to left, in the opening from about 57.3 to 59.1; before the moon's disc at 58.4 (camera and moon are asked from film/ and sky_render/, not written here: see PASS)
'last'   two of them, small, 110 m off, over the gorge from right to left, 66 to 74; the first is before the moon's disc at 70.0"""
import json
import math
import os
import sys

import bpy
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.append(HERE)
import crane as C                                                                              # noqa: E402

FPS = 24
fr = lambda t: t * FPS + 1                                                                     # noqa: E731
STONE = 1.5                                                                                    # the terrace's top
# ---- 'crane'
LEAP, LEAP_AT = 42.30, 1.0 + 2.27                                                              # second of the song at which the feet leave the ground; the same moment in the action crane_leaves
STAND = (10.25, -11.45)                                                                        # where his feet stand
# his way over the ground: (metres gone, heading: degrees from straight to the film's left (-x) toward the water (-y)). Straight while he runs and leaps, then one bend: he passes 1.7 m outside the pillar at (4.2, -14.5)
HEADING = ((0, 43.5), (3.9, 43.5), (6.5, 38.0), (10.5, 20.0), (15.0, 9.0), (22, 6.0), (60, 6.0))
SHOT = {'crane': (39.42, 45.63), 'gate': (52.42, 59.50), 'last': (59.50, 80.0)}


def _smooth(x, pts):
    """a line through points without corners (Fritsch and Carlson)"""
    X, Y = [p[0] for p in pts], [p[1] for p in pts]
    n = len(X)
    d = [(Y[i + 1] - Y[i]) / (X[i + 1] - X[i]) for i in range(n - 1)]
    m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1]]
    x = min(max(x, X[0]), X[-1])
    i = max(0, min(n - 2, sum(x >= q for q in X) - 1))
    h = X[i + 1] - X[i]
    t = (x - X[i]) / h
    return Y[i] * (1 + 2 * t) * (1 - t) ** 2 + h * m[i] * t * (1 - t) ** 2 + Y[i + 1] * t * t * (3 - 2 * t) + h * m[i + 1] * t * t * (t - 1)


def _way(length=60.0, step=.05):
    """place and heading (radians) for every step of the way"""
    x, y = STAND
    out = []
    for i in range(int(length / step) + 1):
        a = math.radians(_smooth(i * step, HEADING))
        out.append((x, y, a))
        x, y = x - math.cos(a) * step, y - math.sin(a) * step
    return out, step


def _leaving():
    """for every picture of crane_leaves: (hips' place in the world, heading as a turn about z, bank)"""
    C._master()
    h = list(bpy.data.actions['crane_leaves']['hips'])
    H = [h[i:i + 3] for i in range(0, len(h), 3)]
    W, st = _way()

    def at(s):
        q = min(max(s / st, 0), len(W) - 2)
        i = int(q)
        return [W[i][k] + (W[i + 1][k] - W[i][k]) * (q - i) for k in range(3)]
    rows = []
    for i, (_, s, z) in enumerate(H):
        x, y, a = at(s)
        v = (H[min(i + 1, len(H) - 1)][1] - H[max(i - 1, 0)][1]) / (min(i + 1, len(H) - 1) - max(i - 1, 0)) * FPS
        bend = (at(s + .5)[2] - at(s - .5)[2])                                                 # radians a metre
        rows.append([Vector((x, y, STONE + z)), -math.pi / 2 + a, math.atan(v * v * bend / 9.81), s, z])
    b = [r[2] for r in rows]                                                                    # he does not tip over in one picture
    for i, r in enumerate(rows):
        w = b[max(0, i - 5):i + 6]
        r[2] = sum(w) / len(w)
    return rows


START = LEAP - LEAP_AT                                                                         # second of the song at picture 1 of the action


def _leave(scene):
    c = C.load(_into(scene), 0, 'crane_who_leaves')
    rows = _leaving()
    f0 = int(round(fr(START)))
    C.play(c, 'crane_leaves', start=f0, loop=False)
    c.rotation_mode = 'XYZ'
    for i, (P, yaw, bank, s, z) in enumerate(rows):
        # his own action already carries him ahead (-y) and up: taken out, and put back along the bent way, tipped about his hips
        R = Euler((0, -bank, yaw), 'XYZ').to_matrix()
        c.location = P - R @ Vector((0, -s, z))
        c.rotation_euler = (0, -bank, yaw)
        for k in ('location', 'rotation_euler'):
            c.keyframe_insert(k, frame=f0 + i, group='way')
    _own_track(c, 'way of crane_who_leaves')
    return [c]


def _own_track(arm, name):
    """the keys on the bird himself go to a strip of their own, beside his action"""
    ad = arm.animation_data
    act = ad.action
    if act is None:
        return
    act.name = name
    ad.action = None
    tr = ad.nla_tracks.new()
    tr.name = 'way'
    a, b = act.frame_range
    st = tr.strips.new('way', int(a), act)
    if hasattr(st, 'action_slot') and len(act.slots):
        st.action_slot = act.slots[0]
    st.extrapolation = 'HOLD'


# ---- 'gate' and 'last': he goes before the moon as the film's own camera sees it, so both are asked: film/lens.py for the eye, sky_render/out/path.json for the moon's true place
def _film():
    root = os.path.dirname(os.path.dirname(HERE))
    for p in (os.path.join(root, 'venue'), os.path.join(root, 'film')):
        if p not in sys.path:
            sys.path.append(p)
    import lens
    import score
    import shots
    return root, lens, score, shots


def _eye(shot, t):
    _, lens, score, shots = _film()
    a, b = score.SPAN[shot]
    return Vector(lens.sees(shots.SHOT[shot], (t - a) / (b - a), t)[0])


def moon(shot, t):
    """where the moon stands at second t: (degrees to the left of +y, degrees high)"""
    root, _, score, _ = _film()
    with open(os.path.join(root, 'sky_render', 'out', 'path.json')) as f:
        J = json.load(f)
    T = next(v for v in J.values() if isinstance(v, list) and isinstance(v[0], dict) and 'moon' in v[0])
    m = score.minutes(t) if shot == 'gate' else 200.9
    i = min(max(int((m - T[0]['m']) / (T[1]['m'] - T[0]['m'])), 0), len(T) - 2)
    a, b = T[i], T[i + 1]
    k = (m - a['m']) / (b['m'] - a['m'])
    return J['axis_compass'] - a['moon'][0] - (b['moon'][0] - a['moon'][0]) * k, a['moon'][1] + (b['moon'][1] - a['moon'][1]) * k


# far: how many metres off; when: second at which he is before the disc; come: from there; speed m/s; at: how many pictures into the action he then is (52: wings at the top, four pictures before he lets them out into a glide)
# under: so many degrees below the middle of the disc (at 58.4 the veranda's beam still hides its upper half, and his raised wings with it)
PASS = dict(gate=dict(far=30.0, when=58.4, under=1.1, come=(41, -2.0, -2.4), speed=8.0, action='crane_fly', beat=.85, at=40),
            last=dict(far=110.0, when=70.0, come=(39, 5, -2.0), speed=9.0, action='crane_fly', beat=1.0, at=30))


def _meet(shot):
    q = PASS[shot]
    left, high = moon(shot, q['when'])
    e, a = _eye(shot, q['when']), math.radians(left)
    return e + Vector((-math.sin(a), math.cos(a), math.tan(math.radians(high - q.get('under', 0))))) * q['far'], Vector(q['come'])


def _pass(scene, shot, name, lod, beside=(0, 0, 0), later=0):
    q = PASS[shot]
    b, come = _meet(shot)
    b = b + Vector(beside)
    c = C.load(_into(scene), lod, name)
    d = come.length
    start = int(round(fr(q['when'] - d / q['speed'])))
    n = round((fr(q['when']) - start) * q['beat'])                                             # pictures of the action from the start to the disc
    C.fly(c, [b + come, b + come * .5, b, b - come * .5, b - come], start=start, speed=q['speed'], action=q['action'], offset=(q['at'] - n + later) % 96, beat=q['beat'])
    return c


def _into(scene):
    c = bpy.data.collections.get('crane') or bpy.data.collections.new('crane')
    if c.name not in scene.collection.children:
        scene.collection.children.link(c)
    return c


def setup(scene=None, shot=None):
    """everything of him goes into a collection 'crane' of the scene"""
    scene = scene or bpy.context.scene
    if shot is None:
        t = (scene.frame_start + scene.frame_end) / 2 / FPS
        shot = next((k for k, (a, b) in SHOT.items() if a <= t <= b), None)
    if shot == 'crane':
        return _leave(scene)
    if shot == 'gate':
        return [_pass(scene, 'gate', 'crane_before_the_moon', 1)]
    if shot == 'last':
        return [_pass(scene, 'last', 'crane_far_1', 1), _pass(scene, 'last', 'crane_far_2', 1, (3.6, 2.2, 1.5), 37)]
    return []


def where(shot, t):
    """his place at second t (the hips), m"""
    if shot == 'crane':
        rows = _leaving()
        q = min(max((t - START) * FPS, 0), len(rows) - 1.001)
        i = int(q)
        return tuple(rows[i][0].lerp(rows[i + 1][0], q - i))
    b, come = _meet(shot)
    return tuple(b - come.normalized() * (t - PASS[shot]['when']) * PASS[shot]['speed'])
