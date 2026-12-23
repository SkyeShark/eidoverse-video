"""check_hands.py (Blender, CPU): the coat as the film will see it: is it where the simulation put it, and does the knitting stay inside? -> tmp/check.npz for see_check.py"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene_tea import *
sc = fresh(); h, K, c, d = tea(sc, G + '/' + arg('--file', 'tmp/coat_quick.blend'), fig='--lap' in argv, props='--lap' in argv); D = {}; vl = bpy.context.view_layer; fs = [int(q) for q in arg('--frames', '5475,5500,5530,5550,5575,5590,5605,5620,5640').split(',')]; Z = {s: np.load(f'{G}/data/sim_tea_{s}.npz')['X'] for s in 'LR'} if '--nosim' not in argv else None; P = np.load(G + '/data/poses.npz')['tea|frames']
def uvs(o, dg):
    e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); l = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('loops', l); r = []
    for n in ('UVMap', 'atlas'): a = np.empty(len(m.loops) * 2, np.float32); m.uv_layers[n].data.foreach_get('uv', a); r.append(a.reshape(-1, 2)[l].reshape(-1, 3, 2))
    e.to_mesh_clear(); return r
def geo(o, dg): e = o.evaluated_get(dg); m = e.to_mesh(); v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); m.calc_loop_triangles(); t = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', t); mi = np.empty(len(m.loop_triangles), np.int32); m.loop_triangles.foreach_get('material_index', mi); W = np.array(e.matrix_world, np.float32); e.to_mesh_clear(); return v.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3], t.reshape(-1, 3), mi
for k, f in enumerate(fs):
    sc.frame_set(f); vl.update(); dg = bpy.context.evaluated_depsgraph_get(); D[f'{k}|cam'] = np.array(c.matrix(f)); D[f'{k}|f'] = f
    for s in 'LR':
        if '--uv' in argv: (D[f'{k}|sleeve_{s}|uv'], D[f'{k}|sleeve_{s}|at']), (D[f'{k}|trim_{s}|uv'], D[f'{k}|trim_{s}|at']) = (uvs(bpy.data.objects[f'sleeve_{s}{q}'], dg) for q in ('', '_trim'))
        v, t, m = geo(bpy.data.objects[f'sleeve_{s}_cage'], dg); i = np.where(P == f)[0]; e = np.linalg.norm(v - Z[s][i[0]] - (.38, 0, .445), axis=1) * 1000 if len(i) and Z and Z else np.zeros(1); D[f'{k}|sleeve_{s}|v'], D[f'{k}|sleeve_{s}|t'], D[f'{k}|sleeve_{s}|m'] = geo(bpy.data.objects[f'sleeve_{s}'], dg); D[f'{k}|trim_{s}|v'], D[f'{k}|trim_{s}|t'], D[f'{k}|trim_{s}|m'] = geo(bpy.data.objects[f'sleeve_{s}_trim'], dg); D[f'{k}|mitt_{s}|v'], D[f'{k}|mitt_{s}|t'], _ = geo(bpy.data.objects[f'mitt_{s}_yarn' if '--yarn' in argv else f'mitt_{s}_cage'], dg); print('NOTE', f, s, 'cage against simulation, mm: median', round(float(np.median(e)), 2), 'worst', round(float(e.max()), 2), flush=True)
    if '--lap' in argv:
        for n in ('guest_lap_coat', 'guest_lap_legs', 'guest_lap_trim', 'teapot', 'cup_1', 'sleeve_L_jumper', 'sleeve_R_jumper'): D[f'{k}|x_{n}|v'], D[f'{k}|x_{n}|t'], D[f'{k}|x_{n}|m'] = geo(bpy.data.objects[n], dg)
np.savez(G + '/tmp/check.npz', **D)
