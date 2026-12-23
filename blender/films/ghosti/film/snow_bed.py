"""snow_bed.py: the bed of snow on the seat for `room` as it lies before I touch it, built exactly as film/real.py builds it, read out for assets/tea/push.py (-> assets/tea/room_bed.npz)"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import numpy as np
bpy.ops.wm.open_mainfile(filepath=os.path.join(G, 'out', 'scenes', 'room.blend'), load_ui=False); sc = bpy.context.scene; O = bpy.data.objects; sys.path.insert(0, os.path.join(ASSETS, 'tea')); import snowon as SN
KEEP = ('seat_', 'crest', 'spindle', 'leg_', 'stretcher', 'key_', 'wedge_')
for o in list(O):
    if not o.name.startswith(KEEP): O.remove(o)
[g.name for g in list(bpy.data.node_groups) if g.name.startswith('snowon') and bpy.data.node_groups.remove(g) is None and False] if False else [bpy.data.node_groups.remove(g) for g in list(bpy.data.node_groups) if g.name.startswith('snowon')]
sc.frame_set(5300); bed = SN.snow_on_bench(sc, parts=('seat',), clear=SN.ROOM)["seat"]; bpy.context.view_layer.update(); me = bed.data; n = len(me.vertices); rd = lambda m, a, k: (lambda q: (m.attributes[a].data.foreach_get('vector' if k == 3 else 'value', q), q.reshape(-1, k) if k > 1 else q)[1])(np.empty(len(m.attributes[a].data) * k, np.float32)); co = np.empty(n * 3); me.vertices.foreach_get('co', co)
D = dict(o=np.array(bed.matrix_world.translation), co=co.reshape(-1, 3), upv=rd(me, 'upv', 3), lat=rd(me, 'lat', 3), lag=rd(me, 'lag', 1), stray=rd(me, 'stray', 1), f=np.array([p.vertices[:] for p in me.polygons]))
def surface(detail, crumbs):
    SN.put(bed, 'Snow', 'Detail', detail); SN.put(bed, 'Snow', 'Crumbs', crumbs); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); m = bed.evaluated_get(dg).data; v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); nq = np.empty(len(m.polygons), np.int32); m.polygons.foreach_get('loop_total', nq); lv = np.empty(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', lv); st = np.empty(len(m.polygons), np.int32); m.polygons.foreach_get('loop_start', st)
    q = st[nq == 4]; F = np.stack([lv[q + i] for i in range(4)], 1); has = rd(m, 'has', 1); F = F[(has[F] > .5).all(1)]; u = np.unique(F); re = np.full(len(m.vertices), -1); re[u] = np.arange(len(u)); print('STILL surface', detail, crumbs, len(m.vertices), 'verts ->', len(u), 'of the bed itself,', len(F), 'quads', len(m.polygons), 'faces')
    return v.reshape(-1, 3)[u], re[F], rd(m, 'tex', 3)[u], rd(m, 'thk', 1)[u]
v, f, tx, th = surface(2, 0.0); D.update(top_v=v, top_f=f, top_tex=tx, top_thk=th)
np.savez_compressed(os.path.join(ASSETS, 'tea', 'room_bed.npz'), **D); U = D['co'] + D['o']; m = (U[:, 0] > -.3) & (D['upv'][:, 2] > .004); print('STILL bed', n, 'verts, left border', [(round(y, 2), round(float(U[m & (abs(U[:, 1] - y) < .01)][:, 0].min()), 3)) for y in np.arange(-.20, .21, .05)], 'right', round(float(U[:, 0].max()), 3), 'deepest', round(float(D['upv'][:, 2].max()), 4))
