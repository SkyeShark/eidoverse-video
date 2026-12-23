"""drape.py: puts the blanket on them. python drape.py [--s 0.012] -> data/drape_<mm>.npz and a contact sheet"""
import os, sys, time, numpy as np
os.environ.setdefault('NUMBA_NUM_THREADS', '2'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import body as B, cloth as K
from view import view, sheet
a = sys.argv; s = float(a[a.index('--s') + 1]) if '--s' in a else .012; tag = a[a.index('--tag') + 1] if '--tag' in a else f'{int(s * 1000)}'
U, Vv = 1.86, 1.27; nu, nv = int(U / s) + 1, int(Vv / s) + 1; bench = np.load(G + '/data/grid_bench.npz'); X0 = B.X0
u = (np.arange(nu) - (nu - 1) / 2) * s; v = np.arange(nv) * s; UU, VV = np.meshgrid(u, v); rng = np.random.default_rng(2); X = np.zeros((nv, nu, 3)); zt = 1.13; yb = .345
X[..., 0] = X0 + UU; X[..., 1] = yb + np.maximum(0, VV - (zt - .02)) + .010 * np.sin(UU * 21 + 1) * np.clip(VV * 4, 0, 1) + rng.normal(0, .0006, UU.shape); X[..., 2] = np.maximum(zt - VV, .012)
C, who = B.capsules()
# the top edge: where each part of it goes. arc length from the nape (m) -> place; three stations in time
def edge(q, st):
    t = abs(q); sg = np.sign(q); I = lambda xs, ys: np.interp(t, xs, ys); ks = [0, .15, .31, .47, .63, .77, .93]
    if st == 0: return np.array([X0 + q, yb, zt])
    if st == 1: p = (I(ks, [0, .09, .19, .32, .47, .60, .85]), I(ks, [.20, .17, .11, .02, -.10, -.20, -.25]), I(ks, [1.17, 1.18, 1.20, 1.21, 1.19, 1.14, .95]))
    if st == 2: p = (I(ks, [0, .090, .140, .165, .20, .20, .26]), I(ks, [.165, .115, .020, -.09, -.22, -.33, -.40]), I(ks, [1.135, 1.135, 1.12, 1.06, .97, .86, .66]))
    if st == 3: p = (I(ks, [0, .076, .094, .064, .045, .055, .16]), I(ks, [.140, .098, .005, -.110, -.200, -.300, -.40]), I(ks, [1.115, 1.105, 1.070, .960, .815, .725, .64]))
    return np.array([X0 + sg * p[0], p[1], p[2]])
hold = np.where(np.abs(u) <= .82)[0]; st = [np.array([edge(u[i], k) for i in hold]) for k in range(4)]
cl = K.Cloth(X.reshape(-1, 3), nu, nv, s, bench, thick=.007, ground=.0); cl.w[hold] = 0; t0 = time.time(); shots = []
def path(t):                                                                                                     # seconds
    ks = [0., .9, 1.7, 2.5]; k = min(int(np.searchsorted(ks, t, 'right')) - 1, 2) if t < ks[-1] else 2; f = B.ease((t - ks[k]) / (ks[k + 1] - ks[k])); return st[k] * (1 - f) + st[k + 1] * f
F = K.quads(nu, nv); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); BV, BF = B.body_mesh(); b = np.load(G + '/data/prop_bench.npz')
def shot():
    m = [(b['V'], b['T'], (.45, .33, .22)), (BV, BF, (.3, .32, .36)), (cl.X.copy(), T, (.55, .50, .44))]; shots.extend([view(m, (0, 3.4, 1.35), (0, 0, .75), 35, (720, 405)), view(m, (2.2, -1.5, 1.3), (.35, 0, .65), 40, (720, 405))])
n = int(2.5 * 24); wall = lambda f: -.62 + (.62 - .115) * B.ease(f / (n * .95))
for f in range(n):
    cl.frame(C, C, hold, path(f / 24), path((f + 1) / 24), (wall(f), wall(f + 1)), damp=.990)
    if f in (20, 40, n - 1): shot()
# let go: only the nape and the two hands in the lap keep hold
keep = np.array([i for i in hold if abs(abs(u[i]) - .74) < .045 or abs(u[i]) < .30]); cl.w[hold] = 1; cl.w[keep] = 0; P = st[3][np.searchsorted(hold, keep)]
for f in range(int(2.6 * 24)): cl.frame(C, C, keep, P, P, (wall(n), wall(n)), damp=.985 if f < 40 else .97)
shot(); e = np.linalg.norm(np.diff(cl.X.reshape(nv, nu, 3), axis=1), axis=-1) / s
print(nu, 'x', nv, 'points', round(time.time() - t0, 1), 's; stretch', np.percentile(e, [1, 50, 99]).round(3), 'still moving mm/s', round(float(np.percentile(np.linalg.norm(cl.V, axis=1), 95)) * 1000, 1)); np.savez(G + f'/data/drape_{tag}.npz', X=cl.X, V=cl.V, nu=nu, nv=nv, s=s, keep=keep, P=P, wall=wall(n)); sheet(shots, G + f'/tmp/drape_{tag}.jpg', 2)
