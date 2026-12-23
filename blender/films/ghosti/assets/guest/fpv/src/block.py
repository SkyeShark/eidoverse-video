"""block.py [frames..]: the shot through their eyes as a sketch: me and the bench from the film's own rehearsal, the guest as a plain body with skinned mittens. --side: also from beside and above"""
from holds import *
import act as A
from cup import T as TM_, C as CM_, X0, W_
Z = None
def robot(f):
    """me, the bench (without the snow plane) from looks/flat/tea_0.npz, the nearest frame it holds"""
    global Z; Z = Z or np.load(os.path.join(GUEST, '..', '..', 'looks', 'flat', 'tea_0.npz')); i = int(np.abs(Z['frames'] - f).argmin()); v, t, c = Z[f'v{i}'], Z[f't{i}'], Z[f'c{i}'].astype(float) / 60; keep = ~((c[:, :3] * 60).round() == (37, 42, 49)).all(1); b_ = v[t].mean(1); keep &= ~(((c[:, :3] * 60).round() == (42, 32, 20)).all(1) & (b_[:, 2] > .50) & (b_[:, 1] < .10));                     # (the old cup is not in the sketch)
    t, c = t[keep], c[keep]; c = c[:, :3].copy(); r = (np.abs(c * 60 - (30, 12, 7)).max(1) < 1.5); c[r] = (.74, .72, .69); r = (np.abs(c * 60 - (37, 14, 8)).max(1) < 1.5); c[r] = (.78, .76, .73); u, inv = np.unique(t, return_inverse=True); return v[u].astype(float), inv.reshape(-1, 3), c
CUPM, POTM = (lambda z: (z['V'].astype(float), z['T'].astype(np.int64)))(np.load(GUEST + '/data/prop_cup.npz')), (lambda z: (z['V'].astype(float), z['T'].astype(np.int64)))(np.load(GUEST + '/data/prop_pot.npz'))
ap = lambda M_, V: V @ M_[:3, :3].T + M_[:3, 3]
def body(o, i, coat=.020):
    """the guest's trunk, legs and arms as smooth lumps"""
    M_ = {k: o['M_' + k][i] for k in ('hips', 'spine', 'chest', 'legs')}; M_['neck'] = M_['chest']; M_['head'] = M_['chest']
    for s in 'LR': M_['arm_' + s] = M_['fore_' + s] = M_['hand_' + s] = np.eye(4)
    CC, wh = A.B.capsules(M_, coat=coat); CC = CC.astype(float); keep = [k for k, w in enumerate(wh) if w in ('hips', 'spine', 'chest', 'legs')]; tr = CC[keep]; ms = []
    from skimage.measure import marching_cubes
    def lump(c, h, k): lo, hi = np.minimum(c[:, :3], c[:, 3:6]).min(0) - .15, np.maximum(c[:, :3], c[:, 3:6]).max(0) + .15; n = np.ceil((hi - lo) / h).astype(int); V, F_, _, _ = marching_cubes(A.B._grid(lo, n, h, c, k), 0.0); return V * h + lo, F_[:, ::-1]
    lg = [k for k, w in enumerate(wh) if w == 'legs']; ms.append((*lump(CC[lg], .012, .02), (.20, .13, .10))); ms.append((*lump(CC[[k for k, w in enumerate(wh) if w in ('hips', 'spine', 'chest')] + [k for k in lg if CC[k, 6] > .09]], .012, .05), (.17, .23, .33)))
    for s in 'LR': S, E, W = o['S_' + s][i], o['E_' + s][i], o['W_' + s][i][:3, 3]; ms.append((*lump(np.array([np.concatenate([S, E, [.070, .062]]), np.concatenate([E, E + (W - E) * .92, [.062, .050]])]), .008, .02), (.17, .23, .33)))
    return ms
def mitts(o, i):
    out = []
    for s in 'LR': p = dict(zip(A.JN, o['J_' + s][i])); p['fore'] = tuple(o['fore_' + s][i]); X = PS.apply(PS.skin(X0, W_, p), X0); out.append((ap(o['W_' + s][i], X * .001), TM_ if s == 'L' else TM_[:, ::-1], CM_))
    return out
def scene(o, f, me=True): i = f - A.PRE; ms = [robot(f)] if me else []; ms += body(o, i) + mitts(o, i) + [(ap(o['K'][i], CUPM[0]), CUPM[1], (.62, .56, .47)), (ap(o['P'][i], POTM[0]), POTM[1], (.62, .56, .47))]; gd = np.array([[-3., -3, -.02], [3, -3, -.02], [3, 3, -.02], [-3, 3, -.02]]); ms.append((gd, np.array([[0, 1, 2], [0, 2, 3]]), (.60, .63, .72))); return ms
if __name__ == '__main__':
    o = dict(np.load(FPV + '/data/act.npz')); fr = [int(a) for a in sys.argv[1:] if a.isdigit()] or [5473, 5510, 5528, 5546, 5556, 5566, 5580, 5596, 5614, 5626, 5640, 5662]; ims = []
    for f in fr:
        i = f - A.PRE; ms = scene(o, f); ims.append(pv.label(pv.shot(ms, o['eye'][i], o['look'][i], float(o['lens'][i]), (640, 360), shadow=True, span=.8), f'{f}  {(f - 1) / 24:.2f}'))
        if '--side' in sys.argv: ims += [pv.label(pv.shot(ms, (-.1, -1.9, 1.5), (.1, -.1, .7), 38, (640, 360), span=1.), 'front'), pv.label(pv.shot(ms, (.1, -.12, 2.6), (.1, -.1, .5), 38, (640, 360), up=(0, 1, 0), span=1.), 'above')]
    pv.sheet(ims, FPV + '/tmp/block.jpg', 3); print('drawn', len(ims))
