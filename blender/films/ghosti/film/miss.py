"""miss.py <act> <shot> <step>: where each palm was asked to be and where it really is, frame by frame (mm, degrees); not only the worst frame"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stage import *
import importlib
act, shot, step = argv[0], argv[1], int(argv[2]) if len(argv) > 2 else 4
class S_: pass
S = S_(); S.v = {}; S.mode = 'clip'; S.real = act in 'abct' and shot != 'title'; S.sc = fresh(); mod = importlib.import_module('shots_' + act)
if S.real: import real; real.workshop(S, shot)
else: getattr(mod, 'before', lambda S, n: standin_shop())(S, shot)
import re
src = open(os.path.join(FILM, 'do.py'), encoding='utf-8').read(); BT = (-1.30, .70, .0, .70, .8602); SEAT = lambda x, y, z: (x - .75, x + .75, y - .222, y + .212, z); FLOORS = eval(re.search(r'FLOORS = (dict\(.*\))', src).group(1))
S.h, S.rig, S.a = me(); a = S.a; a.floors = list(FLOORS.get(shot, [])); mod.SHOTS[shot](S); f0, f1 = S.range; a.bake(f0, f1, name=shot)
from acting import frame_of
for sd in ('left', 'right'):
    L = []
    for f in range(f0, f1 + 1, step):
        rec = a.frames[f - a.frames[0]['f']]; p, q = a._eval_place(sd, a.handp[sd].at(f), f, rec); g = a.palm_frame(f, sd); w = a._turn(sd, g.to_3x3().col[2], g.to_3x3().col[0]); d = math.degrees(q.rotation_difference(w).angle); d = min(d, 360 - d); L.append((f, round((g.translation - p).length * 1000, 1), round(d)))
    print('STILL', sd, ' '.join(f'{f}:{m}/{d}' for f, m, d in L))
