"""cup.py: tries of the two-handed hold on the cup, drawn from the guest's own eyes and from three other sides"""
from holds import *
k = kgraph.mitten(); T, I = tri(k.F); C = M.colours(k, I); z = np.load(GUEST + '/data/mitten_rest.npz'); X0 = z['X']; W_ = PS.weights(k, X0); G_ = np.load(GUEST + '/data/prop_cup.npz'); g = grid('cup'); cupm = (G_['V'][:], G_['T'][::1], (.62, .56, .47))
def dressed(side, A, p, prop='cup', its=500, others=None, X=None):
    kw = {}
    if prop: gg = np.load(f'{GUEST}/data/prop_{prop}.npz'); B = A.copy(); B[:3, 3] *= 1000; kw['grid'] = ((gg['D'] * 1000).astype(np.float32), B[:3], gg['lo'].astype(float) * 1000, float(gg['h']) * 1000)
    S = PS.skin(X0, W_, p); X = PS.apply(S, X0) if X is None else X; props = pk = None
    if others is not None: Wi = np.linalg.inv(A); at_ = lambda q: (Wi @ np.append(q, 1))[:3] * 1000; props = [np.concatenate([at_(c[:3]), at_(c[3:6]), c[6:] + 2.6]) for c in others]; pk = [0] * len(props)
    Y = M.dress(k, p, X, its=its, grow=1, s0=1.0, damp=.86, fr=.45, props=props, pk=pk, **kw); return Y, (Y * .001) @ A[:3, :3].T + A[:3, 3], [np.concatenate([(A @ np.append(c[:3] * .001, 1))[:3], (A @ np.append(c[3:6] * .001, 1))[:3], c[6:]]) for c in Q.capsules(p)]
def look(ms, at=(0, 0, .04), path=None, name=''):
    at = np.array(at); out = []
    for eye, up, ln in ((at - F * .30 + U * .52, U, 60), (at - F * .50 + U * .16, U, 60), (at + F * .45 + U * .20, U, 60), (at + R * .5 + U * .12 - F * .1, U, 60)): out.append(pv.label(pv.shot(ms, eye, at, ln, (620, 480), up=up), name))
    return out
def cup_hold(dy=20., yaw=14., alpha=-14., zc=.040, th=26., thz=.057, tp=None, move=(4., 6.), roll=0., f=(40, 46), t=(58, -20, -4, 22), at=88.):
    """solved for the right hand; the left is its mirror image. dy: how far the fingers point down; yaw: inward; roll: the back of the hand turned up; alpha: where round the cup the palm lies (0 = its side, minus = nearer to them); th, thz: where the thumb's pad lies on the near side; at: which part of the palm touches (mm from the wrist)"""
    a, y_, d_, r_ = np.radians(alpha), np.radians(yaw), np.radians(dy), np.radians(roll); con = R * np.cos(a) * .0375 + F * np.sin(a) * .0375 + U * zc; fing = (F * np.cos(y_) - R * np.sin(y_)) * np.cos(d_) - U * np.sin(d_); dors = (R * np.cos(y_) + F * np.sin(y_)) * np.cos(r_) + U * np.sin(r_); W0 = frame('R', fing, dors, con, (0, at, -16.8)); t_ = np.radians(th); thumb = (-F * np.cos(t_) + R * np.sin(t_)) * (.0375 + .0135) + U * thz
    p = dict(f1=f[0], f2=f[1], t_in=t[0], t_out=t[1], t2=t[2], t2_in=t[3]); A, p = fit('R', W0, p, g, ('f1', 'f2', 't_in', 't_out', 't2', 't2_in'), thumb=thumb, touch=(1, 2, 4, 5, 7, 8), floor=.0, plane=(R, .0), move=move, tdir=tp and np.array(tp) / np.linalg.norm(tp)); return dict(R=(A, p), L=(np.diag([-1., 1, 1, 1]) @ A, dict(p)))
if __name__ == '__main__':
    ims = []; tries = dict(a=dict(alpha=0., at=84.), b=dict(dy=26., yaw=8., thz=.054, th=24., alpha=-6., roll=12., at=80.), c=dict(dy=12., thz=.062, th=24., alpha=-4., roll=20., at=82., tp=(-.75, .1, .2)))
    for n, kw in tries.items():
        t0 = time.time(); H_ = cup_hold(**kw); ms = [cupm]; oth = None
        for s in 'RL':
            A, p = H_[s]; el = A[:3, 3] - F * .24 + R * (1 if s == 'R' else -1) * .10 + U * .13; d = el - A[:3, 3]; p['fore'] = tuple(np.linalg.inv(A[:3, :3]) @ (d / np.linalg.norm(d))); Y, V, oth = dressed(s, A, p, others=oth); ms.append((V, T if s == 'L' else T[:, ::-1], C)); [ms.append((capsule_mesh(np.concatenate([c[:6], c[6:] * .001]))[0], capsule_mesh(np.concatenate([c[:6], c[6:] * .001]))[1], (.12, .17, .26))) for c in oth[-4:]]
        ims += look(ms, name=n); print(n, round(time.time() - t0, 1), 's', flush=True)
    pv.sheet(ims, FPV + '/tmp/cup.jpg', 4)
