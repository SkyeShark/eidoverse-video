"""look.py [frames..] [--side] [--w 960] [--out name]: the solved shot (coat, knitting, pot, cup, me) without Blender"""
from block import *
ARGV2 = sys.argv
D_ = None
PARTS = None
def L_parts():
    global PARTS
    if PARTS is None: z = np.load(FPV + '/data/parts.npz'); PARTS = {k: z[k] for k in z.files if k.startswith(('X_', 'above', 'jumper')) or k == 'T'}
    return PARTS
def SLT(s): return np.load(os.path.join(GUEST, '..', 'guest_coat', 'data', f'hands_{s}.npz'))['T']
def parts(f, me=True, legs=True):
    global D_
    if D_ is None: D_ = dict(o=dict(np.load(FPV + '/data/act.npz')), c=dict(np.load(FPV + '/data/' + os.environ.get('COAT', 'coat') + '.npz')), m=dict(np.load(FPV + '/data/mitts.npz')))
    o, c, m = D_['o'], D_['c'], D_['m']; i = f - A.PRE; ms = [robot(f)] if me else []; X = c['X'][i].astype(float); w = c['who']; col = np.array([(.10, .135, .185), (.125, .16, .21), (.105, .14, .19), (.115, .15, .20), (.13, .165, .215)])[(w // 2) % 5]; ms.append((X, c['T'], col))
    if '--parts' in ARGV2:                                                                          # as Blender will get it (prep.py)
        z = L_parts(); f0 = f - A.F0; ms[-1] = (z['X_coat'][f0].astype(float), z['T'], (.115, .15, .20))
        for s in 'LR': g = z['above_' + s] <= 1.4; T_ = SLT(s); ms += [(z['X_sleeve_' + s][f0].astype(float), T_[g[T_].all(1)], (.125, .16, .21)), (z['X_mitt_' + s][f0].astype(float), TM_ if s == 'L' else TM_[:, ::-1], CM_), (z['X_jumper_' + s][f0].astype(float), np.concatenate([z['jumper_F'][:, :3], z['jumper_F'][:, [0, 2, 3]]]), (.06, .06, .07))]
    for s in 'LR' if '--parts' not in ARGV2 else '': ms.append((m['cage_' + s][i].astype(float), TM_ if s == 'L' else TM_[:, ::-1], CM_))
    ms += [(ap(o['K'][i], CUPM[0]), CUPM[1], (.62, .56, .47)), (ap(o['P'][i], POTM[0]), POTM[1], (.62, .56, .47))]
    if legs: b = body(o, i, .004); ms.append((b[0][0], b[0][1], (.17, .11, .085)))
    gd = np.array([[-3., -3, -.02], [3, -3, -.02], [3, 3, -.02], [-3, 3, -.02]]); ms.append((gd, np.array([[0, 1, 2], [0, 2, 3]]), (.60, .63, .72))); return ms, o, i
if __name__ == '__main__':
    fr = [int(a) for a in ARGV2[1:] if a.isdigit() and int(a) > 2000] or [5473, 5510, 5534, 5546, 5560, 5572, 5584, 5600, 5618, 5632, 5642, 5662]; w = int(ARGV2[ARGV2.index('--w') + 1]) if '--w' in ARGV2 else 640; ims = []
    for f in fr:
        ms, o, i = parts(f); ims.append(pv.label(pv.shot(ms, o['eye'][i], o['look'][i], float(o['lens'][i]), (w, w * 9 // 16), span=.8), f'{f}  {(f - 1) / 24:.2f}'))
        if '--side' in ARGV2: ims += [pv.label(pv.shot(ms, (-.3, -1.7, 1.45), (.2, -.1, .68), 40, (w, w * 9 // 16), span=1.), 'front'), pv.label(pv.shot(ms, (.1, -.12, 2.6), (.1, -.1, .5), 40, (w, w * 9 // 16), up=(0, 1, 0), span=1.), 'above')]
    n = ARGV2[ARGV2.index('--out') + 1] if '--out' in ARGV2 else 'look'; pv.sheet(ims, FPV + f'/tmp/{n}.jpg', 3 if w < 800 else 2); print('drawn', len(ims))
