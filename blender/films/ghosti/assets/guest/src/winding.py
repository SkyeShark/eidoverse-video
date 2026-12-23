import bpy, sys, os, numpy as np
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in ('guest_near.blend', 'hands.blend'):
    bpy.ops.wm.open_mainfile(filepath=G + '/' + f)
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.data.polygons: continue
        m = o.data; ne = len(m.loops); v = np.empty(ne, np.int64); m.loops.foreach_get('vertex_index', v); st = np.empty(len(m.polygons), np.int64); tot = st.copy(); m.polygons.foreach_get('loop_start', st); m.polygons.foreach_get('loop_total', tot)
        nx = np.arange(ne) + 1; nx[st + tot - 1] = st; a, b = v, v[nx]; k = a * 10**8 + b; u, c = np.unique(k, return_counts=True); open_ = int((~np.isin(k, b * 10**8 + a)).sum())
        if ne < 3e6 or True: print('NOTE WIND', f, o.name, len(m.polygons), 'faces; edges wound twice', int((c > 1).sum()), '; open', open_)
