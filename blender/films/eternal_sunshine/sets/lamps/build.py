"""build.py: makes lamps_lib.blend: every piece of every lamp as a mesh (<lamp>_<piece>_0 for close views, _1 for the many), the shared materials, the screen's material.   blender -b --factory-startup -P build.py"""
import math, os, sys, time
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import bpy
import numpy as np
import parts as PA, mats, glass
t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); M = mats.all_of_them(); HERO = [mats.enamel('lamp_enamel_one', 'a')] + M[1:]; GM = glass.material()
def shut_in(m, n=20, far=.022):
    """how open every point is (1 = free, 0 = in a corner): rays against the piece itself"""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    t = BVHTree.FromPolygons([v.co for v in m.vertices], [p.vertices for p in m.polygons]); r = np.random.default_rng(1); k = (np.arange(n) + .5) / n; z = np.sqrt(1 - k); a = np.arange(n) * 2.399963; D_ = [Vector((math.sqrt(1 - c * c) * math.cos(b), math.sqrt(1 - c * c) * math.sin(b), c)) for c, b in zip(z, a)]; out = np.empty(len(m.vertices), np.float32)
    for i, v in enumerate(m.vertices):
        q = Vector((0, 0, 1)).rotation_difference(v.normal); o = v.co + v.normal * .00015; h = 0.0
        for d in D_:
            _, _, _, s = t.ray_cast(o, q @ d, far)
            if s is not None: h += 1 - (s / far) ** .7
        out[i] = 1 - h / n
    return out
def mesh(name, d, mat):
    m = bpy.data.meshes.new(name); m.from_pydata(d['V'].tolist(), [], d['F']); n = len(m.polygons); m.polygons.foreach_set('use_smooth', d['S'].astype(bool)); used = sorted(set(d['M'].tolist())) if mat is None else [0]
    for k in used: m.materials.append((HERO if name.startswith('one_') else M)[k] if mat is None else mat)
    m.polygons.foreach_set('material_index', np.array([used.index(k) for k in d['M']], np.int32) if mat is None else np.zeros(n, np.int32))
    d['ao'] = shut_in(m) if name.endswith('_0') and mat is None else np.ones(len(d['V']))
    for a in ('wear', 'rim', 'glow', 'edge', 'ao'): q = m.attributes.new(a, 'FLOAT', 'POINT'); q.data.foreach_set('value', d[a].astype(np.float32))
    u = m.uv_layers.new(name='uv'); li = np.empty(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', li); u.data.foreach_set('uv', d['uv'][li].astype(np.float32).ravel())
    m.validate(); m.update(); m.use_fake_user = True; return m
for lamp in PA.LAMPS:
    for q in (0, 1):
        c = 0
        for p in PA.PIECES + ('spring0', 'spring1'):
            g = PA.make(lamp, p, q)
            if p == 'spring0':                            # the three at the foot are one piece
                h = PA.G(); [h.join(g, PA.T(0, y, 0)) for y in (-.0252, 0, .0252)]; g = h
            m = mesh(f'{lamp}_{p}_{q}', g.out(), GM if p == 'glass' else None); c += sum(len(f.vertices) - 2 for f in m.polygons)
            if q == 0 and p != 'glass': pass
        print('TRIANGLES', lamp, 'close' if q == 0 else 'many', c)
for m in M + HERO: m.use_fake_user = True
for i in bpy.data.images: i.filepath = '//tex/' + os.path.basename(i.filepath)
GM.use_fake_user = True; print('NOTE nodes in the face', len(bpy.data.node_groups['lamp_face'].nodes)); T_ = os.path.join(D, 'lamps_lib_new.blend'); bpy.ops.wm.save_as_mainfile(filepath=T_, compress=True); os.replace(T_, os.path.join(D, 'lamps_lib.blend')); print('BUILT lamps_lib.blend', round(os.path.getsize(os.path.join(D, 'lamps_lib.blend')) / 1e6, 1), 'MB', round(time.time() - t0, 1), 's')
