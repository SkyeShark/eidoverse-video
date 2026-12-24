"""stand.py -- <land.blend> <out.npz>   (Blender): where every tree of a FINISHED part really stands (near trees and impostors, after trees.settle): kind, foot, size, turn. Then: python3 planted.py <out.npz>"""
import bpy, sys, numpy as np
f, out = sys.argv[sys.argv.index('--') + 1:][:2]; bpy.ops.wm.read_factory_settings(use_empty=True); K = ['pine_0', 'pine_1', 'pine_2', 'pine_3', 'willow_0', 'willow_1', 'broad_0', 'broad_1']; rows = []
with bpy.data.libraries.load(f) as (a, b): b.collections = [c for c in a.collections if c == 'land']
for o in b.collections[0].all_objects:
    if o.type != 'MESH': continue
    n = o.data.name
    if n.startswith('tree_') and '_'.join(n.split('_')[1:3]) in K: rows.append((K.index('_'.join(n.split('_')[1:3])), *o.location, o.scale[0], o.rotation_euler.z, 1))
    elif o.data.materials and o.data.materials[0] and o.data.materials[0].name.startswith('imp_'):
        k = o.data.materials[0].name[4:].split('.')[0]
        if k not in K: continue
        g = lambda q: (lambda v: (o.data.attributes[q].data.foreach_get('vector', v), v.reshape(-1, 3)[::4])[1])(np.empty(len(o.data.vertices) * 3, 'f4')); p, s = g('foot'), g('stand'); rows += [(K.index(k), *q, t[0], t[1], 0) for q, t in zip(p.tolist(), s.tolist())]
r = np.array(rows); r = r[np.hypot(r[:, 1], r[:, 2]) < 330]; np.savez(out, names=np.array(K), kind=r[:, 0].astype(int), at=r[:, 1:4], size=r[:, 4], turn=r[:, 5], zone=r[:, 6].astype(int)); print('STAND', len(r), 'trees,', int(r[:, 6].sum()), 'near')
