"""workshop_state.py: the workshop's light states, for the film's own scripts (works on the appended collections, any scene).

    import sys; sys.path.insert(0, '<this folder>')
    import workshop_state as WS
    WS.set_state('DARK')                 # moonlight and embers
    WS.set_state('LAMP', frame=48)       # keyed: CONSTANT keys on every light, the lamp's glow and the probes
    WS.set_state('SHADOW')               # the small hard lamp, the pendant off
    WS.set_state('SHELF')                # the pendant on, and its light carried over to the books (a cheat for cam_shelf)
    WS.lamp_level(0.4, frame=50)         # the pendant alone, 0..1 (light, bulb, filament together)
    WS.hide_wall('south', True)          # unseen by the camera, still closing the room for light
    WS.door(95, frame=300)               # the door opened outward by degrees, keyed
    WS.pull_chain(40)                    # the chain drawn down and let go at frame 40, swinging to rest (switch the state at 43)
    WS.flicker(1, 600)                   # the embers' light breathing over a range of frames
    WS.render_settings(scene)            # the EEVEE settings the room was lit under (needs the toolkit on sys.path)
    WS.trim(scene, cam, (1, 96))         # what that camera never sees in those frames left out of the render (a cheaper frame)
    WS.untrim()

Every state is a table of named lights (watts), emitters (strength) and the one baked probe that belongs to it."""
import math

import bpy

# pendant, moon, sky at the window, embers, the small hard lamp, the shelf's key (x their full watts); how much moon the panes let by
STATES = {
    'DARK':   dict(lamp=0.0,  moon=2.2, window=4.0, embers=3.0, shadow=0.0, shelf=0.0, glass=1.00, probe='probe_DARK'),
    'LAMP':   dict(lamp=1.0,  moon=1.0, window=0.5, embers=1.0, shadow=0.0, shelf=0.0, glass=0.32, probe='probe_LAMP'),
    'SHADOW': dict(lamp=0.0,  moon=1.0, window=0.8, embers=1.0, shadow=1.0, shelf=0.0, glass=0.45, probe='probe_SHADOW'),
    'SHELF':  dict(lamp=1.0,  moon=1.0, window=0.5, embers=1.0, shadow=0.0, shelf=1.0, glass=0.32, probe='probe_LAMP'),
}
LIGHTS = {'lamp': ('lamp_light',), 'moon': ('moon',), 'window': ('window_sky', 'door_sky'), 'embers': ('embers_light',),
          'shadow': ('shadow_light',), 'shelf': ('shelf_key',)}
# materials whose emission follows a light: (material, node, input by name, or a Value node's output 0)
GLOWS = {'lamp': (('wk.lamp_bulb', 'GLOW', 'Strength'), ('wk.enamel_in', 'LEVEL', 0)), 'shadow': (('wk.shadow_bulb', 'GLOW', 'Strength'),),
         'glass': (('wk.window_glass', 'MOON_PASS', 0),)}
PROBES = ('probe_DARK', 'probe_LAMP', 'probe_SHADOW')
# a fixture that is in the room only while its light is on
FIXTURES = {'shadow': ('shadow_lamp', 'shadow_bulb')}


def _key(target, path, frame, interp='CONSTANT'):
    if frame is None:
        return
    target.keyframe_insert(path, frame=frame)
    ad = target.id_data.animation_data
    act = ad.action if ad else None
    if act is None:
        return
    try:
        curves = [fc for la in act.layers for st in la.strips for cb in st.channelbags for fc in cb.fcurves]
    except AttributeError:
        curves = list(getattr(act, 'fcurves', []))
    for fc in curves:
        for k in fc.keyframe_points:
            if abs(k.co.x - frame) < 0.01:
                k.interpolation = interp


def level(which, k, frame=None, interp='CONSTANT'):
    """one light at k times its full level (full levels are stored on the lights as ['full'])"""
    for n in LIGHTS.get(which, ()):
        o = bpy.data.objects.get(n)
        if o is not None:
            o.data.energy = float(o.get('full', o.data.energy)) * k
            _key(o.data, 'energy', frame, interp)
    for mat, node, inp in GLOWS.get(which, ()):
        m = bpy.data.materials.get(mat)
        if m is not None and node in m.node_tree.nodes:
            nd = m.node_tree.nodes[node]
            s = nd.inputs[inp] if isinstance(inp, str) else nd.outputs[inp]
            s.default_value = float(m.get('full', 1.0)) * k
            _key(s, 'default_value', frame, interp)


def lamp_level(k, frame=None, interp='LINEAR'):
    level('lamp', k, frame, interp)


def set_state(name, frame=None):
    st = STATES[name]
    for w in list(LIGHTS) + ['glass']:
        level(w, st[w], frame)
    for w, names in FIXTURES.items():
        for n in names:
            o = bpy.data.objects.get(n)
            if o is not None:
                o.hide_render = o.hide_viewport = st[w] <= 0.0
                _key(o, 'hide_render', frame)
                _key(o, 'hide_viewport', frame)
    for p in PROBES:
        o = bpy.data.objects.get(p)
        if o is not None:
            off = p != st['probe']
            o.hide_render = off
            o.hide_viewport = off
            _key(o, 'hide_render', frame)
            _key(o, 'hide_viewport', frame)


def hide_wall(which, hidden=True):
    """a wall ('north', 'south', 'east', 'west') or 'roof' unseen by the camera; it still stops and bounces light"""
    c = bpy.data.collections['roof' if which == 'roof' else 'wall_' + which]
    for o in c.all_objects:
        o.visible_camera = not hidden


def door(deg, frame=None):
    """the door opened outward by deg (0 shut); its pivot is on the hinges' pins"""
    o = bpy.data.objects['door']
    o.rotation_euler.z = -math.radians(deg)
    if frame is not None:
        o.keyframe_insert('rotation_euler', index=2, frame=frame)


def pull_chain(frame, drop=0.013, swing_deg=5.0, fps=24):
    """lamp_chain drawn down over three frames, let go on the sixth, then swinging to rest over about three seconds"""
    o = bpy.data.objects['lamp_chain']
    z0 = float(o.get('rest_z', o.location.z))
    o['rest_z'] = z0
    for f, dz in ((frame, 0.0), (frame + 3, -drop), (frame + 5, -drop), (frame + 7, 0.0)):
        o.location.z = z0 + dz
        o.keyframe_insert('location', index=2, frame=f)
    for i in range(0, int(3.4 * fps)):
        t = i / fps
        o.rotation_euler.x = math.radians(swing_deg) * math.exp(-1.25 * t) * math.sin(2 * math.pi * 1.05 * t)
        o.rotation_euler.y = math.radians(swing_deg * 0.35) * math.exp(-1.25 * t) * math.sin(2 * math.pi * 1.05 * t + 0.6)
        o.keyframe_insert('rotation_euler', index=0, frame=frame + 7 + i)
        o.keyframe_insert('rotation_euler', index=1, frame=frame + 7 + i)


def flicker(f0, f1, depth=0.22, step=3, seed=5):
    """the embers' light and glow breathing: slow swells and small quick drops, keyed every `step` frames"""
    o = bpy.data.objects['embers_light']
    full = float(o.get('full', o.data.energy))
    for f in range(f0, f1 + 1, step):
        t = f / 24.0 + seed
        k = 1.0 + depth * (0.55 * math.sin(1.7 * t) * math.sin(0.63 * t + 1) + 0.30 * math.sin(5.1 * t + 2 * math.sin(1.1 * t)) + 0.20 * math.sin(11.3 * t))
        o.data.energy = full * k
        o.data.keyframe_insert('energy', frame=f)


def render_settings(scene, samples=32, resolution=(1920, 1080), volumes=True):
    """the look the room was lit under: the toolkit's film preset, AgX at exposure 0, the haze kept inside the room's depth"""
    from eidoblend.look import render_settings as RS
    RS.apply_auto_enhance(scene, 'film', resolution=resolution, samples=samples, exposure=0.0, look='AgX - Base Contrast',
                          motion_blur=False, volumes={'tile': '16', 'samples': 32})
    e = scene.eevee
    e.use_volume_custom_range = True
    e.volumetric_start, e.volumetric_end = 0.1, 7.0
    air = bpy.data.objects.get('air_haze')
    if air is not None:
        air.hide_render = not volumes


# never left out: what shuts the room, what shadows the lights, what the probes and the reflections stand on
KEEP = ('floor', 'wall_north', 'wall_south', 'wall_east', 'wall_west', 'roof', 'lamp', 'lights', 'probes', 'air', 'outside_sky', 'door_leaf_coll')


def _in_view(scene, cam, o, margin=0.12):
    """does any corner region of o's box fall in the camera's view at the scene's present frame (a generous test)?"""
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector
    m = o.matrix_world
    P = [world_to_camera_view(scene, cam, m @ Vector(c)) for c in o.bound_box]
    if all(p.z <= 0 for p in P):
        return False
    if any(p.z <= 0 for p in P):
        return True
    return not (max(p.x for p in P) < -margin or min(p.x for p in P) > 1 + margin or max(p.y for p in P) < -margin or min(p.y for p in P) > 1 + margin)


def trim(scene, cam, frames, step=8, shadows=True):
    """objects of the workshop that cam never sees between frames[0] and frames[1] left out of the render. With shadows=True
    big furniture whose shadow might fall into the picture stays (the bench, the shelves, the stool). Returns how many went"""
    root = bpy.data.collections['workshop']
    obs = []
    for c in root.children:
        if c.name.split('.')[0] in KEEP:
            continue
        obs += [o for o in c.all_objects if o.type == 'MESH' and not o.hide_render]
    stay = {'bench', 'vice_jaw', 'shelf_case', 'stool', 'type_case', 'stove'} if shadows else set()
    seen = set()
    now = scene.frame_current
    for f in range(frames[0], frames[1] + 1, step):
        scene.frame_set(f)
        for o in obs:
            if o.name not in seen and (o.name in stay or _in_view(scene, cam, o)):
                seen.add(o.name)
    scene.frame_set(now)
    n = 0
    for o in obs:
        if o.name not in seen:
            o['trimmed'] = 1
            o.hide_render = True
            n += 1
    return n


def untrim():
    for o in bpy.data.objects:
        if o.get('trimmed'):
            o.hide_render = False
            del o['trimmed']
