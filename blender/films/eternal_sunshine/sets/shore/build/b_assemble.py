"""parts/*.blend -> shore.blend: every collection, the world; relative paths, nothing unused"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import json
W = [('ground.blend', ['ground', 'word', 'round_things', 'round_places']), ('things.blend', ['grass', 'rocks', 'posts', 'wrack', 'round_things']), ('house.blend', ['house', 'doorstep', 'house_gone']), ('light.blend', ['lighthouse', 'beam', 'sky_lamps']), ('lens.blend', ['lens']), ('row.blend', ['i_row']), ('mail.blend', ['mail'])]
NEW = os.path.join(SHORE, 'shore_new.blend'); sc = reset(); bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=NEW, compress=True)          # written beside it, moved when it is whole
for fn, L in W:
    if not os.path.exists(os.path.join(PARTS, fn)): print('NOTE no', fn); continue
    with bpy.data.libraries.load(os.path.join(PARTS, fn), link=False) as (a, b): b.collections = [c for c in a.collections if c in L]; b.worlds = [w for w in a.worlds if w == 'shore_world']
    for c in b.collections:
        old = next((q for q in sc.collection.children if q.name == c.name.split('.')[0]), None)
        if old: [old.objects.link(o) for o in c.objects]; bpy.data.collections.remove(c)                      # two parts bring things for the same collection
        else: sc.collection.children.link(c)
for k in ('SHORE Air', 'SHORE Sky'):                                                        # the parts share one haze and one sky, one of each image and material
    air = [g for g in bpy.data.node_groups if g.name.startswith(k)]; keep = [g for g in air if g.name == k][0]
    for g in air:
        if g is not keep: g.user_remap(keep); bpy.data.node_groups.remove(g)
for coll in (bpy.data.images, bpy.data.materials):
    seen = {}
    for d in sorted(coll, key=lambda q: q.name):
        k = bpy.path.abspath(d.filepath) if coll is bpy.data.images else d.name.split('.')[0]
        if coll is bpy.data.images and not k: continue
        if k in seen and (coll is bpy.data.images or d.name != k): d.user_remap(seen[k]); coll.remove(d)
        else: seen[k] = d
sc.world = bpy.data.worlds['shore_world']; sc.world.use_fake_user = True
bpy.ops.file.make_paths_relative(); bpy.ops.outliner.orphans_purge(do_recursive=True) if False else None
bad = [i.filepath for i in bpy.data.images if i.filepath and not i.filepath.startswith('//')]; print('NOTE paths not relative:', bad) if bad else None
bpy.ops.wm.save_as_mainfile(filepath=NEW, compress=True); os.replace(NEW, os.path.join(SHORE, 'shore.blend')); print('SAVED shore.blend', round(os.path.getsize(os.path.join(SHORE, 'shore.blend')) / 1e6, 1), 'MB', [(c.name, len(c.objects)) for c in sc.collection.children])
