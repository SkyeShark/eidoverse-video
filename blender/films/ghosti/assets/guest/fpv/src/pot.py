"""pot.py: the left mitten on the teapot's handle, in the pot's own frame (X toward the spout, Z up); the handle's opening is 40 mm wide: no mitten goes through it, the hand clamps it, thumb over the top"""
from holds import *
from cup import T, I, C, X0, W_, k, dressed
G_ = np.load(GUEST + '/data/prop_pot.npz'); g = grid('pot'); potm = (G_['V'], G_['T'], (.62, .56, .47)); X_, Y_ = np.array([1., 0, 0]), np.array([0, 1., 0])
def pot_hold(f=(.80, .60, -.02), d=(-.60, .80, .16), at=(-.092, .0085, .058), touch=(6, 62, -17), j=(16, 30, 40, -22, -6, 6), th=None, move=(8., 10.), tdir=None, use=(2, 5, 8)):
    """left hand: fingers along f, the back toward d, the palm's point `touch` at `at`; th: where the thumb's pad goes"""
    v = lambda q: X_ * q[0] + Y_ * q[1] + U * q[2]; W0 = frame('L', v(f), v(d), np.array(at), touch); p = dict(zip(('f1', 'f2', 't_in', 't_out', 't2', 't2_in'), j)); return fit('L', W0, p, g, ('f1', 'f2', 't_in', 't_out', 't2', 't2_in'), thumb=None if th is None else np.array(th), touch=use, move=move, floor=.012, tdir=None if tdir is None else np.array(tdir) / np.linalg.norm(tdir))
def looks(ms, name, at=(-.03, .0, .06)):
    at = np.array(at); return [pv.label(pv.shot(ms, at + e, at, 55, (620, 480)), name) for e in (np.array([-.30, .25, .42]), np.array([-.50, -.10, .14]), np.array([.05, .52, .22]), np.array([-.1, -.45, .30]))]
if __name__ == '__main__':
    V = G_['V']; h = V[V[:, 0] < -.066]; print('handle', h.min(0).round(3), h.max(0).round(3)); ims = []
    tries = dict(up25=dict(f=(.80, .40, .42), d=(-.43, .90, -.04), at=(-.094, .0075, .046), touch=(0, 58, -17), j=(14, 28, 60, -26, -6, 22), th=(-.074, -.014, .094), use=(0, 3, 5, 8), move=(6., 8.)), up40=dict(f=(.70, .34, .62), d=(-.44, .90, .0), at=(-.096, .0075, .044), touch=(-2, 58, -17), j=(14, 28, 56, -20, -6, 22), th=(-.070, -.014, .096), use=(0, 3, 5, 8), move=(6., 8.)))
    for n, kw in tries.items():
        A, p = pot_hold(**kw); el = A[:3, 3] + np.array([-.22, .10, -.10]); q = el - A[:3, 3]; p['fore'] = tuple(np.linalg.inv(A[:3, :3]) @ (q / np.linalg.norm(q))); Y, Vv, oth = dressed('L', A, p, 'pot'); ms = [potm, (Vv, T, C)] + [(*capsule_mesh(np.concatenate([c[:6], c[6:] * .001])), (.12, .17, .26)) for c in oth[-4:]]; ims += looks(ms, n); print(n, flush=True)
    pv.sheet(ims, FPV + '/tmp/pot.jpg', 4)
