"""crane.py: the red-crowned crane for a Blender scene (5.2, EEVEE). One rig, one mesh for shut and spread wing, four levels, all actions.
    import sys; sys.path.append('<this folder>'); import crane
    c = crane.load()                                   a bird of its own (pages, materials and actions are shared, the mesh is its own because the wing's shape is); call again for another
    crane.place(c, (x, y, z), heading=90)              standing actions: the ground under his feet; flying ones: the middle of his body. heading in degrees: 0 = he looks along -y, 90 = along +x. scale=1 is life size (1.5 m, 2.4 m span)
    crane.play(c, 'crane_stand', start=1)              an action from that picture of the film on, endless unless loop=False; speed (1 = 24 pictures a second), offset = how many pictures into the loop he already is. Several calls lie one after the other, blend = pictures of overlap
    crane.fly(c, [(x, y, z), ..], start, speed=9.0)    he flies along a line through these places (m/s), beating and gliding, banked in the turns
    crane.level(c, 0)                                  0 near (under 3 m), 1 (to 10 m), 2 (to 30 m), 3 far
Actions: crane_stand 240 pictures, a calm loop | crane_fly 96, beat beat beat beat glide | crane_beat 48, only beats | crane_glide 144, only gliding | crane.actions() lists all."""
import math
import os

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, 'crane.blend')
AIR = ('crane_fly', 'crane_beat', 'crane_glide')


def _master():
    c = bpy.data.collections.get('crane_master')
    if c is None:
        with bpy.data.libraries.load(FILE, link=False) as (src, dst):
            dst.collections = ['crane_master']
            dst.actions = [a for a in src.actions if a.startswith('crane_')]
        c = bpy.data.collections['crane_master']
        for a in bpy.data.actions:
            if a.name.startswith('crane_'):
                a.use_fake_user = True
    return c


def load(collection=None, lod=0, name='crane'):
    first = _master()
    arm0 = next(o for o in first.all_objects if o.type == 'ARMATURE')
    into = collection or bpy.context.scene.collection
    arm = arm0.copy()
    arm.name = name
    arm.animation_data_clear()
    into.objects.link(arm)
    for o in first.all_objects:
        if o.type != 'MESH':
            continue
        q = o.copy()
        q.data = o.data.copy()
        q.parent = arm
        q.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        for m in q.modifiers:
            if m.type == 'ARMATURE':
                m.object = arm
        k = q.data.shape_keys
        if k and k.animation_data:                                                            # his own wing answers his own numbers
            for d in k.animation_data.drivers:
                for v in d.driver.variables:
                    v.targets[0].id = arm
        for d in (q.animation_data.drivers if q.animation_data else ()):                       # (how far his own wing is open: the feathers' material asks it)
            for v in d.driver.variables:
                v.targets[0].id = arm
        into.objects.link(q)
    level(arm, lod)
    return arm


def parts(arm):
    return [o for o in arm.children if o.type == 'MESH']


def level(arm, lod=0):
    for o in parts(arm):
        off = f'LOD{lod}' not in o.name
        o.hide_render = o.hide_viewport = off


def place(arm, location=(0, 0, 0), heading=0.0, scale=1.0, pitch=0.0, roll=0.0):
    arm.location = location
    arm.rotation_mode = 'XYZ'
    arm.rotation_euler = (math.radians(pitch), math.radians(roll), math.radians(heading))
    arm.scale = (scale,) * 3
    return arm


def actions():
    _master()
    return sorted(a.name for a in bpy.data.actions if a.name.startswith('crane_'))


def play(arm, action='crane_stand', start=1, speed=1.0, offset=0.0, loop=True, blend=0):
    """an action as a strip on a track of its own"""
    _master()
    act = bpy.data.actions[action]
    ad = arm.animation_data or arm.animation_data_create()
    ad.action = None
    tr = ad.nla_tracks.new()
    tr.name = action
    st = tr.strips.new(action, int(round(start)), act)
    if hasattr(st, 'action_slot') and len(act.slots):
        st.action_slot = act.slots[0]
    a, b = act.frame_range
    st.action_frame_start, st.action_frame_end = a, b
    st.scale = 1.0 / speed
    if loop:
        st.repeat = 400
        if offset:
            st.action_frame_start = a
            st.frame_start = start - offset / speed
            st.frame_end = st.frame_start + (b - a) / speed * 400
    st.extrapolation = 'HOLD' if len(ad.nla_tracks) == 1 else 'HOLD_FORWARD'
    st.blend_in = blend
    return st


def fly(arm, way, start=1, speed=9.0, action='crane_fly', offset=0.0, fps=24, beat=1.0):
    """along a smooth line through places in the air (speed: metres a second; beat: 1 = 2.5 strokes a second): every picture gets its place, heading, climb and bank as keys on the bird himself. -> the last picture"""
    P = [Vector(p) for p in way]
    if len(P) < 2:
        raise ValueError('two places at least')
    Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]
    pts = []
    for i in range(1, len(Q) - 2):                                                            # Catmull and Rom's line
        a, b, c, d = Q[i - 1:i + 3]
        for k in range(200):
            t = k / 200
            pts.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    pts.append(P[-1])
    L = [0.0]
    for a, b in zip(pts, pts[1:]):
        L.append(L[-1] + (b - a).length)

    def at(s):
        s = min(max(s, 0.0), L[-1])
        lo, hi = 0, len(L) - 1
        while hi - lo > 1:
            m = (lo + hi) // 2
            lo, hi = (m, hi) if L[m] <= s else (lo, m)
        f = (s - L[lo]) / max(1e-9, L[hi] - L[lo])
        return pts[lo].lerp(pts[hi], f)
    n = int(L[-1] / speed * fps)
    arm.rotation_mode = 'XYZ'
    before = None
    for i in range(n + 1):
        s = i * speed / fps
        p, q, r = at(s), at(s + .6), at(s - .6)
        d = (q - r).normalized()
        turn = (at(s + 2.2) - p).normalized().cross((p - at(s - 2.2)).normalized() if s > 2.2 else (at(s + .1) - p).normalized())
        yaw = math.atan2(d.x, -d.y)
        if before is not None:
            while yaw - before > math.pi:
                yaw -= 2 * math.pi
            while yaw - before < -math.pi:
                yaw += 2 * math.pi
        before = yaw
        rad = 2.2 / max(1e-4, abs(math.asin(max(-1, min(1, turn.z)))))
        bank = math.copysign(math.atan(speed * speed / (9.81 * max(rad, 6.0))), turn.z) if abs(turn.z) > 1e-4 else 0.0
        arm.location = p
        arm.rotation_euler = (-math.asin(max(-1, min(1, d.z))) * .8, -bank, yaw)
        f = start + i
        arm.keyframe_insert('location', frame=f, group='way')
        arm.keyframe_insert('rotation_euler', frame=f, group='way')
    ad = arm.animation_data
    act = ad.action
    act.name = 'way_' + arm.name
    ad.action = None
    tr = ad.nla_tracks.new()
    tr.name = 'way'
    st = tr.strips.new('way', int(start), act)
    if hasattr(st, 'action_slot') and len(act.slots):
        st.action_slot = act.slots[0]
    st.extrapolation = 'HOLD'
    play(arm, action, start, speed=beat, offset=offset)
    return start + n
