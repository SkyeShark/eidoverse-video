"""blanket.py: the blanket for the film. A fine drape with its fringe, then the same cloth as the body breathes, leans and lifts a cup.
python blanket.py [--s .0095] -> data/blanket.npz: base (grid + fringe points) and one settled shape per motion"""
import os, sys, time, numpy as np
os.environ.setdefault('NUMBA_NUM_THREADS', '2'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
if '--x' in sys.argv: os.environ['GUEST_X'] = sys.argv[sys.argv.index('--x') + 1]
import body as B, cloth as K
from view import view, sheet
a = sys.argv; arg = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
s = arg('--s', .0095); out = arg('--out', 'blanket'); U, Vv = 1.84, arg('--fall', 1.10); nu, nv = int(U / s) + 1, int(Vv / s) + 1; bench = np.load(G + '/data/grid_bench.npz'); X0 = B.X0; rng = np.random.default_rng(2); sub = arg('--sub', 28)
u = (np.arange(nu) - (nu - 1) / 2) * s; v = np.arange(nv) * s; UU, VV = np.meshgrid(u, v); X = np.zeros((nv, nu, 3)); zt, yb = 1.13, .345
X[..., 0] = X0 + UU; X[..., 1] = yb + np.maximum(0, VV - (zt - .02)) + .012 * np.sin(UU * 21 + 1) * np.clip(VV * 4, 0, 1) + .006 * np.sin(UU * 47 + 2) + rng.normal(0, .0006, UU.shape); X[..., 2] = np.maximum(zt - VV, .012); X = X.reshape(-1, 3)
# the fringe: twisted tassels tied into the lower edge
NT, NP, SL = int(U / .0125), 6, .0115; root = np.clip(np.round((np.arange(NT) + .5) * .0125 / s).astype(int), 0, nu - 1) + (nv - 1) * nu; ex, EL, EK, Fp = [], [], [], []; n0 = len(X)
for t in range(NT):
    p = root[t]; L = SL * rng.uniform(.85, 1.15)
    for j in range(NP):
        n = n0 + t * NP + j; Fp.append(X[root[t]] + (rng.normal(0, .0008), L * (j + 1), .001 * rng.random())); ex.append((p, n)); EL.append(L); EK.append((.95, .7))
        if j >= 1: ex.append((n0 + t * NP + j - 2 if j >= 2 else root[t], n)); EL.append(L * 2 * .93); EK.append((0., .35))
        p = n
X = np.concatenate([X, np.array(Fp)]); extra = (np.array(ex, np.int64), np.array(EL), np.array(EK))
def edge(q, st):
    t = abs(q); sg = np.sign(q); I = lambda xs, ys: np.interp(t, xs, ys); ks = [0, .15, .31, .47, .63, .77, .93]
    if st == 0: return np.array([X0 + q, yb, zt])
    if st == 1: p = (I(ks, [0, .09, .19, .32, .47, .60, .85]), I(ks, [.20, .17, .11, .02, -.10, -.20, -.25]), I(ks, [1.17, 1.18, 1.20, 1.21, 1.19, 1.14, .95]))
    if st == 2: p = (I(ks, [0, .090, .140, .165, .20, .20, .26]), I(ks, [.165, .115, .020, -.09, -.22, -.33, -.40]), I(ks, [1.135, 1.135, 1.12, 1.06, .97, .86, .66]))
    if st == 3: p = (I(ks, [0, .076, .094, .064, .045, .055, .16]), I(ks, [.140, .098, .005, -.110, -.200, -.300, -.40]), I(ks, [1.115, 1.105, 1.070, .960, .815, .725, .64]))
    return np.array([X0 + sg * p[0], p[1], p[2]])
C, who = B.capsules(); hold = np.where(np.abs(u) <= .82)[0]; st = [np.array([edge(u[i], k) for i in hold]) for k in range(4)]
# the gathers at the neck: the held line itself ripples, in and out, no two alike
from scipy.ndimage import gaussian_filter1d as g1
uh = u[hold]; g = lambda n, sc: np.interp(np.arange(len(uh)) * s, np.arange(n) * sc, rng.normal(size=n)); per = .098 * np.exp(.28 * g(40, .11)); pha = np.cumsum(2 * np.pi * s / per); amp = np.clip(1.25 - np.abs(uh) / .40, 0, 1) * (1 + .45 * g(40, .09)).clip(.35, 1.7); rip = g1(np.sin(pha) * amp, .012 / s)
dirs = []
for q in range(4): d = st[q] - np.array([X0, .045, 0]); d[:, 2] = 0; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; d = d if q else np.tile([0, 1., 0], (len(uh), 1)); dirs.append(d); st[q] = st[q] + (d * (rip * .0125)[:, None] + np.array([0, 0, 1.]) * (g1(g(60, .05), .02 / s) * .0035)[:, None] if q > 1 else 0)
# the top edge is folded over, outward, like a collar: jf rows of cloth above the held line turn down over it
jf = int(round(.036 / s)); ROWS = np.arange(jf + 2); up_ = np.array([0, 0, 1.])
def rows_at(L, d, th):
    r = []
    for j in ROWS: a = (jf - j) * s; r.append(L + (a * (d * np.sin(th) + up_ * np.cos(th)) + d * .003 * np.sin(th) if a >= 0 else a * up_))
    return np.concatenate(r)
idh = np.concatenate([hold + j * nu for j in ROWS])
cl = K.Cloth(X, nu, nv, s, bench, thick=.0065, extra=extra, sub=sub); cl.w[idh] = 0; t0 = time.time(); shots = []
def path(t): ks = [0., .9, 1.7, 2.5]; k = min(int(np.searchsorted(ks, t, 'right')) - 1, 2) if t < ks[-1] else 2; f = B.ease((t - ks[k]) / (ks[k + 1] - ks[k])); d = dirs[k] * (1 - f) + dirs[k + 1] * f; d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9); return rows_at(st[k] * (1 - f) + st[k + 1] * f, d, np.radians(121) * B.ease((t - .8) / 1.5))
F = K.quads(nu, nv); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); b = np.load(G + '/data/prop_bench.npz')
def shot(M=None, breath=0.):
    BV, BF = B.body_mesh(M); m = [(b['V'], b['T'], (.45, .33, .22)), (BV, BF, (.3, .32, .36)), (cl.X[:nu * nv].copy(), T, (.55, .50, .44))]; shots.extend([view(m, (0, 3.4, 1.35), (0, 0, .75), 35, (960, 540)), view(m, (1.9, 2.1, 1.3), (.35, 0, .6), 40, (960, 540))])
n = int(2.5 * 24); DX = X0 - .38; W0, W1 = -.62 + DX, -.110 + DX; wall = lambda f: W0 + (W1 - W0) * B.ease(f / (n * .95)); E0, E1 = 1.36 + DX, 1.02 + DX; wout = lambda f: E0 + (E1 - E0) * B.ease(f / (n * .95)); print('blanket', nu, 'x', nv, '+', NT, 'tassels', flush=True)
for f in range(n): cl.frame(C, C, idh, path(f / 24), path((f + 1) / 24), (wall(f), wall(f + 1)), damp=.990, xmax=(wout(f), wout(f + 1)))
EN = path(2.5); inv = {int(n_): k for k, n_ in enumerate(idh)}; cols = [i for i in hold if abs(u[i]) < .31]; nape = np.array([i + j * nu for j in (jf, jf + 1) for i in cols]); hands = np.array([i + j * nu for j in (jf, jf + 1) for i in hold if abs(abs(u[i]) - .74) < .045]); keep = np.concatenate([nape, hands]); cl.w[idh] = 1; cl.w[keep] = 0; P = np.array([EN[inv[int(q)]] for q in keep]); ku = u[keep % nu]
for f in range(int(3.2 * 24)): cl.frame(C, C, keep, P, P, (W1, W1), damp=.985 if f < 40 else (.95 if f < 64 else .85), xmax=(E1 + f * .004, E1 + (f + 1) * .004))
shot(); res = dict(base=cl.X.copy()); print('base', round(time.time() - t0), 's, stretch', np.percentile(np.linalg.norm(np.diff(cl.X[:nu * nv].reshape(nv, nu, 3), axis=1), axis=-1) / s, [1, 50, 99]).round(3), 'still moving mm/s', round(float(np.percentile(np.linalg.norm(cl.V, axis=1), 95)) * 1000, 1), flush=True)
def go(name, seq, sec=1.0, rest=.9):
    """from the settled base through a list of poses; every stop is kept as a shape"""
    cl.X[:] = res['base']; cl.V[:] = 0; prev = dict(); Cp = C.copy(); pp = P.copy(); wp = W1
    for i, (tag, ps) in enumerate(seq):
        m = int(sec * 24)
        for f in range(m + int(rest * 24)):
            e = B.ease((f + 1) / m) if f < m else 1.; q = {k: prev.get(k, 0.) * (1 - e) + ps.get(k, 0.) * e for k in set(prev) | set(ps)}; M = B.pose(**q); Cn, _ = B.capsules(M, breath=q.get('breath', 0.)); pn = P.copy(); A = M['neck'] @ np.eye(4) if False else M['chest']; k0 = len(nape); pn[:k0] = P[:k0] @ A[:3, :3].T + A[:3, 3]
            for sd, nm in ((1, 'L'), (-1, 'R')): h = np.sign(ku) == sd; h[:k0] = False; Am = M['spine']; pn[h] = (P[h] @ Am[:3, :3].T + Am[:3, 3]) * .55 + P[h] * .45
            wn = W1 - .16 * q.get('lean', 0.); cl.frame(Cp, Cn, keep, pp, pn, (wp, wn), damp=.985 if f < m else (.95 if f < m + 12 else .85)); Cp, pp, wp = Cn, pn, wn
        res[tag] = cl.X.copy(); prev = ps; print(tag, round(time.time() - t0), 's, moved mm', (np.percentile(np.linalg.norm(res[tag] - res['base'], axis=1), [50, 95, 100]) * 1000).round(1), flush=True)
    shot(M)
go('breath', [('breath', dict(breath=1.))], .8, .7)
go('lean', [('lean_1', dict(lean=.34)), ('lean_2', dict(lean=.67)), ('lean_3', dict(lean=1.))], .8, .7)
go('sip', [('sip_1', dict(sip=.34)), ('sip_2', dict(sip=.67)), ('sip_3', dict(sip=1.))], .8, .7)
np.savez(G + f'/data/{out}.npz', nu=nu, nv=nv, s=s, NT=NT, NP=NP, root=root, u=u, v=v, **res); sheet(shots, G + f'/tmp/{out}.jpg', 2); print('done', round(time.time() - t0), 's', flush=True)
