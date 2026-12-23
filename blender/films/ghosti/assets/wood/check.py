"""check.py: the three files as the film will use them: names, transforms, packing, append and link; then the assembly and the oil in a picture."""
import math, os, sys
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
bad = []
def want(ok, msg):
    print(('ok   ' if ok else 'BAD  ') + msg); bad.append(msg) if not ok else None
NAMES = {'bench.blend': ['seat_ash', 'seat_walnut', 'crest'] + [f'key_{i}' for i in (1, 2, 3)] + [f'leg_{i}' for i in range(1, 5)] + [f'wedge_{l}_{w}' for l in range(1, 5) for w in (1, 2, 3)] + [f'stretcher_{n}' for n in ('left', 'right', 'mid')] + [f'spindle_{i}' for i in range(1, 10)] + ['plank_raw', 'plank_planed'],
         'tools.blend': ['plane', 'mallet', 'chisel', 'pencil', 'brush', 'cloth', 'clamp', 'clamp_slide', 'clamp_screw'], 'shaving.blend': ['shaving_1', 'shavings_pile', 'shavings_scatter', 'sawdust']}
COLS = {'bench.blend': {'BENCH', 'PLANKS'}, 'tools.blend': {'TOOLS'}, 'shaving.blend': {'SHAVINGS'}}
for f, names in NAMES.items():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, f))
    miss = [n for n in names if n not in bpy.data.objects]; want(not miss, f'{f}: every named object is there {miss or ""}')
    want(COLS[f] <= {c.name for c in bpy.data.collections}, f'{f}: collections {sorted(c.name for c in bpy.data.collections)}')
    obs = [bpy.data.objects[n] for n in names if n in bpy.data.objects]
    if f != 'shaving.blend':
        want(all(max(abs(v) for v in o.rotation_euler) < 1e-6 and max(abs(v - 1) for v in o.scale) < 1e-6 for o in obs), f'{f}: transforms applied')
        want(not [o.name for o in bpy.data.objects if o.type in ('CAMERA', 'LIGHT')], f'{f}: no cameras or lights')
    imgs = [i for i in bpy.data.images if i.source == 'FILE' and i.users]; want(all(i.packed_file for i in imgs), f'{f}: {len(imgs)} images, all packed {[i.name for i in imgs if not i.packed_file]}')
    want(not [i.filepath for i in imgs if ':' in i.filepath or i.filepath.startswith('/')] , f'{f}: no machine paths on images {[i.filepath for i in imgs if ":" in i.filepath]}'); want(not bpy.data.libraries, f'{f}: no libraries')
    sk = [k.name for k in bpy.data.shape_keys if k.use_relative and any(b.value for b in k.key_blocks[1:])]; want(not sk, f'{f}: shape keys rest at 0 {sk}')
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(os.path.join(HERE, 'bench.blend'), link=True) as (a, b):
    b.collections = ['BENCH']
want(len(b.collections[0].objects) == 34, 'BENCH links with 34 objects'); bpy.ops.wm.read_factory_settings(use_empty=True)
print('CHECK', 'ALL GOOD' if not bad else bad)
# the picture: the bench coming together, oil half way across
sys.argv = ['x', '--', '--shots', 'none', '--samples', '32']; exec(compile(open(os.path.join(HERE, 'looks_bench.py'), encoding='utf-8').read().replace("os.path.abspath(__file__)", repr(os.path.join(HERE, 'looks_bench.py')).replace('\\\\', '/')), 'looks_bench.py', 'exec'))
O = BENCH.objects
for n, d in [('crest', 0.13)] + [(f'spindle_{i}', 0.06) for i in range(1, 10)] + [(f'key_{i}', 0.09) for i in (1, 2, 3)] + [(f'leg_{i}', 0.10) for i in range(1, 5)] + [(f'wedge_{l}_{w}', 0.05 + 0.03 * w) for l in range(1, 5) for w in (1, 2, 3)] + [('seat_ash', 0.05), ('seat_walnut', 0.05)] + [(f'stretcher_{s}', 0.10) for s in ('left', 'right', 'mid')]:
    O[n].location = O[n].location + Vector(O[n]['axis'][:]) * d
def one(name, *a):
    light('room'); W.look_at(cam, *a); sc.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('RENDER', name)
one('assembly', (-1.35, -2.0, 1.25), (0.0, 0.0, 0.48), 40)
for o in O:
    o.location = o.location
with bpy.data.libraries.load(os.path.join(HERE, 'bench.blend')) as (a, b):
    b.collections = ['BENCH']
sc.collection.children.unlink(BENCH); N = b.collections[0]; sc.collection.children.link(N)
for o in N.objects:
    base = o.name.split('.')[0]
    if base in ('seat_ash', 'seat_walnut'): o['dry'], o['wipe'] = 1.0, 0.08
    elif base.startswith(('leg_1', 'wedge_1', 'leg_4', 'wedge_4')): o.data.shape_keys.key_blocks['proud'].value = 1.0
    if base in ('leg_1', 'leg_4') or base.startswith(('wedge_1', 'wedge_4', 'leg_2', 'leg_3', 'wedge_2', 'wedge_3', 'key', 'spindle', 'crest', 'stretcher')): o['dry'] = 1.0
    o.update_tag()
one('oiling', (-0.55, -1.05, 1.05), (0.0, -0.02, 0.44), 38)
one('proud', (-0.72, -0.42, 0.62), (-0.585, -0.10, 0.445), 70, 11)
print('CHECK OK')
