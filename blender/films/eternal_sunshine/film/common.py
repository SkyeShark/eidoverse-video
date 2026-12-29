"""what every shot script of the film shares: paths, my body, cameras, small helpers"""
import math, os, sys, time
import bpy
from mathutils import Matrix, Vector, Quaternion
FILM = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(FILM); SETS = os.path.join(R, 'sets')
ST = os.path.dirname(os.path.dirname(os.path.dirname(R)))        # the root of the repository: my body and the toolkit
for p in (os.path.join(ST, 'blender'), FILM):
    if p not in sys.path: sys.path.insert(0, p)
# every set has helpers of its own, some with the same names: a file of a set that says `import mats` gets the mats beside it
import builtins, importlib.util
_plain = builtins.__import__; MINE = dict(room='room', typer='typewriter', world='typewriter', lamps='lamps', shore='shore')
def _beside(d, name):
    key = os.path.basename(d) + '__' + name
    if key not in sys.modules:
        sp = importlib.util.spec_from_file_location(key, os.path.join(d, name + '.py')); m = importlib.util.module_from_spec(sp); sys.modules[key] = m
        try: sp.loader.exec_module(m)
        except BaseException: sys.modules.pop(key, None); raise
    return sys.modules[key]
def _import(name, globals=None, locals=None, fromlist=(), level=0):
    if level == 0 and '.' not in name:
        f = (globals or {}).get('__file__') or ''; d = os.path.dirname(os.path.abspath(f)) if f else ''
        if d.startswith(SETS) and os.path.exists(os.path.join(d, name + '.py')): return _beside(d, name)
        if d == FILM and name in MINE and os.path.exists(os.path.join(SETS, MINE[name], name + '.py')): return _beside(os.path.join(SETS, MINE[name]), name)
    return _plain(name, globals, locals, fromlist, level)
builtins.__import__ = _import
FPS = 24; D2R = math.pi / 180
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; sc.render.fps = FPS; sc.unit_settings.system = 'METRIC'
    return sc
def me(at=None):
    """my body with an actor in it"""
    from eidoblend.characters import load_vrm
    from eidoblend.characters.robot import RobotRig
    from acting import Actor
    h = load_vrm('claude_robot'); rig = RobotRig(h); return h, rig, Actor(h, rig)
def link(o, sc=None, col=None):
    (col or (sc or bpy.context.scene).collection).objects.link(o); return o
def camera(sc, name='cam', lens=50, fstop=None):
    c = link(bpy.data.objects.new(name, bpy.data.cameras.new(name)), sc); c.data.lens = lens; c.data.sensor_width = 36; c.data.clip_end = 4000; c.data.clip_start = .01
    c.rotation_mode = 'QUATERNION'; sc.camera = c
    if fstop: c.data.dof.use_dof = True; c.data.dof.aperture_fstop = fstop
    return c
def aim(pos, at, roll=0.0):
    q = (Vector(at) - Vector(pos)).to_track_quat('-Z', 'Y')
    return Matrix.LocRotScale(Vector(pos), q @ Quaternion((0, 0, 1), math.radians(roll)), None)
def TR(x=0, y=0, z=0, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz * D2R, 4, 'Z') @ Matrix.Rotation(ry * D2R, 4, 'Y') @ Matrix.Rotation(rx * D2R, 4, 'X')
def key_matrix(o, fn, f0, f1, step=1):
    o.rotation_mode = 'QUATERNION'; prev = None
    for f in range(f0, f1 + 1, step):
        l, q, s = fn(f).decompose()
        if prev and prev.dot(q) < 0: q.negate()
        prev = q; o.location, o.rotation_quaternion = l, q
        o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f)
def linear(idb):
    """every key of this thing goes in straight lines (or stays: 'CONSTANT' keys are left)"""
    from bpy_extras import anim_utils
    ad = idb.animation_data
    if not ad or not ad.action: return
    for fc in anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot).fcurves:
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'
class N:
    """a few words for shader nodes: n = N(mat); a = n('ShaderNodeMath', op='MULTIPLY', in0=x, in1=2)"""
    def __init__(s, tree): s.t = tree.node_tree if hasattr(tree, 'node_tree') else tree
    def __call__(s, kind, name=None, **k):
        n = s.t.nodes.new(kind)
        if name: n.name = n.label = name
        for a, v in k.items():
            if a == 'op': n.operation = v
            elif a.startswith('in') and (a[2:].isdigit() or a.startswith('in_')):
                i = n.inputs[int(a[2:])] if a[2:].isdigit() else n.inputs[a[3:].replace('_', ' ')]
                if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
                elif isinstance(v, bpy.types.Node): s.t.links.new(v.outputs[0], i)
                else: i.default_value = v
            else: setattr(n, a, v)
        return n
    def link(s, a, b): s.t.links.new(a, b)
    def math(s, op, a, b=None, c=None, clamp=False):
        n = s.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, n.inputs[i])
            elif isinstance(v, bpy.types.Node): s.t.links.new(v.outputs[0], n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
def material(name, clear=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    if clear: m.node_tree.nodes.clear()
    return m
def mesh(name, V, F, mat=None, uv=None, smooth=False, sc=None, col=None):
    me_ = bpy.data.meshes.new(name); me_.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F])
    if uv is not None:
        u = me_.uv_layers.new(name='uv')
        for lp in me_.loops: u.data[lp.index].uv = uv[lp.vertex_index]
    if smooth: me_.polygons.foreach_set('use_smooth', [True] * len(me_.polygons))
    if mat: me_.materials.append(mat)
    me_.update(); return link(bpy.data.objects.new(name, me_), sc, col)
def eevee(sc, samples=32, pct=100, blur=True, exposure=0.0):
    """the way this film is drawn"""
    r = sc.render; r.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in {i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items} else 'BLENDER_EEVEE_NEXT'
    r.resolution_x, r.resolution_y, r.resolution_percentage, r.fps = 1920, 1080, pct, FPS; r.use_motion_blur = blur; r.motion_blur_shutter = .5; e = sc.eevee; e.taa_render_samples = samples
    for k, v in dict(use_raytracing=True, use_shadows=True, use_shadow_jitter_viewport=False, shadow_ray_count=1, shadow_step_count=6, volumetric_tile_size='8', use_volumetric_shadows=True, use_fast_gi=True, motion_blur_steps=1).items():
        if hasattr(e, k):
            try: setattr(e, k, v)
            except Exception as x: print('NOTE eevee', k, x)
    v = sc.view_settings; v.view_transform = 'AgX'; v.exposure = exposure
    for l in ('AgX - Medium High Contrast', 'Medium High Contrast'):
        try: v.look = l; break
        except TypeError: pass
def still(sc, f, path):
    sc.frame_set(f); sc.render.image_settings.file_format = 'JPEG' if path.endswith('.jpg') else 'PNG'; sc.render.image_settings.quality = 93; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('LOOK', os.path.basename(path), 'frame', f, round(time.time() - t, 2), 's', flush=True)
