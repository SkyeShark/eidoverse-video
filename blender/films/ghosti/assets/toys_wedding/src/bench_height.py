"""the real bench top under my stage: heights (mm over z 0.86) on a 20 mm grid -> tex/bench_top.npz"""
import bpy, os, numpy as np
from mathutils import Vector, Matrix
import math
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, '..', 'workshop', 'parts', 'bench.blend')); dg = bpy.context.evaluated_depsgraph_get(); print('FILM', [(o.name, tuple(round(v, 3) for v in o.matrix_world.translation)) for o in bpy.data.objects if o.name.startswith('bench')])
M = Matrix.Translation((-.3, .35, .86)) @ Matrix.Rotation(math.radians(90), 4, 'Z'); o = bpy.data.objects['bench'].evaluated_get(dg); I = o.matrix_world.inverted(); X, Y = np.arange(-340, 341, 10), np.arange(-600, 801, 10); H = np.full((len(X), len(Y)), np.nan)
for i, x in enumerate(X):
    for j, y in enumerate(Y):
        p = I @ (M @ Vector((x * .001, y * .001, .05))); ok, h, n, f = o.ray_cast(p, I.to_3x3() @ Vector((0, 0, -1)), distance=.2)
        if ok: H[i, j] = ((M.inverted() @ (o.matrix_world @ h)).z) * 1000
np.savez(os.path.join(HERE, 'tex', 'bench_top.npz'), X=X, Y=Y, H=H)
sec = lambda n, x0, x1, y0, y1: print('FILM', n, 'min', np.nanmin(H[(X >= x0) & (X <= x1)][:, (Y >= y0) & (Y <= y1)]).round(2), 'max', np.nanmax(H[(X >= x0) & (X <= x1)][:, (Y >= y0) & (Y <= y1)]).round(2), 'median', np.nanmedian(H[(X >= x0) & (X <= x1)][:, (Y >= y0) & (Y <= y1)]).round(2))
sec('stage', -330, 330, -200, 550); sec('sheet', -30, 330, -130, 120); sec('sheet back', -30, 330, 170, 420); sec('chip', -310, -40, -160, 160); sec('dancers', -240, 240, 250, 400); sec('strip -260..-50', -250, -60, -200, 500); sec('mid', -40, 140, -200, 500); sec('right', 160, 330, -200, 500)
