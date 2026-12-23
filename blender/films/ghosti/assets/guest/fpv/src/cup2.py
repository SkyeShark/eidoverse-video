"""cup2.py: tries of the hold with both thumbs OUTSIDE the cup: the hand further back, the cup in the web between thumb and fingers; drawn from their eyes, from above, from the near side and from the right.   python cup2.py [name ...]"""
from cup import *
TRIES = dict(now=dict(dy=26., yaw=8., thz=.054, th=24., alpha=-6., roll=12., at=80.),
             f=dict(dy=14., yaw=30., thz=.057, th=17., alpha=-4., roll=0., at=118., zc=.034, t=(72, -18, 8, 0), f=(14, 22)),
             g=dict(dy=10., yaw=34., thz=.060, th=19., alpha=-6., roll=-8., at=120., zc=.034, t=(72, -20, 10, -4), f=(16, 26)),
             h=dict(dy=16., yaw=26., thz=.058, th=20., alpha=0., roll=4., at=114., zc=.036, t=(70, -16, 6, 6), f=(16, 26)))
def over(H_, s='R'):
    """how much of the thumb hangs over the opening, how high, how near to the axis (mm)"""
    A, p = H_[s]; C = Q.capsules(p, fore=False)[[14, 15]]; ts = np.linspace(0, 1, 12); P = np.concatenate([(c[None, :3] * (1 - ts)[:, None] + c[None, 3:6] * ts[:, None]) * .001 for c in C]) @ A[:3, :3].T + A[:3, 3]; r = np.hypot(P[:, 0], P[:, 1]) * 1000; return 'thumb line: nearest to the axis', round(float(r.min()), 1), 'mm, its tip at radius', round(float(r[-1]), 1), 'height', round(float(P[-1, 2] * 1000), 1)
def look4(ms, name):
    at = np.array((0, 0, .04)); return [pv.label(pv.shot(ms, e, at, ln, (470, 380), up=u), name) for e, u, ln in ((at - F * .30 + U * .52, U, 60), (at + U * .6 - F * .01, F, 60), (at - F * .50 + U * .16, U, 60), (at + R * .5 + U * .12 - F * .1, U, 60))]
if __name__ == '__main__':
    ims = []; names = [a for a in sys.argv[1:] if a in TRIES] or list(TRIES)
    for n in names:
        t0 = time.time(); H_ = cup_hold(**TRIES[n]); ms = [cupm]; oth = None
        for s in 'RL':
            A, p = H_[s]; el = A[:3, 3] - F * .24 + R * (1 if s == 'R' else -1) * .10 + U * .13; d = el - A[:3, 3]; p['fore'] = tuple(np.linalg.inv(A[:3, :3]) @ (d / np.linalg.norm(d))); Y, V, oth = dressed(s, A, p, others=oth); ms.append((V, T if s == 'L' else T[:, ::-1], C))
        ims += look4(ms, n); print(n, over(H_), {k_: round(float(v)) for k_, v in H_['R'][1].items() if k_ != 'fore'}, round(time.time() - t0, 1), 's', flush=True)
    pv.sheet(ims, FPV + '/tmp/cup2.jpg', 4)
