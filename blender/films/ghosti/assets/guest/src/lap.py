"""lap.py: the skirt of the coat over the guest's knees, as they see it looking down: two fronts, the left over the right, three horn buttons. -> data/lap.npz (world space = the bench's)"""
import os, sys, time, numpy as np
os.environ.setdefault('NUMBA_NUM_THREADS', '2'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import body as B, cloth as K
from scipy import ndimage as nd
from view import view, sheet
s = .0105; U, Vv = 1.10, .92; nu, nv = int(U / s) + 1, int(Vv / s) + 1; X0 = B.X0; rng = np.random.default_rng(5); bench = np.load(G + '/data/grid_bench.npz'); u = (np.arange(nu) - (nu - 1) / 2) * s; v = np.arange(nv) * s; UU, VV = np.meshgrid(u, v)
C, who = B.capsules(coat=.006); C = C[[i for i, b in enumerate(who) if b in ('legs', 'hips', 'spine')]]
X = np.stack([X0 + UU * .93, -.035 - VV * .97 + .10 * (UU / .5) ** 2, .705 + .012 * np.sin(UU * 24 + 1) * np.clip(VV * 5, 0, 1) + rng.normal(0, .0015, UU.shape) + .02 * np.clip(VV * 3, 0, 1)], -1).reshape(-1, 3); cl = K.Cloth(X, nu, nv, s, bench, thick=.006, sub=20, mu=.55, span=.040, mr=.88)
# the waist: gathered round the belly
w = np.arange(nu); a = u / .60 * np.pi * .62; W0 = np.stack([X0 + .172 * np.sin(a), .045 - .172 * np.cos(a) * .92, np.full(nu, .665) + .004 * np.sin(u * 60)], 1); st = X[:nu].copy(); cl.w[w] = 0; t = time.time(); n = 30
for f in range(n): e0, e1 = B.ease(f / n), B.ease((f + 1) / n); cl.frame(C, C, w, st * (1 - e0) + W0 * e0, st * (1 - e1) + W0 * e1, damp=.985)
for f in range(56): cl.frame(C, C, w, W0, W0, damp=.985 if f < 26 else (.95 if f < 44 else .85))
print(nu, 'x', nv, round(time.time() - t, 1), 's, moving mm/s', round(float(np.percentile(np.linalg.norm(cl.V, axis=1), 95)) * 1000, 1))
up = 3; Q = cl.X.reshape(nv, nu, 3); mu, mv = (nu - 1) * up + 1, (nv - 1) * up + 1; a, b = np.meshgrid(np.arange(mv) / up, np.arange(mu) / up, indexing='ij'); P = np.stack([nd.map_coordinates(nd.gaussian_filter(Q[..., c], .7, mode='nearest'), [a, b], order=3, mode='nearest') for c in range(3)], -1); uu, vv = (b - (nu - 1) / 2) * s, a * s
n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)); n /= np.linalg.norm(n, axis=-1, keepdims=True); n *= np.sign(n[mv // 4, mu // 2, 2])
# the overlap: the left front lies over the right, its edge a little wavy, a turned hem as thick as the cloth
el = .038 + .004 * np.sin(vv * 9) + .0025 * np.sin(vv * 23 + 1); d = uu + el; ss = lambda q: (lambda t: t * t * (3 - 2 * t))(np.clip(q, 0, 1)); step = ss((d + .0016) / .0032) * .0052 + .0016 * np.exp(-((d - .004) / .003) ** 2) * (d > 0); seam = np.exp(-((d - .0085) / .0009) ** 2) + np.exp(-((vv - (Vv - .030)) / .0010) ** 2); hem = np.exp(-(np.minimum(np.minimum(vv, 9), Vv - vv) / .004) ** 2) * (vv > .2); P = P + n * step[..., None]
curv = nd.gaussian_filter(nd.gaussian_laplace(P[..., 2], 5), 2); curv = np.clip(curv / (np.abs(curv).std() * 3), -1, 1); m = mu * mv; g = np.arange(m).reshape(mv, mu); F0 = np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 4); O, I = (P + n * .0018).reshape(-1, 3), (P - n * .0020).reshape(-1, 3); rim = np.concatenate([g[0, :], g[1:, -1], g[-1, -2::-1], g[-2:0:-1, 0]]); r2 = np.roll(rim, -1); F = np.concatenate([F0, F0[:, ::-1] + m, np.stack([rim, r2, r2 + m, rim + m], 1)]); two = lambda q: np.concatenate([q.reshape(-1), q.reshape(-1)])
# is the seen face outward?
f0 = F0[len(F0) // 3]; fn = np.cross(O[f0[1]] - O[f0[0]], O[f0[3]] - O[f0[0]]); F = F if fn[2] > 0 else F[:, ::-1]
bt = []
for vb in (.115, .285, .455): j, i = int(vb / s * up), int(((nu - 1) / 2 * s - .012) / s * up); c = P[j, i] + n[j, i] * .0045; bt.append(np.concatenate([c, n[j, i], (P[j, i + 3] - P[j, i - 3]) / np.linalg.norm(P[j, i + 3] - P[j, i - 3])]))
np.savez(G + f'/data/lap{B.TAG}.npz', V=np.concatenate([O, I]).astype(np.float32), F=F, uvm=np.stack([two(uu * 1000 + 600), two(vv * 1000)], -1).astype(np.float32), edge=two(np.clip(np.exp(-(d / .003) ** 2) * 1. + hem, 0, 1)), seam=two(np.clip(seam, 0, 1)), fold=two(np.clip(curv, 0, 1)), inside=np.concatenate([np.zeros(m), np.full(m, .5)]), buttons=np.array(bt)); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); V = np.concatenate([O, I]); bn = np.load(G + '/data/prop_bench.npz'); BV, BF = B.body_mesh(); ms = [(bn['V'], bn['T'], (.36, .25, .15)), (BV, BF, (.3, .2, .2)), (V, T, (.12, .16, .20))]
sheet([view(ms[2:], (X0, -.05, 1.175), (X0, -.36, .60), 28, (900, 600)), view(ms, (X0 - 1.0, -1.5, 1.3), (X0, -.2, .5), 45, (900, 600)), view(ms, (X0 + 1.2, -.9, .9), (X0, -.25, .5), 45, (900, 600))], G + '/tmp/lap.jpg', 3)
