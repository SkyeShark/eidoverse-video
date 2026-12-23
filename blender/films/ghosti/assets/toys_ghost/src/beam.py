"""in Blender: the film's own title beam and its six letters (letters.blend), set as film/shots_t.py sets them but with the beam's top at the old seat's level (0.4425; the film
lifts everything by 0.038 when it lays the beam on the seat) -> sim/beam.npz, plain triangles for the flat pictures"""
import bpy, os, sys, math, random, numpy as np
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from bl import ROOT, G
PLACE = dict(g=-.3150, h=-.2505, o=-.1824, s=-.1149, t=-.0585, i=-.0186); TOP = .4425
def lay(col):
    """appends the beam and the letters, all in their places; -> the objects"""
    with bpy.data.libraries.load(os.path.join(G, 'assets', 'letters', 'letters.blend')) as (s, d): d.objects = [n for n in s.objects if n in ('L_g', 'L_h', 'L_o', 'L_s', 'L_t', 'L_i', 'L_i_dot', 'tb_back', 'tb_front', 'tb_front_r')]
    r = random.Random(4)
    for o in d.objects:
        col.objects.link(o)
        if o.name.startswith('L_i_dot'): continue
        if o.name.startswith('tb_'): o.location = (0, -.060, TOP); continue
        o.matrix_world = Matrix.Translation((PLACE[o.name.split('.')[0][2:]], -.060, TOP)) @ Matrix.Rotation(math.radians(r.uniform(-3, 3)), 4, 'Z')
    bpy.context.view_layer.update(); return list(d.objects)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); D = {}
    for o in lay(bpy.context.scene.collection):
        m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles(); v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); M = np.array(o.matrix_world); t = np.empty(len(m.loop_triangles) * 3, np.int32); m.loop_triangles.foreach_get('vertices', t); V = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; D[o.name + '|V'] = V.astype(np.float32); D[o.name + '|T'] = t.reshape(-1, 3); print('BEAM', o.name, V.min(0).round(4), V.max(0).round(4), len(D[o.name + '|T']))
    np.savez(os.path.join(ROOT, 'sim', 'beam.npz'), **D)
