"""check_figure.py (Blender, CPU): the figure with the coat and the hair on, along its dials -> tmp/figcheck.npz for see_figcheck.py. --what near|figure"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
[sys.path.insert(0, p) for p in (os.path.join(G, '..', 'guest'), G)]; import guest, coat
sc = fresh(); rig = guest.load(sc, arg('--what', 'near')); F_ = G + '/' + arg('--file', 'tmp/coat_quick.blend'); coat.figure(rig, F_); coat.hair(rig, F_); D = {}; vl = bpy.context.view_layer
with bpy.data.libraries.load(os.path.join(G, '..', 'wood', 'bench.blend')) as (s, d): d.collections = ['BENCH']
sc.collection.children.link(d.collections[0])
def geo(o, dg):
    e = o.evaluated_get(dg)
    if o.type == 'CURVES':
        a = e.data.attributes['position']; v = np.empty(len(a.data) * 3, np.float32); a.data.foreach_get('vector', v); W = np.array(e.matrix_world, np.float32); return v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3], np.zeros((0, 3), int), None
    m = e.to_mesh(); v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); m.calc_loop_triangles(); t = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', t); mi = np.empty(len(m.loop_triangles), np.int32); m.loop_triangles.foreach_get('material_index', mi); W = np.array(e.matrix_world, np.float32); e.to_mesh_clear(); return v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3], t.reshape(-1, 3), mi
DIALS = [('rest', {}), ('sip .5', dict(sip=.5)), ('sip', dict(sip=1.)), ('look', dict(yaw=42, roll=4)), ('lean', dict(lean=1., roll=11, yaw=7))]
if rig.animation_data: rig.animation_data.action = None
ACT = arg('--action', '')
if ACT: rig.animation_data_create(); rig.animation_data.action = bpy.data.actions[ACT]; DIALS = [(f'{ACT} {f}', int(f)) for f in arg('--frames', '1,20,32,44,56,74,88,104,124').split(',')]
for k, (n, kw) in enumerate(DIALS):
    if not ACT:
        for q in ('lean', 'sip', 'breath', 'yaw', 'tip', 'roll'): rig[q] = float(kw.get(q, 0.))
    rig.update_tag(); sc.frame_set(kw if ACT else k + 1); vl.update(); dg = bpy.context.evaluated_depsgraph_get(); D[f'{k}|name'] = n
    for o in sc.objects:
        if o.type not in ('MESH', 'CURVES') or o.hide_render or any(q in o.name for q in ('_nap', '_fibres', 'breath', 'fringe', 'pompom')): continue
        v, t, m = geo(o, dg); D[f'{k}|{o.name}|v'] = v; D[f'{k}|{o.name}|t'] = t
        if o.type == 'CURVES': D[f'{k}|{o.name}|n'] = 8
print('NOTE', sorted({q.split('|')[1] for q in D if q.count('|') == 2})); np.savez(G + '/tmp/figcheck.npz', **D)
