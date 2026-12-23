"""check_touch.py (Blender, CPU): does anything pass through anything? The tea on the film's clock: knitting against the sleeve's inside, each sleeve against the pot, the cup, the bench, the lap and the other sleeve. --step 6"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_tea import *
from mathutils.bvhtree import BVHTree
sc = fresh(); h, K, c, P = tea(sc, G + '/' + arg('--file', 'coat.blend')); vl = bpy.context.view_layer
with bpy.data.libraries.load(os.path.join(G, '..', 'wood', 'bench.blend')) as (s, d): d.collections = ['BENCH']
sc.collection.children.link(d.collections[0]); worst = {}
def geo(o, dg, mat=None):
    e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); t = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', t); W = np.array(e.matrix_world, np.float32); e.to_mesh_clear(); return v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3], t.reshape(-1, 3)
def tree(v, t): return BVHTree.FromPolygons(v.tolist(), t.tolist())
def deep(pts, bvh, lim=.03, square=.0):
    """the deepest of these points behind the surface (mm), where"""
    w, at = 0., None
    for p in pts:
        q = bvh.find_nearest(p, lim)
        if q[0] is None: continue
        r = Vector(p) - q[0]; d = r.dot(q[1])
        if square and r.length > 3e-4 and abs(d) < square * r.length: continue
        if d < w: w, at = d, p
    return -w * 1000, at
def note(k, f, r):
    if r[0] > worst.get(k, (0,))[0]: worst[k] = (round(r[0], 2), f, None if r[1] is None else [round(float(x), 3) for x in r[1]])
cross = {}
def meet(k, f, A, B, va, vb, ta, tb):
    """faces that really cut one another: how many, where, and how far the two surfaces reach past each other there (mm)"""
    r = A.overlap(B)
    if not r: return
    r = np.array(r); ca = va[ta[r[:, 0]]].mean(1); cb_ = vb[tb[r[:, 1]]]; nb_ = np.cross(cb_[:, 1] - cb_[:, 0], cb_[:, 2] - cb_[:, 0]); nb_ /= np.linalg.norm(nb_, axis=1, keepdims=True) + 1e-12; d = np.abs(((va[ta[r[:, 0]]] - cb_.mean(1)[:, None]) * nb_[:, None]).sum(2)).max(1) * 1000; q = cross.setdefault(k, []); q.append((f, len(r), round(float(np.percentile(d, 90)), 2), ca.mean(0).round(3).tolist()))
for f in range(arg('--f0', fr(228)), arg('--f1', fr(236)), arg('--step', 8)):
    sc.frame_set(f); vl.update(); dg = bpy.context.evaluated_depsgraph_get(); g = {}
    for s in 'LR':
        for n in ('', '_trim'): v, t = geo(bpy.data.objects[f'sleeve_{s}{n}'], dg); g[s + n] = (v, t, tree(v, t))
        j, jt = geo(bpy.data.objects[f'sleeve_{s}_jumper'], dg); meet(f'{s} jumper x sleeve', f, tree(j, jt), g[s][2], j, g[s][0], jt, g[s][1])
        if '--noyarn' in argv: continue
        y, yt = geo(bpy.data.objects[f'mitt_{s}_yarn'], dg); H = np.array(h.matrix_world @ h.pose.bones[f'hand_{s}'].matrix); q = (y - H[:3, 3]) @ H[:3, :3]; k = (np.abs(q) < .11).all(1) & (q[:, 1] < .06); yt = yt[k[yt].all(1)]; g['y' + s] = (y, yt, tree(y, yt)); [meet(f'{s} knitting x sleeve{n}', f, g['y' + s][2], g[s + n][2], y, g[s + n][0], yt, g[s + n][1]) for n in ('', '_trim')]
    for n in ('teapot', 'cup_1', 'seat_ash', 'seat_walnut', 'crest', 'guest_lap_coat'):
        o = bpy.data.objects.get(n)
        if o is None or (n == 'teapot' and f > fr(231)): continue
        v, t = geo(o, dg); b = tree(v, t); [meet(f'{s} sleeve x {n}', f, g[s][2], b, g[s][0], v, g[s][1], t) for s in 'LR']
    meet('sleeve x sleeve', f, g['L'][2], g['R'][2], g['L'][0], g['R'][0], g['L'][1], g['R'][1])
for k, q in cross.items(): w = max(q, key=lambda r: r[1]); print('NOTE', k, 'cut in', len(q), 'of the frames looked at:', [r[0] for r in q][:14], '| most faces', w[1], 'on frame', w[0], 'at', w[3], '| reach mm', max(r[2] for r in q), flush=True)
print('NOTE pairs that never touch are not listed')
