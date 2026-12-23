"""track.py: where the guest's hands and the cup are in THEIR picture (pixels of 1920 x 1080, and metres from the lens), frame by frame: python track.py from to step [act.npz]"""
import sys, numpy as np, os
H = os.path.dirname(os.path.abspath(__file__)); a = [x for x in sys.argv[1:] if x.isdigit()]; f0, f1, st = (int(x) for x in a[:3]); fn = next((x for x in sys.argv[1:] if x.endswith('.npz')), 'act.npz'); o = np.load(H + '/../data/' + fn); i0 = int(o['frames'][0]); u = lambda v: v / np.linalg.norm(v)
def px(i, P):
    e, l = o['eye'][i], o['look'][i]; z = u(e - l); x = u(np.cross([0, 0, 1.], z)); y = np.cross(z, x); q = np.asarray(P) - e; d = -(q @ z); fx = float(o['lens'][i]) / 36 * 1920; return (960 + fx * (q @ x) / max(d, 1e-3), 540 - fx * (q @ y) / max(d, 1e-3), d)
s = lambda t: '%5.0f %5.0f %4.2f' % t if t[2] > .02 else '   behind       '
print('frame   cup rim           | R wrist           R palm            R tips            R elbow          | L wrist           L palm            L tips')
for f in range(f0, f1 + 1, st):
    i = f - i0; K = o['K'][i]; r = [s(px(i, K[:3, 3] + (0, 0, .06)))]
    for h in 'RL': W = o['W_' + h][i]; r.append('  '.join([s(px(i, W[:3, 3])), s(px(i, W[:3, 3] + W[:3, 1] * .08)), s(px(i, W[:3, 3] + W[:3, 1] * .17))] + ([s(px(i, o['E_R'][i]))] if h == 'R' else [])))
    print(f, ' | '.join(r))
