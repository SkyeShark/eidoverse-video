"""build.py -- <part>: makes one part of the venue and stores it in parts/<part>.blend (VENUE=game: parts_game/, VENUE=vr: parts_vr/). No graphics card needed."""
import bpy, os, random, re, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); bpy.ops.wm.read_factory_settings(use_empty=True)
import dims, kit
part = sys.argv[sys.argv.index('--') + 1]; T0 = time.time(); random.seed(part); kit.begin(part); ns = {k: v for k, v in vars(kit).items() if not k.startswith('__')}
def use(name):
    """runs parts/<name>.py in this namespace; the shared materials it names (RED, WOOD, GOLD ...) are made first"""
    f = os.path.join(HERE, 'parts', name + '.py'); s = open(f, encoding='utf-8').read(); ns.update({k: getattr(kit.LIB, k) for k in kit.Library.MAKERS if k not in ns and re.search(rf'\b{k}\b', s)}); exec(compile(s, f, 'exec'), ns)
ns['use'] = use; use(part); kit.finish(part); out = os.path.join(os.path.dirname(HERE), {'film': 'parts_try', 'game': 'parts_game', 'vr': 'parts_vr'}[kit.LEVEL]); os.makedirs(out, exist_ok=True)
bpy.data.libraries.write(os.path.join(out, part + '.tmp.blend'), {kit.col}, path_remap='ABSOLUTE', fake_user=True, compress=False); os.replace(os.path.join(out, part + '.tmp.blend'), os.path.join(out, part + '.blend')); print(f'BUILT {part} in {time.time() - T0:.0f} s', flush=True)
