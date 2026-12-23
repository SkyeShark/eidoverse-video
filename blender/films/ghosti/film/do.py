"""do.py <act: a b c ...> <shot> flat [step] | still f f f | film        one shot of the film"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
import importlib, time
act, shot, mode = argv[:3]; rest = argv[3:]; t0 = time.time()
BT = (-1.30, .70, .0, .70, .8602); SEAT = lambda x, y, z: (x - .75, x + .75, y - .222, y + .212, z)
FLOORS = dict(wake=[BT], hands=[BT], letter=[BT], book=[BT], both=[BT], plank=[BT, (-1.075, .475, .385, .615, .9054)], keyin=[BT, SEAT(-.34, .33, .9024)], wedge=[SEAT(0, -1.02, .4430)], oil=[SEAT(0, -1.02, .4458)], word=[(-1.30, .70, .0, .70, .8618)], setdown=[SEAT(0, 0, .4458)], room=[SEAT(0, 0, .4458)], tea=[SEAT(0, 0, .4458)])
class S_: pass
S = S_(); S.v = {}; S.mode = mode; S.real = mode not in ('flat', 'pops') and not (mode == 'clip' and act in 'de'); S.sc = fresh()
mod = importlib.import_module('shots_' + act)
if S.real:
    import real; (real.workshop if act in 'abct' and shot != 'title' else real.hill)(S, shot)
else: getattr(mod, 'before', lambda S, n: standin_shop())(S, shot)
if shot in ('family', 'chip', 'benches', 'title'): mod.SHOTS[shot](S); f0, f1 = S.range                                             # nobody in it but the toys
else: S.h, S.rig, S.a = me(); S.a.floors = list(FLOORS.get(shot, [])); mod.SHOTS[shot](S); f0, f1 = S.range; rep = S.a.auto_blinks(f0, f1).bake(f0, f1, name=shot) if getattr(S, 'autoblink', False) else S.a.bake(f0, f1, name=shot)
AFTER = getattr(S, "after", [])
if S.real and hasattr(S, 'click'): S.WS.pull_chain(S.click - 3)
elif hasattr(S, 'chain'):
    ch = bpy.data.objects.get('lamp_chain')
    for f, dz in S.chain: ch.location = (-.261, .152, 1.62 + dz); ch.keyframe_insert('location', frame=f)
for n, sz, lc in getattr(S, 'extra_props', []): box(n, sz, lc, mat('si_' + n, (.55, .42, .26)))
for o, M in getattr(S, 'props', []): key_matrix(bpy.data.objects[o] if isinstance(o, str) else o, M, f0, f1)
[fn(S) for fn in AFTER]
if act in 'abc' and shot != 'family' and (mode != 'clip' or os.environ.get('WOOD')): import real; real.woodwork(S, shot)             # WOOD=1: the check sees the disk, the pencil jar, the shavings too
if mode == 'pops':                                                                                               # does anything twitch? how hard hands, elbows, head and feet are jerked from one frame to the next
    import numpy as np; P = {}
    for r in S.a.frames:
        if f0 <= r['f'] <= f1:
            for b in ('leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm', 'head', 'hips', 'leftFoot', 'rightFoot'): p, W = S.rig.bone_world(r, b); P.setdefault(b, []).append((tuple(p), tuple(W)))
    out = []
    for b, L in P.items():
        X = np.array([q[0] for q in L]); Q = np.array([q[1] for q in L]); J = np.linalg.norm(X[3:] - 3 * X[2:-1] + 3 * X[1:-2] - X[:-3], axis=1) * 1000; a_ = 2 * np.degrees(np.arccos(np.clip(np.abs((Q[1:] * Q[:-1]).sum(1)), 0, 1))); A = np.abs(np.diff(a_, 2)) if len(a_) > 3 else np.zeros(1)
        for k in np.argsort(-J)[:2]: out.append((float(J[k]) / 14, b, f0 + int(k) + 2, f'{J[k]:.0f} mm'))
        for k in np.argsort(-A)[:2]: out.append((float(A[k]) / 14, b, f0 + int(k) + 1, f'{A[k]:.0f} deg'))
    out.sort(reverse=True); print('NOTE pops', shot, ' | '.join(f'{b} {w} at {f}' for v, b, f, w in out if v > 1)[:600] or 'none'); sys.exit()
if getattr(S, 'pov', None) and mode != 'clip': through_my_eyes(S, S.pov)
cams = [(a, b, c.key(a, b, f'cam_{i}')) for i, (a, b, c) in enumerate(S.cams)]; S.sc.frame_start, S.sc.frame_end = f0, f1
for a, b, c in cams: m = S.sc.timeline_markers.new(c.name, frame=a); m.camera = c
print('FILM baked', shot, round(time.time() - t0, 1), 's')
if mode in ('clip', 'flat') and os.environ.get('GUEST') and shot in ('tea', 'sun'): import real; real.tea_things(S, shot, light=True)
if mode == 'clip':
    import clipcheck; clipcheck.check(S.sc, list(range(f0, f1 + 1, int(rest[0]) if rest else 12)))
    clipcheck.sheets(S.sc, list(range(f0, f1 + 1, int(rest[0]) if rest else 12)))
    import selfclip; selfclip.check(S.sc, list(range(f0, f1 + 1, int(rest[0]) if rest else 12)))
elif mode == 'flat':
    from flat import flat_export; step = int(rest[0]) if rest else 6
    for i, (a, b, c) in enumerate(cams):
        S.sc.camera = c; fr = list(range(a, b + 1, step)); [S.sc.timeline_markers.remove(m) for m in list(S.sc.timeline_markers)]
        flat_export(S.sc, fr, os.path.join(G, 'looks', 'flat', f'{shot}_{i}.npz'))
else:
    if act in 'de' or shot == 'title': real.light_hill(S, shot, cams); real.pencil_edge(S)
    if act in 'de': real.dress_up(S, shot)
    if hasattr(S, 'a'): real.body_look(S, shot)
    real.face_light(S); w = 1920; pct = int(os.environ.get('PCT', '100')); smp = int(os.environ.get('SMP', '48')); (set_eevee(S.sc, (1920, 1080), smp, mode == 'film' and not getattr(S, 'threes', False), pct) if act in 'abct' and shot != 'title' else (setattr(S.sc.render, 'use_motion_blur', mode == 'film'), setattr(S.sc.render, 'resolution_percentage', pct)))
    if act in 'abct' and shot != 'title': v_ = S.sc.view_settings; v_.use_white_balance = True; v_.white_balance_temperature = 5300.0; v_.white_balance_tint = 10.0       # paper is paper under the lamp
    if shot == 'blue': S.sc.eevee.motion_blur_steps = 6                                                       # the robin's wings
    [S.sc.timeline_markers.remove(m) for m in list(S.sc.timeline_markers)]
    for o in getattr(S, 'hide_last', []): o.hide_viewport = True                                                # needed until here (the snow finds its ground on it), dead weight from here on
    if mode == 'save':                                                                                        # everything prepared: rend.py opens this and only draws
        S.sc['shot'] = shot; S.sc['cams'] = '|'.join(f'{a},{b},{c.name}' for a, b, c in cams); S.sc['f0'], S.sc['f1'] = f0, f1; S.sc['threes'] = int(getattr(S, 'threes', False)); S.sc['ones_from'] = int(getattr(S, 'ones_from', 10 ** 7)); S.sc['toys_or_shop'] = int(act in 'abct' and shot != 'title')
        d_ = os.path.join(G, 'out', 'scenes'); os.makedirs(d_, exist_ok=True); p_ = os.path.join(d_, shot + '.blend'); S.sc.frame_set(f0); bpy.ops.wm.save_as_mainfile(filepath=p_, compress='SMALL' in os.environ, relative_remap=True); print('STILL saved', shot, round(os.path.getsize(p_) / 1e6), 'MB', round(time.time() - t0, 1), 's'); sys.exit()
    if mode == 'dry': S.sc.frame_set((f0 + f1) // 2); print('STILL dry run fine:', shot, len(S.sc.objects), 'objects', round(time.time() - t0, 1), 's'); sys.exit()
    def cam_for(f):
        for a, b, c in cams:
            if a <= f <= b: return c
        return cams[-1][2]
    if mode == 'still':
        for q in rest: f = int(q) if '.' not in q else C.fr(float(q)); S.sc.camera = cam_for(f); still(S.sc, f, os.path.join(G, 'looks', 'shots', f'{shot}_{f:05d}.png'))
    else:
        import shutil; out = os.path.join(G, 'out', 'shots', shot); os.makedirs(out, exist_ok=True); a0, b0 = (int(rest[0]), int(rest[1])) if len(rest) > 1 else (f0, f1); t1 = time.time(); n = 0
        for f in range(a0, b0 + 1):
            p = os.path.join(out, f'f_{f:05d}.jpg')
            if os.path.exists(p) and 'redo' not in rest: continue
            k3 = (f - f0) % 3; q3 = os.path.join(out, f'f_{f - k3:05d}.jpg')
            if getattr(S, 'threes', False) and k3 and f < getattr(S, 'ones_from', 10 ** 9) and os.path.exists(q3): shutil.copyfile(q3, p); continue
            S.sc.camera = cam_for(f); S.sc.frame_set(f); S.sc.render.image_settings.file_format = 'JPEG'; S.sc.render.image_settings.quality = 96; S.sc.render.filepath = p; bpy.ops.render.render(write_still=True); n += 1
        print('FILM', shot, n, 'frames', round((time.time() - t1) / max(1, n), 2), 's each')
