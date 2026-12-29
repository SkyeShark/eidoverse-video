"""one shot of the film:   do.py look <shot[,shot...]> [at=0.1,0.5,0.9 | f=120,300] [pct=50] [n=12]     small pictures of it -> out/look/<shot>_<k>.jpg
                         do.py save <shot>                 the prepared scene -> out/scenes/<shot>.blend"""
import os, sys, traceback; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
import importlib
MOD = {n: m for m, L in dict(shots_white='white_a gone_shelf gone_wall gone_desk face_a slot pages face_read white_b dent dawn mail', shots_night='letters before one lift smile pull run run_b lift_b', shots_shore='coast sand house_gone petals aweful stet').items() for n in L.split()}
opt = dict(a.split('=', 1) for a in argv if '=' in a); mode, names = argv[0], argv[1].split(','); O = os.path.join(R, 'out', 'look'); os.makedirs(O, exist_ok=True)
def build(name):
    t = time.time(); S = Shot(name); getattr(importlib.import_module(MOD[name]), name)(S); S.done(); os.makedirs(os.path.join(R, 'out', 'events'), exist_ok=True); json.dump(getattr(S, 'events', []), open(os.path.join(R, 'out', 'events', name + '.json'), 'w')); json.dump(getattr(S, 'strokes', []), open(os.path.join(R, 'out', 'events', name + '_strokes.json'), 'w')); print('NOTE built', name, round(time.time() - t, 1), 's', len(S.sc.objects), 'objects', flush=True); return S
def draw_settings(S, n, pct):
    sc = S.sc; ev = {k: getattr(sc.eevee, k) for k in ('use_raytracing', 'use_fast_gi') if hasattr(sc.eevee, k)}
    if hasattr(S, 'room'): S.room.settings(sc, n)
    elif hasattr(S, 'shore'): S.shore.film(sc, n)
    elif hasattr(S, 'world') and hasattr(S.world, 'film'): S.world.film(sc, n)
    else: eevee(sc, n)
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 1920, 1080, pct; sc.eevee.taa_render_samples = n; sc.view_settings.exposure += S.exposure
    if S.probe:
        try: sc.frame_set(S.probe[1] if len(S.probe) > 1 and S.probe[1] else S.f0); S.room.probe(sc, S.probe[0], *S.probe[2:3], **dict(samples=256 if pct < 90 else 1024))
        except Exception as e: print('NOTE no probe', repr(e)[:160], flush=True)
    if S.expo:
        b_ = S.expo_base = sc.view_settings.exposure
        for f, v, *k_ in S.expo:
            sc.view_settings.exposure = b_ + v; sc.keyframe_insert('view_settings.exposure', frame=f)
            if k_: sc.view_settings.use_white_balance = True; sc.view_settings.white_balance_tint = 10.0; sc.view_settings.white_balance_temperature = k_[0]; sc.keyframe_insert('view_settings.white_balance_temperature', frame=f)
    if S.kelvin and not (S.expo and len(S.expo[0]) > 2): v = sc.view_settings; v.use_white_balance = True; v.white_balance_temperature = S.kelvin; v.white_balance_tint = 10.0
if __name__ == '__main__':
    for name in names:
        try:
            S = build(name)
            if mode == 'look':
                draw_settings(S, int(opt.get('n', 12)), int(opt.get('pct', 50))); S.sc.render.use_motion_blur = False
                F_ = [int(q) for q in opt['f'].split(',')] if 'f' in opt else [int(round(S.f0 + float(u) * (S.f1 - S.f0))) for u in opt.get('at', '.08,.5,.92').split(',')]
                for k, f in enumerate(F_): S.sc.camera = S.cam_for(f); still(S.sc, f, os.path.join(O, f'{name}_{k}.jpg'))
            elif mode == 'roll':                                                       # the shot as a film: step=2 every second picture; part=1/3 the first of three equal pieces; what is there already is left
                pct = int(opt.get('pct', 33)); draw_settings(S, int(opt.get('n', 8)), pct); S.sc.render.use_motion_blur = opt.get('blur', '0') == '1'; S.sc.render.motion_blur_shutter = .5; D = os.path.join(R, 'out', opt.get('to', 'rough'), name); os.makedirs(D, exist_ok=True); st = int(opt.get('step', 2)); i, n_ = (int(q) for q in opt.get('part', '1/1').split('/')); F_ = [f for f in range(S.f0, S.f1 + 1) if (f - 1) % st == 0 and not any(u <= f <= v for u, v in getattr(S, 'blank', []))]; F_ = F_[len(F_) * (i - 1) // n_:len(F_) * i // n_]; ext = opt.get('ext', 'jpg'); t0 = time.time(); k = 0
                S.sc.render.image_settings.file_format = 'JPEG' if ext == 'jpg' else 'PNG'; S.sc.render.image_settings.color_mode = 'RGB'; S.sc.render.image_settings.quality = 95; S.sc.render.image_settings.compression = 20
                have = lambda f: os.path.exists(os.path.join(D, f'{f:05d}.{ext}')) and os.path.getsize(os.path.join(D, f'{f:05d}.{ext}')) > 2000; runs = []; sc = S.sc
                for f in F_:                                                               # whole runs of missing pictures: drawn as an animation a picture costs a quarter of a single one
                    if have(f): continue
                    if runs and f - runs[-1][1] == st: runs[-1][1] = f
                    else: runs.append([f, f])
                TD = os.path.join(D, f'_{i}'); os.makedirs(TD, exist_ok=True); [m.id_data.timeline_markers.remove(m) for m in list(sc.timeline_markers)]
                for a, b, c in S.cams: m = sc.timeline_markers.new(c.name, frame=a); m.camera = c
                b0 = sc.view_settings.exposure if not S.expo else None; base = getattr(S, 'expo_base', None)
                def light_(*q):
                    sc.render.motion_blur_shutter = next((v for a, b, v in getattr(S, 'shutter', []) if a <= sc.frame_current <= b), .5)
                    if S.expo: X_ = [q[0] for q in S.expo]; sc.view_settings.exposure = base + float(np.interp(sc.frame_current, X_, [q[1] for q in S.expo])); K_ = [q[2] for q in S.expo if len(q) > 2]; len(K_) == len(X_) and setattr(sc.view_settings, 'white_balance_temperature', float(np.interp(sc.frame_current, X_, K_)))
                def done_(*q): p = os.path.join(TD, f'{sc.frame_current:05d}.{ext}'); os.path.exists(p) and os.replace(p, os.path.join(D, f'{sc.frame_current:05d}.{ext}'))
                bpy.app.handlers.render_pre.append(light_); bpy.app.handlers.render_write.append(done_); sc.render.use_persistent_data = True; sc.render.filepath = os.path.join(TD, '#####')
                for a, b in runs: sc.frame_start, sc.frame_end, sc.frame_step = a, b, st; sc.camera = S.cam_for(a); sc.frame_set(a); bpy.ops.render.render(animation=True); k += (b - a) // st + 1
                bpy.app.handlers.render_pre.remove(light_); bpy.app.handlers.render_write.remove(done_)
                print('LOOK roll', name, len(F_), 'pictures, drawn', k, round((time.time() - t0) / max(1, k), 2), 's each', flush=True)
            else:
                draw_settings(S, int(opt.get('n', 32)), 100); S.sc['shot'] = name; S.sc['cams'] = '|'.join(f'{a},{b},{c.name}' for a, b, c in S.cams); S.sc['f0'], S.sc['f1'] = S.f0, S.f1; d = os.path.join(R, 'out', 'scenes'); os.makedirs(d, exist_ok=True); p = os.path.join(d, name + '.blend'); bpy.ops.wm.save_as_mainfile(filepath=p, compress=False, relative_remap=True); print('SAVED', name, round(os.path.getsize(p) / 1e6), 'MB', flush=True)
        except Exception: traceback.print_exc(); print('Error in', name, flush=True)
    print('DONE')
