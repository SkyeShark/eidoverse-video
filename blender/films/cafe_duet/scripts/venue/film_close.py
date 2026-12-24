"""film_close.py -- <name> [cam=tea | cam=x,y,z,tx,ty,tz,lens] [t0=20] [t1=26] [step=1] [size=960x540] [n=16] [x=.35] [parts=...] [lean=0:0,3:1] [glow=pillar:0] [wake=pillar_0:1.,pillar_1:1.6] [strength=1] [game=1|vr=1] : a short proof film of fire and steam;
every picture is posed by anim_fire alone (pure functions of t). Pictures go to out/<WHO>/<name>/, run.sh side makes the mp4. lean and strength may be a line of second:value"""
import bpy, math, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
import stage, cams, anim_fire
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; name = A[0]; kv = dict(a.split('=', 1) for a in A[1:]); g = lambda k, d: type(d)(kv.get(k, d)); T0 = time.time()
line = lambda s: (lambda P: (lambda t: P[0][1] if t <= P[0][0] else P[-1][1] if t >= P[-1][0] else next(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) for a, b in zip(P, P[1:]) if a[0] <= t <= b[0])))([tuple(map(float, q.split(':'))) for q in s.split(',')] if ':' in s else [(0., float(s))])
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; stage.load(kv.get('parts', 'hall,gate,table,lights,terrace,steam').split(','), os.path.join(ROOT, 'parts_vr' if 'vr' in kv else 'parts_game' if 'game' in kv else 'parts')); stage.look(sc, tuple(map(int, kv.get('size', '960x540').split('x'))), g('n', 16), g('x', .35)); stage.plain_sky(sc)
c = kv.get('cam', 'tea'); p, q, lens = cams.CAMS[c] if c in cams.CAMS else (lambda v: (v[:3], v[3:6], v[6]))(list(map(float, c.split(',')))); p2 = kv.get('to'); sc.camera = stage.camera('proof', p, q, lens); lean, strong = line(kv.get('lean', '0')), line(kv.get('strength', '1')); D = lambda s: {a.split(':')[0]: float(a.split(':')[1]) for a in s.split(',')} if s else None
if 'shot' in kv:      # through the film's own moving camera, its aperture and glow, with the film's own controls
    sys.path.insert(0, os.path.join(ROOT, 'film')); import shots, score as S, lens as L_; sh = shots.SHOT[kv['shot']]; F0, F1 = S.frames(kv['shot']); kv.setdefault('t0', str(S.t_of(F0))); kv.setdefault('t1', str(S.t_of(F1))); lean = S.lean; L_.glass(sc); sc.eevee.use_bokeh_jittered = True; sc.eevee.bokeh_overblur = 8.; sc.view_settings.exposure = sh.get('x', .5); c_ = sc.camera.data; c_.dof.use_dof = 'stop' in sh; c_.dof.aperture_fstop = sh.get('stop', 8.); c_.clip_start = .02; sc.camera.rotation_mode = 'QUATERNION'
out = kv.get('out', os.path.join(ROOT, 'out', os.environ.get('WHO', 'close'), name)); os.makedirs(out, exist_ok=True); t0, t1, st = g('t0', 20.), g('t1', 26.), g('step', 1); n = 0; F = range(round(t0 * 24), round(t1 * 24), st)
if 'bake' in kv:      # keyed as the film does it, then rendered from the keys
    import anim; anim.bake([lambda t: anim_fire.pose(t, glow=D(kv.get('glow')), wake_=D(kv.get('wake'))), lambda t: anim_fire.steam(t, lean(t), strong(t))], F[0] + 1, F[-1] + 1, lambda f: (f - 1) / 24)
for f in F:
    t = f / 24; sc.frame_set(f + 1)
    if 'shot' in kv: p, q, mm, fo = L_.sees(sh, (f + 1 - F0) / max(1, F1 - F0), t); o = sc.camera; o.location = p; o.rotation_quaternion = (q - p).to_track_quat('-Z', 'Y'); c_.lens = mm; c_.dof.focus_distance = ((fo if fo is not None else q) - p).dot((q - p).normalized()); bpy.context.view_layer.update()
    'bake' in kv or anim_fire.pose(t, glow=S.glow(t) if 'shot' in kv else D(kv.get('glow')), wake_=D(kv.get('wake'))); 'bake' in kv or anim_fire.steam(t, lean(t), strong(t)); sc.render.filepath = os.path.join(out, f'{n:04d}.jpg'); bpy.ops.render.render(write_still=True); n += 1
print(f'FILM {name}: {n} pictures in {time.time() - T0:.0f} s', flush=True)
