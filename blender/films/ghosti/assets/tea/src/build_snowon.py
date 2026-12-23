"""snowon.blend: the bench's snow, ready made (collection snow_on_bench, bench at the world origin), and every material and node group snowon.py uses"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import sys; sys.path.insert(0, GH + '/assets/tea/src')
from sit import *
import snowon as SO
sc = fresh(); B = bench(sc); beds = SO.snow_on_bench(sc); print('NOTE', {k: len(o.data.vertices) for k, o in beds.items()})
for o in list(B.objects): bpy.data.objects.remove(o)
bpy.data.collections.remove(B)
for g in (SO.grow, SO.swept, SO.skin, SO.wisps, SO.crumb, SO.grain): g().use_fake_user = True
for k in ('lump', 'dust', 'mist', 'drop'): SO.play(k).use_fake_user = True
for k in ('mist', 'sheet', 'dust'): SO.air_mat(k).use_fake_user = True
SO.snow_mat().use_fake_user = True; SO.stream_mat().use_fake_user = True
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=T + '/snowon.blend', compress=True); print('FILM snowon.blend', round(os.path.getsize(T + '/snowon.blend') / 1e6, 2), 'MB', [c.name for c in bpy.data.collections], [m.name for m in bpy.data.materials], [g.name for g in bpy.data.node_groups])
