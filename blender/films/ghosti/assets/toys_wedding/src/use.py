"""use.py: the wedding brought onto the bench, in any scene that holds the workshop.

    sys.path.insert(0, '<this folder>/src'); import use as TW
    root = TW.bring(scene)          # appends TOYS_WEDDING and TOYS_WEDDING_CAMS and stands the root on the bench
    TW.clear_bench(scene)           # bench_dog_1 and what lies on the bench out of the picture; the dust stops with the toys
    TW.fine_light(scene)            # shadows, bounces and depth of field at the size of toys
    TW.bind(scene)                  # timeline markers that switch the four cameras (or: scene.camera = TW.cam(frame))"""
import math, os
import bpy
from mathutils import Matrix
FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'toys_wedding.blend')
CAMS = (('cam_w1', 1129, 1257), ('cam_w2', 1258, 1311), ('cam_w3', 1312, 1359), ('cam_w4', 1360, 1502)); STOP = 1414
PLACE = Matrix.Translation((-.3, .35, .86)) @ Matrix.Rotation(math.radians(90), 4, 'Z')
def bring(sc, path=FILE):
    with bpy.data.libraries.load(path, link=False) as (a, b): b.collections = ['TOYS_WEDDING', 'TOYS_WEDDING_CAMS']
    for c in b.collections: sc.collection.children.link(c)
    r = bpy.data.objects['toys_wedding_root']; r.matrix_world = PLACE; return r
def cam(f): return bpy.data.objects[next((n for n, a, b in CAMS if a <= f <= b), 'cam_w4')]
def bind(sc):
    for n, a, b in CAMS: sc.timeline_markers.new(n, frame=a).camera = bpy.data.objects[n]
def clear_bench(sc, names=('bench_dog_1',), lying='on_bench'):
    c = bpy.data.collections.get(lying); obs = [o for o in (list(c.all_objects) if c else []) if o] + [bpy.data.objects[n] for n in names if n in bpy.data.objects]
    for o in obs: o.hide_render = o.hide_viewport = True
    d = bpy.data.objects.get('dust_motes')
    if d:
        for f, v in ((sc.frame_start, False), (STOP, True)): d.hide_render = v; d.keyframe_insert('hide_render', frame=f)
def fine_light(sc):
    e = sc.eevee; e.ray_tracing_options.screen_trace_thickness = .012; e.fast_gi_distance = .18
    for k, v in (('fast_gi_thickness_near', .012), ('fast_gi_resolution', '1'), ('use_bokeh_jittered', True), ('bokeh_max_size', 160.)):
        if hasattr(e, k): setattr(e, k, v)
    for o in sc.objects:
        if o.type == 'LIGHT' and hasattr(o.data, 'shadow_maximum_resolution'): o.data.shadow_maximum_resolution = .0002
    l = bpy.data.objects.get('lamp_light')
    if l: l.data.use_shadow_jitter = True; l.data.shadow_jitter_overblur = 0.
