"""anim.py: the moving things, posed or keyed from outside. Everything is found by name and by the numbers the parts wrote on their objects, so it works in any scene that holds the parts."""
import bpy, math
from mathutils import Quaternion, Vector
from dims import *
def by(prefix): return sorted((o for o in bpy.data.objects if o.name.startswith(prefix)), key=lambda o: o.name)
def smooth(x): x = max(0., min(1., x)); return x * x * (3 - 2 * x)
def clock(open_=1., hour=21., away=0., frame=None):
    """the flower clock. open_: how far the flowers are open; hour: where the hand points (24 at the top, clockwise); away 0..1: the wreath parts, the flowers travel to the rim and turn edge-on. With frame: keys it"""
    h = bpy.data.objects.get('clock_hand'); y0 = YW - .02
    if h: h.rotation_euler = (0, math.tau * hour / 24, 0); frame is not None and h.keyframe_insert('rotation_euler', frame=frame)
    for hub in by('flower_hub'):
        a, q, s_, rn = hub['ang'], hub['rad'], hub['size'], hub['rn']; w = smooth(away * 1.35 - .35 * rn); q2 = q + (MR * .97 - q) * w; hub.location = (q2 * math.cos(a), y0 - .03 - .02 * rn, MZ + q2 * math.sin(a)); n = Vector((.10 * math.cos(a) - .9 * w * math.cos(a), -1, .10 * math.sin(a) - .9 * w * math.sin(a))).normalized()
        hub.rotation_mode = 'QUATERNION'; hub.rotation_quaternion = n.to_track_quat('Z', 'Y'); hub.scale = (s_ * (1 - .30 * w),) * 3; op = max(0., min(1., open_ * 1.3 - .3 * rn))
        for o in hub.children:
            if 'ring' not in o: continue
            r, lean = o['ring'], (.10 + .30 * o['ring']) + (1 - op) * (1.22 - .25 * o['ring']) + o['jit']; o.location = (0, 0, .004 + .006 * r); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Quaternion((0, 0, 1), o['turn']) @ Quaternion((1, 0, 0), lean); o.scale = (o['sz'],) * 3
            if frame is not None: o.keyframe_insert('rotation_quaternion', frame=frame)
        if frame is not None: [hub.keyframe_insert(k, frame=frame) for k in ('location', 'rotation_quaternion', 'scale')]
    for st in by('clock_stem'): st.hide_render = away > .02; frame is not None and st.keyframe_insert('hide_render', frame=frame)
def burn(name, glow, frame=None):
    """a lantern or candle by its name (pillar_0, hanging_1, candle_3, table_candle, boat): 0 out, 1 its full light. Silk, wax, flame and lamp go together"""
    for o in by(name + '_'):
        if o.type == 'LIGHT':
            if 'full' not in o: o['full'] = o.data.energy
            o.data.energy = o['full'] * glow; frame is not None and o.data.keyframe_insert('energy', frame=frame)
        elif o.name.split('.')[0].endswith(('_silk', '_flame', '_wax', '_drip')): o.color = (1, 1, 1, glow); frame is not None and o.keyframe_insert('color', frame=frame)
def bake(poses, f0, f1, t_of, controls=None):
    """keys any number of pose functions over frames f0..f1. pose(t, **controls(f)) sets the scene for the second t of the film and returns [(id_or_object, 'data_path'), ...]: what it has touched. Motion blur then works by itself"""
    for f in range(f0, f1 + 1):
        t = t_of(f)
        for p in poses:
            for thing, path in p(t, **((controls or (lambda n, f: {}))(p, f))) or (): thing.keyframe_insert(path, frame=f)
def clock_time(material, t, node='time'):
    """moves a material that has a value node called 'time' (water, mist, steam); returns what it touched"""
    m = bpy.data.materials.get(material); n = m and m.node_tree.nodes.get(node)
    if not n: return []
    n.outputs[0].default_value = t; return [(n.outputs[0], 'default_value')]
