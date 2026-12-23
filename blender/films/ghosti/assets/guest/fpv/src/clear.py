"""clear.py: the flesh of both hands (and 3 mm of wool) against the cup, its opening counted as solid, frame by frame: how deep, which part.   python clear.py from to [step]"""
from holds import *
import act as A
G_ = np.load(GUEST + '/data/prop_cup.npz'); Vc = G_['V']; r_ = np.hypot(Vc[:, 0], Vc[:, 1]); Zc = np.linspace(0, Vc[:, 2].max(), 26); Rc = np.array([r_[np.abs(Vc[:, 2] - z) < .003].max() for z in Zc]); TOP = Zc[-1]; ts = np.linspace(0, 1, 13); NAME = ['palm1', 'ind1', 'ind2', 'palm2', 'mid1', 'mid2', 'palm3', 'ring1', 'ring2', 'palm4', 'lit1', 'lit2', 'ball', 'thumb1', 'thumb2', 'thumb3', 'heel']
def solid(P): r = np.hypot(P[..., 0], P[..., 1]); z = P[..., 2]; R_ = np.where(z > TOP, Rc[-1] - .002, np.interp(z, Zc, Rc)); up = z - TOP; d = r - R_; d = np.where((up > 0) & (d < 0), np.maximum(d, -9.), d); return np.where(z < 0, np.hypot(np.maximum(r - Rc[0], 0), z), d) * 1000
def room(o, s, i, wool=3.0):
    p = dict(zip(A.JN, o['J_' + s][i])); C = Q.capsules(p, fore=False); P = C[:, None, :3] * (1 - ts)[None, :, None] + C[:, None, 3:6] * ts[None, :, None]; r = C[:, None, 6] * (1 - ts) + C[:, None, 7] * ts; W = np.linalg.inv(o['K'][i]) @ o['W_' + s][i]; w = (P * .001) @ W[:3, :3].T + W[:3, 3]; d = solid(w) - r - wool; m = d.min(1); k = int(m.argmin()); return float(m[k]), NAME[k] if k < len(NAME) else k, float(m[12:16].min())
if __name__ == '__main__':
    o = dict(np.load(FPV + '/data/act.npz')); a = [int(x) for x in sys.argv[1:]]; st = a[2] if len(a) > 2 else 1
    for s in 'RL': print(s, ' '.join(f'{f}:{v[0]:.0f}{v[1]}' for f in range(a[0], a[1] + 1, st) for v in [room(o, s, f - A.PRE)] if v[0] < 1.0) or 'clear')
