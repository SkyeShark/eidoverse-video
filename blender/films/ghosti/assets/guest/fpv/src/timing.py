import bpy, os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); FPV = os.path.dirname(HERE)
bpy.ops.wm.open_mainfile(filepath=FPV + '/fpv.blend'); sc = bpy.context.scene; z = np.load(FPV + '/data/mitts.npz'); c = np.load(FPV + '/data/coat.npz')['X']
for f in (5473, 5520, 5600, 5632, 5647, 5664):
    sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); out = []
    for s in 'LR':
        o = bpy.data.objects[f'mitt_{s}_cage'].evaluated_get(dg); m = o.to_mesh(); v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3); W = np.array(o.matrix_world); v = v @ W[:3, :3].T + W[:3, 3]; D = [np.abs(z['cage_' + s][k] - v).max() for k in range(24, 216)]; out.append((s, 'plays frame', 5473 + int(np.argmin(D)), 'off by mm', round(float(min(D)) * 1000, 2))); o.to_mesh_clear()
    k = bpy.data.objects['mitt_R_cage'].data.shape_keys; print('NOTE', f, out, 'clock', round(k.eval_time, 1), len(k.key_blocks), [round(q.frame, 1) for q in k.key_blocks[:4]], k.key_blocks[5].interpolation)
