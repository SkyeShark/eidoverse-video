"""Blender (a GPU job): ten frames of a camera of the film on its way (no blur of depth, so that nothing can hide): only the band of the picture where the woods stand.   move.py DIR gate setdown behind [--s 16]"""
import bpy, sys, os, math, time
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); HILL = os.path.join(os.path.dirname(ROOT), 'hill'); sys.path[:0] = [ROOT, HILL]
import hill, woods
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; out = os.path.join(ROOT, 'looks', A[0]); os.makedirs(out, exist_ok=True); smp = int(A[A.index('--s') + 1]) if '--s' in A else 16
WAY = dict(gate=((2.15, 5.55, .83), (2.05, 5.40, .85), (4.12, 8.75, 1.02), (3.86, 8.35, 1.16), 42, (.0, .52, 1.0, .80)), setdown=((-2.95, -2.15, 1.02), (-2.75, -2.30, 1.02), (-.10, .15, .78), (-.22, .02, .76), 34, (.0, .48, 1.0, .78)), behind=((0, 3.4, 1.35), (0, 3.32, 1.34), (0, 0, .75), (0, 0, .75), 35, (.0, .55, 1.0, .86)), slide=((-20, 3.4, 1.6), (20, 3.4, 1.6), (-265, -790, -66), (-265, -790, -66), 60, (.2, .36, .8, .60)))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24; hill.load(sc, link=True); hill.film(sc, smp); r = sc.render; r.resolution_x, r.resolution_y = 1920, 1080; r.image_settings.file_format = 'PNG'; woods.swap(sc)
for n in [a for a in A[1:] if a in WAY]:
    p0, p1, a0, a1, lens, b = WAY[n]; c = bpy.data.objects.new('cam_' + n, bpy.data.cameras.new(n)); sc.collection.objects.link(c); c.data.lens = lens; c.data.sensor_width = 36; c.rotation_mode = 'QUATERNION'; sc.camera = c
    for i in range(10): t = i / 9; e = t * t * (3 - 2 * t); p = Vector(p0).lerp(Vector(p1), e); c.location = p; c.rotation_quaternion = (Vector(a0).lerp(Vector(a1), e) - p).to_track_quat('-Z', 'Y'); c.keyframe_insert('location', frame=1 + i); c.keyframe_insert('rotation_quaternion', frame=1 + i)
    hill.dress(sc, c, 'night', 1, 20); hill.snowfall(sc, c, 0.0, 1); r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = b; sc.frame_start, sc.frame_end = 1, 10; r.filepath = os.path.join(out, 'mv_%s_' % n); t = time.time()
    if '--dry' in A: sc.frame_set(5); print('MOVE', n, tuple(c.location)); continue
    bpy.ops.render.render(animation=True); print('MOVE %s 10 frames %.1fs' % (n, time.time() - t), flush=True)
print('MOVE OK')
