"""audit.py -- <part> [with=hall,terrace]: before a part is melted together, every piece in it is checked against its neighbours.
FLOATING: touches nothing (nearest other thing more than 2 mm away). DEEP: runs more than the allowed depth into something it is not let into (a tenon is 25 mm). BURIED: lies wholly inside another piece. Pieces of the other parts (with=...) count as neighbours."""
import bpy, os, random, re, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); bpy.ops.wm.read_factory_settings(use_empty=True)
import numpy as np, dims, kit
from mathutils import Vector
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; part = A[0]; other = next((a[5:].split(',') for a in A if a.startswith('with=')), []); LIMIT = float(next((a[4:] for a in A if a.startswith('mm=')), 34)) / 1000; random.seed(part); kit.begin(part); ns = {k: v for k, v in vars(kit).items() if not k.startswith('__')}
def use(name): f = os.path.join(HERE, 'parts', name + '.py'); s = open(f, encoding='utf-8').read(); ns.update({k: getattr(kit.LIB, k) for k in kit.Library.MAKERS if k not in ns and re.search(rf'\b{k}\b', s)}); exec(compile(s, f, 'exec'), ns)
ns['use'] = use; use(part); T0 = time.time(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); P = []
def take(o, own):
    e = o.evaluated_get(dg); d = e.to_mesh(); n = len(d.vertices)
    if n < 4 or not len(d.polygons): e.to_mesh_clear(); return
    co = np.empty(n * 3, 'f4'); d.vertices.foreach_get('co', co); M = np.array(o.matrix_world); co = co.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; f = [tuple(p.vertices) for p in d.polygons]; e.to_mesh_clear(); P.append(dict(name=o.name, base=o.name.split('.')[0], co=co, lo=co.min(0), hi=co.max(0), bvh=BVHTree.FromPolygons(co.tolist(), f), own=own, vol=float(np.prod(np.maximum(co.max(0) - co.min(0), 1e-4)))))
seen = {}
for o in list(kit.col.objects):      # materials of one part (put) lie on the same place: take them as one piece
    if o.type == 'MESH' and o.name.split('.')[0] not in ('mist', 'lake', 'land'): take(o, True)
for n in other:
    f = os.path.join(os.path.dirname(HERE), "parts_try" if n == "land" else "parts", n + '.blend')
    with bpy.data.libraries.load(f) as (a, b): b.collections = [n]
    for c in b.collections: bpy.context.scene.collection.children.link(c); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); [take(o, False) for o in c.objects if o.type == 'MESH' and o.name.split('.')[0] not in ('mist', 'lake')]
N = len(P); LO, HI = np.array([p['lo'] for p in P]), np.array([p['hi'] for p in P]); TOL = .002; alone, deep, buried = [], {}, {}
DIRS = [Vector(d).normalized() for d in ((.31, .17, .94), (-.62, .71, .33), (.55, -.48, -.68))]
def inside(b, p):
    """how deep a point lies in a closed body: along three slanting rays the surface must be crossed an odd number of times; else 0"""
    p = Vector(p)
    for d in DIRS:
        o, n = p, 0
        while n < 60:
            h = b.ray_cast(o, d)
            if h[0] is None: break
            n += 1; o = h[0] + d * 1e-5
        if n % 2 == 0: return 0.
    return b.find_nearest(p)[3]
for i, p in enumerate(P):
    if not p['own']: continue
    near = np.where((LO <= p['hi'] + TOL).all(1) & (HI >= p['lo'] - TOL).all(1))[0]; touch = False; s = p['co'][np.random.default_rng(i).permutation(len(p['co']))[:260]]
    for j in near:
        if j == i: continue
        q = P[j]; hit = bool(p['bvh'].overlap(q['bvh'])); depth = [inside(q['bvh'], v) for v in s.tolist()]; m = max(depth); touch = touch or hit or m > 0 or any((r := q['bvh'].find_nearest(v, TOL))[0] is not None for v in s[:120].tolist())
        k = tuple(sorted((p['base'], q['base'])))
        if m > LIMIT and p['base'] != q['base']: e = deep.setdefault(k, [0, 0., None]); e[0] += 1; (m > e[1]) and e.__setitem__(slice(1, 3), [m, [round(float(c), 2) for c in s[int(np.argmax(depth))]]])
        if min(depth) > .001 and p['base'] != q['base']: e = buried.setdefault(k, [0, None]); e[0] += 1; e[1] = [round(float(c), 2) for c in p['co'].mean(0)]
    if not touch: alone.append((p['name'], [round(float(c), 2) for c in p['co'].mean(0)]))
print(f'AUDIT {part}: {sum(p["own"] for p in P)} pieces in {time.time() - T0:.0f} s; {len(alone)} float, {len(deep)} kinds run deeper than {LIMIT * 1000:.0f} mm, {len(buried)} kinds are buried', flush=True)
by = {}; [by.setdefault(n.split('.')[0], []).append(c) for n, c in alone]
for k, v in sorted(by.items(), key=lambda q: -len(q[1])): print(f'  FLOATING {k} x{len(v)} e.g. at {v[0]}')
for k, (c, m, w) in sorted(deep.items(), key=lambda q: -q[1][1])[:45]: print(f'  DEEP {k[0]} / {k[1]} x{c}: {m * 1000:.0f} mm at {w}')
for k, (c, w) in list(buried.items())[:25]: print(f'  BURIED {k[0]} / {k[1]} x{c} at {w}')
