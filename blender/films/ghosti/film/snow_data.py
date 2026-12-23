"""snow_data.py: what the pushed snow of `room` meets, read out of the prepared scene once (-> assets/tea/room_meets.npz): my left hand and forearm frame by frame, the wood of the seat, the spindles,
the bed of snow as it lies before I touch it, the ground, the film's camera. assets/tea/push.py works the snow out from that."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import numpy as np
A0, A1 = 5334, 5424; bpy.ops.wm.open_mainfile(filepath=os.path.join(G, 'out', 'scenes', 'room.blend'), load_ui=False); sc = bpy.context.scene; O = bpy.data.objects
print('STILL objects', [o.name for o in O if o.name.startswith(('snow', 'seat', 'spindle', 'leg', 'key', 'crest'))][:80])
rig = next(o for o in O if o.type == 'ARMATURE' and 'leftHand' in o.data.bones); names = [b.name for b in rig.data.bones if b.name.startswith('left') and any(w in b.name for w in ('Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little', 'LowerArm'))]; print('STILL bones', names)
P = {}
for o in (O['claude_head'], O['claude_body']):
    print('STILL', o.name, len(o.data.vertices), 'verts, mods', [(m.name, m.type, m.show_viewport) for m in o.modifiers])
    for m in o.modifiers:
        if m.type not in ('ARMATURE',) and not m.name.startswith('Armature'): m.show_viewport = False
    gi = {g.index: g.name for g in o.vertex_groups}; own = np.array([names.index(gi[max(v.groups, key=lambda g: g.weight).group]) if len(v.groups) and gi[max(v.groups, key=lambda g: g.weight).group] in names else -1 for v in o.data.vertices]); idx = np.nonzero(own >= 0)[0]; P[o.name] = (idx, own[idx]); print('STILL', o.name, len(idx), 'on the arm')
keep = {o.name for o in (O['claude_head'], O['claude_body'], rig)}
for o in sc.objects:
    if o.name not in keep and not o.name.startswith(('cam', 'snow_seat', 'seat', 'spindle', 'leg_', 'key_', 'stretcher')): o.hide_viewport = True
F = list(range(A0, A1 + 1)); H = []; CM = []; LE = []; bones = []
for f in F:
    sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); row = []
    for n, (idx, own) in P.items():
        e = O[n].evaluated_get(dg); me = e.data; v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); M = np.array(e.matrix_world); row.append((v @ M[:3, :3].T + M[:3, 3])[idx])
    H.append(np.concatenate(row)); c = sc.camera.evaluated_get(dg); CM.append(np.array(c.matrix_world)); LE.append(c.data.lens); r = rig.evaluated_get(dg); bones.append([list(r.matrix_world @ r.pose.bones[n].head) + list(r.matrix_world @ r.pose.bones[n].tail) for n in names])
tri = []; k0 = 0
for n, (idx, own) in P.items():
    o = O[n]; re = np.full(len(o.data.vertices), -1); re[idx] = np.arange(len(idx)) + k0; k0 += len(idx); o.data.calc_loop_triangles(); T = np.empty(len(o.data.loop_triangles) * 3, np.int32); o.data.loop_triangles.foreach_get('vertices', T); T = re[T.reshape(-1, 3)]; tri.append(T[(T >= 0).all(1)])
D = dict(f0=A0, hand=np.array(H, np.float32), own=np.concatenate([q[1] for q in P.values()]), tri=np.concatenate(tri), names=np.array(names), bones=np.array(bones), cam=np.array(CM), lens=np.array(LE))
print('STILL hand', D['hand'].shape, 'lowest by frame', [(f, round(float(h[:, 2].min()) - .4458, 4)) for f, h in zip(F, H)][::4])
# the bed as it lies, its own attributes, and the finished surface with all its grain
bed = O['snow_seat']; me = bed.data; n = len(me.vertices); co = np.empty(n * 3); me.vertices.foreach_get('co', co); rd = lambda a, k: (lambda q: (me.attributes[a].data.foreach_get('vector' if k == 3 else 'value', q), q.reshape(-1, k) if k > 1 else q)[1])(np.empty(n * k)); D.update(bed_o=np.array(bed.matrix_world.translation), bed_co=co.reshape(-1, 3), bed_upv=rd('upv', 3), bed_lat=rd('lat', 3), bed_lag=rd('lag', 1), bed_stray=rd('stray', 1), bed_f=np.array([p.vertices[:] for p in me.polygons]))
sc.frame_set(5300); dg = bpy.context.evaluated_depsgraph_get(); e = bed.evaluated_get(dg); m = e.data; v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); print('STILL evaluated bed', len(m.vertices), 'verts', len(m.polygons), 'faces, attributes', [(a.name, a.domain, a.data_type) for a in m.attributes], 'sweep first', bed.modifiers[0].name)
D['bed_top'] = v.reshape(-1, 3) + D['bed_o']
# the wood: heights on a grid of 2 mm, ray cast from above; the ground round the bench
import importlib; sys.path.insert(0, os.path.join(ASSETS, 'tea')); import snowon as SN
nm = [k for k in ('seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3') if k in O]; W, T = SN.tris_of([O[k] for k in nm]); D['seat_v'], D['seat_f'] = W, T; sb = SN.bvh_of(W, T); gx, gy = np.arange(-.80, .80, .004), np.arange(-.26, .26, .004); zs = np.full((len(gx), len(gy)), -9.0)
for i, x in enumerate(gx):
    for j, y in enumerate(gy): h = sb.ray_cast(Vector((x, y, .6)), Vector((0, 0, -1)), .25); zs[i, j] = h[0].z if h[0] is not None else -9.0
D.update(gx=gx, gy=gy, zs=zs); sp = []
for o in O:
    if o.name.startswith(('spindle', 'leg_', 'stretcher')): b = np.array([o.matrix_world @ Vector(c) for c in o.bound_box]); sp.append((o.name, *b.min(0), *b.max(0)))
print('STILL things', [(q[0], [round(float(x), 3) for x in q[1:]]) for q in sp]); D['things'] = np.array([q[1:] for q in sp]); D['things_n'] = np.array([q[0] for q in sp])
g = [o for o in O if o.name.startswith('snow_path_')]; print('STILL ground', [o.name for o in g]); g = g[-1]; g.hide_viewport = False; bpy.context.view_layer.update(); Mi = g.matrix_world.inverted(); X, Y = np.arange(-1.0, 1.8, .02), np.arange(-1.2, .8, .02); Z = np.full((len(X), len(Y)), 0.0)
for i, x in enumerate(X):
    for j, y in enumerate(Y): r = g.ray_cast(Mi @ Vector((x, y, 3.0)), Mi.to_3x3() @ Vector((0, 0, -1))); Z[i, j] = (g.matrix_world @ r[1]).z if r[0] else 0.0
D.update(gr_x=X, gr_y=Y, gr_z=Z); print('STILL ground heights', round(float(Z.min()), 3), round(float(Z.max()), 3)); np.savez_compressed(os.path.join(ASSETS, 'tea', 'room_meets.npz'), **D); print('STILL written')
