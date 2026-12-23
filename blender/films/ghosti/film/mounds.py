"""THE BENCH STANDS IN THE SNOW, not on it. When it was set down its feet pressed up small crowns of snow (assets/tea/snowon.py, set_down); a night of snow has fallen on them since. Round each leg lies a soft
mound of the hill's own snow, some three centimetres deep at the leg, uneven, longer on the side away from the wind, with the rest of the crown still to be felt in it. The ground itself is not flat to the
millimetre and one foot stood a few millimetres over it: under a sun two degrees high that alone left a hand's breadth of light between a leg and its shadow."""
import math
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ground_of(sc):
    """the hill's snow near the bench as finished meshes, those that are drawn"""
    return [o for o in sc.objects if o.type == 'MESH' and not o.hide_render and o.name.startswith('snow_path_') and 'mound' not in o.name]
def legs(S, high=.031, wide=.082, reach=.205, wind=(.52, .85), seed=5):
    """a mound round each of the four legs; made once, still"""
    import snowon as SN
    sc = S.sc; bpy.context.view_layer.update(); G = ground_of(sc); O = bpy.data.objects; made = []; wa = math.atan2(wind[1], wind[0]); T = []
    for g in G:                                                                       # only what lies about the bench: the whole hill has a million faces
        M = np.array(g.matrix_world); V = np.empty(len(g.data.vertices) * 3, np.float32); g.data.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; F = np.empty(len(g.data.loops), np.int32); g.data.loops.foreach_get('vertex_index', F); st = np.empty(len(g.data.polygons), np.int32); n = np.empty(len(st), np.int32); g.data.polygons.foreach_get('loop_start', st); g.data.polygons.foreach_get('loop_total', n); q = st[n == 4]; F = np.stack([F[q + i] for i in range(4)], 1); near = ((np.abs(V[:, 0]) < 1.1) & (np.abs(V[:, 1]) < .65))[F].all(1); F = F[near]
        if len(F): u, i = np.unique(F, return_inverse=True); T.append(BVHTree.FromPolygons(V[u].tolist(), i.reshape(F.shape).tolist()))
    def floor(x, y): h = [t.ray_cast(Vector((x, y, 1.0)), Vector((0, 0, -1)), 3.0)[0] for t in T]; h = [p.z for p in h if p is not None]; return max(h) if h else 0.0
    mats = [m for g in G for m in g.data.materials if m]; r = np.random.RandomState(seed)
    for k in range(4):
        o = O.get(f'leg_{k + 1}')
        if o is None: continue
        v = np.array([o.matrix_world @ p.co for p in o.data.vertices]); lo = v[v[:, 2] < v[:, 2].min() + .004].mean(0); hi = v[(v[:, 2] > v[:, 2].min() + .022) & (v[:, 2] < v[:, 2].min() + .040)].mean(0); c = hi[:2]; nr, na = 64, 128; rad = .006 + (reach - .006) * np.linspace(0, 1, nr) ** 1.5; th = np.arange(na) * 2 * math.pi / na; R, A = np.meshgrid(rad, th, indexing='ij'); X, Y = c[0] + R * np.cos(A), c[1] + R * np.sin(A); H = high * r.uniform(.88, 1.14)
        lob = SN._n2(np.cos(A) * 1.3 + 9 * k, np.sin(A) * 1.3, 1.0, 60 + k); far = R / (1 + .26 * np.cos(A - wa) + .30 * lob); w = wide * r.uniform(.9, 1.12)                                                              # longer to leeward, and no two alike
        h = H * np.exp(-(far / w) ** 1.9) + .0062 * np.exp(-((far - .043) / .015) ** 2) * np.clip(.55 + 1.1 * SN._n2(np.cos(A) * 1.9 + 4 * k, np.sin(A) * 1.9, 1.0, 80 + k), .1, 1.4) - .0075 * np.exp(-(np.maximum(R - .0145, 0) / .0085) ** 2)                                   # the old crown under the new snow; close to the wood the snow stays a little lower
        up_ = np.clip(np.cos(A - wa - math.pi) * .75 + .9 * SN._n2(np.cos(A) * 2.3 + 6 * k, np.sin(A) * 2.3, 1.0, 110 + k) + .15, 0, 1); h = h + (.0215 * up_ + .006 * np.clip(SN._n2(np.cos(A) * 6 + 3 * k, np.sin(A) * 6, 1.0, 120 + k) + .2, 0, 1)) * np.exp(-(np.maximum(R - .0142, 0) / .0060) ** 1.5)                                   # on the windy side it has crept up the wood: no straight line where the leg goes in
        h = h + (.0019 * SN._n2(X, Y, 48, 90 + k) + .0007 * SN._n2(X, Y, 150, 95 + k)) * ss(reach, reach * .55, R) - .0016 * ss(.72 * reach, reach, R); g = np.array([[floor(x, y) for x, y in zip(a, b)] for a, b in zip(X, Y)]); g[0] = g[0].mean()
        for _ in range(2): g = (np.roll(g, 1, 1) + 2 * g + np.roll(g, -1, 1)) / 4 * ss(reach, reach * .8, R) + g * (1 - ss(reach, reach * .8, R))
        i = np.arange(nr * na).reshape(nr, na); a, b = i[:-1], i[1:]; F = np.stack([a, b, np.roll(b, -1, 1), np.roll(a, -1, 1)], -1).reshape(-1, 4); ob = SN.mesh(f'snow_path_mound_{k + 1}', np.stack([X, Y, g + h], -1).reshape(-1, 3), F, dict(trod=np.zeros(nr * na), dirt=np.zeros(nr * na)), mats[:1], (G[0].users_collection or [sc.collection])[0]); made.append(ob); e = R[:, 0].searchsorted(.0165)
        print('NOTE leg', k + 1, 'stands', round(float((g + h)[e].mean() - lo[2]) * 1000), 'mm deep in the snow (before:', round(float(g[e].mean() - lo[2]) * 1000, 1), 'mm)', flush=True)
    return made
def rail(SN, sc, right=-.160, left=.612, seed=33):
    """the night's snow on the back rail as the pictures before show it (the same bed), less what the blanket has brushed off and where the bird stands: it lies from `right` to that end and from `left` to the other"""
    f = lambda x, y: (lambda n: np.clip(ss(right + n, right - .045 + n, x) + ss(left + n, left + .030 + n, x), 0, 1))(.010 * SN._n2(x, y, 34, seed) + .004 * SN._n2(x, y, 120, seed + 1)); return SN.snow_on_bench(sc, parts=('crest', 'stretchers'), rail=f)
