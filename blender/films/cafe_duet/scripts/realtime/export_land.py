"""export_land.py -- level=game|vr low=<charts.npz> out=<folder> [size=4096]          (Blender, Cycles on the card)
Runs venue/parts/land.py, then lays the FILM's rock (its finest mesh with all its grain, cracks, streaks and moss) onto the light mesh as two pages: colour and relief. The far ridges keep their colours in their points. Trees: where they stand, which one, how large."""
import bpy, json, os, random, re, sys, time
import numpy as np
A = dict(q.split('=', 1) for q in sys.argv[sys.argv.index('--') + 1:]); LEVEL, OUT, SIZE = A['level'], os.path.abspath(A['out']), int(A.get('size', 4096)); LOW = os.path.abspath(A['low']); os.environ['VENUE'] = LEVEL; T0 = time.time(); os.makedirs(OUT, exist_ok=True)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, 'venue'); sys.path.insert(0, V); bpy.ops.wm.read_factory_settings(use_empty=True)
import kit                                                                      # noqa: E402
random.seed('land'); kit.begin('land'); ns = {k: v for k, v in vars(kit).items() if not k.startswith('__')}; f = os.path.join(V, 'parts', 'land.py'); src = open(f, encoding='utf-8').read(); ns.update({k: getattr(kit.LIB, k) for k in kit.Library.MAKERS if re.search(rf'\b{k}\b', src)}); ns['use'] = lambda n: None; exec(compile(src, f, 'exec'), ns); bpy.context.view_layer.update()
sc = bpy.context.scene; objs = list(kit.col.all_objects); J = dict(near=[], far={}, ridges=[]); Z = {}
def attr(me, n, w): a = me.attributes[n]; b = np.empty(len(a.data) * w, 'f4'); a.data.foreach_get('vector' if w == 3 else 'value', b); return b.reshape(-1, w)
for o in objs:
    if o.type != 'MESH': continue
    me = o.data; b = o.name.split('.')[0]
    if me.name.startswith('tree_'): J['near'].append(dict(mesh=me.name.split('.')[0], matrix=np.array(o.matrix_world).tolist(), tone=float(o.get('tree_tone', 0.)) + 1.))
    elif me.materials and me.materials[0] and me.materials[0].name.startswith('imp_'):
        k = me.materials[0].name[4:].split('.')[0]; ft, st, mx = attr(me, 'foot', 3)[::4], attr(me, 'stand', 3)[::4], attr(me, 'mix', 3)[::4]; J['far'].setdefault(k, []).extend(np.round(np.c_[ft, st[:, :2], mx[:, :2]], 4).tolist())
# ---- the card
sc.render.engine = 'CYCLES'; c = sc.cycles; P = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try: P.compute_device_type = t; P.get_devices(); [setattr(d, 'use', d.type == t) for d in P.devices]; c.device = 'GPU'; break
    except Exception as e: print(t, e)
c.use_denoising = False; c.samples = int(A.get('n', 12)); bk = sc.render.bake; bk.margin = 6; bk.margin_type = 'EXTEND'
# ---- far ridges: their colours in their points
for o in [o for o in objs if o.type == 'MESH' and o.name.startswith('land_far')]:
    me = o.data; at = me.color_attributes.new('bake', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, target='VERTEX_COLORS', use_clear=True, margin=0); k = o.name.split('.')[0]; n = len(me.vertices)
    co = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', co); b = np.empty(n * 4, 'f4'); at.data.foreach_get('color', b); me.calc_loop_triangles(); tr = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', tr); no = np.empty(n * 3, 'f4'); me.vertex_normals.foreach_get('vector', no); Z.update({k + ':P': co.reshape(-1, 3) + np.array(o.location, 'f4'), k + ':N': no.reshape(-1, 3), k + ':K': b.reshape(-1, 4)[:, :3], k + ':I': tr.reshape(-1, 3)}); J['ridges'].append(k)
print(f'land: {len(J["near"])} near trees, {sum(map(len, J["far"].values()))} impostors, {len(J["ridges"])} ridges, {time.time() - T0:.0f} s', flush=True)
# ---- the near rock: finest mesh -> light mesh
for o in objs: o.hide_render = True
low = np.load(LOW); me = bpy.data.meshes.new('low'); me.vertices.add(len(low['P'])); me.vertices.foreach_set('co', low['P'].reshape(-1)); I = low['I']; me.loops.add(I.size); me.loops.foreach_set('vertex_index', I.reshape(-1)); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start', np.arange(0, I.size, 3, 'i4')); me.polygons.foreach_set('use_smooth', np.ones(len(I), bool)); me.uv_layers.new(name='uv').data.foreach_set('uv', low['U'][I.reshape(-1)].reshape(-1)); me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(low['N'].tolist()); lo = bpy.data.objects.new('low', me); sc.collection.objects.link(lo)
g = next(m for m in bpy.data.materials if m.name.startswith('granite')); hf = os.path.join(kit.LAND, 'near_film.npz'); hd = np.load(hf if os.path.exists(hf) else os.path.join(kit.LAND, f'near_{LEVEL}.npz')); hi = ns['solid']('land_high', hd, g); hi.hide_render = False; print(f'finest rock {len(hd["Q"]) * 2:,} triangles, {time.time() - T0:.0f} s', flush=True)
m = bpy.data.materials.new('low'); m.use_nodes = True; x = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = x; me.materials.append(m); bk.use_selected_to_active = True; bk.cage_extrusion = .8; bk.max_ray_distance = 2.2; bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
for k, kw in (('color', dict(type='DIFFUSE', pass_filter={'COLOR'})), ('normal', dict(type='NORMAL', normal_space='TANGENT'))):
    im = bpy.data.images.new(k, SIZE, SIZE, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; x.image = im; t = time.time(); bpy.ops.object.bake(use_clear=True, margin=6, margin_type='EXTEND', use_selected_to_active=True, cage_extrusion=.8, max_ray_distance=2.2, **kw); px = np.empty(SIZE * SIZE * 4, 'f4'); im.pixels.foreach_get(px); np.save(os.path.join(OUT, k + '.npy'), px.reshape(SIZE, SIZE, 4)[..., :3].astype('f2')); print(f'page {k} {time.time() - t:.0f} s', flush=True)
np.savez(os.path.join(OUT, 'ridges.npz'), **Z); json.dump(J, open(os.path.join(OUT, 'land.json'), 'w')); print(f'LAND {LEVEL} in {time.time() - T0:.0f} s', flush=True)
