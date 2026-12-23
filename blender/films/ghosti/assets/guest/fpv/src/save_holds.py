"""the holds that were chosen (cup2.py: g, pot.py: up25) -> data/holds.npz; the hand's joints as numbers beside them"""
from cup import *
import pot as PT
JN = ('f1', 'f2', 't_in', 't_out', 't2', 't2_in'); o = {}
h = cup_hold(dy=10., yaw=34., thz=.060, th=19., alpha=-6., roll=-8., at=120., zc=.034, t=(72, -20, 10, -4), f=(16, 26))                    # the cup between the fingers on its far side and both thumbs on its near wall, outside: nothing hangs over the tea (cup2.py: g)
for s in 'RL': A, p = h[s]; o['cup_' + s] = A; o[f'cup_{s}_j'] = np.array([p[k] for k in JN])
A, p = PT.pot_hold(f=(.88, .42, .12), d=(-.42, .88, .10), at=(-.094, .0075, .050), touch=(2, 60, -17), j=(14, 28, 60, -26, -6, 22), th=(-.078, -.014, .093), use=(0, 3, 5, 8), move=(6., 8.)); o['pot_L'] = A; o['pot_L_j'] = np.array([p[k] for k in JN]); np.savez(FPV + '/data/holds.npz', **o); print('saved holds')
