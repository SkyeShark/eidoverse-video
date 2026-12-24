"""bake.py -- game|vr: lays the FILM's rock, with all its grain, cracks, streaks, moss and the light it gets from the sky, onto the light meshes: five regions (the feet of the walls, which a visitor stands before, get the finest grain), each with its own page (colour, normal), 2048 pixels for the desktop, 1024 for the headset.
The far ridges keep their colours in their points. -> out/land_<level>.npz + ../pages/out/land_<level>_<region>_colour.png, _normal.png.   First (system Python): python3 bake.py charts game|vr"""
import os, sys, time, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'out'); ROOT = os.path.dirname(os.path.dirname(HERE)); PG = os.path.join(ROOT, 'assets', 'pages', 'out'); NAMES = ('left_foot', 'left_top', 'right_foot', 'right_top', 'gorge'); T0 = time.time()
def size(level): return dict(game=2048, vr=1024)[level]
if len(sys.argv) > 1 and sys.argv[1] == 'charts':
    import numpy as np; L = sys.argv[2]; d = dict(np.load(os.path.join(OUT, f'near_{L}.npz'))); d['Q'] = d['Q'][d['P'][d['Q']][:, :, 2].max(1) > -.9]; c = d['P'][d['Q']].mean(1); reg = np.where(c[:, 1] < 96, np.where(c[:, 0] < 0, 0, 2) + (c[:, 2] > 21), 4); print({n: int((reg == i).sum()) for i, n in enumerate(NAMES)}); P = []
    for i, n in enumerate(NAMES):
        q = d['Q'][reg == i]; u, v = np.unique(q, return_inverse=True); np.savez(os.path.join(OUT, f'_{L}_{n}.npz'), P=d['P'][u], N=d['N'][u], Q=v.reshape(-1, 4).astype('i4'), sky=d['sky'][u], soil=d['soil'][u]); P.append(subprocess.Popen([sys.executable, os.path.join(HERE, 'charts.py'), os.path.join(OUT, f'_{L}_{n}.npz'), os.path.join(OUT, f'_{L}_{n}_uv.npz'), f'atlas={size(L)}']))
    sys.exit(max(p.wait() for p in P))
import bpy, random, re, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; LEVEL = A[0]; os.environ['VENUE'] = LEVEL; os.environ['LAND_BARE'] = '1'; sys.path.insert(0, os.path.join(ROOT, 'venue')); bpy.ops.wm.read_factory_settings(use_empty=True); import kit
random.seed('land'); kit.begin('land'); ns = {k: v for k, v in vars(kit).items() if not k.startswith('__')}; f = os.path.join(ROOT, 'venue', 'parts', 'land.py'); src = open(f, encoding='utf-8').read(); ns['use'] = lambda n: None; exec(compile(src, f, 'exec'), ns); sc = bpy.context.scene; bpy.context.view_layer.update()
sc.render.engine = 'CYCLES'; c = sc.cycles; pr = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = t; pr.get_devices(); [setattr(d, 'use', d.type == t) for d in pr.devices]; c.device = 'GPU'; break
    except Exception as e: print(t, e)
c.use_denoising = False; c.samples = 8; S = size(LEVEL); Z = {}
def pick(o, *more): bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in (o, *more)]; bpy.context.view_layer.objects.active = o
for o in [o for o in kit.col.all_objects if o.name.startswith('land_far')]:      # far ridges: colour in the points
    me = o.data; at = me.color_attributes.new('bake', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; pick(o); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, target='VERTEX_COLORS', use_clear=True, margin=0); n = len(me.vertices); co, k = np.empty(n * 3, 'f4'), np.empty(n * 4, 'f4'); me.vertices.foreach_get('co', co); at.data.foreach_get('color', k); me.calc_loop_triangles(); tr = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', tr); b = o.name.split('.')[0]; Z.update({b + ':P': co.reshape(-1, 3), b + ':K': k.reshape(-1, 4)[:, :3], b + ':I': tr.reshape(-1, 3)}); o.hide_render = True
hi = ns['solid']('land_high', np.load(os.path.join(OUT, 'near_film.npz')), ns['granite']('granite_film')); print(f'BAKE {LEVEL}: film rock loaded {time.time() - T0:.0f} s', flush=True); bk = sc.render.bake; far_ = 1.7 if LEVEL == 'game' else 2.9
for n in NAMES:
    d = np.load(os.path.join(OUT, f'_{LEVEL}_{n}_uv.npz')); me = bpy.data.meshes.new(n); I = d['I']; me.vertices.add(len(d['P'])); me.vertices.foreach_set('co', d['P'].reshape(-1)); me.loops.add(I.size); me.loops.foreach_set('vertex_index', I.reshape(-1)); me.polygons.add(len(I)); me.polygons.foreach_set('loop_start', np.arange(0, I.size, 3, 'i4')); me.polygons.foreach_set('use_smooth', np.ones(len(I), bool)); me.uv_layers.new(name='uv').data.foreach_set('uv', d['U'][I.reshape(-1)].reshape(-1)); me.update(calc_edges=True); me.normals_split_custom_set_from_vertices(d['N'].tolist())
    lo = bpy.data.objects.new(n, me); sc.collection.objects.link(lo); m = bpy.data.materials.new(n); m.use_nodes = True; x = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = x; me.materials.append(m); pick(lo, hi); Z.update({f'{n}:{k}': d[k] for k in ('P', 'N', 'U', 'I')})
    for k, kw in (('colour', dict(type='DIFFUSE', pass_filter={'COLOR'})), ('normal', dict(type='NORMAL', normal_space='TANGENT'))):
        im = bpy.data.images.new(f'{n}_{k}', S, S, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; x.image = im; t = time.time(); bpy.ops.object.bake(use_clear=True, margin=6, margin_type='EXTEND', use_selected_to_active=True, cage_extrusion=far_, max_ray_distance=far_ * 3., **kw); px = np.empty(S * S * 4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(S, S, 4)[..., :3]
        if k == 'colour': px = np.where(px <= .0031308, px * 12.92, 1.055 * np.maximum(px, 1e-9) ** (1 / 2.4) - .055)
        else: px[px.sum(-1) < .05] = (.5, .5, 1.)
        w = bpy.data.images.new('w', S, S); w.colorspace_settings.name = 'Non-Color'; w.pixels.foreach_set(np.dstack([np.clip(px, 0, 1), np.ones((S, S), 'f4')]).astype('f4').reshape(-1)); w.filepath_raw = os.path.join(PG, f'land_{LEVEL}_{n}_{k}.png'); w.file_format = 'PNG'; w.save(); bpy.data.images.remove(w); print(f'BAKE {LEVEL} {n} {k} {time.time() - t:.0f} s', flush=True)
    lo.hide_render = True
np.savez_compressed(os.path.join(OUT, f'land_{LEVEL}.npz'), names=np.array(NAMES), **Z); [os.remove(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.startswith(f'_{LEVEL}_')]; print(f'BAKE {LEVEL} done in {time.time() - T0:.0f} s', flush=True)
