"""THE ROOM, for the stage. Everything here either sets a state or keys something at a frame; nothing depends on what was called before (except that load() comes first).
    import room; room.load(sc); room.state(sc, 'NIGHT'); room.lamps(sc, 1); room.beam(sc, [(40, 160)]); room.settings(sc)
Measures: plan_room.py (the same numbers as PLAN.md)."""
import math, os, sys
import bpy
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE) if HERE not in sys.path else None
import plan_room as P
BLEND = os.path.join(HERE, 'room.blend'); STEP, MOD = P.STEP, 2.6
WARM, COLD, BLUE = (1.0, .66, .39), (.80, .90, 1.0), (.36, .58, 1.0)                              # the lamps, the searching light, the night in the windows
FIXED = ['shell', 'door_w', 'door_e', 'radiator', 'marks']; THINGS = ['bed', 'bed_slept', 'bed_made', 'desk', 'chair', 'chair_2', 'shelf', 'books', 'lamp_desk', 'lamp_pendant', 'lamp_bed', 'rug', 'small', 'coat', 'hook', 'wall_clock', 'wall_clock_hands', 'forgotten_pin']
SEEN = dict(NIGHT=['bed', 'bed_slept', 'desk', 'chair', 'shelf', 'books', 'lamp_desk', 'lamp_pendant', 'lamp_bed', 'rug', 'small', 'coat', 'hook', 'wall_clock', 'wall_clock_hands'], WHITE=['bed', 'bed_made', 'desk', 'chair', 'shelf', 'lamp_pendant', 'forgotten_pin'], MORNING=['bed', 'bed_made', 'desk', 'chair', 'shelf', 'lamp_pendant', 'forgotten_pin'],
    LESS_1=['bed', 'bed_slept', 'desk', 'chair', 'shelf', 'books', 'lamp_pendant', 'lamp_bed', 'rug', 'coat', 'hook', 'wall_clock', 'wall_clock_hands'], LESS_2=['bed', 'desk', 'chair', 'shelf', 'lamp_pendant', 'lamp_bed', 'hook', 'wall_clock'], LESS_3=['bed', 'lamp_pendant'], LESS_4=['forgotten_pin'])
GONE = dict(LESS_3=['radiator'], LESS_4=['radiator'])                                       # fixed things that go too
BURN = dict(NIGHT=(1, 1, 1), LESS_1=(0, 1, 1), LESS_2=(0, 1, .6), LESS_3=(0, 1, 0), LESS_4=(0, 0, 0), WHITE=(0, 0, 0), MORNING=(0, 0, 0))   # desk, pendant, bed lamp
NIGHT_SKY = 26.0                                                                            # the cold light of the night through each window; 0 = none
WATT = dict(desk=30.0, pendant=42.0, bed=7.0)                                               # full power of the three lamps
def O(name):
    """the scene's own object of that name (a linked one can have the same name)"""
    return bpy.data.objects.get((name, None)) or bpy.data.objects.get(name)
def CO(name): return bpy.data.collections.get((name, None)) or bpy.data.collections.get(name)
def _key(id_, path, value, f):
    setattr(id_, path, value); id_.keyframe_insert(path, frame=f)
def _coll(name, parent): c = bpy.data.collections.get(name) or bpy.data.collections.new(name); parent.children.link(c) if c.name not in parent.children else None; return c
def _light(name, kind, coll, loc=(0, 0, 0), aim=None, **k):
    o = O(name)
    if o is None: o = bpy.data.objects.new(name, bpy.data.lights.new(name, kind)); coll.objects.link(o)
    o.location = loc
    if aim is not None: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y')
    for a, v in k.items():
        if hasattr(o.data, a): setattr(o.data, a, v)
    return o
# ---------------------------------------------------------------- load, states
def load(sc, link=True):
    """brings the room into the scene. link=True: meshes, materials and pictures stay in room.blend, the objects are the scene's own (so they can be keyed). link=False: everything is copied into the scene"""
    if CO('room') is None:
        with bpy.data.libraries.load(BLEND, link=link, relative=bool(bpy.data.filepath)) as (a, b): b.collections = [n for n in a.collections if n in ('room', 'modules')]
        if link:
            todo = [c for c in b.collections if c]; allc = []
            for c in todo: allc.append(c); allc += list(c.children_recursive)
            allc = [c.make_local() or c for c in allc]; mine = [o.make_local() or o for o in {o for c in allc for o in c.objects}]
            for o in mine:                                                                  # flap and frame hang on the scene's own door, not on the one in the file
                if o.parent and o.parent.library: p = bpy.data.objects.get((o.parent.name, None)); inv = o.matrix_parent_inverse.copy(); o.parent = p; o.matrix_parent_inverse = inv
    r = CO('room'); r.name not in sc.collection.children and sc.collection.children.link(r); L = _coll('room_light', sc.collection)
    from mathutils import Matrix as M_
    z = P.DESK['z']; _light('L_pendant', 'POINT', L, (0, 0, 1.940), energy=WATT['pendant'], color=WARM, shadow_soft_size=.030); _light('L_desk', 'SPOT', L, DESK_BULB, aim=DESK_AIM, energy=WATT['desk'], color=WARM, shadow_soft_size=.028, spot_size=math.radians(128), spot_blend=.55); _light('L_bed', 'SPOT', L, (-2.375, -1.50, 1.385), aim=(-2.20, -1.50, .60), energy=WATT['bed'], color=WARM, shadow_soft_size=.022, spot_size=math.radians(140), spot_blend=.6)
    O('floor').location.z = .0025                                                           # the sand of the shore lies up to 2 mm above 0 under the room and came through the boards (shot mail)
    for n in ('glass_w', 'glass_e'): O(n).hide_probe_volume = True                         # for the baking of the probe a pane is as thick as a wall
    mirror(sc); state(sc, 'NIGHT'); return r
DESK_BULB, DESK_AIM = (-.951, 1.752, 1.325), (-1.17, 1.62, .74)
def _layer(sc, name):
    def find(l): return l if l.collection.name == name else next((q for q in (find(c) for c in l.children) if q), None)
    return find(sc.view_layers[0].layer_collection)
def show(sc, name, there=True):
    """one collection of things on or off (for a whole shot)"""
    l = _layer(sc, name);
    if l is not None: l.exclude = not there
def state(sc, name):
    """NIGHT, WHITE, MORNING, LESS_1 .. LESS_4: which things are there, which lamps burn. The marks they leave are always there, under them"""
    for n in FIXED: show(sc, n, n not in GONE.get(name, []))
    for n in sorted(THINGS, key=lambda n: n.startswith('bed_')): show(sc, n, n in SEEN[name])
    d, p, b = BURN[name]; _lamps_now(d, p, b); sc['room_state'] = name
    w = sc.world or bpy.data.worlds.new('room_world'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.bl_idname == 'ShaderNodeBackground'); bg.inputs[0].default_value = (.10, .18, .36, 1); bg.inputs[1].default_value = .012
    for n in ('beam_spot', 'beam_red', 'beam_blue', 'beam_back_a', 'beam_back_b', 'white_sun', 'white_sky_w', 'white_sky_e', 'white_fill_w', 'white_fill_e', 'morning_sun', 'morning_sky_w', 'morning_sky_e', 'morning_fill_w', 'morning_fill_e', 'night_sky_w', 'night_sky_e', 'night_fill_w', 'night_fill_e', 'outside', 'haze'):
        if O(n): O(n).hide_render = O(n).hide_viewport = True
    if name not in ('WHITE', 'MORNING'): _sky('night', NIGHT_SKY, BLUE)
    for n in ('night', 'white', 'morning'):
        o = O('probe_' + n)
        if o: o.hide_render = o.hide_viewport = n != {'WHITE': 'white', 'MORNING': 'morning'}.get(name, 'night')
LAMP_COLL = ('lamp_desk', 'lamp_pendant', 'lamp_bed')
LAMP = dict(desk=('L_desk', ('desklamp', 'desklamp_bulb')), pendant=('L_pendant', ('pendant_shade', 'pendant_bulb')), bed=('L_bed', ('bedlamp_shade', 'bedlamp_bulb')))
def _lamps_now(*lv):
    for (k, (l, obs)), v in zip(LAMP.items(), lv):
        if O(l): O(l).data.energy = WATT[k] * v; O(l).hide_render = v <= 0
        for n in obs:
            if O(n): O(n).color = (v, v, v, 1)
def lamps(sc, f, desk=1, pendant=1, bed=1):
    """keys the three lamps at frame f, 0..1: light, bulb and shade together"""
    for (k, (l, obs)), v in zip(LAMP.items(), (desk, pendant, bed)):
        if O(l): O(l).hide_render = False; _key(O(l).data, 'energy', WATT[k] * v, f)
        for n in obs:
            if O(n): _key(O(n), 'color', (v, v, v, 1), f)
    p = O('probe_night')
    if p: _key(p.data, 'intensity', max(.02, .30 * desk + .55 * pendant + .15 * bed), f)
# ---------------------------------------------------------------- the searching light
SRC, SRC_H, EDGE = 29.0, 2.03, 50.5                                                         # how far away and how high the light stands; the angle at which it leaves the wall
_beams = []
def _planes(cx):
    """the edges the light has to pass, (y, left, right): room side of the wall, the bead, the sash"""
    h = P.WIN_W / 2; return [(P.Y - .02, cx - h, cx + h), (P.Y + .084, cx - h + .015, cx + h - .015), (P.Y + .085, cx - h + .048, cx + h - .048), (P.Y + P.WALL - .004, cx - h + .048, cx + h - .048)]
def _source(a): return (-SRC * math.sin(math.radians(a)), P.Y + SRC * math.cos(math.radians(a)), SRC_H)
def _patch(cx, a, y=-P.Y):
    """left and right edge of one window's light on the plane y, for the light's angle a (degrees, + = the patch lies east of its window)"""
    sx, sy, _ = _source(a); f = lambda x, yy: sx + (x - sx) * (y - sy) / (yy - sy); return max(f(l, yy) for yy, l, r in _planes(cx)), min(f(r, yy) for yy, l, r in _planes(cx))
def angle(f):
    """where the light looks at frame f (degrees), None between the passes"""
    for f0, f1 in _beams:
        if f0 <= f <= f1: return -EDGE + 2 * EDGE * (f - f0) / (f1 - f0)
def patches(f):
    """[(x left, x right), (x left, x right)] of the two window lights on the south wall at frame f: first the one from the west window, which follows, then the one from the east window, which leads. The place behind a light that travels east is its LEFT edge. [] between the passes"""
    a = angle(f); return [] if a is None else [_patch(cx, a) for cx in P.WIN_X]
def beam(sc, passes, back=True, haze=.030, watt=46000.0, shafts=7.0, fringe=.05):
    """a cold light comes nearly level through both windows and its two patches travel along the south wall from west to east, once in every (f0, f1). back: the light the wall throws into the room. haze: how thick the air is; shafts: how much brighter than in truth the beam shows in it; fringe: degrees between its three colours (0 = white edges)"""
    global _beams; _beams = [tuple(p) for p in passes]; L = CO("room_light"); S3 = [_light(n, 'SPOT', L, _source(0), color=tuple(c if k == i else 0.0 for k, c in enumerate(COLD)), shadow_soft_size=.085, spot_size=math.radians(10.5), spot_blend=.10, use_shadow=True, shadow_maximum_resolution=.0016) for i, n in enumerate(('beam_red', 'beam_spot', 'beam_blue'))]
    for s in S3: s.hide_render = s.hide_viewport = False; s.rotation_mode = 'QUATERNION'; s.data.volume_factor = shafts
    s = S3[1]
    backs = [_light(n, 'AREA', L, (0, -1.9, 1.4), aim=(0, 2, 1.2), color=COLD, shape='RECTANGLE', size=1.35, size_y=1.25, use_shadow=True) for n in ('beam_back_a', 'beam_back_b')]
    for b in backs: b.hide_render = b.hide_viewport = not back; b.data.specular_factor = .25
    first = min(p[0] for p in passes); [_key(q.data, 'energy', 0.0, first - 1) for q in S3]; [_key(b.data, 'energy', 0.0, first - 1) for b in backs]
    for f0, f1 in passes:
        for f in range(int(f0), int(f1) + 1):
            a = angle(f)
            for s_, off in zip(S3, (-fringe, 0.0, fringe)): p = Vector(_source(a + off)); q = (Vector((0, P.Y + .08, 1.49)) - p).to_track_quat('-Z', 'Y'); s_.location = p; s_.rotation_quaternion = q; s_.keyframe_insert('location', frame=f); s_.keyframe_insert('rotation_quaternion', frame=f); _key(s_.data, 'energy', watt, f)
            for b, cx in zip(backs, P.WIN_X):
                l, r = _patch(cx, a); l, r = max(l, -P.X), min(r, P.X); w = max(0.0, r - l); b.location = ((l + r) / 2 if w else max(-P.X, min(P.X, l)), -P.Y + .10, 1.42); b.keyframe_insert('location', frame=f); b.data.size = max(.05, w); b.data.keyframe_insert('size', frame=f); _key(b.data, 'energy', 9.0 * w / 1.3 * math.cos(math.radians(a)) ** 1.5, f)
        for q in S3 + backs: _key(q.data, 'energy', 0.0, int(f1) + 1); _key(q.data, 'energy', 0.0, int(f0) - 1)
    air(sc, haze); return s
def air(sc, density=.030):
    """haze in the room, so that light has a body. 0 = clear (and cheap)"""
    o = O('haze')
    if o is None:
        me = bpy.data.meshes.new('haze'); x, y, z = P.X - .01, P.Y - .01, P.Z - .01; me.from_pydata([(sx * x, sy * y, z * q) for q in (0.004, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); o = bpy.data.objects.new('haze', me); CO("room_light").objects.link(o); m = bpy.data.materials.get('haze')
        if m is None: import mats; m = mats.haze()
        me.materials.append(m); o.hide_probe_volume = True; o.display_type = 'WIRE'
    m = o.data.materials[0]; next(n for n in m.node_tree.nodes if n.bl_idname == 'ShaderNodeVolumeScatter').inputs['Density'].default_value = density; o.hide_render = o.hide_viewport = density <= 0; sc.eevee.use_volumetric_shadows = density > 0; return o
# ---------------------------------------------------------------- the light that stands still, and the morning
def _outside(sc, plate=None, colour=(1, 1, 1), strength=1.0, low=None):
    """what one sees through the windows: a big picture of the view to the north (as the shore renders it: from (0, 1, 1.4), 100 degrees wide, twice as wide as high) or a plain gradient"""
    o = O('outside'); d = 30.0; w = 2 * d * math.tan(math.radians(50)); h = w / 2
    if o is None: me = bpy.data.meshes.new('outside'); me.from_pydata([(-w / 2, 1 + d, 1.4 - h / 2), (w / 2, 1 + d, 1.4 - h / 2), (w / 2, 1 + d, 1.4 + h / 2), (-w / 2, 1 + d, 1.4 + h / 2)], [], [(0, 1, 2, 3)]); l = me.uv_layers.new(name='map'); [setattr(l.data[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; o = bpy.data.objects.new('outside', me); CO("room_light").objects.link(o); o.visible_shadow = False; me.materials.append(bpy.data.materials.new('outside'))
    m = o.data.materials[0]; m.use_nodes = True; t = m.node_tree; t.nodes.clear(); out, e, u = t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeUVMap'); u.uv_map = 'map'; t.links.new(e.outputs[0], out.inputs[0]); e.inputs[1].default_value = strength
    if plate: i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(plate, check_existing=True); t.links.new(u.outputs[0], i.inputs[0]); t.links.new(i.outputs[0], e.inputs[0])
    elif low: s, r = t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeValToRGB'); t.links.new(u.outputs[0], s.inputs[0]); t.links.new(s.outputs[1], r.inputs[0]); t.links.new(r.outputs[0], e.inputs[0]); cr = r.color_ramp; cr.elements[0].position, cr.elements[0].color = 0, (*low[0], 1); cr.elements[1].position, cr.elements[1].color = 1, (*low[-1], 1); [setattr(cr.elements.new(p), 'color', (*c, 1)) for p, c in low[1:-1]]
    else: e.inputs[0].default_value = (*colour, 1)
    o.hide_render = o.hide_viewport = False; return o
def _past_sashes(o):
    """the sky stands right behind the window: the bars would hide all of it from the shadow maps, so they do not count for it"""
    c = bpy.data.collections.get('sky_passes') or bpy.data.collections.new('sky_passes')
    for n in ('window_w', 'window_e', 'glass_w', 'glass_e'):
        if O(n) and n not in c.objects: c.objects.link(O(n))
    for q in c.collection_objects: q.light_linking.link_state = 'EXCLUDE'
    o.light_linking.blocker_collection = c; o.light_linking.receiver_collection = c
SHARE = .60                                                                                 # so much of the light of the windows casts shadows (they are what makes grain); the rest comes from the same place without any
def _sky(prefix, energy, colour):
    L = CO("room_light")
    for n, cx in zip('we', P.WIN_X):
        for kind, share, sh in (('sky', SHARE, True), ('fill', 1 - SHARE, False)):
            o = _light(f'{prefix}_{kind}_{n}', 'AREA', L, (cx, P.Y + .19, 1.49), aim=(cx, -P.Y, 1.0), energy=energy * share, color=colour, shape='RECTANGLE', size=1.28, size_y=1.24, use_shadow=sh); o.hide_render = o.hide_viewport = False; o.data.specular_factor = .6 if sh else 0.0; _past_sashes(o)
def _sun(name, azimuth, height, energy, colour, soft):
    """azimuth: 0 = from the north, + = from the east side; height above the horizon"""
    a, e = math.radians(azimuth), math.radians(height); d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))); o = _light(name, 'SUN', CO("room_light"), tuple(d * 8), aim=(0, 0, 0), energy=energy, color=colour, angle=math.radians(soft), use_shadow=True, shadow_maximum_resolution=.0015); o.hide_render = o.hide_viewport = False; return o
def white_light(sc, azimuth=0.0, height=14.0, strength=1.0, haze=.012):
    """the light stands still: straight in from the north, 14 degrees high. azimuth turns it (+ = it comes from the east side, so its patches lie further west)"""
    _sun('white_sun', azimuth, height, 15.0 * strength, (1.0, .925, .81), .55); _sky('white', 135.0 * strength, (.985, .985, 1.0)); _outside(sc, colour=(1, 1, 1), strength=30.0); air(sc, haze); w = sc.world.node_tree.nodes; next(n for n in w if n.bl_idname == 'ShaderNodeBackground').inputs[1].default_value = .4
def morning_light(sc, plate=None, strength=1.0):
    """an early winter morning: even, soft, a little warm sun low from the east side; the sea in the windows (plate = the picture of the shore)"""
    _sun('morning_sun', 58.0, 9.0, 4.7 * strength, (1.0, .80, .61), .8); _sky('morning', 34.0 * strength, (.74, .85, 1.0)); _outside(sc, plate, strength=1.6, low=[(.10, .13, .15), (.485, (.17, .22, .25)), (.4995, (.24, .29, .32)), (.5005, (.95, .74, .56)), (.56, (.72, .74, .74)), (.40, .52, .68)]); air(sc, .006)
# ---------------------------------------------------------------- doors, flap
def door(sc, which, f, degrees):
    """which = 'east' (the front door, with the slot) or 'west'; both open into the room. 0 = shut"""
    o = O('door_' + which); s = -1 if which == 'east' else 1; o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, s * math.radians(degrees)); o.keyframe_insert('rotation_euler', frame=f)
def flap(sc, f, degrees):
    """the brass flap of the slot, + = it lifts into the room. 0 = shut, about 75 when a thick letter comes through"""
    o = O('slot_flap'); o.rotation_mode = 'XYZ'; o.rotation_euler = (0, math.radians(degrees), 0); o.keyframe_insert('rotation_euler', frame=f)
# ---------------------------------------------------------------- without end, and one behind the other
def _instance(sc, name, coll, x, into):
    e = O(name)
    if e is None: e = bpy.data.objects.new(name, None); into.objects.link(e)
    e.instance_type = 'COLLECTION'; e.instance_collection = CO(coll); e.location = (x, 0, 0); e.empty_display_size = .1; return e
def desk_at(k): """middle of desk k of the row, at its top"""; return Vector((P.DESK['x'] + MOD * k, P.DESK['y'], P.DESK['z']))
def _own_lights_off():
    """the lamps and windows of the room itself, when it stands in a row or a chain that has its own"""
    for q in ('L_desk', 'L_pendant', 'L_bed', 'night_sky_w', 'night_sky_e', 'night_fill_w', 'night_fill_e'):
        if O(q): O(q).hide_render = O(q).hide_viewport = True
def endless(sc, n, west=2, shadows=10, lamp=True, sky=.55):
    """the row: walls, floor and ceiling n times to the east (and `west` times to the west), no end walls; a desk, a chair, a lamp every 2.6 m. The room itself is hidden. shadows: how many lamps cast shadows of things. lamp=False leaves every desk without a lamp and without its light (for the lamps with faces). sky: how strong the cold night comes in"""
    show(sc, 'room', False); c = _coll('row', sc.collection); L = CO("room_light")
    for k in range(-west, n):
        a = 'mod_a' if k % 2 == 0 else 'mod_b'; _instance(sc, f'row_shell_{k}', a, MOD * k if k % 2 == 0 else MOD * (k - 1), c)
        for q in ('desk', 'chair', 'radiator')[:2]: _instance(sc, f'row_{q}_{k}', q, MOD * k, c)
        for part in (LAMP['desk'][1] + ('desklamp_foot',)) if lamp else ():
            src = O(part)
            if src and O(f'row_{part}_{k}') is None: o = bpy.data.objects.new(f'row_{part}_{k}', src.data); c.objects.link(o); o.matrix_world = Matrix.Translation((MOD * k, 0, 0)) @ src.matrix_world; o.color = (1, 1, 1, 1); o.visible_shadow = src.visible_shadow
        if not lamp: continue
        l = _light(f'row_light_{k}', 'SPOT', c, Vector(DESK_BULB) + Vector((MOD * k, 0, 0)), aim=Vector(DESK_AIM) + Vector((MOD * k, 0, 0)), energy=WATT['desk'], color=WARM, shadow_soft_size=.028, spot_size=math.radians(128), spot_blend=.55, use_shadow=True, shadow_maximum_resolution=.002 if k < shadows else .02)
    for k in range(-west, n):                                                                # the cold night in every window, and what the wall throws back when the light passes (row_beam); one long light would only reach the middle of the row
        x = P.DESK['x'] + MOD * k; w = _light(f'row_sky_{k}', 'AREA', c, (x, P.Y - .05, 1.55), aim=(x, -P.Y, .7), energy=14.3 * sky, color=BLUE, shape='RECTANGLE', size=1.2, size_y=1.15, use_shadow=False, use_custom_distance=True, cutoff_distance=6.5); w.data.specular_factor = 0
    for k in range(-west, n) if lamp else (): b = _light(f'row_bounce_{k}', 'POINT', c, (P.DESK['x'] + .10 + MOD * k, .95, 1.15), energy=WATT['desk'] * .24, color=(1.0, .69, .43), shadow_soft_size=.35, use_shadow=False); b.data.specular_factor = 0
    _own_lights_off()
    return c
def row_beam(sc, passes, strength=1.0):
    """the searching light in the row: through all windows at once, the patches of all of them travel along the south wall together. row_patch(k, f) tells where the one of window k is (here the light is parallel, so patches(f) of the room does not fit)"""
    global _beams; _beams = [tuple(p) for p in passes]; L = CO('room_light'); s = _light('row_beam', 'SUN', L, (0, 8, 2), color=COLD, angle=math.radians(.55), use_shadow=True, shadow_maximum_resolution=.001); s.rotation_mode = 'QUATERNION'; s.hide_render = s.hide_viewport = False
    K_ = [int(o.name.rsplit('_', 1)[1]) for o in bpy.data.objects if o.name.startswith('row_sky_')]; W_ = [_light(f'row_back_{k}', 'AREA', CO('row'), (P.DESK['x'] + MOD * k, -P.Y + .12, 1.4), aim=(P.DESK['x'] + MOD * k, 2, 1.2), color=COLD, shape='RECTANGLE', size=1.25, size_y=1.2, use_shadow=False, use_custom_distance=True, cutoff_distance=6.5) for k in K_]
    for w in W_: w.data.specular_factor = 0
    for f0, f1 in passes:
        for q in [s] + W_: _key(q.data, 'energy', 0.0, int(f0) - 1); _key(q.data, 'energy', 0.0, int(f1) + 1)
        for f in range(int(f0), int(f1) + 1): a = math.radians(angle(f)); s.rotation_quaternion = Vector((math.sin(a), -math.cos(a), -.018)).to_track_quat('-Z', 'Y'); s.keyframe_insert('rotation_quaternion', frame=f); _key(s.data, 'energy', 6.5 * strength, f); [_key(w.data, 'energy', 9.0 * strength * math.cos(a), f) for w in W_]
    return s
def row_patch(k, f):
    """(x left, x right) of the light of window k of the row on the south wall at frame f, None between the passes"""
    a = angle(f)
    if a is None: return None
    t = math.tan(math.radians(a)); cx = P.DESK['x'] + MOD * k; return max(l + (y + P.Y) * t for y, l, r in _planes(cx)), min(r + (y + P.Y) * t for y, l, r in _planes(cx))
def row_lamp(sc, k, f, level):
    """lamp k of the row at frame f, 0..1"""
    _key(O(f'row_light_{k}').data, 'energy', WATT['desk'] * level, f); _key(O(f'row_bounce_{k}').data, 'energy', WATT['desk'] * .24 * level, f)
    for part in LAMP['desk'][1]:
        if O(f'row_{part}_{k}'): _key(O(f'row_{part}_{k}'), 'color', (level, level, level, 1), f)
def chain(sc, states, open_=104.0, sky=1.0):
    """rooms one behind the other to the east every 5.36 m, each in its own state, the doors between them open, the front door at the end of the last. The room itself is hidden; door(sc, 'east', ..) and flap() move the front door of the last"""
    show(sc, 'room', False); sc['chain_states'] = ' '.join(states); c = _coll('chain', sc.collection); L = CO("room_light"); n = len(states); o = O('door_west'); o.rotation_mode = 'XYZ'; o.rotation_euler = (0, 0, math.radians(open_))
    for k, st in enumerate(states):
        x = STEP * k; parts = ['shell_body', 'shell_wall_e', 'shell_west', 'marks'] + (['shell_east', 'door_e'] if k == n - 1 else []) + (['door_w'] if k else []) + [q for q in FIXED if q == 'radiator' and q not in GONE.get(st, [])] + [q for q in SEEN[st]]
        for q in parts: q not in LAMP_COLL and _instance(sc, f'chain_{k}_{q}', q, x, c)
        for q in [q for q in parts if q in LAMP_COLL]:
            for src in CO(q).objects:
                if O(f'chain_{k}_{src.name}') is None: o_ = bpy.data.objects.new(f'chain_{k}_{src.name}', src.data); c.objects.link(o_); o_.location = src.location + Vector((x, 0, 0)); o_.rotation_euler = src.rotation_euler; o_.color = (1, 1, 1, 1); o_.visible_shadow = src.visible_shadow
        d, p, b = BURN[st]
        for (key, v), src in zip((('desk', d), ('pendant', p), ('bed', b)), ('L_desk', 'L_pendant', 'L_bed')):
            if v: s = O(src); l = bpy.data.objects.new(f'chain_{k}_{src}', s.data.copy()); c.objects.link(l); l.location = s.location + Vector((x, 0, 0)); l.rotation_mode = 'QUATERNION'; l.rotation_quaternion = s.rotation_quaternion if s.rotation_mode == 'QUATERNION' else s.rotation_euler.to_quaternion(); l.data.energy = WATT[key] * v; l.data.shadow_maximum_resolution = .002 if k < 2 else .006
    for k, st in enumerate(states):
        d, p, b = BURN[st]
        q = _light(f'chain_{k}_bounce', 'POINT', c, (STEP * k, -.2, 1.15), energy=WATT['pendant'] * .34 * p, color=(1.0, .70, .45), shadow_soft_size=.6, use_shadow=False, use_custom_distance=True, cutoff_distance=4.0); q.data.specular_factor = 0
        q = _light(f'chain_{k}_cold', 'POINT', c, (STEP * k, .5, 1.35), energy=9.0 * sky, color=BLUE, shadow_soft_size=.6, use_shadow=False, use_custom_distance=True, cutoff_distance=4.0); q.data.specular_factor = 0
        for n_, cx in zip('we', P.WIN_X): q = _light(f'chain_{k}_sky_{n_}', 'AREA', c, (STEP * k + cx, P.Y - .03, 1.49), aim=(STEP * k + cx, -P.Y, .9), energy=22.0 * sky, color=BLUE, shape='RECTANGLE', size=1.2, size_y=1.15, use_shadow=True, shadow_maximum_resolution=.01); q.data.specular_factor = .4
    if O('chain_0_door_shut') is None: q = bpy.data.objects.new('chain_0_door_shut', O('door_west').data); c.objects.link(q); q.location = O('door_west').location
    _own_lights_off()
    return c
def chain_lamps(sc, k, f, level):
    """the lamps of room k of the chain at frame f, 0..1: lights, bulbs and shades. The cold light of its windows stays"""
    for (key, (src, obs)), v in zip(LAMP.items(), BURN[sc['chain_states'].split()[k]]):
        l = O(f'chain_{k}_{src}')
        if l: _key(l.data, 'energy', WATT[key] * v * level, f)
        for n in obs:
            q = O(f'chain_{k}_{n}')
            if q: _key(q, 'color', (v * level,) * 3 + (1,), f)
        if key == 'pendant' and O(f'chain_{k}_bounce'): _key(O(f'chain_{k}_bounce').data, 'energy', WATT['pendant'] * .34 * v * level, f)
def _there(names, f, yes):
    for n in names:
        if O(n): [_key(O(n), p, not yes, f) for p in ('hide_render', 'hide_viewport')]
def panes(sc, f, there):
    """white behind the panes, right in the wall: stands for the light outside when other rooms lie there"""
    if O('pane_light') is None:
        me = bpy.data.meshes.new('pane_light'); V = [(cx + sx * P.WIN_W / 2, P.Y + P.WALL - .003, z) for cx in P.WIN_X for sx, z in ((-1, P.SILL), (1, P.SILL), (1, P.HEAD), (-1, P.HEAD))]; me.from_pydata(V, [], [(0, 1, 2, 3), (4, 5, 6, 7)]); o = bpy.data.objects.new('pane_light', me); CO('room_light').objects.link(o); o.visible_shadow = False; o.hide_probe_volume = True; m = bpy.data.materials.new('pane_light'); me.materials.append(m); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e, q = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial'); e.inputs[1].default_value = 30.0; t.links.new(e.outputs[0], q.inputs[0])
    _there(['pane_light'], f, there)
def ceiling(sc, f, there):
    """the room with or without its ceiling (and pendant lamp) from frame f on. Without it one sees the raw tops of the walls: ends of the boards, lath and plaster, the plate with the clean places of the joists"""
    _there(('ceiling', 'core_top', 'pendant_cord', 'pendant_shade', 'pendant_bulb'), f, there); _there(['wall_tops'], f, not there); panes(sc, f, not there)
    if O('outside'): _there(['outside'], f, there)
    if O('haze') and not O('haze').hide_render: _there(['haze'], f, there)          # seen from above the haze would lie as a veil on this one room only
    w = next((n for n in sc.world.node_tree.nodes if n.bl_idname == 'ShaderNodeBackground'), None) if sc.world and sc.world.use_nodes else None
    if w:                                                                                   # without a ceiling a pale sky lies on the tops of the walls
        if 'sky_was' not in sc: sc['sky_was'] = [*w.inputs[0].default_value[:3], w.inputs[1].default_value]
        q = list(sc['sky_was']) if there else [.80, .87, 1.0, 1.15]; w.inputs[0].default_value = (*q[:3], 1); w.inputs[1].default_value = q[3]; w.inputs[0].keyframe_insert('default_value', frame=f); w.inputs[1].keyframe_insert('default_value', frame=f)
        if not there: w.inputs[0].default_value = (*list(sc['sky_was'])[:3], 1); w.inputs[1].default_value = sc['sky_was'][3]; w.inputs[0].keyframe_insert('default_value', frame=max(0, f - 1)); w.inputs[1].keyframe_insert('default_value', frame=max(0, f - 1))
    if not there: sc['no_ceiling'] = int(f)
GRID = (STEP, 2 * P.Y + P.WALL)                                                             # one room to the next when they lie wall to wall and share their walls: 5.36 x 4.16
def grid_at(i, j): """where room (i, j) of the grid lies (0, 0 = this one; i to the east, j to the north)"""; return Vector((GRID[0] * i, GRID[1] * j, 0))
def _fit_grid(sc):
    """the painted rooms do not feel a lamp. If somebody hangs one without shadow over everything (sky_of_all in white_b), they are drawn as the real room looks under it. Called by probe(), when the scene stands"""
    if O('grid_room') is None: return
    o = O('sky_of_all'); e = 0.0
    if o and not o.hide_render and not o.light_linking.receiver_collection:
        e = o.data.energy; a = o.data.animation_data
        if a and a.action: from bpy_extras import anim_utils; b = anim_utils.action_get_channelbag_for_slot(a.action, a.action_slot); e = max([e] + [k.co[1] for c in (b.fcurves if b else []) if c.data_path == 'energy' for k in c.keyframe_points])
    O('grid_room').material_slots[0].material.node_tree.nodes['from_above'].outputs[0].default_value = e / 1.5; print('NOTE painted rooms fitted to a light from above of', round(e, 2), flush=True)
def grid(sc, nx, ny, haze=1.0, white=(4.4, 4.35, 4.25), gain=1.0, f=None, edge=185.0):
    """rooms without end: the white room again and again round this one, wall to wall, nx to the east-west, ny to the north-south, seen from above (call ceiling(sc, f, False) before: from that frame on they are there). Light models with the light of the film in their picture (grid_bake.py): they need no lamp and throw no shadow.
    Beyond the nx x ny good ones stand lighter ones out to `edge` metres. haze: 1 = begins 9 m from under the camera, half white at 60 m, closed at 170; 0 = none; white: its colour"""
    c = _coll('grid', sc.collection); f = sc.get('no_ceiling', 1) if f is None else f
    if O('grid_room') is None:
        with bpy.data.libraries.load(os.path.join(HERE, 'grid.blend'), link=True, relative=bool(bpy.data.filepath)) as (a, b): b.objects = ['grid_room', 'grid_far', 'grid_panes']
        for o in b.objects: o = o.make_local() or o
    m = O('grid_room').material_slots[0].material; m = m if not m.library else m.copy(); [(setattr(O(n_).material_slots[0], 'link', 'OBJECT'), setattr(O(n_).material_slots[0], 'material', m)) for n_ in ('grid_room', 'grid_far', 'grid_panes')]; n = m.node_tree.nodes; n['reach'].outputs[0].default_value = 61.0 / haze if haze > 0 else 1e6; n['white'].outputs[0].default_value = (*white, 1); n['gain'].outputs[0].default_value = gain;
    good = [(i, j) for i in range(-(nx // 2), nx - nx // 2) for j in range(-(ny // 2), ny - ny // 2) if i or j]; mine = set(good) | {(0, 0)}; far_ = [(i, j) for i in range(-int(edge / GRID[0]), int(edge / GRID[0]) + 1) for j in range(-int(edge / GRID[1]), int(edge / GRID[1]) + 1) if (i, j) not in mine and math.hypot(i * GRID[0], j * GRID[1]) < edge]
    for name, cells in (('grid_room', good), ('grid_far', far_)):
        q = [grid_at(i, j) for i, j in cells]; p = O(name + 's')
        if not q: continue
        if p is None: p = bpy.data.objects.new(name + 's', bpy.data.meshes.new(name + 's')); c.objects.link(p); o = O(name); c.objects.link(o); o.parent = p
        p.data.clear_geometry(); p.data.from_pydata(q, [], []); p.instance_type = 'VERTS'; p.show_instancer_for_render = p.show_instancer_for_viewport = False; o = O(name)
        for k in (p, o): k.visible_shadow = False; k.hide_probe_volume = k.hide_probe_sphere = k.hide_probe_plane = True; [_key(k, h, v, e) for h in ('hide_render', 'hide_viewport') for e, v in ((max(0, f - 1), True), (f, False))]
    o = O('grid_panes'); c.objects.link(o) if o.name not in c.objects else None; o.location = grid_at(0, -1); o.visible_shadow = False; o.hide_probe_volume = o.hide_probe_sphere = True; [_key(o, h, v, e) for h in ('hide_render', 'hide_viewport') for e, v in ((max(0, f - 1), True), (f, False))]       # the windows of the room to the south lie in the thickness of the real wall: a picture of them stands before it
    if haze > 0 and O('grid_haze') is None:                                                  # beyond the last room: the same white, ground and sky in one
        me = bpy.data.meshes.new('grid_haze'); R_, N_ = 2400.0, 48; V = [(0, 0, -.05)] + [(R_ * math.cos(2 * math.pi * k / N_), R_ * math.sin(2 * math.pi * k / N_), z) for z in (-.05, 60.0) for k in range(N_)] + [(0, 0, 1500.0)]; F = [(0, 1 + k, 1 + (k + 1) % N_) for k in range(N_)] + [(1 + (k + 1) % N_, 1 + k, 1 + N_ + k, 1 + N_ + (k + 1) % N_) for k in range(N_)] + [(1 + N_ + (k + 1) % N_, 1 + N_ + k, 1 + 2 * N_) for k in range(N_)]; me.from_pydata(V, [], F); o = bpy.data.objects.new('grid_haze', me); c.objects.link(o); w = bpy.data.materials.new('grid_haze'); me.materials.append(w); w.use_nodes = True; t = w.node_tree; t.nodes.clear(); e, u = t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial'); e.inputs[0].default_value = (*white, 1); t.links.new(e.outputs[0], u.inputs[0]); o.visible_shadow = False; o.hide_probe_volume = o.hide_probe_sphere = True; [_key(o, h, v, e_) for h in ('hide_render', 'hide_viewport') for e_, v in ((max(0, f - 1), True), (f, False))]
    return c
# ---------------------------------------------------------------- baked bounce, settings of the pictures
def probe(sc, name, box=None, spacing=.24, samples=2048):
    """a light probe volume for one light (night, white, morning): made and baked with the scene as it stands. box = ((x0, y0, z0), (x1, y1, z1)) of the inside, the room's own if not given. A minute on the card at most"""
    lo, hi = box or ((-P.X, -P.Y, 0), (P.X, P.Y, P.Z)); o = O('probe_' + name)
    if o is None: d = bpy.data.lightprobes.new('probe_' + name, 'VOLUME'); o = bpy.data.objects.new('probe_' + name, d); CO("room_light").objects.link(o)
    d = o.data; pad = .06; lo, hi = [q - pad for q in lo], [hi[0] + pad, hi[1] + .22, hi[2] + pad]; size = [hi[i] - lo[i] for i in range(3)]; o.location = [(hi[i] + lo[i]) / 2 for i in range(3)]; o.scale = [s / 2 for s in size]; d.resolution_x, d.resolution_y, d.resolution_z = [max(4, int(round(s / spacing))) for s in size]; d.bake_samples = samples; d.capture_distance = 60.0; d.surfel_density = 22; d.clamp_indirect = 12.0
    if hasattr(d, 'escape_bias'): d.escape_bias = .08
    if hasattr(d, 'validity_threshold'): d.validity_threshold = .35
    for n in ('night', 'white', 'morning'):
        if O('probe_' + n): O('probe_' + n).hide_render = O('probe_' + n).hide_viewport = n != name
    h = O('haze'); was = h.hide_render if h else True
    if h: h.hide_render = h.hide_viewport = True
    import time; t = time.time(); bpy.context.view_layer.update()
    for q in sc.objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.lightprobe_cache_bake(subset='ACTIVE'); print('NOTE probe', name, 'baked in', round(time.time() - t, 1), 's', tuple((d.resolution_x, d.resolution_y, d.resolution_z)), flush=True)
    if h: h.hide_render = h.hide_viewport = was
    _fit_grid(sc); return o
def mirror(sc, where=(0, .1, 1.35), box=(P.X + .05, P.Y + .05, 1.40)):
    """a sphere probe in the middle of the room: what brass, glass and wet paint mirror when the thing itself is outside the picture"""
    o = O('probe_mirror')
    if o is None: d = bpy.data.lightprobes.new('probe_mirror', 'SPHERE'); o = bpy.data.objects.new('probe_mirror', d); CO("room_light").objects.link(o)
    d = o.data; d.influence_type = 'BOX'; d.influence_distance = 1.0; d.falloff = .05; o.location = where; o.scale = box; d.clip_start = .02; return o
def settings(sc, samples=32, size=(1920, 1080), exposure=0.0, blur=False):
    """how the pictures of this set are drawn"""
    r, e = sc.render, sc.eevee; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage = *size, 100; e.taa_render_samples = samples; r.use_motion_blur = blur; r.film_transparent = False; r.filter_size = 1.5; e.use_overscan = True; e.overscan_size = 3.0; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = exposure; sc.view_settings.gamma = 1.0
    e.use_raytracing = True; e.ray_tracing_method = 'SCREEN'; o = e.ray_tracing_options; o.resolution_scale = '2'; o.trace_max_roughness = .40; o.screen_trace_quality = .4; o.screen_trace_thickness = .08; o.use_denoise = o.denoise_spatial = o.denoise_temporal = o.denoise_bilateral = True
    e.use_fast_gi = True; e.fast_gi_method = 'GLOBAL_ILLUMINATION'; e.fast_gi_resolution = '2'; e.fast_gi_ray_count = 2; e.fast_gi_step_count = 8; e.fast_gi_distance = .9; e.fast_gi_quality = .3; e.fast_gi_bias = .05
    e.use_shadows = True; e.shadow_ray_count = 2; e.shadow_step_count = 6; e.shadow_pool_size = '1024'; e.shadow_resolution_scale = 1.0; e.light_threshold = .01; e.clamp_surface_indirect = 10.0; e.volumetric_tile_size = '8'; e.volumetric_samples = 64; e.volumetric_start, e.volumetric_end = .1, 60.0; e.volumetric_sample_distribution = .8; e.volumetric_shadow_samples = 32; e.use_volumetric_shadows = True
