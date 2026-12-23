"""chain.py step step ...: several of the CPU steps one after the other, for one turn at the machine's gate. A step is a line such as  "hands.py --clip tea --side L"; with B: before it, it runs in Blender (no GPU)"""
import subprocess, sys, os, time, shutil
H = os.path.dirname(os.path.abspath(__file__)); e = dict(os.environ, NUMBA_NUM_THREADS='2', OMP_NUM_THREADS='2', OPENBLAS_NUM_THREADS='2', MKL_NUM_THREADS='2')
for s in sys.argv[1:]:
    t = time.time(); r = subprocess.run(([shutil.which('bash'), os.path.abspath(H + '/../../../studio/run_blender.sh').replace(os.sep, '/'), H.replace(os.sep, '/') + '/' + s[2:].split()[0]] + s[2:].split()[1:]) if s.startswith('B:') else [sys.executable] + s.split(), cwd=H, env=dict(e, BL_THREADS='2'), capture_output=True, text=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)); print(f'## {s} ({time.time() - t:.0f} s, exit {r.returncode})\n' + (r.stdout or '')[-1800:] + ((r.stderr or '')[-900:] if r.returncode else ''), flush=True)
    if r.returncode: sys.exit(1)
# the file a render in the line is waiting for
G = os.path.dirname(H)
if 'B:build.py' in sys.argv: shutil.copyfile(G + '/coat.blend', G + '/tmp/coat_next.blend'); os.path.exists(G + '/tmp/BUSY') and os.remove(G + '/tmp/BUSY')
