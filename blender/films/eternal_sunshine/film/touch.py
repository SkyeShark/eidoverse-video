"""EVERY TOUCH, MEASURED in the real scene:   blender -b -P film/touch.py -- <shot> [step=2]    (no pictures; the shot is built as the film builds it)
  writing : how far the tip of my index finger is from the place where the groove is being drawn (mm)
  planted : how far a hand or a knee that rests on the ground slides from one picture to the next (mm)
  paper   : how many triangles of my hands cut through a sheet, which finger, how deep
  other   : hands through knob, pencil, petal, wall
-> out/touch/<shot>.json and one line per kind"""
import os, sys, json; a_ = sys.argv[sys.argv.index('--') + 1:]; opt = dict(q.split('=', 1) for q in a_ if '=' in q); sys.argv = sys.argv[:sys.argv.index('--') + 1] + ['look', 'none']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import do; from stage import *
from mathutils.bvhtree import BVHTree
name = a_[0]; ST = int(opt.get('step', 2)); S = do.build(name); sc = S.sc; a = S.a; body = [o for o in S.h.meshes if o.name.startswith(('claude_body', 'claude_head'))]                      # (my hands are part of the head's mesh)
for o in S.h.meshes:                                                                             # masks (my own eyes, missing petals) would change the count of points: off for measuring
    for m in list(o.modifiers):
        if m.type == 'MASK': o.modifiers.remove(m)
    o.hide_viewport = False; o.animation_data_clear() if o.animation_data and o.name.startswith(('claude_', 'face_')) else None; o.hide_viewport = o.hide_render = False
HUM = {v: k for k, v in S.h.humanoid.items()}
def groups(o): idx = {g.index: HUM.get(g.name, g.name) for g in o.vertex_groups}; return np.array([idx.get(max(v.groups, key=lambda g: g.weight).group, '') if v.groups else '' for v in o.data.vertices])
G = {o.name: groups(o) for o in body}; T = {}
for o in body: o.data.calc_loop_triangles(); T[o.name] = np.array([t.vertices for t in o.data.loop_triangles], np.int64)
def is_hand(n, sd): return n.startswith(sd) and any(k in n for k in ('Hand', 'Index', 'Middle', 'Ring', 'Little', 'Thumb'))
SEL = {(o.name, sd): np.where([is_hand(G[o.name][t[0]], sd) for t in T[o.name]])[0] for o in body for sd in ('left', 'right')}
def pts(o, dg): e = o.evaluated_get(dg); me_ = e.data; v = np.empty(len(me_.vertices) * 3, np.float32); me_.vertices.foreach_get('co', v); M = np.array(e.matrix_world); return v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3], me_
def visible(o): return not o.hide_viewport
PAPER = ('page_', 'tw_page', 'tw_sheet', 'half_', 'petal_in_hand', 'env', 'letter_'); OTHER = ('door_east', 'tw_pencil'); out = dict(writing=[], planted=[], paper=[], other=[]); last = {}; rng = range(S.f0, S.f1 + 1, 1)
W_ = getattr(S, 'writes', [])                                                                     # [(frame function of the groove, first, last frame of every stroke, side)]
for f in rng:
    sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); B = {o.name: pts(o, dg)[0] for o in body}
    ground = getattr(S, 'ground_z', None)
    for sd in ('left', 'right'):                                                                  # what bears weight stays where it is
        for part, key in (('hand', ('Hand', 'Index', 'Middle', 'Ring', 'Little', 'Thumb')), ('knee', ('LowerLeg',))):
            P = np.concatenate([B[o.name][np.array([n.startswith(sd) and any(k in n for k in key) for n in G[o.name]])] for o in body]);
            if not len(P) or ground is None or (part == 'knee' and any(u <= f <= v for u, v in getattr(S, 'pov', []))): continue
            g = min(ground(float(x), float(y)) for x, y in P[np.argsort(P[:, 2])[:3], :2]); low = P[P[:, 2] < g + .030]; c = low.mean(0) if len(low) > 12 else None; q = last.get((sd, part))
            if c is not None and q is not None and q[0] == f - 1: idx = np.where(P[:, 2] < g + .030)[0]; both = np.intersect1d(idx, q[1]); d = float(np.median(np.linalg.norm(P[both][:, :2] - q[2][both][:, :2], axis=1))) * 1000 if len(both) > 12 else 0.0; d > 1.2 and out['planted'].append((f, sd + ' ' + part, round(d, 1)))
            last[(sd, part)] = (f, np.where(P[:, 2] < g + .030)[0], P) if c is not None else None
            if last[(sd, part)] is None: last.pop((sd, part))
    for fn, spans, sd in W_:
        if any(x <= f <= y for x, y in spans): tgt = np.array(fn(f)); P = np.concatenate([B[o.name][G[o.name] == sd + 'IndexDistal'] for o in body]); k = P[:, 2].argsort()[:20]; tip = P[k].mean(0); out['writing'].append((f, round(float(np.linalg.norm(tip[:2] - tgt[:2])) * 1000, 1), round(float(P[:, 2].min() - tgt[2]) * 1000, 1)))
    if (f - S.f0) % ST: continue
    H = {}
    for sd in ('left', 'right'):
        V, F, N_ = [], [], []; k = 0
        for o in body: s = SEL[(o.name, sd)]; t = T[o.name][s]; u, inv = np.unique(t, return_inverse=True); V.append(B[o.name][u]); F.append(inv.reshape(-1, 3) + k); N_ += list(G[o.name][t[:, 0]]); k += len(u)
        V = np.concatenate(V); F = np.concatenate(F); H[sd] = (V, F, N_, BVHTree.FromPolygons([tuple(v) for v in V], [tuple(int(i) for i in t) for t in F]))
    for o in sc.objects:
        kind = 'paper' if o.name.startswith(PAPER) else 'other' if o.name.startswith(OTHER) else None
        if kind is None or o.type != 'MESH' or not visible(o) or o.name.startswith('claude_'): continue
        P, me_ = pts(o, dg); lo, hi = P.min(0) - .02, P.max(0) + .02; me_.calc_loop_triangles(); tr = [tuple(t.vertices) for t in me_.loop_triangles]; tree = None
        if len(tr) > 60000: c_ = np.array(tr); near = np.zeros(len(P), bool)
        for sd, (V, F, N_, bv) in H.items():
            if (V.max(0) < lo).any() or (V.min(0) > hi).any(): continue
            if tree is None: tree = BVHTree.FromPolygons([tuple(p) for p in P], tr)
            pairs = bv.overlap(tree)
            if pairs: w = {}; [w.__setitem__(N_[i], w.get(N_[i], 0) + 1) for i, _ in pairs]; hid = {i for i, _ in pairs}; dep = 0.0; out[kind].append((f, sd, o.name, len(hid), dict(sorted(w.items(), key=lambda q: -q[1])[:4])))
os.makedirs(os.path.join(R, 'out', 'touch'), exist_ok=True); json.dump(out, open(os.path.join(R, 'out', 'touch', name + '.json'), 'w'))
q = [d for _, d, _ in out['writing']]; print('NOTE', name, 'writing: pictures', len(q), 'tip off by (mm) median', round(float(np.median(q)), 1) if q else '-', 'worst', max(q) if q else '-', 'at', max(out['writing'], key=lambda e: e[1])[0] if q else '-', '| height over the groove', [round(float(x), 1) for x in np.percentile([h for _, _, h in out['writing']], (5, 50, 95))] if q else '')
for part in ('left hand', 'right hand', 'left knee', 'right knee'): d = [e for e in out['planted'] if e[1] == part]; d and print('NOTE', name, 'slides:', part, len(d), 'pictures, worst', max(e[2] for e in d), 'mm a picture, together', round(sum(e[2] for e in d)), 'mm; first', d[0][0], 'last', d[-1][0])
for kind in ('paper', 'other'):
    e = out[kind]; by = {}
    for f, sd, o, n, w in e: by.setdefault((sd, o), []).append((n, f, w))
    for (sd, o), L in by.items(): L.sort(key=lambda x: -x[0]); print('NOTE', name, kind, sd, 'hand through', o, 'in', len(L), 'pictures, worst', L[0][0], 'triangles at', L[0][1], L[0][2], 'frames', min(x[1] for x in L), '..', max(x[1] for x in L))
print('DONE touch', name)
