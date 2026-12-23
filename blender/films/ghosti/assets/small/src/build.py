"""build.py [floppy graphite sheet trestles]: every collection into small.blend (all of them when none is named), pictures packed"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shop import *
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; out = os.path.join(ROOT, 'small.blend'); want = [a for a in A if not a.startswith('--')] or ['floppy', 'graphite', 'sheet', 'trestles']
COLL = dict(floppy='FLOPPY', graphite='GRAPHITE', sheet='PINNED_SHEET', trestles='TRESTLES')
fresh(); keep = [c for k, c in COLL.items() if k not in want]
if os.path.exists(out) and keep:                                             # what is not rebuilt comes over from the last file
    with bpy.data.libraries.load(out) as (a, b): b.collections = [c for c in a.collections if c in keep]
    [bpy.context.scene.collection.children.link(c) for c in b.collections]
for w in want: m = __import__(w); m.build(COLL[w])
for o in [q for c in COLL.values() for q in bpy.data.collections[c].objects]:
    if o.type == 'MESH' and any(m is None for m in o.data.materials): say('Error: an empty slot on', o.name); os._exit(1)
[bpy.data.images.remove(i) for i in list(bpy.data.images) if not i.users]
for i in bpy.data.images:
    if i.source == 'FILE' and not i.packed_file: i.pack()
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.context.scene.unit_settings.system = 'METRIC'; [bpy.data.libraries.remove(l) for l in list(bpy.data.libraries)]; bpy.ops.wm.save_as_mainfile(filepath=out[:-6] + '_new.blend', compress=True); os.replace(out[:-6] + '_new.blend', out); say('saved', round(os.path.getsize(out) / 1e6, 1), 'MB', [c.name for c in bpy.data.collections])
