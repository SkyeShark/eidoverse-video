"""the wall behind the pinned sheet: how far each board stands"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import os, sys, bpy, numpy as np
from mathutils import Matrix, Vector
G = GH + '/assets/'
p = next(q for q in (G + 'workshop/workshop.blend', G + 'workshop/_tmp.blend') if os.path.exists(q)); bpy.ops.wm.open_mainfile(filepath=p)
dg = bpy.context.evaluated_depsgraph_get(); sc = bpy.context.scene
obs = [o for o in bpy.data.collections['wall_east'].all_objects if o.type == 'MESH']; print('SMALL wall objects', [o.name for o in obs][:40])
others = [o for c in ('printer', 'clutter', 'furniture', 'tools_south', 'marks', 'shadow_lamp') if c in bpy.data.collections for o in bpy.data.collections[c].all_objects if o.type == 'MESH']
near = []
for o in others:
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; lo = [min(b[k] for b in bb) for k in range(3)]; hi = [max(b[k] for b in bb) for k in range(3)]
    if hi[0] > 2.4 and lo[1] < -.10 and hi[1] > -.95 and lo[2] < 1.85 and hi[2] > 1.35: near.append((o.name, [round(v, 3) for v in lo], [round(v, 3) for v in hi]))
print('SMALL near the sheet:', near)
ys = np.linspace(-.52 - .36, -.52 + .36, 721); zs = np.linspace(1.60 - .19, 1.60 + .19, 381); D = np.full((len(zs), len(ys)), np.nan)
ev = [o.evaluated_get(dg) for o in obs]; inv = [o.matrix_world.inverted() for o in ev]
bbs = []
for o in ev:
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]; bbs.append([(min(b[k] for b in bb), max(b[k] for b in bb)) for k in range(3)])
use = [(o, i) for o, i, b in zip(ev, inv, bbs) if b[1][0] < -.1 and b[1][1] > -.95 and b[2][0] < 1.85 and b[2][1] > 1.35 and b[0][1] > 2.5]; print('SMALL walls used', [o.name for o, _ in use])
for i, z in enumerate(zs):
    for j, y in enumerate(ys):
        best = None
        for o, iv in use:
            a = iv @ Vector((2.45, y, z)); d = (iv.to_3x3() @ Vector((1, 0, 0))); h, loc, n, k = o.ray_cast(a, d, distance=.6)
            if h: x = (o.matrix_world @ loc).x; best = x if best is None else min(best, x)
        if best is not None: D[i, j] = best
print('SMALL wall x min %.4f max %.4f median %.4f' % (np.nanmin(D), np.nanmax(D), np.nanmedian(D)))
for i in range(0, len(zs), 24): print('SMALL z %.3f ' % zs[i], ' '.join('%.4f' % D[i, j] for j in range(0, len(ys), 60)))
np.savez(os.path.join(G, 'small/tmp/wall.npz'), D=D, ys=ys, zs=zs)
