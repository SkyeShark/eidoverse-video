"""leaves out of the drawing what a shot's cameras never see, unless its shadow could fall into the picture. Only for the open scene in memory; nothing is saved."""
import bpy, re
import numpy as np
from mathutils import Vector
KEEP = ('claude_', 'head_', 'face', 'oled', 'bench', 'seat', 'leg_', 'wedge', 'spindle', 'crest', 'stretcher', 'snow_path', 'snow_near', 'guest', 'mitt', 'coat', 'blanket', 'cup', 'tea', 'steam', 'robin', 'title', 'letter', 'beam', 'hill_star', 'hill_moon', 'hill_sun', 'hill_morning', 'shed', 'snowfall')
NOSHADOW = ('snowfall', 'hill_star', 'shed_smoke', 'village_smoke', 'hill_moon_disc', 'hill_morning', 'steam', 'woods_', 'valley_', 'hedges', 'village', 'ice', 'river')     # the far valley: its live shadows took a third of every picture and changed it by a seven-hundredth (compared at full size, 12-22)
def corners(o, dg):
    if o.type == 'EMPTY' and o.instance_type == 'COLLECTION' and o.instance_collection:
        P = [o.matrix_world @ q.matrix_world @ Vector(c) for q in o.instance_collection.all_objects if q.type == 'MESH' for c in q.bound_box]
        if not P: return None
        A = np.array(P); lo, hi = A.min(0), A.max(0); return np.array([(x, y, z) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])])
    if o.type != 'MESH': return None
    return np.array([o.matrix_world @ Vector(c) for c in o.bound_box])
def trim(sc, cams, f0, f1, say=True):
    V, now = [], sc.frame_current; lamps = [o for o in sc.objects if o.type == 'LIGHT' and o.data.type == 'SUN']; dg = bpy.context.evaluated_depsgraph_get()
    for a, b, c in cams:
        for f in sorted({a, b, *range(a, b + 1, max(10, (b - a) // 8))}):
            sc.frame_set(f); dg.update(); e = c.evaluated_get(dg); fr = e.data.view_frame(scene=sc); tx, ty = (1.14 * max(abs(v[k] / v.z) for v in fr) for k in (0, 1)); M = np.array(e.matrix_world.inverted()); L = []
            for l in lamps:
                q = l.evaluated_get(dg)
                if q.data.energy > .01 and not l.hide_render: L.append(np.array(q.matrix_world.to_3x3() @ Vector((0, 0, -1))))
            V.append((M, tx, ty, L))
    def out(P, M, tx, ty):
        q = P @ M[:3, :3].T + M[:3, 3]; z = -q[:, 2]; return (q[:, 0] > tx * z).all() or (-q[:, 0] > tx * z).all() or (q[:, 1] > ty * z).all() or (-q[:, 1] > ty * z).all() or (z < 0).all()
    gone, kept, shade = [], [], []
    for o in list(sc.objects):
        if o.hide_render: continue
        if o.name.startswith(NOSHADOW): o.visible_shadow = False
        if o.name.startswith(KEEP) or o.parent and o.parent.name.startswith(KEEP) or '_piece_' in o.name: continue                      # falling pieces of snow: where they are at the frames looked at says nothing
        P = corners(o, dg)
        if P is None: continue
        if any(not out(P, M, tx, ty) for M, tx, ty, L in V): kept.append(o); continue
        far = np.linalg.norm(P.mean(0)) > 220
        if not far:
            hit = False
            for M, tx, ty, L in V:
                for d in L:
                    T = min(500.0, (P[:, 2].max() - P[:, 2].min() + 6) / max(.012, -d[2]))
                    for s in np.linspace(0, T, 9)[:-1]:                                                          # the box of the tree carried along the light, piece by piece
                        if not out(np.vstack([P + d * s, P + d * (s + T / 8)]), M, tx, ty): hit = True; break
                    if hit: break
                if hit: break
            if hit: shade.append(o); continue
        o.hide_render = True; gone.append(o)
    sc.frame_set(now); base = lambda L: sorted({re.sub(r'[_.]?\d+.*$', '', o.name) for o in L})
    if say: print('NOTE trimmed', len(gone), base(gone)[:24], '| in view', len(kept), '| only for their shadow', len(shade), base(shade)[:12], flush=True)
    return gone
def unseen(sc, cams, f0, f1, names, w=384, h=216, say=True):
    """things with these names that no camera ray reaches in any of the sampled frames are left out altogether, evaluation too: what lies under a blanket is not computed for a camera behind it"""
    now, seen, O = sc.frame_current, set(), [o for o in sc.objects if o.type in ('MESH', 'CURVES', 'CURVE') and not o.hide_render and o.name.startswith(names)]
    if not O: return []
    for a, b, c in cams:
        for f in sorted({a, b, *range(a, b + 1, max(12, (b - a) // 6))}):
            sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); e = c.evaluated_get(dg); M = e.matrix_world; fr = [M @ v for v in e.data.view_frame(scene=sc)]; o = M.translation
            for y in range(h):
                l, r = fr[3].lerp(fr[2], (y + .5) / h), fr[0].lerp(fr[1], (y + .5) / h)
                for x in range(w):
                    p = l.lerp(r, (x + .5) / w); d = (p - o).normalized(); q = o
                    for _ in range(3):                                                                         # what is thin or fuzzy does not hide what is behind it
                        hit, loc, n, i, ob, mw = sc.ray_cast(dg, q, d)
                        if not hit: break
                        seen.add(ob.original.name)
                        if ob.original.type == 'MESH' and not any(k in ob.original.name for k in ('fibre', 'fuzz', 'yarn', 'fringe', 'steam', 'glass', 'hair')): break
                        q = loc + d * .002
    gone = [o for o in O if o.type == 'MESH' and o.name not in seen and not any(m.type in ('SURFACE_DEFORM', 'MESH_DEFORM', 'SHRINKWRAP') and getattr(m, 'target', getattr(m, 'object', None)) == o for q in O for m in q.modifiers)]
    for o in gone: o.hide_render = o.hide_viewport = True
    sc.frame_set(now)
    if say: print('NOTE never seen, left out:', [o.name for o in gone], '| seen:', [o.name for o in O if o not in gone], flush=True)
    return gone
