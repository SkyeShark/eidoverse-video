"""mitts.py: the knitting of both mittens on every frame of act.npz: it is carried by the hand, then settles on the hand inside and against what it holds, starting from the frame before. -> data/mitts.npz (cage_L, cage_R: frames, points, 3; world)
    python mitts.py [--its 50]"""
from holds import *
import act as A, time
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
k = kgraph.mitten(); T, I = tri(k.F); X0 = np.load(GUEST + '/data/mitten_rest.npz')['X']; W_ = PS.weights(k, X0); AR = k.arrays()
def gridof(name, Mh, Mp): g = np.load(f'{GUEST}/data/prop_{name}.npz'); B = np.linalg.inv(Mp) @ Mh; B = B.copy(); B[:3, 3] *= 1000; return ((g['D'] * 1000).astype(np.float32), B[:3], g['lo'].astype(float) * 1000, float(g['h']) * 1000)
def run(o, s, its=60, other=None):
    # each frame starts from the last one, but old creases fade (.84): what the hand no longer bends lies smooth again
    out, cor, prev = [], None, None; t_sw = A.T['pot_free'] + .45; caps = []
    for i in range(A.N):
        t = A.TT[i]; p = dict(zip(A.JN, o['J_' + s][i])); p['fore'] = tuple(o['fore_' + s][i]); W = o['W_' + s][i]; S = PS.skin(X0, W_, p); X = PS.apply(S, X0 + (cor * .84 if cor is not None else 0)); pot = s == 'L' and t < t_sw; kw = dict(grid=gridof('pot' if pot else 'cup', W, o['P'][i] if pot else o['K'][i])); props = pk = None
        if other is not None and t > t_sw - .1:
            Wi = np.linalg.inv(W); at_ = lambda q: (Wi @ np.append(q, 1))[:3] * 1000; near = [c for c in other[i][:-4] if np.linalg.norm((c[:3] + c[3:6]) / 2 - W[:3, 3]) < .22]
            if near: props = [np.concatenate([at_(c[:3]), at_(c[3:6]), c[6:] + 2.6]) for c in near]; pk = [0] * len(props)
        Y = M.dress(AR, p, X, its=its if i else 700, grow=1, s0=1.0, damp=.86, fr=.45, props=props, pk=pk, **kw); cor = PS.unskin(S, Y) - X0; out.append(cor); caps.append([np.concatenate([(W @ np.append(c[:3] * .001, 1))[:3], (W @ np.append(c[3:6] * .001, 1))[:3], c[6:]]) for c in Q.capsules(p)])
    return np.array(out), caps
def world(o, s, cor):
    V = np.empty((A.N, len(X0), 3), np.float32)
    for i in range(A.N): p = dict(zip(A.JN, o['J_' + s][i])); p['fore'] = tuple(o['fore_' + s][i]); W = o['W_' + s][i]; V[i] = (PS.apply(PS.skin(X0, W_, p), X0 + cor[i]) * .001) @ W[:3, :3].T + W[:3, 3]
    return V
if __name__ == '__main__':
    from scipy.ndimage import gaussian_filter1d
    o = dict(np.load(FPV + '/data/act.npz')); its = arg('--its', 60); t0 = time.time(); cR, capR = run(o, 'R', its); print('right', round(time.time() - t0), 's', flush=True); cL, capL = run(o, 'L', its, capR); print('left', round(time.time() - t0), 's', flush=True); r = {}
    for s, c in (('L', cL), ('R', cR)):
        c2 = gaussian_filter1d(c, 1.3, axis=0, mode='nearest'); V = world(o, s, c2); r['cage_' + s] = V; q = V[A.F0 - A.PRE:]; j = np.linalg.norm(np.diff(q, 3, axis=0), axis=2) * 1000; w = o['W_' + s][A.F0 - A.PRE:, :3, 3]; jw = np.linalg.norm(np.diff(w, 3, axis=0), axis=1) * 1000; print(s, 'knitting: how its motion changes, mm per frame^3: 99.9 % of points under', np.percentile(j, 99.9).round(1), 'worst', j.max().round(1), 'at frame', A.F0 + int(j.max(1).argmax()), '| the wrist itself', jw.max().round(1), '| smoothing moved it by at most', np.abs(c2 - c).max().round(1), 'mm')
    np.savez(FPV + '/data/mitts.npz', **r); print('saved', {k_: v.shape for k_, v in r.items()})
