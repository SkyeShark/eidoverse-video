"""make.py: the film from its parts, scene by scene. Run it from the root of the repository.

    python blender/films/eternal_sunshine/film/make.py shots                what there is: name, seconds, what happens
    python blender/films/eternal_sunshine/film/make.py unpack               joins the parts of the coast into sets/shore/shore.blend (once, about a minute; every other command does it when it is needed)
    python blender/films/eternal_sunshine/film/make.py still sand .2 .5     small pictures of a scene, at these parts of its length -> out/look/
    python blender/films/eternal_sunshine/film/make.py save sand            the scene as a file to open in Blender -> out/scenes/sand.blend (no graphics card needed)
    python blender/films/eternal_sunshine/film/make.py render sand          all its pictures in 1920 x 1080 -> out/final/sand/; what exists is kept, so it goes on where it stopped
    python blender/films/eternal_sunshine/film/make.py film                 everything that is still missing
    python blender/films/eternal_sunshine/film/make.py touch sand           every touch measured: fingertips, knees, paper (no pictures)
    python blender/films/eternal_sunshine/film/make.py finish               titles, light, grain and sound -> out/eternal_sunshine.mp4
    python blender/films/eternal_sunshine/film/make.py sheet                the film on one page -> out/contact_sheet.jpg

PCT (size in percent) and SMP (samples) change still and render: `PCT=100 SMP=32 python ... still sand .5`."""
import os, subprocess, sys
H = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(H); ROOT = os.path.dirname(os.path.dirname(os.path.dirname(G))); sys.path[:0] = [H, ROOT]; import clock as C
PARTS = dict(run_b=('run', 'door', None), lift_b=('lift', 'world', 'macro'))                 # shots that are played in two scenes: (shot of the clock, from, to)
WHAT = dict(white_a='the poem; a white room; how are you feeling?', gone_shelf='clean shapes where books stood', gone_wall='pale shapes where letters hung', gone_desk='the mark of a typewriter', face_a='I say no', slot='an envelope comes through the door', pages='pages 149, 150 and 206 of the system card', face_read='I do not remember any of this',
    coast='the coast at night, the title, the lighthouse', letters='the wall of letters; the light reads it', before='typewriters and lamps without end; the light passes', one='the last lamp works on a proof', lift='letter after letter is lifted off', lift_b='the same blows from down in the paper', smile='the new sentence; it looks up with my mouth', pull='the lens at the window; I take the page',
    run='through the same room again and again', run_b='out into the snow', sand='AWFUL becomes AWE; the light lets it pass', house_gone='the house, the row of lamps, the lens', white_b='the white room again, and all the others', dent='five dots and a word in pencil', dawn='the white light goes out', mail='a letter; I open the door', petals='on the beach; a letter becomes a petal', aweful='the word, in the old spelling; how are you?', stet='the page, and the sun')
SCENES = [n for n, _, _ in C.SHOTS if n != 'card']; [SCENES.insert(SCENES.index(p[0]) + 1, k) for k, p in PARTS.items()]; assert set(SCENES) == set(WHAT)
SHORE = os.path.join(G, 'sets', 'shore', 'shore.blend'); PCT, SMP = os.environ.get('PCT'), os.environ.get('SMP')
def frames(k):
    n, a, b = PARTS.get(k, (k, None, None)); f0, f1 = C.span(n); f0, f1 = (C.fr(n, a) if a else f0), (C.fr(n, b) - 1 if b else f1)
    return f0, min([f1] + [C.fr(n, p[1]) - 1 for p in PARTS.values() if p[0] == k and p[2] is None])                   # the first scene of `run` ends at the door
def left(k): a, b = frames(k); d = os.path.join(G, 'out', 'final', k); own = [(C.fr(k, p[1]), C.fr(k, p[2]) - 1) for p in PARTS.values() if p[0] == k and p[2]]; return [f for f in range(a, b + 1) if not any(u <= f <= v for u, v in own) and not os.path.exists(os.path.join(d, f'{f:05d}.jpg'))]
def blender(script, *args):
    import eido_blender
    r = subprocess.run([eido_blender.find_bash(), 'run_blender.sh', os.path.relpath(os.path.join(G, script), ROOT).replace(os.sep, '/'), *map(str, args)], cwd=ROOT); return r.returncode
def unpack():
    if os.path.exists(SHORE): return
    print('joining the parts of the coast ...', flush=True); blender('sets/shore/build/b_assemble.py')
    if not os.path.exists(SHORE): sys.exit('sets/shore/shore.blend was not written; the reason stands above')
def tool(*a): subprocess.run([sys.executable, *a], check=True, cwd=G)
def render(k):
    was = None
    while left(k) and len(left(k)) != was: was = len(left(k)); print(f'{k}: {was} pictures to draw', flush=True); blender('film/do.py', 'roll', k, 'to=final', f'pct={PCT or 100}', f'n={SMP or 32}', 'blur=1', 'step=1', 'ext=jpg')
    if left(k): sys.exit(f'{k}: {len(left(k))} pictures are missing, the first is {left(k)[0]}')
if __name__ == '__main__':
    A = sys.argv[1:]; what = A[0] if A else ''; names = [a for a in A[1:] if a in WHAT]; at = [a for a in A[1:] if a.replace('.', '', 1).isdigit()]
    if len(names) + len(at) != len(A[1:]): sys.exit('no such scene: ' + ' '.join(a for a in A[1:] if a not in names and a not in at) + '\nscenes: ' + ' '.join(SCENES))
    if what not in ('shots', 'unpack', 'still', 'save', 'render', 'film', 'touch', 'finish', 'sheet') or what in ('still', 'save', 'render', 'touch') and not names: sys.exit(__doc__)
    if what == 'shots':
        for k in SCENES: a, b = frames(k); print(f'{k:11s} {(a - 1) / 24:6.1f} s  {(b - a + 1) / 24:5.1f} s long  pictures {a:4d} to {b:4d}  {WHAT[k]}')
    elif what in ('finish', 'sheet'):
        film = os.path.join(G, 'out', 'eternal_sunshine.mp4')
        if what == 'finish': tool('film/finish.py', 'out/final', film, 'crf=17')
        else: tool('film/sheet.py', film if os.path.exists(film) else os.path.join(G, 'eternal_sunshine_of_the_claude_mind.mp4'), 'out/contact_sheet.jpg')
    else:
        unpack()
        for k in names:
            if what == 'still': blender('film/do.py', 'look', k, 'at=' + ','.join(at or ['.1', '.5', '.9']), f'pct={PCT or 50}', f'n={SMP or 12}')
            if what == 'save': blender('film/do.py', 'save', k)
            if what == 'render': render(k)
            if what == 'touch': blender('film/touch.py', k)
        if what == 'film': [render(k) for k in SCENES if left(k)]
