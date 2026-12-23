"""Blender (CPU): the hill's own trees out of parts/trees.blend into data/src_<tree>.npz: triangles, normals and uvs of bark, needles and snow; the needle picture beside it"""
import bpy, sys, os, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); HILL = os.path.join(os.path.dirname(ROOT), 'hill'); DATA = os.path.join(ROOT, 'data')
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(os.path.join(HILL, 'parts', 'trees.blend')) as (a, b): b.collections = [c for c in a.collections if c.startswith('src_') and not c.endswith('_far')]
for c in b.collections:
    out = {}
    for o in c.objects:
        k = o.name.split('.')[0].rsplit('_', 1)[1]; me = o.data; me.calc_loop_triangles(); n = len(me.vertices); v = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', v); lt = me.loop_triangles; f = np.empty(len(lt) * 3, np.int32); lt.foreach_get('vertices', f); out[k + '_v'], out[k + '_f'] = v.reshape(-1, 3), f.reshape(-1, 3)
        nr = np.empty(n * 3, np.float32); me.vertices.foreach_get('normal', nr); out[k + '_n'] = nr.reshape(-1, 3)
        if me.uv_layers:
            u = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); l = np.empty(len(lt) * 3, np.int32); lt.foreach_get('loops', l); out[k + '_uv'] = u.reshape(-1, 2)[l].reshape(-1, 3, 2)
        for m in me.materials:
            for nd in (m.node_tree.nodes if m and m.node_tree else []):
                if nd.type == 'TEX_IMAGE' and nd.image and 'albedo' in (nd.image.filepath or nd.image.name).lower() and k in ('leaf', 'bark'):
                    im = nd.image; px = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(px); p = os.path.join(DATA, 'pic_%s.npy' % os.path.splitext(os.path.basename(im.filepath or im.name))[0].replace('.', '_')); out[k + '_pic'] = os.path.basename(p)
                    if not os.path.exists(p): np.save(p, (px.reshape(im.size[1], im.size[0], 4) * 255 + .5).astype(np.uint8))
        print(c.name, o.name, k, n, len(lt), out.get(k + '_pic'), [m.name for m in me.materials])
    np.savez(os.path.join(DATA, c.name + '.npz'), **out)
print('DUMP OK')
