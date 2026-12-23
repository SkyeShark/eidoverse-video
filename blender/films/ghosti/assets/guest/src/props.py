"""props.py (Blender, CPU): signed distance grids and light meshes of the teapot, the cup and the bench -> data/prop_*.npz (metres)"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
from mathutils.bvhtree import BVHTree
import bmesh
A = os.path.join(G, '..')
def load(path, names):
    with bpy.data.libraries.load(path) as (s, d): print('NOTE', os.path.basename(path), 'objects', s.objects[:40], 'collections', s.collections); d.objects = [n for n in s.objects if n in names or names == '*']
    return [o for o in d.objects if o and o.type == 'MESH']
def world_mesh(obs, tri_to=60000):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V, T, off = [], [], 0
    for o in obs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); W = np.array(o.matrix_world); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); V.append(v @ W[:3, :3].T + W[:3, 3]); T.append(t.reshape(-1, 3) + off); off += len(v); e.to_mesh_clear()
    return np.concatenate(V), np.concatenate(T)
def grid(V, T, h, pad):
    b = BVHTree.FromPolygons(V.tolist(), T.tolist()); lo = V.min(0) - pad; n = np.ceil((V.max(0) + pad - lo) / h).astype(int) + 1; D = np.empty(n, np.float32); cap = pad * 1.5
    fn = b.find_nearest
    for i in range(n[0]):
        for j in range(n[1]):
            for k in range(n[2]):
                p = Vector((lo[0] + i * h, lo[1] + j * h, lo[2] + k * h)); co, no, ix, d = fn(p); D[i, j, k] = d if (p - co).dot(no) >= 0 else -d
    return D, lo
sc = fresh()
for what in arg('--what', 'tea,bench').split(','):
    t = time.time()
    if what == 'tea':
        obs = load(os.path.join(A, 'tea', 'tea.blend'), ('teapot', 'teapot_lid', 'cup_1', 'cup_2'))
        for o in obs: sc.collection.objects.link(o)
        bpy.context.view_layer.update()
        for tag, ns, h in (('pot', ('teapot', 'teapot_lid'), .003), ('cup', ('cup_1',), .002)):
            q = [o for o in obs if o.name in ns]; print('NOTE', tag, [(o.name, [round(x, 4) for x in o.location], o.parent.name if o.parent else None) for o in q]); V, T = world_mesh(q); 
            if tag == 'cup': V = V - np.array(q[0].matrix_world)[:3, 3]
            print('NOTE', tag, len(V), 'verts', V.min(0).round(4), V.max(0).round(4)); D, lo = grid(V, T, h, .012); np.savez_compressed(f'{G}/data/prop_{tag}.npz', D=D, lo=lo, h=h, V=V.astype(np.float32), T=T); print('NOTE grid', D.shape, round(time.time() - t, 1), 's')
    if what == 'bench':
        with bpy.data.libraries.load(os.path.join(A, 'wood', 'bench.blend')) as (s, d): d.collections = ['BENCH']
        sc.collection.children.link(d.collections[0]); obs = [o for o in d.collections[0].all_objects if o.type == 'MESH']; V, T = world_mesh(obs); print('NOTE bench', len(obs), 'objects', len(V), 'verts', V.min(0).round(3), V.max(0).round(3), [o.name for o in obs][:30]); np.savez_compressed(f'{G}/data/prop_bench.npz', V=V.astype(np.float32), T=T)
    if what == 'benchgrid':
        q = np.load(f'{G}/data/prop_bench.npz'); V, T = q['V'].astype(float), q['T']; b = BVHTree.FromPolygons(V.tolist(), T.tolist()); h = .008; lo = np.array([-.42, -.36, -.008]); n = np.array([178, 104, 116]); D = np.empty(n, np.float32); fn = b.find_nearest
        for i in range(n[0]):
            for j in range(n[1]):
                for k_ in range(n[2]):
                    p = Vector((lo[0] + i * h, lo[1] + j * h, lo[2] + k_ * h)); r = fn(p, .15)
                    D[i, j, k_] = .15 if r[0] is None else (r[3] if (p - r[0]).dot(r[1]) >= 0 else -r[3])
        np.savez_compressed(f'{G}/data/grid_bench.npz', D=D, lo=lo, h=h); print('NOTE bench grid', D.shape, round(time.time() - t, 1), 's')
