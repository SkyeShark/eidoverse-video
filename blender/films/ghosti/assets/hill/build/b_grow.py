"""Blender: grow the wood with SeedThree. parts/grown.blend (one collection per tree, at the origin) and data/tree_<name>.npz (triangles, for the snow)."""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import bpy, sys, os, math, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), GH + '/studio/blender']
import hk, bk
os.environ.setdefault('SEEDTHREE_DIR', 'SeedThree-blender')                      # a checkout of SeedThree's Blender edition
from eidoblend.trees import make_seed_tree
bk.reset(); only = sys.argv[sys.argv.index('--') + 1:]
def fir(h, seed, droop, dens, sh=0, leaf=0.46, l1=0.30, **k): return ('douglasFir', seed, {'height': h, 'levels': 3, 'crownShape': sh, 'branchDensity': 45, 'branchAngle': 95, 'gnarliness': 14, 'leafSize': leaf, 'leavesPerBranch': 12,
        'paramOverrides': {'branches': {1: dens, 2: 20}, 'downAngle': {1: droop, 2: 74}, 'length': {1: l1, 2: 0.36}, 'curve': {1: 20, 2: 10}, **k}, 'trunkThickness': 0.85})
def bare(sp, h, seed, **k): return (sp, seed, {'height': h, 'levels': 4, 'leavesPerBranch': 0, **k})
T = {'fir_a': fir(13.0, 11, 104, 74), 'fir_b': fir(10.5, 23, 100, 64, l1=0.34), 'fir_c': fir(15.0, 37, 108, 84, l1=0.255), 'fir_d': fir(8.0, 41, 101, 52, l1=0.36), 'fir_s': fir(3.6, 52, 92, 34, leaf=0.27, l1=0.40),
     'oak': bare('whiteOak', 9.0, 1737, trunks=1, trunkThickness=1.7, crownShape=2, branchDensity=22, branchAngle=66, gnarliness=88, paramOverrides={'length': {1: 0.60, 2: 0.46, 3: 0.42}, 'branches': {2: 17, 3: 13}, 'downAngle': {3: 46}, 'curveV': {3: 66}, 'curveRes': {0: 22, 1: 16, 2: 11, 3: 7}, 'radialSegments': {0: 24, 1: 14, 2: 8, 3: 5}}),
     'bare_a': bare('whiteOak', 13, 7, trunks=1, trunkThickness=1.2, crownShape=2, branchDensity=22, branchAngle=58, gnarliness=60, paramOverrides={'length': {1: 0.5, 2: 0.44, 3: 0.42}, 'branches': {2: 15, 3: 9}, 'downAngle': {3: 45}}),
     'bare_b': bare('americanBeech', 16, 5, trunks=1, trunkThickness=1.0, branchDensity=26, branchAngle=44, gnarliness=34, paramOverrides={'branches': {2: 15, 3: 9}, 'length': {3: 0.42}, 'downAngle': {3: 42}}),
     'bare_c': bare('redMaple', 11, 9, trunks=1, trunkThickness=1.0, branchDensity=26, branchAngle=50, gnarliness=44, paramOverrides={'branches': {2: 15, 3: 9}, 'length': {3: 0.42}, 'downAngle': {3: 42}})}
for name, (sp, seed, d) in T.items():
    if only and name not in only: continue
    try: t = make_seed_tree(species=sp, seed=seed, dials=d, wind=name.startswith('fir') or name == 'oak', fruit=False)
    except Exception as e:
        d2 = {k: v for k, v in d.items()}; print('retry', name, repr(e)[:300]); d2['levels'] = 3; t = make_seed_tree(species=sp, seed=seed, dials=d2, wind=False, fruit=False)
    root = t['object']; c = bk.collection('T_' + name); obs = [root] + list(root.children_recursive)
    for o in obs:
        for k in list(o.users_collection): k.objects.unlink(o)
        c.objects.link(o); o.name = '%s_%s' % (name, o.name.split('.')[0][-24:])
    s = t['stats']['summary']; print(name, {k: s[k] for k in ('heightMeters', 'widthMeters', 'lod0Triangles')}, [(o.name, o.type) for o in obs][:5])
    dg = bpy.context.evaluated_depsgraph_get(); out = {}
    for o in obs:
        if o.type != 'MESH': continue
        me = o.data; n = len(me.vertices); v = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); M = np.array(o.matrix_world); v = v @ M[:3, :3].T + M[:3, 3]; me.calc_loop_triangles(); f = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', f); k = 'leaf' if 'foliage' in o.name.lower() or 'leaf' in o.name.lower() or 'leaves' in o.name.lower() else 'bark'
        out[k + '_v'], out[k + '_f'] = v, f.reshape(-1, 3); print('   ', k, o.name, n, 'inst' if o.modifiers else '')
    np.savez(os.path.join(hk.DATA, 'tree_%s.npz' % name), **out)
bk.save('grown.blend'); print('GROWN OK')
