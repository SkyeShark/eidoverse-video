"""film_views.py -- out=<dir> [size=1920x1080] [n=48] [parts=...] <shot>:<share> ... : stills through the film's own cameras (film/shots.py), with their exposure, aperture and lens glow, under the plain stand-in sky. For builders: what the film will really see of a part"""
import bpy, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [HERE, os.path.join(ROOT, 'film')]
import stage, anim_fire, shots, score as S, lens
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; kv = dict(a.split('=', 1) for a in A if '=' in a); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; P = kv.get('parts', 'terrace,hall,roof,gate,stairs,lights,table,clock,traces,land,lake,air,steam').split(','); lv = next((k for k in ('game', 'vr') if k in kv), None); stage.load(P, os.path.join(ROOT, 'parts' + (f'_{lv}' if lv else ''))); stage.look(sc, tuple(map(int, kv.get('size', '1920x1080').split('x'))), int(kv.get('n', 48)), .35); stage.plain_sky(sc)
try: stage.lamps(sc)
except Exception as e: print('lamps', e)
lens.glass(sc)
if 'pages' in kv:      # the same picture with another set of pages: every page that also lies in this folder is taken from there
    for im in bpy.data.images:
        p_ = os.path.join(kv['pages'], os.path.basename(im.filepath)) if im.filepath else ''
        if p_ and os.path.exists(p_): im.filepath = p_; im.reload(); print('LOOK page', os.path.basename(p_))
if 'jit' in kv: sc.eevee.use_bokeh_jittered = True; sc.eevee.bokeh_overblur = float(kv['jit'])
out = kv.get('out', os.path.join(ROOT, 'out', 'close')); os.makedirs(out, exist_ok=True)
for a in A:
    if '=' in a: continue
    n, u = a.split(':'); sh = shots.SHOT[n]; f0, f1 = S.frames(n); f = round(f0 + float(u) * (f1 - f0)); t = S.t_of(f); p, q, mm, fo = lens.sees(sh, float(u), t); c = stage.camera(a, p, q, mm); c.data.clip_start = .02; c.data.dof.use_dof = 'stop' in sh; c.data.dof.aperture_fstop = sh.get('stop', 8.); c.data.dof.focus_distance = ((fo if fo is not None else q) - p).dot((q - p).normalized()); sc.camera = c; sc.view_settings.exposure = sh.get('x', .5); sc.frame_set(f); bpy.context.view_layer.update()
    if 'lights' in P: anim_fire.pose(t, glow=S.glow(t))
    anim_fire.steam(t, S.lean(t)); sc.render.filepath = os.path.join(out, f'film_{kv.get("tag", "")}{n}_{int(float(u) * 100):02d}.jpg'); bpy.ops.render.render(write_still=True); print('LOOK', a, flush=True)
