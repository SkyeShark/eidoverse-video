"""strain.py <name> <clip> <side> f0 f1 step: where the cloth is worst, frame by frame; how deep it lies in the mitten"""
import numpy as np, sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hands as H, pv, wool as WL
from scipy.spatial import cKDTree
nm, clip, s = sys.argv[1:4]; f0, f1, st = [int(q) for q in sys.argv[4:7]]; G = H.G; z = np.load(G + '/data/poses.npz'); d = np.load(f'{G}/data/sim_{nm}_{s}.npz'); X = d['X'].astype(float); T = d['T']; sl = H.sleeve(); L = np.linalg.norm(sl['uv'] - np.roll(sl['uv'], -1, 1), axis=2); T0 = sl['T']; np.set_printoptions(precision=0, suppress=True); CT, _ = pv.fan(z['cage_F']); CT = CT if s == 'L' else CT[:, ::-1]
for f in range(f0, min(f1, len(X)), st):
    e = np.linalg.norm(X[f][T0] - np.roll(X[f][T0], -1, 1), axis=2) / L - 1; q = np.unravel_index(np.argmax(e), e.shape); q2 = np.unravel_index(np.argmin(e), e.shape); h = z[f'{clip}|hand_{s}'][f]; c = z[f'{clip}|cage_{s}'][f].astype(float); N = WL.normals(c, CT); dd, j = cKDTree(c).query(X[f]); sg = ((X[f] - c[j]) * N[j]).sum(1); deep = np.where((dd < .012) & (sg < 0))[0]; loc = lambda v: (X[f][v] - h[:3, 3]) @ h[:3, :3] * 1000; v = T0[q[0], q[1]]; v2 = T0[q2[0], q2[1]]
    print(f, 'longest', round(e.max() * 100), 'flat', (sl['flat'][v] * 10), 'hand', loc(v), '| shortest', round(e.min() * 100), 'flat', sl['flat'][v2] * 10, 'hand', loc(v2), '| over 30 %:', int((e.max(1) > .3).sum()), '| in mitten', len(deep), round(sg[deep].min() * 1000, 1) if len(deep) else 0)
