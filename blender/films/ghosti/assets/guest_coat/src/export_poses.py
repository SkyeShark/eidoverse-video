"""export_poses.py (Blender, CPU): where the guest's arms and mittens are, frame by frame -> data/poses.npz. Rig space of guest_hands_rig (the origin is the seat under the guest).
clips: tea = the film's own pour (film/tea_guest.py: cup_path and play, film frames), pour = mitt_pour_tea, give = mitt_give, and the holds"""
import os, sys, bpy, numpy as np, math
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); GUEST = os.path.join(G, '..', 'guest'); FILM = os.path.join(G, '..', '..', 'film')
sys.path[:0] = [GUEST, os.path.join(GUEST, 'src'), FILM, os.path.join(G, '..', '..', '..', '..', '..', 'blender')]
import guest
from mathutils import Matrix, Vector
from stage import Move, TR; import clock as C; f = C.fr
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24
rig = guest.load(sc, 'hands'); vl = bpy.context.view_layer; D = {}
for o in rig.children_recursive:
    if o.type != 'MESH' or 'cage' not in o.name: o.hide_viewport = True
MEX = -.38; OFF = Vector((.38, 0, .445))
def rec(name, frames):
    out = {k: [] for k in ('hand_L', 'hand_R', 'fore_L', 'fore_R', 'elbow_L', 'elbow_R', 'grip', 'socket_pot', 'socket_cup')}; cages = {s: [] for s in 'LR'}
    for q in frames:
        sc.frame_set(int(q)); vl.update(); dg = bpy.context.evaluated_depsgraph_get(); e = rig.evaluated_get(dg)
        for k in out: out[k].append(np.array(e.pose.bones[k].matrix))
        for s in 'LR':
            o = bpy.data.objects[f'mitt_{s}_cage'].evaluated_get(dg); me = o.to_mesh(); v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); W = np.array(rig.matrix_world.inverted() @ o.matrix_world, np.float32); cages[s].append(v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]); o.to_mesh_clear()
    for k, v in out.items(): D[f'{name}|{k}'] = np.array(v, np.float32)
    for s in 'LR': D[f'{name}|cage_{s}'] = np.array(cages[s], np.float32)
    D[f'{name}|frames'] = np.array(list(frames)); print('NOTE', name, len(list(frames)), flush=True)
rig.animation_data_create()
for n in ('rest', 'hold_pot', 'pour', 'offer', 'open', 'hold_pot_l', 'pour_l'): rig.animation_data.action = bpy.data.actions['mitt_' + n]; rec(n, [1])
rig.animation_data.action = bpy.data.actions['mitt_pour_tea']; rec('pour_tea', range(1, 129))
rig.animation_data.action = bpy.data.actions['mitt_give']; rec('give', range(1, 151))
rig.location = OFF; rig.animation_data.action = None; import tea_guest; K = tea_guest.cup_path(); S = []; P0 = guest.place                       # the film's own version of the pour (film/tea_guest.py)
def place(rg, fr, hold, at, yaw=None, body=None, elbows=None, blend=None, side=None, *a, **k):      # the shoulders guest.place works with, kept for the upper arm
    L = Matrix.Translation(rg.location).inverted() @ (at if isinstance(at, Matrix) else Matrix.Translation(at)); p = L.to_translation(); y = math.degrees(math.atan2(-p.x, max(.05, -p.y))) if yaw is None else yaw; S.append((int(fr), side or 'LR', hold, y * .7 if body is None else body)); return P0(rg, fr, hold, at, yaw, body, elbows, blend, side, *a, **k)
guest.place = place; pot_at = tea_guest.play(guest, rig, K, None); guest.place = P0; rec('tea', range(f(227.5), f(236.0)))
r0 = f(233.38); cut = max([i for i, q in enumerate(S) if q[0] == r0 and q[1] == 'R' and q[2] == 'offer'], default=len(S))        # from here the right hand has a path of its own: what was said of it before no longer holds
for s_ in 'LR': d_ = {q[0]: q[3] for i, q in enumerate(S) if s_ in q[1] and not (s_ == 'R' and i < cut and q[0] > r0)}; D[f'tea|body_{s_}'] = np.array(sorted(d_.items()), float)
D['tea|cup'] = np.array([np.array(Matrix.Translation(-OFF) @ K(q)) for q in range(f(227.5), f(236.0))], np.float32); D['tea|pot'] = np.array([np.array(Matrix.Translation(-OFF) @ pot_at(q)) for q in range(f(227.5), f(236.0))], np.float32)
o = bpy.data.objects['mitt_L_cage']; D['cage_F'] = np.array([list(p.vertices) + [-1] * (8 - len(p.vertices)) for p in o.data.polygons], np.int32)
for s in 'LR': o = bpy.data.objects[f'mitt_{s}_cage']; v = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', v); D[f'cage_rest_{s}'] = v.reshape(-1, 3)
for b in rig.data.bones: D['bone|' + b.name] = np.array(b.matrix_local)
np.savez_compressed(G + '/data/poses.npz', **D); print('FILM poses', sorted({k.split('|')[0] for k in D}))
