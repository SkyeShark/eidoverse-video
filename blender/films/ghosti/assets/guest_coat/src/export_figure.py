"""export_figure.py (Blender, CPU): the figure's bones at rest and along its dials -> data/figrig.npz (armature space of guest_rig, the nearer seat); and the main camera's view of what covers what"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
sys.path.insert(0, os.path.join(G, '..', 'guest')); import guest
sc = fresh(); D = {}
for what in ('near', 'figure'):
    r = guest.load(sc, what); vl = bpy.context.view_layer; r.animation_data.action = None
    for b in r.data.bones: D[f'{what}|rest|{b.name}'] = np.array(b.matrix_local)
    print('NOTE', what, r.name, 'root', [round(v, 3) for v in r.data.bones['root'].head_local], 'children', sorted(o.name for o in r.children_recursive)[:60])
    if what == 'near':
        for n, kw in [(f'sip_{u:.2f}', dict(sip=u)) for u in np.linspace(0, 1, 26)] + [('lean_0.34', dict(lean=.34)), ('lean_0.67', dict(lean=.67)), ('lean_1.00', dict(lean=1.)), ('breath_1.00', dict(breath=1.))]:
            for k in ('lean', 'sip', 'breath', 'yaw', 'tip', 'roll'): r[k] = float(kw.get(k, 0.))
            r.update_tag(); vl.update(); e = r.evaluated_get(bpy.context.evaluated_depsgraph_get())
            for b in e.pose.bones: D[f'{n}|{b.name}'] = np.array(b.matrix)
np.savez(G + '/data/figrig.npz', **D); print('FILM figrig')
