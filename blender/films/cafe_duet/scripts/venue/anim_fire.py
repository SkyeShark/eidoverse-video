"""anim_fire.py: the life of everything that burns, and of the steam over the two cups. Pure functions of the film's second t: the same t gives the same picture, on any machine, in any order.
    pose(t, glow={'pillar_3': .4}, wake={'pillar_0': 3.3}, wind=1.)      flames, wax, lanterns, their lamps, the glow in the cups, the sway of the hanging lanterns
    steam(t, lean=0..1, strength=1., eye=(x, y, z) or None)             the two threads (part 'steam'); eye = the camera (default: the scene's own)
Both return [(thing, 'path'), ...] of all they touched, for anim.bake(). glow: 0 out .. 1 full, by name or by the beginning of a name ('pillar', 'candle_3', 'table_candle'); what is not named burns at 1.
wake: the second at which a light catches: before it unlit silk, then it sputters, runs a little over and settles (WAKE_LAG = 2.4 s until calm)."""
import bpy, math, zlib
from mathutils import Vector
from dims import *
FPS, WAKE_LAG = 24, 2.4
def _h(i, s): x = math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - math.floor(x)
def vn(x, s):
    """smooth noise along a line, -1 .. 1"""
    i = math.floor(x); f = x - i; f = f * f * f * (f * (f * 6 - 15) + 10); return (_h(i, s) * (1 - f) + _h(i + 1, s) * f) * 2 - 1
def smooth(x): x = max(0., min(1., x)); return x * x * (3 - 2 * x)
def seed(n): return (zlib.crc32(n.encode()) % 9973) / 97.
def flame(t, s):
    """one flame's own life: (strength about 1, lean x, lean y in metres at the tip, stretch). It leans slowly, shivers in short fits, and once in a while it gutters: sinks, trembles, and stands up again"""
    sl = vn(t * .31, s) * .62 + vn(t * .83, s + 3) * .38; sl2 = vn(t * .27, s + 7) * .62 + vn(t * .71, s + 11) * .38; fit = smooth((vn(t * .43, s + 17) - .10) / .5); q = fit * (vn(t * 7.3, s + 19) * .7 + vn(t * 12.7, s + 23) * .3); q2 = fit * (vn(t * 6.7, s + 29) * .7 + vn(t * 11.9, s + 31) * .3); g = 0.
    for k in (math.floor(t / 11.) - 1, math.floor(t / 11.)):      # at most one weak moment in eleven seconds, not in every eleven
        if _h(k, s + 41) < .55: t0 = k * 11. + 9.4 * _h(k, s + 43); d = t - t0; g += (smooth(d / .10) * math.exp(-max(d, 0) / .34) if d > 0 else 0.) * (.45 + .3 * _h(k, s + 47))
    tr = g * math.sin(t * 53. + s) * .22; return max(.12, 1. + .055 * vn(t * 1.9, s + 53) + .050 * q - .62 * g + tr), .0030 * sl + .0021 * q + .0022 * g * math.sin(t * 31. + s), .0028 * sl2 + .0019 * q2, 1. + .045 * vn(t * 1.3, s + 59) + .05 * q - .34 * g
def wake(d):
    """how a light comes: d seconds after the match. Catches, nearly dies, runs over its measure, settles"""
    if d <= 0: return 0.
    return smooth(d / .22) * (.42 + .13 * math.sin(d * 23.)) * (1 - smooth((d - .35) / .5)) + smooth((d - .30) / .75) * (1 + .20 * math.exp(-((d - 1.18) / .36) ** 2) - .05 * math.exp(-((d - 1.95) / .30) ** 2))
def _ask(d, name, default):
    if not d: return default
    if name in d: return d[name]
    k = max((q for q in d if name.startswith(q)), key=len, default=None); return default if k is None else d[k]
_C = {}
def _things():
    """who belongs to which light; found once in a scene by the names the parts gave"""
    key = (bpy.data.filepath, len(bpy.data.objects))
    if _C.get('key') == key: return _C['all']
    A = {}; ends = ('_silk', '_flame_core', '_flame', '_wax', '_wick', '_light')
    for o in bpy.data.objects:
        b = o.name.split('.')[0]; e = next((q for q in ends if b.endswith(q)), None)
        if not e or not b.startswith(('pillar_', 'hanging_', 'candle_', 'table_candle', 'boat')): continue
        n = b[:-len(e)]; n = n[:-6] if n.endswith('_spill') else n[:-5] if n == 'table_candle_glow' else n; A.setdefault(n, {}).setdefault(e, []).append(o)
        if 'home' not in o: o['home'] = tuple(o.location); o['tall'] = o.scale[2]
        if o.type == 'LIGHT' and 'full' not in o: o['full'] = o.data.energy
    for v in A.values():      # every wax, wick and heart goes with its nearest flame
        F = v.get('_flame', [])
        for e in ('_flame_core', '_wax', '_wick'):
            for o in v.get(e, []): o['mate'] = min(range(len(F)), key=lambda i: (Vector(F[i]['home']) - Vector(o['home'])).length) if F else 0
    _C.update(key=key, all=A); return A
def pose(t, glow=None, wake_=None, wind=1., **k):
    out = []; W_ = wake_ or k.get('wake') or {}; dc = lambda o, a: (setattr(o, 'color', (1, 1, 1, a)), out.append((o, 'color'))); table = 1.
    for n, v in _things().items():
        s = seed(n); G = _ask(glow, n, 1.); w0 = _ask(W_, n, None); d = 99. if w0 is None else t - w0; G = G * (wake(d) if w0 is not None else 1.)
        if v.get('_silk'):      # a flame behind silk: the air inside is still, the light only breathes
            b = 1 + .022 * vn(t * .9, s) + .016 * vn(t * 2.7, s + 5) + .012 * vn(t * 8.1, s + 9); [dc(o, G * b) for o in v['_silk']]
            for o in v.get('_light', []): o.data.energy = o['full'] * G * b; out.append((o.data, 'energy'))
            continue
        F = [flame(t, s + 13.7 * i) for i in range(max(1, len(v.get('_flame', []))))]; F = [(a * G, x * wind, y * wind, z) for a, x, y, z in F]; low = min(1., .25 + .75 * G) if G > 0 else 0.
        for i, o in enumerate(v.get('_flame', [])): a, x, y, z = F[i]; dc(o, a); o['sway_x'], o['sway_y'] = x, y; o.scale[2] = o['tall'] * z * max(low, .05); out += [(o, '["sway_x"]'), (o, '["sway_y"]'), (o, 'scale')]
        for o in v.get('_flame_core', []): a, x, y, z = F[o['mate']]; dc(o, a); h = Vector(o['home']); o.location = (h.x + x * .35, h.y + y * .35, h.z); q = o['tall'] * (1. if a > .03 else .001); o.scale = (q, q, q * z * max(low, .05)); out += [(o, 'location'), (o, 'scale')]
        for e in ('_wax', '_wick'): [dc(o, F[o['mate']][0]) for o in v.get(e, [])]
        a = sum(f[0] for f in F) / len(F); x, y, z = (sum(f[j] for f in F) / len(F) for j in (1, 2, 3))
        for o in v.get('_light', []): h = Vector(o['home']); o.location = (h.x + x * .6, h.y + y * .6, h.z + .012 * (z - 1)); o.data.energy = o['full'] * a; out += [(o, 'location'), (o.data, 'energy')]
        if n == 'table_candle': table = a
    for o in bpy.data.objects:      # the walls of cups and pot are lit through by the table candle
        if o.name.split('.')[0] in ('rose_cup', 'jade_cup', 'rose_saucer', 'jade_saucer', 'pot', 'pot_lid'): dc(o, table)
        elif o.name.startswith('hanging_') and o.name.endswith('_pivot'):      # a pendulum of 0.9 m that a breath of air keeps awake
            s = seed(o.name); am = math.radians(.55 + .75 * smooth(.5 + .5 * vn(t * .13, s))) * wind; o.rotation_euler = (am * (math.sin(t * 3.27 + s) * .8 + .5 * vn(t * .4, s + 2)), am * (math.sin(t * 3.21 + s * 2.) * .6 + .6 * vn(t * .33, s + 4)), am * 2.2 * vn(t * .21, s + 6)); out.append((o, 'rotation_euler'))
    _C['table'] = table; return out
def _eye(t):
    """where the camera stands at second t: the scene's own, or while a shot of the film is being set up (its camera comes last) the place film/shots.py gives it"""
    sc = bpy.context.scene
    if sc.camera: return sc.camera.matrix_world.translation
    try: import score as S, shots, lens; n = next(k for k in S.SPAN if S.frames(k)[0] == sc.frame_start); f0, f1 = S.frames(n); return lens.sees(shots.SHOT[n], (S.fr(t) - f0) / max(1, f1 - f0), t)[0]
    except Exception: return Vector((tx - .25, ty - 1.1, ZTOP + .25))
def steam(t, lean=0., strength=1., eye=None, **k):
    """rose and jade: each thread moves with its own voice; with lean they bend towards each other and at 1 they wind into one, 25 cm above the table"""
    out = []; e = Vector(eye) if eye else _eye(t); L = max(0., min(1., lean)); table = _C.get('table', 1.)
    for i, who in enumerate(('rose', 'jade')):
        o = bpy.data.objects.get('steam_' + who)
        if not o: continue
        d = e - o.location; a = math.atan2(d.y, d.x) + math.pi / 2; o.rotation_euler = (0, 0, a); out.append((o, 'rotation_euler')); o.color = (1 - L, 1, 1, strength * (.35 + .65 * table)); out.append((o, 'color')); m = Vector(o['meet']); c, s = math.cos(a), math.sin(a); lx, ly = m.x * c + m.y * s, -m.x * s + m.y * c; w = 1.55 * t + math.pi * i; K = o.data.shape_keys.key_blocks
        for n, v in dict(lean_x=lx * L, lean_y=ly * L, wind_cx=math.cos(w) * L, wind_sx=math.sin(w) * L, wind_cy=math.sin(w) * L, wind_sy=-math.cos(w) * L, gather=L).items(): K[n].value = v; out.append((K[n], 'value'))
        iu = next((q.image_user for q in o.data.materials[0].node_tree.nodes if q.bl_idname == 'ShaderNodeTexImage'), None)
        if 'book' in o:      # light levels: a page of 64 pictures, 12 a second, for ever
            c = o.data.materials[0].node_tree.nodes['picture'].inputs['Location']; b = int(t * 12) % 64; c.default_value = (b % 8 / 8, 7 / 8 - b // 8 / 8, 0); out.append((c, 'default_value'))
        if iu and 'book' not in o: iu.frame_offset = 0      # picture n belongs to film frame n = 24 t + 1: for a single picture put the scene on that frame
    return out
