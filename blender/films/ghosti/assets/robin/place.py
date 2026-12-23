"""PUT THE ROBIN ON THE BENCH. In the film's Blender script:

    import sys; sys.path.insert(0, '<this folder>'); import place
    rig = place.append_robin()                       # the whole bird: rig, skin, plumage, blades, head parts, feet
    place.play(rig, [('land', 101), ('perch', None), ('sing', None), ('look_left_up', None)], x=0.28, bench=bench_root)
        # x = metres along the crest from its middle (+ = the sitter's left); None = straight after the last clip
    place.on_crest(rig, x=0.28, bench=bench_root)    # only to stand it there

The bird's origin is the highest line of the rail its feet hold; it faces the way the sitter faces (-Y)."""
import math, os
import bpy
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__))
LEAN, HALF, THICK, ROUND = math.radians(14.0), .026, .013, .0112      # the crest rail's section (assets/wood/bench.py)


CLIPS = {}                                                     # the bird's own actions by name: in the film's file another action may bear the same one (a shot is called 'sing' too)
def append_robin(link=False):
    with bpy.data.libraries.load(os.path.join(HERE, 'robin.blend'), link=link) as (a, b): b.collections = ['robin']; names = list(a.actions); b.actions = list(names)
    CLIPS.clear(); CLIPS.update({n: q for n, q in zip(names, b.actions) if q})
    bpy.context.scene.collection.children.link(b.collections[0]); return next(o for o in b.collections[0].objects if o.type == 'ARMATURE')


def crest_point(x):
    """the crest's highest point at x and how far the rail turns there: the curve of assets/wood/bench.py"""
    y = lambda x: .2745 - .044 * (x / .70) ** 2 + .006 * (x / .70) ** 4; z = .834 - .0035 * (x / .7) ** 2; s, c = math.sin(LEAN), math.cos(LEAN)
    t = max(0.0, min(1.0, (abs(x) - .38) / .32)); h = HALF * (1 - .15 * t * t * (3 - 2 * t)); a, b = THICK - ROUND, h - ROUND
    return Vector((x, y(x) - a * c + b * s, z + a * s + b * c + ROUND)), math.atan2(y(x + 1e-3) - y(x - 1e-3), 2e-3)


def crest_matrix(x, bench=None):
    p, yaw = crest_point(x); M = Matrix.Translation(p) @ Matrix.Rotation(yaw, 4, 'Z'); return (bench.matrix_world @ M) if bench else M


def on_crest(rig, x, bench=None): rig.matrix_world = crest_matrix(x, bench)


HOPS = {'hop': 1.0, 'hop_right': -1.0}


def play(rig, clips, x=None, bench=None):
    """lay clips on the timeline one after another -> [(clip, first frame, last frame)]. With x the bird stands on the bench's
    crest there and a hop follows the rail's curve (it is carried over while the bird is in the air); without x it stays
    where it is and hops along its own X."""
    base = rig.matrix_world.copy(); at = (lambda d: crest_matrix(x + d, bench)) if x is not None else (lambda d: base @ Matrix.Translation((d, 0, 0))); rig.rotation_mode = 'XYZ'
    ad = rig.animation_data_create(); ad.action = None; tr = ad.nla_tracks.new(); tr.name = 'robin'; f, d, ends, keys = 1, 0.0, [], []
    for name, start in clips:
        a = CLIPS.get(name) or bpy.data.actions[name]; f = int(start or f); n = int(a.frame_end - a.frame_start); st = tr.strips.new(name, f, a); st.action_slot = a.slots[0]; st.action_frame_start, st.action_frame_end = a.frame_start, a.frame_end; st.extrapolation = 'HOLD'; st.blend_type = 'REPLACE'
        keys.append((f, at(d), 'CONSTANT')); s = HOPS.get(name)
        if s:
            M = at(d)
            for i, (up, down) in enumerate(((4, 8), (13, 17))):
                o = .06 * (i + 1) * s; keys.append((f + up - 1, M, 'LINEAR')); M = at(d + o) @ Matrix.Translation((-o, 0, 0)); keys.append((f + down - 1, M, 'CONSTANT'))
            d += .12 * s
        ends.append((name, f, f + n)); f += n + (1 if s else 0)
    how = {}
    for fr, M, i in keys:
        rig.location, rig.rotation_euler = M.to_translation(), M.to_euler('XYZ'); rig.keyframe_insert('location', frame=fr); rig.keyframe_insert('rotation_euler', frame=fr); how[fr] = i
    for fc in ad.action.layers[0].strips[0].channelbags[0].fcurves:
        for k in fc.keyframe_points: k.interpolation = how.get(round(k.co.x), 'CONSTANT')
    return ends
