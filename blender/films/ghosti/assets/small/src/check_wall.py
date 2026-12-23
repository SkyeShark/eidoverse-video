"""check_wall.py: the pinned sheet on the real wall: how far any nail head or board stands into the paper (mm)"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shop import *
from mathutils import Matrix, Vector
W = os.path.join(ASSETS, 'workshop'); bpy.ops.wm.open_mainfile(filepath=next(p for p in (os.path.join(W, 'workshop.blend'), os.path.join(W, '_tmp.blend')) if os.path.exists(p)))
d = np.load(os.path.join(TEX, 'sheet_shape.npz')); P, X, Y, place = d['P'], d['X'], d['Y'], d['place']; M = np.array(Matrix.Translation(Vector(place)) @ Matrix(((0, 0, -1), (-1, 0, 0), (0, 1, 0))).to_4x4() @ Matrix.Rotation(math.radians(-1.6), 4, 'Z')); IM = np.linalg.inv(M); dg = bpy.context.evaluated_depsgraph_get()
from mathutils.bvhtree import BVHTree
m, n = P.shape[:2]; i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij'); F = np.stack([i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j], -1).reshape(-1, 4); back = BVHTree.FromPolygons([tuple(v) for v in P.reshape(-1, 3)], F.tolist())
for nm in ('east_boards', 'east_nails', 'east_core_0'):
    o = bpy.data.objects[nm].evaluated_get(dg); me = o.to_mesh(); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); L = np.array(o.matrix_world); V = V.reshape(-1, 3) @ L[:3, :3].T + L[:3, 3]; q = V @ IM[:3, :3].T + IM[:3, 3]; k = (np.abs(q[:, 0]) < .3199) & (np.abs(q[:, 1]) < .1499) & (q[:, 2] > -.02); worst = -9e9
    for p in q[k]:
        h = back.ray_cast(Vector((p[0], p[1], -.05)), Vector((0, 0, 1)))
        if h[0] is not None: worst = max(worst, p[2] - h[0].z)
    say(nm, int(k.sum()), 'points behind the sheet; nearest to its back (mm, + is into the paper):', round(worst * 1000, 3))
