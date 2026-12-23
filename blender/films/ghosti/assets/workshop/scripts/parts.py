"""parts.py: several parts built in one Blender session: parts.py -- shell books bench ...   (each writes its own parts/*.blend)"""
import os
import runpy
import sys
import time
import traceback

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
names = sys.argv[sys.argv.index('--') + 1:]
for n in names:
    t = time.time()
    try:
        sys.argv = [n + '.py', '--']
        runpy.run_path(os.path.join(HERE, n + '.py'), run_name='__main__')
        print(f'[ws] BUILT {n} in {time.time() - t:.1f} s', flush=True)
    except Exception:
        traceback.print_exc()
        print(f'[ws] FAILED {n}', flush=True)
