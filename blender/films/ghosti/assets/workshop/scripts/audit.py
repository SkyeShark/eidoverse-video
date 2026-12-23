"""audit.py: where things stand, and what passes through what (BVH overlap between separate objects)"""
import os, sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
WS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARTS = os.path.join(WS, 'parts')
bpy.ops.wm.read_factory_settings(use_empty=True)
for f in sorted(os.listdir(PARTS)):
    if f == 'outside.blend' or not f.endswith('.blend'): continue
    with bpy.data.libraries.load(os.path.join(PARTS, f), link=False) as (a, b): b.collections = a.collections
    kids = {k.name for c in b.collections for k in c.children}
    for c in b.collections:
        if c.name not in kids: bpy.context.scene.collection.children.link(c)
dg = bpy.context.evaluated_depsgraph_get()
box = {}
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    P = [o.matrix_world @ Vector(c) for c in o.bound_box]; box[o.name] = (np.min(P, 0), np.max(P, 0))
for n in ('bench', 'vice_jaw', 'letter', 'book_149', 'newspaper', 'pencil', 'mug_brushes', 'jar_pencils', 'ink_bottle', 'dip_pen', 'paper_plane', 'paper_chisel', 'door', 'stool', 'steps', 'basket', 'crate', 'iron_plane', 'apron', 'broom', 'boards_leaning', 'stove', 'kettle', 'firewood', 'type_case', 'type_drawer', 'lamp', 'lamp_chain', 'handsaw_1', 'handsaw_2', 'tenon_saw', 'try_square', 'hand_drill', 'brace', 'hammer', 'claw_hammer', 'lantern', 'spokeshave', 'handscrew_1'):
    if n in box: print('[ws] AT', n, 'x %.3f..%.3f y %.3f..%.3f z %.3f..%.3f' % (box[n][0][0], box[n][1][0], box[n][0][1], box[n][1][1], box[n][0][2], box[n][1][2]))
    else: print('[ws] MISSING', n)
skip = ('_boards', '_nails', 'skirting', '_core', 'roof', 'floor', 'books_', 'window', 'post_', 'shavings', 'lamp', 'shelf_case', 'stove_', 'type_', 'wood_type', 'drying', 'rail_', 'sill_water', 'ink_bottle_glass', 'jar_glass', 'vice_bar', 'shadow_')
T = {}
def tree(o):
    if o.name not in T: T[o.name] = BVHTree.FromObject(o, dg)
    return T[o.name]
def wtree(o):
    e = o.evaluated_get(dg); me = e.to_mesh(); V = [o.matrix_world @ v.co for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]; t = BVHTree.FromPolygons(V, F); e.to_mesh_clear(); return t
W = {}
obs = [o for o in bpy.context.scene.objects if o.type == 'MESH' and len(o.data.polygons) < 120000]
hits = []
for i, a in enumerate(obs):
    for b in obs[i + 1:]:
        A, B = box[a.name], box[b.name]
        if (A[0] > B[1] - 0.001).any() or (B[0] > A[1] - 0.001).any(): continue
        if any(s in a.name for s in skip) and any(s in b.name for s in skip): continue
        for q in (a, b):
            if q.name not in W: W[q.name] = wtree(q)
        n = len(W[a.name].overlap(W[b.name]))
        if n: hits.append((n, a.name, b.name))
for n, a, b in sorted(hits, reverse=True): print('[ws] THROUGH', n, a, '|', b)
