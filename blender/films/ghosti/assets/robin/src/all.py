"""BUILD, BAKE, SWAP IN AND LOOK, in one Blender run (one turn at the gate).
    run.sh all 28 10 all.py [look.py's arguments]"""
import os, runpy, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); NEW = os.path.join(ROOT, 'tmp', 'new.blend'); head = sys.argv[:sys.argv.index('--') + 1]; rest = sys.argv[len(head):]
if os.path.exists(NEW): os.remove(NEW)
for script, args in (('build_robin.py', ['--out', NEW]), ('motion.py', ['--file', NEW])): sys.argv = head + args; runpy.run_path(os.path.join(HERE, script), run_name='__main__')
os.replace(NEW, os.path.join(ROOT, 'robin.blend')); print('[robin] swapped in', os.path.getsize(os.path.join(ROOT, 'robin.blend')), flush=True)
if rest: sys.argv = head + rest; runpy.run_path(os.path.join(HERE, 'look.py'), run_name='__main__')
