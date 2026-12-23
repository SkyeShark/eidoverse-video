"""what every shot script of the film shares: paths, my body, cameras, renders"""
import math, os, sys, time
import bpy
from mathutils import Matrix, Vector, Quaternion
FILM = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(FILM); ST = os.path.dirname(os.path.dirname(os.path.dirname(G))); ASSETS = os.path.join(G, 'assets')
for p in (os.path.join(ST, 'blender'), FILM):
    if p not in sys.path: sys.path.insert(0, p)
FPS = 24
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.fps = FPS; sc.unit_settings.system = 'METRIC'
    return sc

def me():
    from eidoblend.characters import load_vrm
    from eidoblend.characters.robot import RobotRig
    from acting import Actor
    h = load_vrm('claude_robot'); rig = RobotRig(h); return h, rig, Actor(h, rig)

def camera(sc, name='cam', lens=50, fstop=None, focus=None):
    c = bpy.data.objects.new(name, bpy.data.cameras.new(name)); sc.collection.objects.link(c); c.data.lens = lens; c.data.sensor_width = 36; c.data.clip_end = 8000; c.data.clip_start = .02
    c.rotation_mode = 'QUATERNION'; sc.camera = c
    if fstop: c.data.dof.use_dof = True; c.data.dof.aperture_fstop = fstop
    return c

def aim(pos, at, roll=0.0):
    q = (Vector(at) - Vector(pos)).to_track_quat('-Z', 'Y')
    return Matrix.LocRotScale(Vector(pos), q @ Quaternion((0, 0, 1), math.radians(roll)), None)

def mat(name, rgb, rough=.6, metal=0.0, emit=None, strength=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = strength
    return m

def box(name, size, loc, m, bevel=.004, parent=None):
    import bmesh
    me_ = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))) for v in bm.verts]; bm.to_mesh(me_); bm.free()
    o = bpy.data.objects.new(name, me_); bpy.context.scene.collection.objects.link(o); o.location = loc; me_.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3
    if parent: o.parent = parent
    return o

def key_matrix(o, fn, f0, f1):
    o.rotation_mode = 'QUATERNION'; prev = None
    for f in range(f0, f1 + 1):
        l, q, s = fn(f).decompose()
        if prev and prev.dot(q) < 0: q.negate()
        prev = q; o.location, o.rotation_quaternion = l, q
        o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f)

def set_eevee(sc, res=(1920, 1080), samples=32, blur=True, pct=100, exposure=0.0):
    from eidoblend.look.render_settings import apply_auto_enhance
    apply_auto_enhance(sc, 'film', resolution=res, samples=samples, exposure=exposure)
    sc.render.resolution_percentage = pct; sc.render.use_motion_blur = blur
    sc.render.film_transparent = False

def still(sc, f, path):
    sc.frame_set(f); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('STILL', os.path.basename(path), round(time.time() - t, 2), 's', flush=True)

def film(sc, f0, f1, path, step=1):
    d = path + '_frames'; os.makedirs(d, exist_ok=True); sc.frame_start, sc.frame_end, sc.frame_step = f0, f1, step
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93; sc.render.filepath = os.path.join(d, 'f####'); t = time.time(); bpy.ops.render.render(animation=True); n = (f1 - f0) // step + 1
    print('FILM', os.path.basename(path), n, 'frames', round((time.time() - t) / n, 3), 's a frame', flush=True)
