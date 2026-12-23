"""THE SWEEP MY ARM CAN MAKE (reads film/, writes nothing there).   stroke(S, a, v) directs my actor from 222.6 to 225.4 s: the arm out to my left, fingers along +X, palm toward the front;
two strokes from the back of the seat to the front and over the edge. The numbers in V are tuned to what my shoulder reaches from x -0.51 (hand misses under 6 mm, 224.46 at the edge)"""
from stage import *
import shots_e as E_
F = C.fr; V = dict(xa=.010, xb=.150, la=8.0, pa=6.0, ya=1.0, lb=15.0, pb=7.0, yb=1.0, rb=4.0, hx=.02)
STROKES = (F(223.0), F(224.5))                                                                # give these, and wide=1.6, to snowon.sweep
def stroke(S, a, v=V):
    b = E_.seated(S, a, E_.MEX); b.hips.v0.update(x=-.13); b.handp['left'].keys.clear(); b.spine.keys.clear(); b.hips.keys.clear(); b.curls['left'].keys.clear()
    z = .4455 + .036; pl, fi = (-.06, -.80, -.60), (.96, -.16, -.10); p = lambda x, y, h=0.0: at((x, y, z + h), palm=pl, fingers=fi)
    b.fingers('left', F(222.75), 'flat', 8)
    b.hand('left', F(222.98), p(v['xa'], .125, .06), 13, arc=(0, 0, .06)); b.hand('left', F(223.06), p(v['xa'], .120), 3, 'io'); b.hand('left', F(223.52), p(v['xa'] - .01, -.255, -.004), 11, 'io')
    b.hand('left', F(223.90), p(v['xb'], .115, .06), 9, arc=(0, 0, .07)); b.hand('left', F(223.98), p(v['xb'], .110), 3, 'io'); b.hand('left', F(224.46), p(v['xb'] - .015, -.265, -.004), 11, 'io')
    b.spine.v0.update(yaw=0, lean=0, pitch=5); b.spine.to(F(223.0), dict(lean=v['la'], pitch=v['pa'], yaw=v['ya']), 12).to(F(223.92), dict(lean=v['lb'], pitch=v['pb'], yaw=v['yb']), 14, 'io').to(F(225.1), dict(lean=2, yaw=8, pitch=5), 15)
    b.hips.to(F(223.9), dict(roll=v['rb'], x=-.13 + v['hx']), 14, 'io').to(F(225.0), dict(roll=0, x=-.13), 14); return b
