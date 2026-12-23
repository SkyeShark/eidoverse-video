"""wrist.py: the wrists close, as solved: python wrist.py L:5556 R:5624 ... [--npz parts.npz]"""
from look import *
if __name__ == '__main__':
    z = np.load(FPV + '/data/' + (ARGV2[ARGV2.index('--npz') + 1] if '--npz' in ARGV2 else 'parts.npz')); o = np.load(FPV + '/data/act.npz'); ims = []
    for q in [a for a in ARGV2[1:] if a[:2] in ('L:', 'R:')]:
        s, f = q[0], int(q[2:]); f0 = f - A.F0; i = f - A.PRE; g = z['above_' + s] <= 1.4; T_ = SLT(s); ms = [(z['X_sleeve_' + s][f0].astype(float), T_[g[T_].all(1)], (.125, .16, .21)), (z['X_mitt_' + s][f0].astype(float), TM_ if s == 'L' else TM_[:, ::-1], CM_), (ap(o['K'][i], CUPM[0]), CUPM[1], (.62, .56, .47))]; W = o['W_' + s][i]; at = W[:3, 3] + W[:3, 1] * .03; e = o['eye'][i]; m = 1 if s == 'L' else -1
        for eye in (e, at + W[:3, 0] * .4 + W[:3, 2] * .1, at - W[:3, 2] * .4 + W[:3, 0] * .15): d = np.linalg.norm(eye - at); ims.append(pv.label(pv.shot(ms, eye, at, 36 / (.26 / d), (560, 460), span=.3), q))
    n = ARGV2[ARGV2.index('--out') + 1] if '--out' in ARGV2 else 'wrist'; pv.sheet(ims, FPV + f'/tmp/{n}.jpg', 3)
