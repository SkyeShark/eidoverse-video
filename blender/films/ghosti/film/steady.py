"""materials that stay as they are from frame to frame. A keyed or driven Value node inside a material (a clock for drifting fog, twinkling stars) makes the engine take the whole material apart
and build it again for every frame. Here every such value moves out to a keyed property of the scene, which the material only reads. The numbers stay the same; checked on the way."""
import re
import bpy
def _curves(ad):
    for l in ad.action.layers:
        for st in l.strips:
            for cb in st.channelbags:
                if ad.action_slot is None or cb.slot_handle == ad.action_slot.handle: yield from cb.fcurves
def steady(sc, f0, f1, say=True):
    made, left, F = [], [], list(range(f0 - 2, f1 + 3)); trees = [(g.name, g) for g in bpy.data.node_groups if g.bl_idname == 'ShaderNodeTree'] + [(m.name, m.node_tree) for m in [*bpy.data.materials, *bpy.data.worlds, *bpy.data.lights] if getattr(m, 'node_tree', None)]; now = sc.frame_current; jobs = []
    for name, t in trees:
        ad = t.animation_data
        if not ad or t.library: 
            if ad and t.library: left.append((name, 'linked'))
            continue
        P = {}
        if ad.action:
            for c in _curves(ad): P[c.data_path] = ('curve', c)
        for d in ad.drivers: P[d.data_path] = ('driver', d)
        good = {p: q for p, q in P.items() if p.startswith('nodes["') and p.endswith('.outputs[0].default_value') and t.nodes[p.split('"')[1]].type == 'VALUE' or p.endswith('.outputs[0].default_value[0]')}
        if len(good) != len(P): left.append((name, [p for p in P if p not in good][:3])); continue
        if P: jobs.append((name, t, P))
    V = {}
    for name, t, P in jobs:                                                                                   # curves can be read off; drivers are read from the evaluated scene
        for p, (kind, c) in P.items(): V[name, p] = [c.evaluate(f) for f in F] if kind == 'curve' else []
    for name, t, P in jobs:
        for p, (kind, c) in P.items():
            if kind != 'driver': continue
            x = c.driver.expression; ok = c.driver.type == 'SCRIPTED' and not c.driver.variables and re.fullmatch(r'(frame|[0-9.+\-*/() ])+', x); V[name, p] = [eval(x, {'__builtins__': {}}, {'frame': f}) for f in F] if ok else None
    skip = {n for (n, p), v in V.items() if v is None}; left += [(n, 'driven by a formula I do not read') for n in skip]; jobs = [q for q in jobs if q[0] not in skip]
    for k, (name, t, P) in enumerate(jobs):
        for i, p in enumerate(P):
            n = t.nodes[p.split('"')[1]]; key = f'clk_{k}_{i}'; v = V[name, p]; sc[key] = float(v[0]); lin = max(abs(v[j] - (v[0] + (v[-1] - v[0]) * j / (len(v) - 1))) for j in range(len(v))) < 1e-4 * max(1.0, abs(v[-1] - v[0]))
            for j in ((0, len(v) - 1) if lin else range(len(v))): sc[key] = float(v[j]); sc.keyframe_insert(f'["{key}"]', frame=F[j])
            a = t.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'VIEW_LAYER'; a.attribute_name = key; a.location = n.location; L = [(l.to_socket) for l in n.outputs[0].links]
            for s in L: t.links.new(a.outputs['Fac'], s)
            made.append((name, key, 'linear' if lin else 'every frame', round(v[0], 3), round(v[-1], 3)))
        t.animation_data_clear()
    for c in _curves(sc.animation_data) if sc.animation_data and sc.animation_data.action else []:
        if c.data_path.startswith('["clk_'): 
            for q in c.keyframe_points: q.interpolation = 'LINEAR'
            c.extrapolation = 'LINEAR'
    sc.frame_set(now)
    if say: print('NOTE steady materials:', made, 'left alone:', left, flush=True)
    return made
def settle(sc, f0, f1, tol=.0016, say=True):
    """snow that lies: a bed whose shape changes by less than tol (m) over the whole shot becomes a finished mesh, taken from the middle of the shot. Growing or swept snow stays alive"""
    import numpy as np
    O = [o for o in sc.objects if o.type == 'MESH' and not o.hide_render and any(m.type == 'NODES' and m.node_group and m.node_group.name.startswith('snowon') and not m.node_group.name.startswith('snowon_play') for m in o.modifiers)]                      # snowon_play: tables of flying crumbs and powder: they are points and cards, never still
    if not O: return
    now = sc.frame_current; mid = (f0 + f1) // 2; F = sorted({f0, (f0 + mid) // 2, mid, (mid + f1) // 2, f1}); V = {o.name: [] for o in O}; keep = {}
    for f in F:
        sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
        for o in O:
            e = o.evaluated_get(dg); m = e.data; v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); V[o.name].append(v.reshape(-1, 3))
            if f == mid: keep[o.name] = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg)
    done, alive = [], []
    for o in O:
        L = V[o.name]; same = len({len(v) for v in L}) == 1; d = max((np.abs(v - L[F.index(mid)]).max() if len(v) else 0.0) for v in L) if same else 9.0
        if d > tol: alive.append((o.name, round(float(d) * 1000, 1) if same else 'other shape')); bpy.data.meshes.remove(keep[o.name]); continue
        S = [(s.link, s.material) for s in o.material_slots]; o.modifiers.clear(); o.data = keep[o.name]
        for s, (l, m) in zip(o.material_slots, S): s.link = l; s.material = m
        done.append(o.name)
    sc.frame_set(now)
    if say: print('NOTE snow that lies still:', len(done), 'of', len(O), '| alive, mm:', alive, flush=True)
