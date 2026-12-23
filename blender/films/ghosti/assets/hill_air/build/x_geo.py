"""Blender, no render: (1) the set's far geometry as plain arrays, for the software depth buffer the air is designed against; (2) AgX as a table, so that my previews show what the film will show"""
import bpy, sys, os, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); G = os.path.dirname(os.path.dirname(ROOT)); HILL = os.path.join(G, 'assets', 'hill')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
A = (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []) or ['agx', 'geo']
if 'agx' in A:
    N = 64; g = 2.0 ** np.linspace(-14, 6, N); g[0] = 0; r, gg, b = np.meshgrid(g, g, g, indexing='ij'); im = bpy.data.images.new('t', N * N, N, float_buffer=True, alpha=False); px = np.ones((N, N * N, 4), np.float32)
    px[..., 0] = r.transpose(0, 1, 2).reshape(N, N * N); px[..., 1] = gg.reshape(N, N * N); px[..., 2] = b.reshape(N, N * N); im.pixels.foreach_set(px.ravel()); vs = sc.view_settings; vs.view_transform = 'AgX'; vs.look = 'AgX - Base Contrast'; vs.exposure = 0; vs.gamma = 1; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '16'; sc.render.image_settings.color_mode = 'RGB'; im.save_render(os.path.join(ROOT, 'data', 'agx.png'), scene=sc); print('AIR agx')
if 'geo' in A:
    with bpy.data.libraries.load(os.path.join(HILL, 'hill.blend'), link=True) as (a, b): b.collections = [c for c in a.collections if c in ('hill_valley', 'hill_woods', 'hill_snow', 'hill_path')]
    V, F, M, U, n0 = [], [], [], [], 0; kinds = {'valley_land': 0, 'river_ice': 1, 'village': 2, 'hedges': 3, 'valley_trees_bare_a': 10, 'valley_trees_bare_b': 11, 'valley_trees_bare_c': 12, 'valley_trees_fir_a': 13, 'valley_trees_clump_b': 14, 'valley_trees_clump_f': 15, 'snow_far': 4, 'snow_mid': 4, 'snow_near': 4, 'snow_path': 4}
    for c in b.collections:
        for o in c.all_objects:
            k = next((v for n, v in kinds.items() if o.name.startswith(n)), None)
            if k is None or o.type != 'MESH' or (o.name[-2] == '_' and o.name[-1] in '345' and k != 4): continue
            me = o.data; n = len(me.vertices); v = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', v); nl = len(me.loops); li = np.empty(nl, np.int32); me.loops.foreach_get('vertex_index', li); np_ = len(me.polygons)
            if nl != np_ * 4: print('AIR skip (not quads)', o.name, nl, np_); continue
            uv = np.zeros((nl, 2), np.float32)
            if k >= 10: me.uv_layers[0].data.foreach_get('uv', uv.ravel() if False else (buf := np.empty(nl * 2, np.float32))); uv = buf.reshape(-1, 2)
            V.append(v.reshape(-1, 3)); F.append(li.reshape(-1, 4) + n0); M.append(np.full(np_, k, np.uint8)); U.append(uv.reshape(-1, 4, 2).astype(np.float16)); n0 += n
    np.savez(os.path.join(ROOT, 'data', 'geo.npz'), V=np.concatenate(V), F=np.concatenate(F), M=np.concatenate(M), U=np.concatenate(U)); print('AIR geo', n0, sum(len(f) for f in F))
