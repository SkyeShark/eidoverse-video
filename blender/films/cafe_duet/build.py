"""build.py: makes a scene, or some parts of it, again from the recipes in scripts/.

    python build.py film                     all parts of the scene of the film
    python build.py desktop hall roof        only these parts of the desktop scene
    python build.py headset --join           nothing is built, the parts that lie in venue/headset/ are joined anew

Needs Blender 5.2 (BLENDER=<path> when it is not called `blender`). No graphics card. A part takes seconds to a minute, a whole scene a few minutes.
What happens: scripts/venue/build.py runs the recipe of each part (scripts/venue/parts/<part>.py) and leaves it in scripts/parts/ (parts_game/, parts_vr/); scripts/release/stage_blends.py cleans it, splits it where it is larger than a git host takes, and lays it into venue/<scene>/;
scripts/release/make_venue.py writes venue/venue_<scene>.blend, which links all parts and adds skies, cameras and the film's look."""
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(HERE, 'scripts'); B = os.environ.get('BLENDER', 'blender'); A = [a for a in sys.argv[1:] if not a.startswith('--')]
FIRST = ['terrace', 'hall', 'gate', 'stairs', 'table']; THEN = ['roof', 'lights', 'clock', 'boat', 'land', 'lake', 'air', 'steam', 'traces', 'life']      # petals, ribbons and paper boats are laid onto the first five of the film scene
if not A or A[0] not in ('film', 'desktop', 'headset') or any(p not in FIRST + THEN for p in A[1:]): sys.exit(__doc__ + '\nparts: ' + ', '.join(FIRST + THEN))
level, parts = A[0], A[1:] or FIRST + THEN; env = dict(os.environ, VENUE=dict(film='film', desktop='game', headset='vr')[level]); T0 = time.time()
def blender(script, *args):
    r = subprocess.run([B, '-b', '--factory-startup', '-P', os.path.join(S, script), '--', *args], env=env, capture_output=True, text=True, errors='replace'); out = r.stdout + r.stderr
    return ('Traceback' not in out and 'AssertionError' not in out), out
def part(p):
    ok, out = blender('venue/build.py', p); ok = ok and ('BUILT ' + p) in out; print(f'{time.time() - T0:5.0f} s  {p}: ' + ('built' if ok else 'NOT BUILT\n' + out[-1500:]), flush=True); return ok
def step(script, *args):
    ok, out = blender(script, *args); print('\n'.join(l for l in out.splitlines() if l.startswith(('STAGED', 'LEVEL', 'VENUE', 'NOT THERE')) or 'Error' in l), flush=True)
    if not ok: sys.exit(out[-2500:])
if '--join' not in sys.argv:
    for group in (FIRST, THEN):
        with ThreadPoolExecutor(int(os.environ.get('JOBS', 4))) as ex:
            if not all(ex.map(part, [p for p in group if p in parts])): sys.exit('some parts were not built; the scene is left as it was')
    step('release/stage_blends.py', S, HERE, level, *parts)
step('release/make_venue.py', HERE, level); print(f'{time.time() - T0:5.0f} s  venue/venue_{level}.blend is ready')
