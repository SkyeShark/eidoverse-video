"""scene_check.py <shot> [step] [from to]: the PREPARED scene itself, as it will be rendered: my body into solid things, my fingers through thin ones, my body into itself; and every sudden jump of a hand or foot.
(A rehearsal can be clean and the scene that was saved afterwards not: check what is delivered.)"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import numpy as np, clipcheck, selfclip, time; T0 = time.time()
shot = argv[0]; step = int(argv[1]) if len(argv) > 1 else 2; bpy.ops.wm.open_mainfile(filepath=os.path.join(G, 'out', 'scenes', shot + '.blend'), load_ui=False); sc = bpy.context.scene; f0, f1 = (int(argv[2]), int(argv[3])) if len(argv) > 3 else (int(sc['f0']), int(sc['f1']))
rig = next((o for o in bpy.data.objects if o.type == 'ARMATURE' and 'leftHand' in o.data.bones), None)
for o in [o for o in sc.objects if o.name.startswith(('claude_', 'head_', 'face_'))]:                                 # the whole of me, also where the camera is my own eye
    [o.modifiers.remove(m) for m in list(o.modifiers) if m.name.startswith('pov')]
if not int(sc.get('toys_or_shop', 1)):                                                  # on the hill only what I could touch: the landscape would be worked out anew for every frame
    KEEP = ('claude_', 'head_', 'face_', 'seat_', 'crest', 'spindle', 'leg_', 'stretcher', 'key_', 'cup', 'tea', 'pot', 'guest_', 'gate', 'door', 'lintel', 'post'); n = 0
    for o in sc.objects:
        if o.type in ('ARMATURE', 'EMPTY', 'CAMERA') or o.name.startswith(KEEP): continue
        o.hide_viewport = o.hide_render = True; n += 1
        if o.animation_data: o.animation_data_clear()
    for m in [m for o in sc.objects if o.name.startswith('claude_') for m in o.modifiers if m.type == 'NODES']: m.show_viewport = False
    print('STILL left out', n, 'things of the landscape')
if rig:
    names = ('leftHand', 'rightHand', 'leftLowerArm', 'rightLowerArm', 'leftFoot', 'rightFoot', 'head'); P = {n: [] for n in names}
    for f in range(f0, f1 + 1): sc.frame_set(f); e = rig.evaluated_get(bpy.context.evaluated_depsgraph_get()); [P[n].append((e.matrix_world @ e.pose.bones[n].matrix).translation[:]) for n in names]
    J = []
    for n in names:
        X = np.array(P[n]); v = np.linalg.norm(np.diff(X, axis=0), axis=1) * 1000
        for i in range(1, len(v) - 1):
            m = max(v[i - 1], v[i + 1], 4.0)
            if v[i] > 2.6 * m and v[i] > 25: J.append((v[i], n, f0 + i + 1, m))
    J.sort(reverse=True); print('NOTE jumps', shot, ' | '.join(f'{n} {d:.0f} mm at {f} (around it {m:.0f})' for d, n, f, m in J[:10]) or 'none'); print('NOTE lowest hand', shot, {n: (round(float(np.array(P[n])[:, 2].min()), 3), f0 + int(np.array(P[n])[:, 2].argmin())) for n in ('leftHand', 'rightHand')})
F = list(range(f0, f1 + 1, step)); clipcheck.check(sc, F); clipcheck.sheets(sc, F); selfclip.check(sc, F)
print('STILL checked', shot, len(F), 'frames in', round(time.time() - T0), 's')
