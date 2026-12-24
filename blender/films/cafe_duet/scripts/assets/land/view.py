"""view.py -- <words of stage.py> [t=seconds] [shot:share ...]: the stage with the air and the land set for the sky in use. `gate:1` = the film's own camera (film/shots.py) at the end of that shot, with its lens, sky and exposure.
Parts in parts_try/ (assets/land/go.sh part) are taken before those in parts/ (what the film collects)."""
import bpy, os, sys, time
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path[:0] = [os.path.join(R, 'venue'), os.path.join(R, 'sky_render'), os.path.join(R, 'film')]
import stage, sky, anim_air, shots
A = sys.argv[sys.argv.index('--') + 1:]; kv = dict(q.split('=', 1) for q in A if '=' in q); film = [q for q in A if ':' in q and '=' not in q]; TRY = os.path.join(R, 'parts_try'); load0, sky0 = stage.load, sky.load
def load(names, folder):
    t = [n for n in names if folder.endswith('parts') and os.path.exists(os.path.join(TRY, n + '.blend')) and not kv.get('released')]; rest = [n for n in names if n not in t and os.path.exists(os.path.join(folder, n + '.blend'))]; print('STAGE from try:', t, 'missing:', [n for n in names if n not in t + rest], flush=True); load0(rest, folder); load0(t, TRY)
def light(which='blue', **k):
    r = sky0(which, **k); anim_air.light(which, float(kv.get('fill', 1.))); anim_air.pose(float(kv.get('t', 20.)))
    if which == 'night' or kv.get('lamp'): sky.lamp(r, share=float(kv.get('lamp', 1.)))
    return r
stage.load, sky.load = load, light
if not film: stage.main(); sys.exit()
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; names = [n for n in dict.fromkeys(shots.ALL + ['lake']) if n not in kv.get('skip', '').split(',')]; load(names, os.path.join(R, 'parts')); stage.look(sc, tuple(map(int, kv.get('size', '1920x1080').split('x'))), int(kv.get('n', 32)), .35); stage.lamps(sc); import anim
anim.clock(1., 21., float(kv.get('away', 0.))); now = None
for q in sorted(film, key=lambda q: shots.SHOT[q.split(':')[0]]['sky'][0]):
    s, k = q.split(':'); k = float(k); S = shots.SHOT[s]; c = S['cam']; i = max(j for j in range(len(c)) if c[j][0] <= k); j = min(i + 1, len(c) - 1); w = 0 if i == j else (k - c[i][0]) / (c[j][0] - c[i][0]); mix = lambda a, b: [u + (v - u) * w for u, v in zip(a, b)]
    if S['sky'] != now: now = S['sky']; light(now[0], strength=now[1])
    if s in ('gate',): anim.clock(1., 22., min(1., max(0., k * 2.2)))
    t = time.time(); cam = stage.camera(s, mix(c[i][1], c[j][1]), mix(c[i][2], c[j][2]), mix(c[i][3], c[j][3])[0]); sc.camera = cam; sc.view_settings.exposure = float(kv.get('x', S.get('x', .35))); sc.render.filepath = os.path.join(R, 'out', 'land', f'film_{s}_{int(k * 100):03d}.jpg'); bpy.ops.render.render(write_still=True); print(f'LOOK {q} {time.time() - t:.0f} s', flush=True)
