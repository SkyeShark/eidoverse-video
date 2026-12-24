"""make_venue.py -- <release folder> <film|desktop|headset>: writes <release>/venue/venue_<level>.blend, a small file in which the whole place stands: all parts linked by relative paths, the lamps local (so that their shadows can be told what to care about), two skies to choose from, cameras, the film's look.
The skies here are made of Blender's own nodes. The film's sky came from the Eanpa sky engine and is not part of this folder."""
import bpy, json, math, os, sys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; OUT, LEVEL = A[:2]; V = os.path.join(OUT, 'venue'); P = os.path.join(V, LEVEL); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.name = 'cafe duet, ' + LEVEL; path = os.path.join(V, f'venue_{LEVEL}.blend'); bpy.ops.wm.save_as_mainfile(filepath=path)
sys.path.insert(0, os.path.join(OUT, 'scripts', 'venue')); sys.path.insert(0, os.path.join(OUT, 'scripts', 'venue', 'parts')); from dims import *
C = json.load(open(os.path.join(P, 'contents.json'))); part_of = {}
for part, d in C.items():
    for f in d['files']:
        with bpy.data.libraries.load(os.path.join(P, f), link=part != 'lights', relative=True) as (a, b): b.collections = [c for c in a.collections if c == f[:-6]]; assert b.collections, f
        for c in b.collections:
            sc.collection.children.link(c)
            for o in c.all_objects: part_of[o.name_full] = part
# ---- lamps: they throw the shadow of the building, not of the mountains; the picture is the same and three times as fast
near, noroof = bpy.data.collections.new('what lanterns throw a shadow of'), bpy.data.collections.new('what candles throw a shadow of')
for o in sc.collection.all_objects:
    q = part_of.get(o.name_full, '')
    if o.type == 'MESH' and q not in ('land', 'lake', 'air', 'life', 'steam', 'boat'): near.objects.link(o); q != 'roof' and noroof.objects.link(o)
for o in sc.collection.all_objects:
    if o.type == 'LIGHT' and o.library is None and o.data.type == 'POINT': o.light_linking.blocker_collection = noroof if o.data.energy < 60 else near; o.data.shadow_maximum_resolution = .002 if o.data.energy < 60 else .004
# ---- the lake: the mirror already shows the silk of the lanterns, so the lamps in them need not shine back from the water a second time; a rim round the picture is rendered too, so that reflections do not break off at its edge
lake = next((o for o in sc.collection.all_objects if o.name == 'lake'), None)
if lake:
    dry = bpy.data.collections.new('what the lamps shine on'); dry.objects.link(lake); dry.collection_objects[0].light_linking.link_state = 'EXCLUDE'
    for o in sc.collection.all_objects:
        if o.type == 'LIGHT' and o.library is None and o.data.type == 'POINT' and o.light_linking.receiver_collection is None: o.light_linking.receiver_collection = dry
sc.eevee.ray_tracing_options.screen_trace_thickness = .1; sc.eevee.use_overscan = True; sc.eevee.overscan_size = 8.
# ---- two skies
def sky(name, sun_height, strength, stars, tint):
    w = bpy.data.worlds.new(name); w.use_nodes = True; w.use_fake_user = True; t = w.node_tree; N, L = t.nodes, t.links; N.clear(); k = N.new('ShaderNodeTexSky')
    for kind in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING'):
        try: k.sky_type = kind; break
        except TypeError: pass
    k.sun_disc = False; k.sun_elevation = math.radians(max(-5., sun_height)); k.sun_rotation = math.radians(-34); m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.blend_type = 'MULTIPLY'; m.inputs[0].default_value = 1.; m.inputs[7].default_value = (*tint, 1); L.new(k.outputs[0], m.inputs[6])
    v, r, x, g = N.new('ShaderNodeTexVoronoi'), N.new('ShaderNodeValToRGB'), N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMix'); v.inputs['Scale'].default_value = 190.; L.new(x.outputs['Generated'], v.inputs['Vector']); r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = 0., (1, 1, 1, 1); r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = .055, (0, 0, 0, 1); L.new(v.outputs['Distance'], r.inputs[0])
    g.data_type = 'RGBA'; g.blend_type = 'ADD'; g.inputs[0].default_value = stars; L.new(m.outputs[2], g.inputs[6]); L.new(r.outputs[0], g.inputs[7]); b, o = N.new('ShaderNodeBackground'), N.new('ShaderNodeOutputWorld'); b.inputs[1].default_value = strength; L.new(g.outputs[2], b.inputs[0]); L.new(b.outputs[0], o.inputs[0]); return w
blue, night = sky('blue hour', -4.4, 1.6, .02, (.80, .92, 1.10)), sky('night', -5., .35, .30, (.62, .80, 1.25)); sc.world = blue
l = bpy.data.lights.new('moon', 'SUN'); l.color, l.energy, l.angle = (.62, .74, 1.), .22, math.radians(.6); o = bpy.data.objects.new('moon', l); h = math.radians(10.6); o.rotation_euler = Vector((0, math.cos(h), math.sin(h))).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)      # where it stood at 1:20 that night, seen from San Francisco: compass 278 is +Y here
# ---- cameras of the film (their first moment) and a walk round
CAM = {'lake': ((21., -40.5, 1.15), (-2.6, -1., 4.7), 30), 'boat': ((-12.0, -20.6, 1.1), (-20.7, -11, 2.7), 35), 'stage': ((-3.7, -14.9, F + .52), (.2, 1.2, F + 1.75), 27), 'table': ((tx - 1.02, ty - 1.42, ZTOP + .40), (tx + .03, ty + .02, ZTOP + .105), 48), 'gate': ((0, -.95, F + 1.2), (0, YW, MZ - .03), 27), 'gallery': ((3.6, 2.2, L1 + 1.55), (-3.5, -6., F + 1.5), 24), 'night view': ((.6, -58., 4.9), (0, 0, 10.4), 32)}
for n, (p, q, mm) in CAM.items(): c = bpy.data.cameras.new(n); c.lens, c.clip_start, c.clip_end = mm, .03, 6000; k = bpy.data.objects.new(n, c); k.location = p; k.rotation_euler = (Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(k); sc.camera = sc.camera or k
E, r, v = sc.eevee, sc.render, sc.view_settings; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y = 1920, 1080; E.use_raytracing = True; E.taa_render_samples = 64; E.shadow_resolution_scale = .5; E.shadow_pool_size = '1024'; E.volumetric_end = 900; E.volumetric_tile_size = '4'; E.volumetric_samples = 96; v.view_transform = 'AgX'; v.look = 'AgX - Medium High Contrast'; v.exposure = .6; r.fps = 24
t = bpy.data.texts.new('READ ME'); t.write(f'''The wedding venue of the EIM-1 agents, built again as a real place ({LEVEL} level).
Cameras: {", ".join(CAM)}. Worlds: "blue hour" and "night" (World tab). Lanterns, candles: collection "lights".
The parts are linked from the folder {LEVEL}/. To change one, open its file; to build it anew from its recipe, see scripts/venue.
''')
for w in bpy.data.window_managers: pass
bpy.ops.wm.save_as_mainfile(filepath=path, compress=True, relative_remap=True); bad = [x.filepath for x in bpy.data.libraries if not x.filepath.startswith('//')]; print('VENUE', LEVEL, os.path.getsize(path) // 1024, 'KB', len(sc.collection.all_objects), 'objects', 'absolute paths:', bad[:3], flush=True)
