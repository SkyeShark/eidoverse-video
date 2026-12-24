"""anim_traces.py: what the wedding left behind moves a little.
    pose(t, wind=1., drift=1., falls=(), lit=None)    sets ribbons and paper boats for the second t of the film and returns [(thing, data path), ...]
      wind   how strongly the ribbons move (a number, or a function of t).  Their movement is a true cloth simulation (assets/ornament/petals_ribbon_sim.py), taken apart into twelve movements = shape keys; each ribbon runs through it from its own moment
      drift  how far the seventeen boats have wandered.     falls=[(x, y, z, t0), ...]: petals let go there at t0 and flutter down (anim_life.fall does it with the petals of parts/life)
      lit    how brightly the boats' candles burn: a number 0..1, or None: they wake one after the other, LIT = (second of the first, seconds between two)
      gusts  GUSTS = [(second, strength, seconds), ...]: a breath of wind that runs through all ribbons"""
import bpy, math
from dims import *
FPS, LOOP = 24., 288
def level(x, y, t):
    """how high the lake stands there and then (the water crew's own number; 0 as long as theirs is not there)"""
    try: import anim_water; f = anim_water.level
    except Exception: return 0.
    return float(f(x, y, t))
GUSTS = [(33.30, .75, 2.2), (36.8, .7, 1.3)]


def smooth(x): x = max(0., min(1., x)); return x * x * (3 - 2 * x)
def gust(t): return sum(a * smooth((t - s) / (.30 * d)) * (1 - smooth((t - s - .30 * d) / (1.1 * d))) for s, a, d in GUSTS)
LIT = (5.4, .14)
def pose(t=0., wind=1., drift=1., falls=(), lit=None):
    out = []; t = 0. if t is None else t; w = wind(t) if callable(wind) else wind; w = min(1., w * (.72 + .28 * min(1., gust(t) * 1.6)))      # never more than was simulated: beyond that the silk would go through the railing
    for o in bpy.data.objects:
        n = o.name
        if n.startswith('tra_ribbon_') and o.data.shape_keys:
            K = o.data.shape_keys.key_blocks; m = o['moves']; T = o['time']; x = ((t * o['pace'] + o['start']) * FPS) % LOOP; i = int(x); f = x - i; j = (i + 1) % LOOP
            for k in range(m): v = (T[i * m + k] * (1 - f) + T[j * m + k] * f) * w; b = K[f'move{k:02d}']; b.value = max(-3., min(3., v)); out.append((b, 'value'))
        elif n.startswith('tra_boat_'):
            p = o['phase']; s = t * drift; a = o['way']; swim = o['pace'] * s + .05 * math.sin(.21 * t + p); side = .06 * math.sin(.13 * t + 2 * p) + .02 * math.sin(.41 * t + p)
            x, y, yaw = o['x'] + swim * math.cos(a) - side * math.sin(a), o['y'] + swim * math.sin(a) + side * math.cos(a), o['turn'] + .16 * math.sin(.17 * t + 1.3 * p) + .05 * math.sin(.53 * t + p); h = level(x, y, t); sx, sy = (level(x + .06, y, t) - level(x - .06, y, t)) / .12, (level(x, y + .06, t) - level(x, y - .06, t)) / .12; c_, s_ = math.cos(yaw), math.sin(yaw)      # it lies on the water as the water lies: height and slope
            o.location = (x, y, o['z'] + h + .0012 * math.sin(1.31 * t + p)); o.rotation_mode = 'XYZ'
            o.rotation_euler = (math.atan(-sx * s_ + sy * c_) + math.radians(1.5 * math.sin(1.47 * t + p) + .7 * math.sin(2.61 * t + 2.3 * p)), -math.atan(sx * c_ + sy * s_) + math.radians(1.0 * math.sin(1.13 * t + 1.9 * p)), yaw); out += [(o, 'location'), (o, 'rotation_euler')]
            for c in o.children: g = (smooth((t - LIT[0] - LIT[1] * int(n[9:11])) / .8) if lit is None else lit) * o['light'] * (1 + .10 * math.sin(7.1 * t + 5 * p) + .07 * math.sin(11.7 * t + 3 * p) + .05 * math.sin(3.3 * t + p)); (setattr(c, 'color', (1, 1, 1, g)), out.append((c, 'color'))) if c.type == 'MESH' else (setattr(c.data, 'energy', c['full'] * g), out.append((c.data, 'energy')))
    if falls:
        try: import anim_life; out += anim_life.fall(t, falls)
        except ImportError: pass
    return out
