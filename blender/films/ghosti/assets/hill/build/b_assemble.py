"""Blender: hill.blend from the parts, with the test cameras and the grey stand-ins; one copy of every shared group, image and material"""
import bpy, sys, os, math, re, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]
import hk, bk
from mathutils import Vector
sc = bk.reset(); want = [('land.blend', ('hill_snow', 'hill_path', 'hill_valley')), ('set.blend', ('hill_shed', 'hill_door', 'hill_wall', 'hill_herm')), ('trees.blend', ('hill_trees', 'hill_woods')), ('light.blend', ('hill_light',))]
if os.path.exists(os.path.join(hk.PARTS, 'air.blend')): want.append(('air.blend', ('hill_air',)))
if os.path.exists(os.path.join(hk.PARTS, 'grass.blend')): want.append(('grass.blend', ('hill_grass',)))
for f, cs in want:
    for c in bk.append(f, cs): sc.collection.children.link(c)
with bpy.data.libraries.load(os.path.join(hk.PARTS, 'light.blend')) as (a, b): b.worlds = ['hill_world']
sc.world = bpy.data.worlds['hill_world']; sc.world.use_fake_user = True
def base(n): return re.sub(r'\.\d{3}$', '', n)
for coll, ok in ((bpy.data.images, lambda i: True), (bpy.data.node_groups, lambda g: g.name.startswith('HILL')), (bpy.data.materials, lambda m: m.name.startswith('hill_'))):
    first = {}
    for d in sorted(coll, key=lambda d: d.name):
        if not ok(d): continue
        k = (os.path.normpath(bpy.path.abspath(d.filepath)).lower(), d.colorspace_settings.name) if coll is bpy.data.images and d.filepath and not d.packed_file else base(d.name)
        if k in first: d.user_remap(first[k])
        else: first[k] = d
old = {n: bpy.data.node_groups[n] for n in ('HILL Lut', 'HILL Sky', 'HILL Haze')}
for n, g_ in old.items(): g_.name = 'old ' + n
bk.sky_groups()
for n, g_ in old.items(): g_.user_remap(bpy.data.node_groups[n])
bpy.data.orphans_purge(do_recursive=True)
if sc.collection.children.get('hill_shed'): pass
S = bk.collection('standins'); g = bpy.data.materials.new('standin_grey'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.28, 0.27, 0.26, 1); g.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6
import kit
def box(nm, a, b, r=0.006): a, b = np.array(a, float), np.array(b, float); d = b - a; V, F, U, A = kit.board(d[0], d[1], d[2], r, np.random.RandomState(1), 0.0); ob = bk.mesh_np(nm, V + np.array([a[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]), F, mat=g, col=S); return ob
for i, y in enumerate((-0.235, -0.115, 0.005, 0.125)): box('bench_seat%d' % i, (-0.75, y, 0.41), (0.75, y + 0.108, 0.445))
for i, z in enumerate((0.55, 0.69)): box('bench_back%d' % i, (-0.75, 0.255, z), (0.75, 0.285, z + 0.11))
box('bench_top', (-0.75, 0.25, 0.80), (0.75, 0.29, 0.86))
for x in (-0.66, 0.60):
    for y, z in ((-0.215, 0.41), (0.245, 0.86)): box('bench_leg', (x, y, -0.12), (x + 0.06, y + 0.05, z))
def figure(nm, x, y, rot):
    P = kit.Part()
    for (p, r) in (([(0, 0, 0.86), (0, 0, 1.10), (0, 0.0, 1.36), (0, 0, 1.44)], [0.135, 0.125, 0.165, 0.07]), ([(0, 0, 1.42), (0, 0, 1.50), (0, -0.005, 1.58), (0, -0.005, 1.68), (0, 0, 1.76)], [0.055, 0.06, 0.095, 0.095, 0.03]), *[([(s * 0.095, 0, 0.92), (s * 0.10, 0.0, 0.50), (s * 0.10, 0.02, 0.06), (s * 0.10, -0.12, 0.03)], [0.085, 0.058, 0.045, 0.035]) for s in (-1, 1)], *[([(s * 0.19, 0, 1.38), (s * 0.24, 0.01, 1.10), (s * 0.23, -0.05, 0.84)], [0.05, 0.042, 0.035]) for s in (-1, 1)]): V, F = kit.tube(np.array(p), np.array(r), 16); P.add(V, F)
    V, F, U, A = P.get(); ob = bk.mesh_np(nm, V, F, mat=g, col=S); m = ob.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 1; ob.location = (x, y, 0); ob.rotation_euler.z = rot; return ob
ND = np.load(os.path.join(hk.DATA, 'near.npz')); pz = lambda x, y: float(ND['path'][np.argmin(np.hypot(ND['path'][:, 0] - x, ND['path'][:, 1] - y)), 2]); f = figure('figure', 1.75, 3.4, math.atan2(-0.4, 0.9) * 0 - 0.23); f.location.z = pz(1.75, 3.4) - 0.05
K = bk.collection('cams')
def cam(nm, p, at, lens): c = bpy.data.cameras.new(nm); o = bpy.data.objects.new(nm, c); c.lens = lens; c.sensor_width = 36; c.clip_start = 0.1; c.clip_end = 26000; o.location = p; o.rotation_euler = (Vector(at) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); K.objects.link(o); return o
d = hk.shed_local(hk.DOOR_U + 0.05, -hk.SHED_W / 2 + 0.25); zd = float(ND['z_shed']); cam('cam_door', (*d, zd + 1.56), (1.0, 1.6, 0.55), 28); gp = hk.GATE + hk.WALL_DIR * (hk.GATE_W / 2 + 0.155); gz = float(ND['z_gate']) + 1.22
bk_ = np.array([0.42, 0.907]); rt = -hk.WALL_DIR; q = gp + bk_ * 1.95 + rt * 0.42; at = gp + rt * 0.40; cam('cam_gate', (*q, gz - 0.10), (*at, gz + 0.13), 50); q = gp + rt * 1.75 + bk_ * 0.10; cam('cam_path', (6.15, 14.0, 1.30), (3.3, 7.0, 0.35), 35); cam('cam_shed', (9.3, 19.6, 0.35), (12.2, 25.2, -0.25), 35); md_ = Vector((0.5, 0.866, 0)).normalized() * math.cos(math.radians(27)) + Vector((0, 0, math.sin(math.radians(27)))); cam('cam_moon', (-2.0, -3.0, 1.2), tuple(Vector((-2.0, -3.0, 1.2)) + md_ * 10), 50); cam('cam_prints', (3.35, 2.55, 0.62), (1.95, 4.35, -0.12), 50); cam('cam_trails', (1.15, 5.0, 0.62), (0.25, -6.0, 3.6), 22); cam('cam_herm', (*q, gz + 0.12), (*gp, gz + 0.26), 85); cam('cam_ridge', (-38, 6, 1), (0, 6, 1), 60); cam('cam_behind', (0.0, 3.4, 1.35), (0, 0, 0.75), 35); cam('cam_front', (1.2, -2.6, 1.15), (0, 0, 0.75), 50); cam('cam_front_shed', (-1.9, -2.5, 1.15), (0.55, 1.2, 1.05), 50); cam('cam_arrive', (2.85, 6.2, pz(2.85, 6.2) + 1.6), (0.2, -1.2, 0.72), 35)
sc.camera = bpy.data.objects['cam_behind']; sc.render.resolution_x, sc.render.resolution_y = 1920, 1080; sc.render.fps = 24
import hill; hill.dress(sc, sc.camera, 'night')
sc.use_nodes = False if hasattr(sc, 'use_nodes') else None
bpy.ops.file.make_paths_relative() if bpy.data.filepath else None
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name.startswith(('hill_stars', 'hill_star_trails')): o.visible_shadow = False
# swapped in whole: a shot may be reading it
tmp = os.path.join(hk.ROOT, 'hill_new.blend'); bpy.context.preferences.filepaths.save_version = 0; bk.save(tmp); bpy.ops.file.make_paths_relative(); bk.save(tmp); os.replace(tmp, os.path.join(hk.ROOT, 'hill.blend')); print('ASSEMBLED', len(bpy.data.objects), 'groups', [g.name for g in bpy.data.node_groups if g.name.startswith('HILL')])
