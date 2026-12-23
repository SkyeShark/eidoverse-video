"""in Blender: measures the wooden seat as a height map -> sim/seat.npz (the floor of the last scene)"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import bpy, sys, numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
with bpy.data.libraries.load(GH + '/assets/wood/bench.blend') as (a,b): b.collections=[c for c in a.collections if c=='BENCH']
sc.collection.children.link(b.collections[0])
for o in list(b.collections[0].all_objects):
    if not o.name.startswith(('seat_','key_')): o.hide_viewport=True
dg=bpy.context.evaluated_depsgraph_get(); dg.update()
xs=np.arange(-.752,.0501,.004); ys=np.arange(-.212,.1901,.004); H=np.full((len(xs),len(ys)),np.nan)
for i,x in enumerate(xs):
    for j,y in enumerate(ys):
        h=sc.ray_cast(dg, Vector((x,y,.62)), Vector((0,0,-1)))
        if h[0]: H[i,j]=h[1].z
np.savez(GH + '/assets/toys_ghost/sim/seat.npz', x=xs, y=ys, H=H); print('SEAT saved', np.isnan(H).mean(), np.nanmin(H), np.nanmax(H))
