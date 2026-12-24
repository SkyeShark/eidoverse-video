"""anim_water.py: the lake in motion.
setup(scene, look_down): once, after all parts are loaded: lamps no longer shine back from the water by themselves (the mirror already shows the silk they stand in); the round probe sees only sky, cliffs and the dark under the water; a rim round the picture is
rendered too, so that reflections do not break off at its edge. look_down=True for a shot that looks steeply INTO the water (koi, the steps under it): rays then find what lies below; False for every flat view (else dark seams stand round things in the mirror).
level(x, y, t): how high the water stands at a place (metres), so that boats, petals and birds near the steps rise and fall with it.
pose(t, rings=[(x, y, t0, strength), ...], look_down=None): sets the lake, the wet stone and the floating petals to the second t of the film; up to six rings at a time. Pure function of t. Returns what it touched, for anim.bake()."""
import bpy, math, os
import numpy as np
from dims import *
_w = dict(math=math, np=np, YT=YT); exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'parts', '_water.py'), encoding='utf-8').read(), '_water.py', 'exec'), _w); level = _w['level']      # level(x, y, t): the height of the water there, for everything that floats
MATERIALS = ('lake', 'lake_foam', 'lake_foam_hull', 'terrace_steps'); FAR = ('land', 'cliff', 'lake_bed', 'tree', 'pine', 'rock', 'shore', 'far')
def _thick(look_down): return .1 if not look_down else 6. if look_down is True else float(look_down)
def setup(sc, look_down=False, rim=8.):
    lake = bpy.data.objects.get('lake')
    if lake:
        c = bpy.data.collections.get('not_the_lake') or bpy.data.collections.new('not_the_lake')
        if lake.name not in c.objects: c.objects.link(lake)
        c.collection_objects[0].light_linking.link_state = 'EXCLUDE'
        for o in bpy.data.objects:
            if o.type == 'LIGHT' and o.data.type in ('POINT', 'SPOT', 'AREA') and o.light_linking.receiver_collection is None: o.light_linking.receiver_collection = c
        for o in bpy.data.objects:
            if o.type == 'MESH' and not o.name.startswith(FAR): o.hide_probe_sphere = True
    m, l = bpy.data.materials.get('mist_in_the_mirror'), bpy.data.objects.get('mist_light')
    if m and l: e = l.data.energy; c, k = ((.044, .052, .092), e / .30) if e > .06 else ((.021, .0256, .043), e / .030); m.node_tree.nodes['glow'].inputs[0].default_value = (*[v * k for v in c], 1.)      # as bright as the real mist was measured in the gorge at the blue hour and at night
    elif m and bpy.data.objects.get('mist_in_the_mirror'): bpy.data.objects['mist_in_the_mirror'].hide_render = True
    sc.eevee.ray_tracing_options.screen_trace_thickness = _thick(look_down)
    if rim: sc.eevee.use_overscan = True; sc.eevee.overscan_size = rim
def pose(t, rings=(), look_down=None):
    out = []
    if look_down is not None: R = bpy.context.scene.eevee.ray_tracing_options; R.screen_trace_thickness = _thick(look_down); out.append((bpy.context.scene, 'eevee.ray_tracing_options.screen_trace_thickness'))
    for m in bpy.data.materials:
        n = m.node_tree and m.name.split('.')[0] in MATERIALS and m.node_tree.nodes.get('time')
        if n: n.outputs[0].default_value = t; out.append((n.outputs[0], 'default_value'))
    m = bpy.data.materials.get('lake')
    if m:
        live = [r for r in rings if 0 <= t - r[2] < 9.][-6:]
        for i in range(6):
            a, b = m.node_tree.nodes[f'ring_{i}'], m.node_tree.nodes[f'ring_{i}_strength']; x, y, t0, k = live[i] if i < len(live) else (0., 0., -1e4, 0.)
            for s, v in zip(a.inputs, (x, y, t0)): s.default_value = v; out.append((s, 'default_value'))
            b.outputs[0].default_value = k; out.append((b.outputs[0], 'default_value'))
    fr = bpy.data.objects.get('lake_boat')
    if fr:      # the water round the boat swings with her
        try: import anim_cherry as C; M = C.afloat(t); fr.location = (M.translation.x, M.translation.y, 0.); fr.rotation_euler.z = M.to_euler('XYZ').z
        except Exception: pass
        out += [(fr, 'location'), (fr, 'rotation_euler')]; n = m and m.node_tree.nodes.get('boat_turn')
        if n: n.outputs[0].default_value = fr.rotation_euler.z; out.append((n.outputs[0], 'default_value'))
    for o in bpy.data.objects:      # petals adrift: every raft has its own slow way (numbers written on it by lake.py)
        if o.name.startswith('raft_') and 'home' in o:
            x, y, a = o['home']; k = o['way']; o.location = (x + k[0] * t + .05 * math.sin(.31 * t + k[2]), y + k[1] * t + .05 * math.cos(.27 * t + k[2]), 0.); o.location.z = .003 + (0. if o.get('flat') else level(o.location.x, o.location.y, t)); o.rotation_euler = (.012 * math.sin(2.3 * t + k[2]), .012 * math.sin(1.7 * t + 2 * k[2]), a + k[3] * t); out += [(o, 'location'), (o, 'rotation_euler')]
    return out
