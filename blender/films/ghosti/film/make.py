"""make.py: the film from its parts, shot by shot. Run it from the root of the repository.

    python blender/films/ghosti/film/make.py shots                    what there is: name, frames, seconds, what happens
    python blender/films/ghosti/film/make.py prepare letter plane     set, acting, snow and light put together -> out/scenes/<shot>.blend (no GPU; minutes a shot; rendering one on the hill takes 20 to 30 GB of memory, tea more)
    python blender/films/ghosti/film/make.py still letter 413 500     single pictures of a prepared shot -> looks/shots/
    python blender/films/ghosti/film/make.py render letter plane      all its pictures -> out/shots/<shot>/; those that exist are kept, so it goes on where it stopped
    python blender/films/ghosti/film/make.py film                     everything that is still missing, prepared and rendered
    python blender/films/ghosti/film/make.py flat letter              the acting alone, painted without the GPU -> looks/flat/
    python blender/films/ghosti/film/make.py check letter             my body against the set and against itself, and what twitches
    python blender/films/ghosti/film/make.py cut                      the night graded, pictures and sound joined -> out/ghosti.mp4

SMP samples, PCT size in percent, as rend.py reads them: `PCT=50 SMP=16 python ... still letter 413`."""
import glob, os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(H); ROOT = os.path.dirname(os.path.dirname(os.path.dirname(G))); sys.path[:0] = [H, G, ROOT]; import clock as C
ACTS = dict(a='wake hands letter book shelf lens both plank', b='plane leg keyin wedge oil', c='word wall family', d='door gate ridge setdown alone snowface stories wheel', e='blue sing pulls steps room tea hold sun', t='chip benches title')
ACT = {s: a for a, q in ACTS.items() for s in q.split()}                    # which film/shots_<act>.py plays it
FILMED = {}                                                              # shot -> (first, last frame) (lamp is filmed with wake, shaving with plane)
for n, a, b in [(s[0], *C.frames(s[0])) for s in C.SHOTS]:
    k = dict(lamp='wake', shaving='plane').get(n, n); x = FILMED.get(k); FILMED[k] = (min(a, x[0]), max(b, x[1])) if x else (a, b)
ORDER = list(FILMED); assert set(ACT) == set(ORDER)
def left(k): a, b = FILMED[k]; d = os.path.join(G, 'out', 'shots', k); return [f for f in range(a, b + 1) if not os.path.exists(os.path.join(d, f'f_{f:05d}.jpg'))]
def scene(k): return os.path.join(G, 'out', 'scenes', k + '.blend')
def blender(script, *args, **env):
    import eido_blender
    for d in ('out/scenes', 'out/shots', 'looks/shots', 'looks/flat', 'logs'): os.makedirs(os.path.join(G, d), exist_ok=True)
    return subprocess.run([eido_blender.find_bash(), 'run_blender.sh', os.path.relpath(os.path.join(H, script), ROOT).replace(os.sep, '/'), *map(str, args)], cwd=ROOT, env={**os.environ, **env}).returncode
def prepare(k):
    blender('do.py', ACT[k], k, 'save')
    if not os.path.exists(scene(k)): sys.exit(f'{k}: no scene was written; the reason stands above')
def render(k):
    if not os.path.exists(scene(k)): prepare(k)
    was = None
    while left(k) and len(left(k)) != was: was = len(left(k)); blender('rend.py', 'film', k, LIMIT=os.environ.get('LIMIT', '600'))
    if left(k): sys.exit(f'{k}: {len(left(k))} pictures are missing, first {left(k)[0]}')
if __name__ == '__main__':
    A = sys.argv[1:]; what = A[0] if A else ''; names = [a for a in A[1:] if a in ACT]; nums = [a for a in A[1:] if a.isdigit()]
    if len(names) + len(nums) != len(A[1:]): sys.exit('no such shot: ' + ' '.join(a for a in A[1:] if a not in ACT and not a.isdigit()) + '\nshots: ' + ' '.join(ORDER))
    if what not in ('shots', 'prepare', 'still', 'render', 'film', 'flat', 'check', 'cut') or what in ('prepare', 'still', 'render', 'flat', 'check') and not names: sys.exit(__doc__)
    if what not in ('shots', 'cut'): import unpack; unpack.unpack()
    if what == 'shots':
        W = {s[0]: s[2] for s in C.SHOTS}
        for k in ORDER: a, b = FILMED[k]; print(f'{k:9s} shots_{ACT[k]}.py  frames {a:4d}-{b:4d}  {(a - 1) / 24:6.1f} s  {W[k]}')
    for k in names:
        if what == 'prepare': prepare(k)
        if what == 'still': os.path.exists(scene(k)) or prepare(k); blender('rend.py', 'still', k + ':' + ','.join(nums or [str(sum(FILMED[k]) // 2)]))
        if what == 'render': render(k)
        if what == 'flat':
            blender('do.py', ACT[k], k, 'flat', *(nums or ['12']))
            for p in glob.glob(os.path.join(G, 'looks', 'flat', k + '_?.npz')): subprocess.run([sys.executable, os.path.join(H, 'flat.py'), p, p[:-3] + 'jpg']); print(p[:-3] + 'jpg')
        if what == 'check': blender('do.py', ACT[k], k, 'pops'); blender('do.py', ACT[k], k, 'clip', *(nums or ['6']))
    if what == 'film': [render(k) for k in ORDER if left(k)]
    if what == 'cut': [subprocess.run([sys.executable, os.path.join(H, s)], check=True) for s in ('grade.py', 'cut.py')]
