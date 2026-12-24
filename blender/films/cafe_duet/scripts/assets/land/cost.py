"""cost.py -- [cam]: seconds a frame at 1920 x 1080, 32 samples, and what the land and the air have in it: one thing hidden at a time (second picture of a pair, so that nothing is loaded or compiled in it)"""
import bpy, os, sys, time
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, os.path.join(R, 'venue')); sys.path.insert(0, os.path.join(R, 'sky_render')); import stage, cams, sky
a = sys.argv[sys.argv.index('--') + 1:]; cam = (a or ['wide'])[0]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; stage.load(stage.ALL, os.path.join(R, 'parts')); stage.look(sc, (1920, 1080), 32, .35); sky.load(which='blue'); sc.camera = stage.camera(cam, *cams.CAMS[cam]); sc.render.filepath = '/tmp/cost.jpg'
if hasattr(stage, 'lamps'): stage.lamps(sc)
O = bpy.data.objects; land = set(bpy.data.collections['land'].all_objects); T = lambda f: [o for o in land if o.type == 'MESH' and f(o.name)]
G = dict(nothing=[], land=[o for o in land if o.type == 'MESH'], rock=T(lambda n: n.startswith('land')), near_trees=T(lambda n: n.startswith('tree_')), far_pines=T(lambda n: n.startswith('forest_pine')), shrubs=T(lambda n: n.startswith('forest_shrub')), grass=T(lambda n: n.startswith('forest_grass')), willows=T(lambda n: n.startswith('forest_willow')), mist=[O['mist']], mirror=[o for o in O if o.name.startswith('lake_mirror')])
for k in (a[1].split(',') if len(a) > 1 else G):
    for o in G[k]: o.hide_render = True
    sc.frame_set(sc.frame_current + 1); bpy.ops.render.render(write_still=True); t = time.time(); sc.frame_set(sc.frame_current + 1); bpy.ops.render.render(write_still=True); print(f'COST without {k:11s} {time.time() - t:6.2f} s   ({len(G[k])} objects)', flush=True)
    for o in G[k]: o.hide_render = False
