"""my body against everything near it, through a whole shot: where I push into something, how deep, and when"""
import bpy, numpy as np, time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SKIP = ('sky_', 'hill_', 'fir_', 'fence', 'yard_', 'snow', 'standin', 'air_', 'window_', 'dust', 'claude_', 'face_', 'head_', 'floor', 'valley', 'si_', 'conifer', 'steam', 'tea_pour')
RAY = Vector((.12, .41, .90)).normalized()
def inside(t, p):
    c = 0; q = p.copy()
    for _ in range(30):
        h = t.ray_cast(q, RAY)
        if h[0] is None: break
        c += 1; q = h[0] + RAY * 1e-4
    return c % 2 == 1
def mesh_of(o, dg):
    e = o.evaluated_get(dg); m = e.to_mesh(); M = e.matrix_world; n = len(m.vertices); v = np.empty(n * 3, np.float32); m.vertices.foreach_get('co', v); W = np.array(M, np.float32); V = v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; P = [tuple(p.vertices) for p in m.polygons]; e.to_mesh_clear(); return V, P
def check(sc, frames, limit=.006, only=None, step=5):
    dg = bpy.context.evaluated_depsgraph_get(); body = [o for o in sc.objects if o.name.split('.')[0] in ('claude_body', 'claude_head')]; own = {}
    for o in body: nm = {g.index: g.name for g in o.vertex_groups}; own[o.name] = np.array([nm.get(max(v.groups, key=lambda g: g.weight).group, '?') if len(v.groups) else '?' for v in o.data.vertices])
    static, worst, t0 = {}, {}, time.time()
    for f in frames:
        sc.frame_set(f); dg.update(); B = []
        for o in body: V, P = mesh_of(o, dg); B.append((o.name, V))
        A = np.concatenate([b[1] for b in B]); names = np.concatenate([own[b[0]][:len(b[1])] for b in B]); lo, hi = A.min(0), A.max(0)
        for o in sc.objects:
            if o.type != 'MESH' or o.hide_render or any(o.name.startswith(s) for s in SKIP) or (only and o.name not in only): continue
            mv = o.animation_data is not None or (o.parent is not None and o.parent.animation_data is not None)
            if o.name in static and not mv: V, P, l, h, t = static[o.name]
            else:
                e = o.evaluated_get(dg); bb = np.array([e.matrix_world @ Vector(c) for c in e.bound_box]); 
                if (bb.min(0) > hi).any() or (bb.max(0) < lo).any(): continue
                V, P = mesh_of(o, dg)
                if not P: continue
                l, h = V.min(0), V.max(0); t = None
                if not mv: static[o.name] = [V, P, l, h, t]
            k = np.where(((A > l) & (A < h)).all(1))[0][::step]
            if not len(k): continue
            if t is None: t = BVHTree.FromPolygons([Vector(v) for v in V], P); (static.__setitem__(o.name, [V, P, l, h, t]) if not mv else None)
            for i in k:
                p = Vector(A[i]); q, n, _, d = t.find_nearest(p)
                if q is None or d < limit or (p - q).dot(n) > 0: continue
                if inside(t, p):
                    key = (o.name, str(names[i])); w = worst.get(key)
                    if w is None or d > w[0]: worst[key] = (d, f)
    for (o, b), (d, f) in sorted(worst.items(), key=lambda q: -q[1][0])[:16]: print(f'NOTE clip {1000 * d:.0f} mm: my {b} in {o} at frame {f} ({(f - 1) / 24:.2f} s)')
    print('NOTE clip done', len(worst), 'places,', len(list(frames)), 'frames,', round(time.time() - t0), 's', flush=True)

THIN = ('letter', 'newspaper', 'rub', 'sheet', 'paper', 'cloth', 'rag', 'page', 'book_149', 'poster')
def sheets(sc, frames, limit=.0025):
    """thin things have no inside, so check() cannot see a finger that goes through them: here every triangle of my hands is crossed with every triangle of the sheet; how far the smaller part sticks out on the other side"""
    dg = bpy.context.evaluated_depsgraph_get(); body = [o for o in sc.objects if o.name.split('.')[0] in ('claude_body', 'claude_head')]; own = {}; worst = {}; t0 = time.time(); seen = set()
    for o in body: nm = {g.index: g.name for g in o.vertex_groups}; own[o.name] = np.array([nm.get(max(v.groups, key=lambda g: g.weight).group, '?') if len(v.groups) else '?' for v in o.data.vertices])
    for f in frames:
        sc.frame_set(f); dg.update(); T = [o for o in sc.objects if o.type == 'MESH' and not o.hide_render and any(w in o.name.lower() for w in THIN) and not o.name.startswith(('claude', 'head_', 'face_'))]; seen |= {o.name for o in T}
        if not T: continue
        H = []
        for o in body:
            V, P = mesh_of(o, dg); n_ = own[o.name][:len(V)]; hand = np.array([('Hand' in n or any(k in n for k in ('Thumb', 'Index', 'Middle', 'Ring', 'Little', 'Wrist'))) for n in n_])
            if not hand.any(): continue
            Q = [q for q in P if hand[q[0]]]; H.append((V, Q, n_, BVHTree.FromPolygons([Vector(v) for v in V], Q)))
        for o in T:
            V, P = mesh_of(o, dg)
            if not P: continue
            t = BVHTree.FromPolygons([Vector(v) for v in V], P)
            for Vh, Q, n_, b in H:
                for link in {str(n_[Q[i][0]]) for i, _ in b.overlap(t)}:
                    sd = []
                    for v in Vh[n_ == link]:
                        q, n, _, d = t.find_nearest(Vector(v), .03)
                        if q is not None and d > 1e-5 and abs((Vector(v) - q).normalized().dot(n)) > .75: sd.append(d if (Vector(v) - q).dot(n) > 0 else -d)      # straight above or below the sheet, not beside its edge
                    if not sd: continue
                    d = min(max(max(sd), 0), max(-min(sd), 0)); w = worst.get((o.name, link))
                    if d > limit and (w is None or d > w[0]): worst[(o.name, link)] = (d, f)
    for (o, b), (d, f) in sorted(worst.items(), key=lambda q: -q[1][0])[:14]: print(f'NOTE sheet {1000 * d:.0f} mm: my {b} through {o} at frame {f} ({(f - 1) / 24:.2f} s)')
    print('NOTE sheet done', len(worst), 'places in', sorted(seen), round(time.time() - t0), 's', flush=True)
