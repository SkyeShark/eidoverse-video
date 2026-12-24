"""bake_light.py -- <level folder> [size=2048] [n=512] [nv=768]          (Blender, Cycles on the graphics card)
The light of the place, worked out once: four pictures and four lists of points: lanterns, candles A, candles B, open sky. White lamps, grey walls: the colour of each fire is given in the viewer, so that every fire may flicker, sleep or change.
Writes <level folder>/light_raw.npz: V (all points of all meshes in order, copies written out) and S (the light sheet)."""
import bpy, json, os, sys, time
import numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; D = os.path.abspath(A[0]); KW = dict(q.split('=', 1) for q in A[1:]); SIZE, NS, NV = int(KW.get('size', 2048)), int(KW.get('n', 512)), int(KW.get('nv', 768)); T0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; J = json.load(open(os.path.join(D, 'venue.json'))); Z = np.load(os.path.join(D, 'venue.npz')); MAT = json.load(open(KW['mats'])); OPEN = lambda q: q['material'].startswith(('lantern_silk', 'flame', 'steam', 'wick')) or not q.get('shadow', True) or (MAT[q['material']].get('alpha') and not q['material'].startswith(('cherry_bloom', 'hall_carve')))      # light goes through these
sc.render.engine = 'CYCLES'; c = sc.cycles; P = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try: P.compute_device_type = t; P.get_devices(); [setattr(d, 'use', d.type == t) for d in P.devices]; c.device = 'GPU'; print('device', t, [d.name for d in P.devices if d.use], flush=True); break
    except Exception as e: print(t, e)
c.max_bounces = 4; c.diffuse_bounces = 4; c.use_denoising = False; c.sample_clamp_indirect = 3.; c.use_adaptive_sampling = False; c.caustics_reflective = c.caustics_refractive = False
names = list(dict.fromkeys(q['material'] for q in J['meshes'])); im = bpy.data.images.new('sheet', SIZE, SIZE, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; slots = {}
for n in names:
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; o = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'); t.nodes.remove(t.nodes['Principled BSDF']); d = t.nodes.new('ShaderNodeBsdfDiffuse'); a = MAT[n]['mean']; g = .6 * (a[0] + .41 * a[1] + .155 * a[2]) / 1.565 + .4 * (.3 * a[0] + .5 * a[1] + .9 * a[2]) / 1.7; g = g * (.6 if MAT[n]['metal'] > .5 and 'orm' not in MAT[n]['maps'] else 1.); d.inputs[0].default_value = (g, g, g, 1); t.links.new(d.outputs[0], o.inputs[0]); x = t.nodes.new('ShaderNodeTexImage'); x.image = im; t.nodes.active = x; slots[n] = m
# ---- everything as one body: points in the order of the list
V, F, U, S, MI = [], [], [], [], []; off = 0; rows = []
for q in J['meshes']:
    k = q['key']; p, i = Z[k + ':P'], Z[k + ':I'].astype('i8'); l = Z[k + ':L'] if k + ':L' in Z.files else np.zeros((len(p), 2), 'f4')
    if q['how'] == 'copies': M = Z[k + ':M']; w = np.einsum('kab,nb->kna', M[:, :3, :3], p) + M[:, None, :3, 3]; ii = (i[None] + np.arange(len(M))[:, None, None] * len(p)).reshape(-1, 3); w = w.reshape(-1, 3); l = np.tile(l, (len(M), 1))
    else: w, ii = p, i
    rows.append((k, off, len(w), q['how'] == 'copies' and len(M) or 0)); solid = not OPEN(q); V.append(w); U.append(l)
    if solid: F.append(ii + off); MI.append(np.full(len(ii), names.index(q['material']), 'i4'))
    off += len(w)
V, U = np.concatenate(V).astype('f4'), np.concatenate(U).astype('f4'); F, MI = np.concatenate(F).astype('i4'), np.concatenate(MI); d = bpy.data.meshes.new('venue'); d.vertices.add(len(V)); d.vertices.foreach_set('co', V.reshape(-1)); d.loops.add(F.size); d.loops.foreach_set('vertex_index', F.reshape(-1)); d.polygons.add(len(F)); d.polygons.foreach_set('loop_start', np.arange(0, F.size, 3, 'i4')); d.polygons.foreach_set('material_index', MI); d.polygons.foreach_set('use_smooth', np.zeros(len(F), bool)); [d.materials.append(slots[n]) for n in names]
d.uv_layers.new(name='light').data.foreach_set('uv', U[F.reshape(-1)].reshape(-1)); d.update(calc_edges=True); NO = np.concatenate([Z[q['key'] + ':N'] if q['how'] != 'copies' else (lambda n, M: (lambda w: w / np.maximum(np.linalg.norm(w, axis=-1, keepdims=True), 1e-9))(np.einsum('kab,nb->kna', M[:, :3, :3], n)).reshape(-1, 3))(Z[q['key'] + ':N'], Z[q['key'] + ':M']) for q in J['meshes']]); d.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); d.normals_split_custom_set_from_vertices(NO.astype('f4').tolist())
at = d.color_attributes.new('bake', 'FLOAT_COLOR', 'POINT'); d.color_attributes.active_color = at; o = bpy.data.objects.new('venue', d); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); print(f'body {len(V):,} points {len(F):,} triangles, {time.time() - T0:.0f} s', flush=True)
# ---- the water sends some light back up; the mountains are left out
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; tc = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[3].default_value, mr.inputs[4].default_value = -.03, .03, .16, 1.; t.links.new(tc.outputs['Generated'], sx.inputs[0]); t.links.new(sx.outputs[1], mr.inputs[0]); t.links.new(mr.outputs[0], bg.inputs[0])
group = lambda n: 0 if 'candle' not in n else 1 if 'table' in n else 1 + (((int(n.split('_')[1]) >> 1) + (int(n.split('_')[1]) & 1)) & 1); lamps = []
for q in J['lamps']: l = bpy.data.lights.new(q['name'], 'POINT'); l.energy = q['watts']; l.shadow_soft_size = q['radius']; l.color = (1, 1, 1); x = bpy.data.objects.new(q['name'], l); x.location = q['at']; sc.collection.objects.link(x); lamps.append((x, group(q['name'])))
R = np.zeros((4, len(V)), 'f4'); H = np.zeros((4, SIZE, SIZE), 'f4'); sc.render.bake.margin = 0; sc.render.bake.use_clear = True; buf = np.empty(len(V) * 4, 'f4'); px = np.empty(SIZE * SIZE * 4, 'f4'); sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False
for g in range(4):
    [setattr(x, 'hide_render', h != g) for x, h in lamps]; bg.inputs[1].default_value = 1. if g == 3 else 0.; t1 = time.time()
    c.samples = NV; sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS', use_clear=True, margin=0); d.color_attributes['bake'].data.foreach_get('color', buf); R[g] = buf.reshape(-1, 4)[:, 0]; t2 = time.time()
    if U.any(): c.samples = NS; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='IMAGE_TEXTURES', use_clear=True, margin=0, uv_layer='light'); im.pixels.foreach_get(px); q = px.reshape(SIZE, SIZE, 4); H[g] = q[..., 0]; cover = q[..., 3] if g == 0 else cover
    print(f'group {g}: points {t2 - t1:.0f} s, sheet {time.time() - t2:.0f} s, mean {R[g].mean():.4f} {H[g].mean():.4f}', flush=True)
np.savez(os.path.join(D, 'light_raw.npz'), V=R, S=H); json.dump(rows, open(os.path.join(D, 'light_rows.json'), 'w')); print(f'LIGHT {D} in {time.time() - T0:.0f} s')
