"""check.py: does anything of mine pass through anything? The deepest point of each piece inside each other piece (mm), on small.blend, with the bench upside down and the wall"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shop import *
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'small.blend'))
def islands(o, W=None):
    me = o.data; n = len(me.vertices); V = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', V); M = np.array(W if W is not None else o.matrix_world); V = V.reshape(-1, 3).astype(float) @ M[:3, :3].T + M[:3, 3]; E = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); lab = np.arange(n)
    while True:
        m = np.minimum(lab[E[:, 0]], lab[E[:, 1]]); new = lab.copy(); np.minimum.at(new, E[:, 0], m); np.minimum.at(new, E[:, 1], m); new = new[new]
        if (new == lab).all(): break
        lab = new
    F = [p.vertices[:] for p in me.polygons]; mt = np.array([p.material_index for p in me.polygons]); fl = lab[np.array([f[0] for f in F])]; out = []
    for l in np.unique(lab): ids = np.where(lab == l)[0]; k = np.where(fl == l)[0]; re = {int(i): j for j, i in enumerate(ids)}; out.append((f'{me.materials[mt[k[0]]].name}#{len(out)}', V[ids], [[re[i] for i in F[j]] for j in k])) if len(k) else None
    return out
def depth(A, B):
    """the deepest vertex of A inside B (mm)"""
    (na, Va, Fa), (nb, Vb, Fb) = A, B; lo, hi = Vb.min(0) - 1e-4, Vb.max(0) + 1e-4; k = ((Va > lo) & (Va < hi)).all(1)
    if not k.any(): return 0., None
    t = BVHTree.FromPolygons([tuple(v) for v in Vb], Fb); best, at = 0., None
    for p in Va[k][:: max(1, k.sum() // 6000)]:
        loc, nr, i, d = t.find_nearest(Vector(p))
        if loc is None or d < 1e-5: continue
        if (Vector(p) - loc).dot(nr) < 0:
            hits = 0; q = Vector(p)                                                   # really inside: an odd number of walls above it
            while True:
                h = t.ray_cast(q, Vector((.0123, .0071, 1)).normalized())
                if h[0] is None: break
                hits += 1; q = h[0] + Vector((.0123, .0071, 1)).normalized() * 1e-6
            if hits % 2 and d > best: best, at = d, tuple(round(v, 4) for v in p)
    return best * 1000, at
def pairs(P, tag, tell=.05):
    worst = 0
    for i, a in enumerate(P):
        for j, b in enumerate(P):
            if i == j or (a[1].max(0) < b[1].min(0)).any() or (b[1].max(0) < a[1].min(0)).any(): continue
            d, at = depth(a, b); worst = max(worst, d)
            if d > tell: say(tag, a[0], 'inside', b[0], round(d, 3), 'mm at', at)
    say(tag, 'pieces', len(P), 'worst', round(worst, 3), 'mm')
want = sys.argv[sys.argv.index('--') + 1:] or ['floppy', 'trestle', 'bench', 'sheet']; O = bpy.data.objects
if 'floppy' in want: pairs(islands(O['floppy']), 'floppy', .02)
if 'trestle' in want: [pairs([q for q in islands(O[f'trestle_{k}'])], f'trestle_{k}', .35) for k in (1, 2)]
if 'bench' in want:
    with bpy.data.libraries.load(os.path.join(ASSETS, 'wood', 'bench.blend')) as (a, b): b.objects = [n for n in a.objects if n.startswith(('seat', 'key', 'leg', 'wedge'))]
    FL = Matrix.Translation((0, -1.02, .905)) @ Matrix.Rotation(math.pi, 4, 'X'); B = [q for o in b.objects for q in [(o.name, *islands(o, FL @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale))[0][1:])]]
    for k in (1, 2):
        T_ = islands(O[f'trestle_{k}'], Matrix.Translation(((-.45, .45)[k - 1], -1.02, 0))); w = 0
        for t in T_:
            for q in B: d = max(depth(t, q)[0], depth(q, t)[0]); w = max(w, d); d > .01 and say('bench', q[0], t[0], round(d, 3))
        beam = T_[0][1]; say('bench over trestle', k, 'deepest', round(w, 3), 'mm; top of the beam', round(beam[:, 2].max() * 1000, 3))
if 'sheet' in want:
    S = [(o.name, *islands(o)[0][1:]) for n in ('sheet_pinned', 'pin_1', 'pin_2', 'pin_3', 'pin_4') for o in [O[n]]]; pairs(S, 'sheet', .02)
