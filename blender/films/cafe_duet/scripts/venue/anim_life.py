"""anim_life.py: the small life of the place: petals that let go of the cherry, a breath of wind over the boards, a moon moth round the hanging lantern, fireflies.
    pose(t, falls=None, gust=GUST, moth=MOTH, dusk=DUSK)      sets the scene for the second t of the film and returns [(thing, data path), ...]; a pure function of t
      falls  None: the film's own (FALLS: made in parts/life.py and written on the petals: which twig, when, where they come down).  A list [(x, y, z, t0), ...] sends spare petals down from there
      gust   (second it arrives, strength): the wind that runs over the petals in front of the left stair
      moth   (from, to): between these seconds the moth is at the lantern hanging_1.      dusk  second from which the fireflies light up
How a petal falls (after slow films of cherry petals): about 1.1 m a second, swinging from side to side like a rocking chair, tilted most where it turns, slipping forward and dropping faster in the middle of each swing; it turns slowly about the upright all the while; now and then it rolls over.
The moth: moths round a lamp are not drawn to it, they keep their back to the light, as they do with the sky; so it banks round the lantern, climbs, stalls and falls past it, and beats about nine times a second.
The fireflies: slow bent ways at 0.2 to 0.6 m a second; every five to seven seconds one drops a little and swings up again, alight while it rises: a J of light."""
import bpy, math, os
from mathutils import Euler, Matrix, Quaternion, Vector
from dims import *
GUST, MOTH, DUSK = (36.78, 1.), (36.9, 40.6), 44.6
TOUCH = (BOAT_AT[0] + 1.7, BOAT_AT[1] - 2.7)
_all = {}


def smooth(x): x = max(0., min(1., x)); return x * x * (3 - 2 * x)
def lerp(a, b, f): return a + (b - a) * f
def by(prefix):
    """objects by the beginning of their name (looked up once for a scene)"""
    k = (prefix, len(bpy.data.objects)); r = _all.get(k)
    try: r and r[0].name
    except ReferenceError: r = None
    if r is None: r = _all[k] = sorted((o for o in bpy.data.objects if o.name.startswith(prefix)), key=lambda o: o.name)
    return r


def flutter(t, t0, T_, A, B, seed, swing=.13, yaw=None, up=None):
    """where a falling petal is, and how it lies. From A (it lets go at t0) to B (it touches after T_ seconds)"""
    r = lambda k: (math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1.; x = (t - t0) / T_; A, B = Vector(A), Vector(B)
    if x <= 0: return A, Euler((r(1) * 6.28, r(2) * 6.28, 0)).to_quaternion()
    n = max(2, round(T_ * (1.05 + .5 * r(3)))); y = min(1., x); w = math.tau * n * (y + .035 * math.sin(math.tau * n * y * 2)); env = smooth(y / .12) * (1 - smooth((y - .90) / .10)); d = r(4) * 6.28 + 1.4 * y * (r(5) - .5); ax = Vector((math.cos(d), math.sin(d), 0)); lat = Vector((-ax.y, ax.x, 0))
    q = y + .16 * y * (1 - y) * -1.; p = A.lerp(B, q); p.z = A.z + (B.z - A.z) * (1 - (1 - y) ** 1.22) * (1 - .10 * (1 - y));      # the air gives a little more under it near the ground
    p += ax * swing * env * math.sin(w) + lat * swing * .35 * env * math.sin(w * .5 + r(6) * 6.28); p.z += .028 * env * math.cos(2 * w)      # it drops fast in the middle of the swing, hangs where it turns
    tilt = .85 * env * math.sin(w - .55); roll = .45 * env * math.sin(.5 * w + r(7) * 6.28) + (math.pi * smooth((y - .45) / .16) if r(8) < .35 else 0.); spin = (r(9) * 6.28 if yaw is None else yaw - (r(10) - .5) * 7.) + (r(10) - .5) * 7. * y; lie = smooth((y - .90) / .10); over = r(8) < .35 and not up; roll -= 0. if over or r(8) >= .35 else math.pi * smooth((y - .45) / .16)      # about a third roll over on their way; up: this one comes down like a small bowl
    return p, (Matrix.Rotation(spin, 3, 'Z') @ Matrix.Rotation(roll if not over or y < .92 else math.pi, 3, 'Y') @ Matrix.Rotation(lerp(tilt * 1. + (r(1) * 2 - 1) * 1.2 * (1 - smooth(y / .15)), .04, lie), 3, Vector((math.cos(d - spin + math.pi / 2), math.sin(d - spin + math.pi / 2), 0)))).to_quaternion()
def _afloat(o, t, B, seed):
    """after it has come down on the water: rocked by its own rings, then carried off slowly"""
    s = t; k = math.exp(-1.6 * s); return Vector(B) + Vector((.011 * s + .02 * math.sin(.31 * s + seed), .004 * s + .015 * math.sin(.23 * s + seed), .0016 * k * math.sin(9.4 * s))), .10 * k * math.sin(9.4 * s + .6), .10 * math.sin(.21 * s + seed) + .05 * s
def fall(t, falls):
    """spare petals from given places: [(x, y, z, t0), ...]"""
    out = []
    for i, (o, f) in enumerate(zip(by('lif_spare_'), falls)):
        x, y, z, t0 = f; T_ = z / 1.12; B = (x + .35 * math.sin(i * 2.4) + .45, y + .35 * math.cos(i * 1.7) + .25, .0012); out += _set(o, t, t0, T_, (x, y, z), B, i + 200., True)
    return out
_shape = {}
def _under(o, q=None):
    """height of a petal's lowest point against its own middle when it is turned like this (size 1)"""
    V = _shape.get(o.data.name) or _shape.setdefault(o.data.name, [v.co.copy() for v in o.data.vertices]); a = q.to_matrix()[2] if q else Vector((0, 0, 1)); return min(a.dot(v) for v in V)
def _set(o, t, t0, T_, A, B, seed, water):
    o.rotation_mode = 'QUATERNION'
    w, up = o.get('yaw'), o.get('up')      # how it shall lie in the end, if that matters
    if t < t0 + T_: p, q = flutter(t, t0, T_, A, B, seed, yaw=w, up=up)
    else:
        p, q = flutter(t0 + T_, t0, T_, A, B, seed, yaw=w, up=up)
        if water: p, tl, sp = _afloat(o, t - t0 - T_, p, seed); q = Matrix.Rotation(sp, 3, 'Z').to_quaternion() @ Matrix.Rotation(tl, 3, 'X').to_quaternion() @ q
    s = o.get('size', 1.) if t > t0 - .12 else 0.
    if s and p.z < .30 + (0. if water else B[2]): p.z = max(p.z, (0. if water else B[2] - .0006 + s * _under(o)) + .0004 - s * _under(o, q))      # it lies ON the water and ON the boards, whichever side is up
    o.location = p; o.rotation_quaternion = q; o.scale = (s, s, s); return [(o, 'location'), (o, 'rotation_quaternion'), (o, 'scale')]


def _blow(o, t, gust):
    """a petal on the boards when the wind comes: it trembles, slides, hops twice or three times and lies down again somewhat further"""
    tg, S = gust; a, b = Vector((o['x0'], o['y0'], o['z0'])), Vector((o['x1'], o['y1'], o['z1'])); s0 = tg + o['late']; D_ = o['dur'] / max(.5, S); x = (t - s0) / D_; o.rotation_mode = 'QUATERNION'; q0, q1 = Quaternion(o['q0']), Quaternion(o['q1']); b = a + (b - a) * min(1.15, S)
    if x <= 0: k = smooth(1 + (t - s0) / .22) if t > s0 - .22 else 0.; o.location = a + Vector((0, 0, .0004 * k)); o.rotation_quaternion = Quaternion((o['ax'], o['ay'], 0), .10 * k * abs(math.sin((t - s0) * 48))) @ q0
    elif x >= 1: o.location = b; o.rotation_quaternion = q1
    else:
        y = 1 - (1 - x) ** 1.9; n = o['hops']; h = abs(math.sin(math.pi * n * y ** .92)) * o['high'] * S * (1 - x) ** .8; p = a.lerp(b, y) + Vector((-(b - a).y, (b - a).x, 0)) * .10 * math.sin(math.pi * 2 * y + o['late'] * 40); p.z = lerp(a.z, b.z, y) + h; o.location = p; turn = o['turns'] * math.pi * y
        o.rotation_quaternion = (Quaternion(Vector((-(b - a).y, (b - a).x, 0)).normalized(), turn * (1 - smooth((x - .80) / .20) * 0)) @ q0).slerp(q1, smooth((x - .72) / .28))
    return [(o, 'location'), (o, 'rotation_quaternion')]


LAMP = Vector((0, YA, L2 - 1.225))
def moth_way(t):
    """the moth's place: rounds about the lantern that are never circles; it bumps against the silk and drops away"""
    s = t - 37.9; a = 2.75 + 2.10 * s + .32 * math.sin(1.9 * s) + .13 * math.sin(5.1 * s); bump = math.exp(-((s - .78) / .12) ** 2); r = .455 + .035 * math.sin(2.9 * s + 1.) + .022 * math.sin(6.3 * s) - .060 * bump; z = -.02 + .085 * math.sin(2.1 * s - .4) + .050 * math.sin(4.7 * s + .7) - .12 * smooth((s - .80) / .20) * (1 - smooth((s - 1.0) / .45)); far = 1 - smooth((t - MOTH[0]) / .7) + smooth((t - MOTH[1] + .8) / .8)
    p = LAMP + Vector((math.cos(a) * r, math.sin(a) * r, z)); return p + Vector((-1.4, 1.9, .9)) * far * 1.3
def _moth(t, span):
    out = []; W = by('lif_moth'); on = span[0] < t < span[1]
    for o in W:
        if o.type != 'EMPTY': continue
        if not on: o.scale = (0, 0, 0); out.append((o, 'scale')); continue
        h = .02; p, a, b = moth_way(t), moth_way(t - h), moth_way(t + h); v = (b - a) / (2 * h); acc = (b - 2 * p + a) / h ** 2; hz = 9.2; ph = math.tau * hz * t; p = p + Vector((0, 0, .0085 * math.sin(ph + 2.2)))
        fwd = (v.normalized() + Vector((0, 0, .75))).normalized(); away = (p - LAMP).normalized(); up = (Vector((0, 0, .8)) - away * .0 + (LAMP - p).normalized() * -.0 + acc * .035).normalized(); back = (LAMP - p).normalized(); up = (up + back * .75).normalized(); x = fwd.cross(up).normalized(); up = x.cross(fwd).normalized()      # back towards the light; the body hangs steeply, head up
        o.rotation_mode = 'QUATERNION'; o.location = p; o.rotation_quaternion = Matrix((x, fwd, up)).transposed().to_quaternion(); o.scale = (1, 1, 1); out += [(o, 'location'), (o, 'rotation_quaternion'), (o, 'scale')]
        for c in o.children:
            K = c.data.shape_keys.key_blocks if c.type == 'MESH' and c.data.shape_keys else None
            if K:
                n = len(K) - 1; f = (ph / math.tau % 1.) * n; i = int(f); g = f - i
                for j in range(n): k = K[f'beat{j}']; k.value = (1 - g if j == i % n else 0.) + (g if j == (i + 1) % n else 0.); out.append((k, 'value'))
    return out


def _spark(o, t, dusk):
    """one firefly: a slow bent way round its own place; its flash"""
    ph, w = o['phase'], o['wide']; s = lambda f, k: math.sin(f * t + ph * k + k); c = Vector((o['x'], o['y'], o['z'])); p = c + Vector((w * (.62 * s(.19, 1) + .28 * s(.47, 2.3) + .10 * s(1.13, 3.1)), w * (.62 * s(.17, 1.9) + .28 * s(.41, 3.7) + .10 * s(1.27, 1.3)), o['tall'] * (.6 * s(.23, 2.9) + .4 * s(.61, 1.1)))); per = o['every']; u = ((t + ph) % per); d = .72
    j = smooth(u / .30) * (1 - smooth((u - .30) / .75)); p.z += -.075 * j + .11 * smooth((u - .28) / d) * (1 - smooth((u - 1.3) / 2.2)); l = smooth((u - .25) / .16) * (1 - smooth((u - .55) / .42)) * (.92 + .08 * math.sin(60 * t)) * smooth((t - dusk - o['late']) / 1.5); p.z = max(p.z, o['floor']); return p, l
def pose(t=0., falls=None, gust=GUST, moth=MOTH, dusk=DUSK):
    out = []; t = 0. if t is None else t
    for o in by('lif_fall_'):
        if t < o['t0'] - 3 or t > o['t0'] + 9: s = 1. if t > o['t0'] else 0.; t_ = min(t, o['t0'] + 9.) if t > o['t0'] else t      # far from its hour: at rest
        A = Vector(o['a'])
        if o.get('twig', -1) >= 0 and t < o['t0'] + .3:
            try: import anim_cherry; A = anim_cherry.let_go(min(t, o['t0']), o['twig'])
            except Exception: pass
        out += _set(o, t, o['t0'], o['T'], A, o['b'], o['seed'], bool(o['water']))
    if falls: out += fall(t, falls)
    else:
        for o in by('lif_spare_'): o.scale = (0, 0, 0); out.append((o, 'scale'))
    for o in by('lif_loose_'): out += _blow(o, t, gust)
    out += _moth(t, moth)
    for o in by('lif_fly_'):
        p, l = _spark(o, t, dusk); o.location = p; k = 1. if t > dusk - .1 else 0.; o.scale = (k, k, k); out += [(o, 'location'), (o, 'scale')]
        for c in o.children:
            if c.type == 'LIGHT': c.data.energy = c['full'] * l; out.append((c.data, 'energy'))
            else: c.color = (1, 1, 1, l); out.append((c, 'color'))
    return out
