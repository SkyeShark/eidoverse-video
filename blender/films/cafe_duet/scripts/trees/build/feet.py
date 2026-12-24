"""Blender (CPU): does any part of a foot hang free? For every near tree in parts/land.blend: the points of its wood below the foot, and how far they stand outside the ground.      feet.py [new]   (new: with the meshes of trees.blend put in place first)"""
import bpy, sys, os, re, numpy as np; from mathutils.bvhtree import BVHTree; from mathutils import Vector, Matrix
W = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); new = 'new' in sys.argv; base = lambda n: re.sub(r'\.\d{3}$', '', n)
bpy.ops.wm.open_mainfile(filepath=os.environ.get('LAND', W + '/parts/land.blend'))
if new:
    names = {base(m.name) for m in bpy.data.meshes if m.name.startswith('tree_')}
    old = [m for m in bpy.data.meshes if m.name.startswith('tree_')]
    with bpy.data.libraries.load(os.environ.get('TREES_BLEND', W + '/trees/trees.blend'), link=False) as (a, b): b.meshes = [m for m in a.meshes if m in names]
    for d in old: d.user_remap({base(m.name): m for m in b.meshes}[base(d.name)])
tr = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.name.startswith('tree_')]; gr = [o for o in bpy.data.objects if o.type == 'MESH' and not base(o.data.name).startswith(('tree_', 'far', 'forest', 'imp_')) and not o.name.startswith(('far', 'forest', 'mist', 'air', 'water', 'lake'))]; print('FEET ground objects', [(o.name, len(o.data.polygons)) for o in gr if len(o.data.polygons) > 2000][:12])
at = lambda o: Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)                                              # matrix_world is not worked out in a file that was only opened
T = []
for o in gr:
    if len(o.data.polygons) > 2000: M = at(o); T.append((o.name, BVHTree.FromPolygons([M @ v.co for v in o.data.vertices], [p.vertices for p in o.data.polygons])))
bad = []; cam = Vector((0, -16, 2.6))
for o in tr:
    me = o.data; V = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); V = V[(V[:, 2] < -.12) & (np.hypot(V[:, 0], V[:, 1]) < 2.2)]; M = at(o); free = 0.; n = 0
    for v in V[::3]:
        p = M @ Vector(v.tolist()); best = None
        for _, t in T:
            q, nn, _, d = t.find_nearest(p)
            if q is not None and (best is None or d < best[0]): best = (d, (p - q).dot(nn))
        if best and best[1] > .03: n += 1; free = max(free, best[0])
    bad.append((free, n, len(V[::3]), base(me.name), tuple(round(c, 1) for c in o.location), round((o.location - cam).length)))
land = [t for n, t in T if n == 'land'][0]; roof = [(base(o.data.name), tuple(round(c, 1) for c in o.location)) for o in tr if (lambda h: h[0] is not None and h[1].z < 0)(land.ray_cast(o.location + Vector((0, 0, 2.6)), Vector((0, 0, -1)), 6.))]; print('FEET %d of %d stand on a CEILING (the first face under them looks down)' % (len(roof), len(tr)), roof[:30])
bad.sort(reverse=True); print('FEET %d near trees, %d with a part more than 5 cm free, %d more than 20 cm, %d more than 40 cm' % (len(bad), sum(b[0] > .05 for b in bad), sum(b[0] > .2 for b in bad), sum(b[0] > .4 for b in bad)))
for b in bad[:14]: print('FEET  free %.2f m  (%d of %d points)  %s at %s, %d m from the camera' % b)
