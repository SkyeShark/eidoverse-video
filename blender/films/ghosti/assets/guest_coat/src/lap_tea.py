"""lap_tea.py (system Python, CPU): the lap as they see it themselves during the tea: the two fronts from the waist down, laid over the thighs, round the right arm that rests there -> data/lap_tea.npz (positions of the whole cage)"""
import os, sys, pickle; ARGS = sys.argv[1:]; os.environ.setdefault('GUEST_X', '.27'); sys.argv = [sys.argv[0]];                                 # three short sittings: --still (it lies down), --move (the arms pass), --see (a drawing); none = all
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import numpy as np, time, figure as F, hands as H, wool as WL, prep_hands as PH, prep_figure as PF, pv
from scipy.spatial import cKDTree
t0 = time.time(); d = dict(np.load(G + '/data/figure.npz')); T, uv, who = d['T'], d['UV'], d['who']; n = len(d['base']); order = [str(o) for o in d['order']]; B0 = PF.smooth_shapes(d, T, ['base'])['base']; X0 = PF.tea_lap(B0, T, uv, who, order, n); fr = np.array([o.startswith('front') for o in order])[who]; cy = uv.mean(1)[:, 1] * 100; sel = fr & (cy > 33.); use = np.unique(T[sel]); mp = np.full(n, -1); mp[use] = np.arange(len(use)); t = mp[T[sel]]; u = uv[sel]; X = X0[use].copy(); yv = np.zeros(len(use)); [np.maximum.at(yv, t[:, i], u[:, i, 1] * 100) for i in range(3)]; xv = np.zeros(len(use)); [xv.__setitem__(t[:, i], np.abs(u[:, i, 0]) * 100) for i in range(3)]
fR = np.zeros(len(use), bool); [fR.__setitem__(t[np.array([o == 'frontR' for o in order])[who[sel]]][:, i], True) for i in range(3)]; q_ = np.clip((xv - 13.) / 12., 0, 1); q_ = q_ * q_ * (3 - 2 * q_) * np.clip(1 - (yv - 34.) / 16., 0, 1) * fR; X[:, 2] -= .085 * q_; X[:, 0] += .004 * q_                       # at the right hip the coat falls away under the elbow: its cut corner is not to stand up in their view
x0 = F.X0; C = F.bodies(); cap = lambda a, b, ra, rb: np.concatenate([np.add(a, (x0, 0, 0)), np.add(b, (x0, 0, 0)), [ra, rb]]); legs = [c for c, w in zip(C, F.B.capsules(coat=0.)[1]) if w == 'legs']; cones = np.array(legs + [cap((s * .072, .02, .535), (s * .070, .14, .535), .108, .100) for s in (1, -1)] + [cap((-.06, .06, .54), (.06, .06, .54), .100, .100)])
c2 = u.mean(1) * 100; hem = 87.2 + F.LONG - c2[:, 1]; fe = np.where(np.array([o.endswith('L') for o in order])[who[sel]], c2[:, 0], -c2[:, 0]) + 3.6; st = np.maximum(1 + 2.0 * np.clip((5 - hem) / 1.8, 0, 1), 1 + 1.4 * np.clip((9 - fe) / 2, 0, 1)); hv = np.where((hem < 4) | (fe < 8), 1.9, 1.)
cl = WL.Wool(X, t, u, np.full(len(X), .0026), stiff=st, heavy=hv, B=6e-5, ds=.0070, mu=.32, sub=26, kc=.012, rho=.75); pin = np.where(yv < 35.2)[0]; cl.w[pin] = 0; q = np.load(G + '/data/sim_tea_R.npz'); off = np.array([.38, 0, .445]) - (.38 - x0, 0, 0); P, N = [], []
for f in (14, 40, 66, 90): S = q['X'][f].astype(float) + off; P.append(S); N.append(-WL.normals(S, q['T']))
P, N = np.concatenate(P), np.concatenate(N); k = P[:, 2] < .80; Q = (P[k], P[k], N[k], N[k], .0040)
fl = {}; [fl.__setitem__(int(v), (u[a, i], who[sel][a])) for a in range(len(t)) for i, v in enumerate(t[a])]; keep = np.array([fl[i][0] * 100 for i in range(len(X))]); sd = np.array([1 if order[fl[i][1]].endswith('L') else -1 for i in range(len(X))]); L, R = np.where(sd > 0)[0], np.where(sd < 0)[0]; tr = cKDTree(np.abs(keep[R]) * np.sign(-keep[R][:, :1] * [[1, 0]] + [[0, 1]]) if False else np.stack([-keep[R][:, 0], keep[R][:, 1]], 1)); bt = []
for y in (54., 68.):
    for i in L[np.linalg.norm(keep[L] - (0, y), axis=1) < 1.8]: bt.append((i, R[tr.query((-keep[i, 0], keep[i, 1]))[1]]))
cl.ties(np.array(bt), .0065, (.7, .7)); fp = cKDTree(keep)
for dv in ((0, 8.), (0, 20.), (8., 0)):
    for g in (L, R): tt = cKDTree(keep[g]); dd, j = tt.query(keep[g] - dv); ok = dd < .7; cl.ties(np.stack([g[ok], g[j[ok]]], 1), np.linalg.norm(keep[g[ok]] - keep[g[j[ok]]], axis=1) * .01, (.8, 0.))
PP = cl.X[pin].copy(); kw = dict(pin=pin, P0=PP, P1=PP, Q=Q, gz=.4465, zbox=(-.75, .75, -.222, .212))
ST, MV = G + '/tmp/lap_still.pkl', G + '/tmp/lap_move.pkl'; all_ = not ARGS
if all_ or '--still' in ARGS:
    for i in range(84): cl.frame(cones, cones, damp=.975 if i < 40 else (.94 if i < 66 else .88), **kw)
    pickle.dump(cl, open(ST, 'wb')); print('still', round(time.time() - t0, 1), 's')
    if not all_: sys.exit()
else: cl = pickle.load(open(ST, 'rb'))
print(len(X), 'points', round(time.time() - t0, 1), 's; still moving mm/s', round(float(np.percentile(np.linalg.norm(cl.V, axis=1), 95)) * 1000)); out = X0.copy(); out[use] = cl.X; q2 = np.load(G + '/data/sim_tea_L.npz')
# then the film goes on: the left arm comes back over the lap, the right one lifts out of it. The two sleeves are solid here; the lap gives way and falls back
z = np.load(G + '/data/poses.npz'); fr_ = z['tea|frames']; i0, i1 = (int(np.where(fr_ == f)[0][0]) for f in (5532, 5596)); ny = len(H.sleeve()['y']); SX = {}; mk = {}
for s, qq in (('L', q2), ('R', q)):
    sm = PH.smoother(qq['T'], ny); SX[s] = np.stack([sm(qq['X'][i].astype(float)) + off for i in range(i0, i1 + 1)]); tr_ = cKDTree(out[use]); mk[s] = np.zeros(ny, bool)
    for i in range(0, i1 - i0 + 1, 3): mk[s] |= tr_.query(SX[s][i], distance_upper_bound=.10)[0] < .10
def field(i): S, Nn = [], []; [(S.append(SX[s][i][mk[s]]), Nn.append(-WL.normals(SX[s][i], qq['T'])[mk[s]])) for s, qq in (('L', q2), ('R', q))]; return np.concatenate(S), np.concatenate(Nn)
# a thigh is not wood: where an arm leans on it the flesh goes in. Every leg in twelve short pieces, each only as thick as the arm beside it leaves room for
ARM = {s: H.arm(z, 'tea', s) for s in 'LR'}
def split(c, m=12): t = np.linspace(0, 1, m + 1); p = c[:3] + (c[3:6] - c[:3]) * t[:, None]; r = c[6] + (c[7] - c[6]) * t; return p, r
ST_ = [split(c) for c in cones]
def body(i):
    A = np.concatenate([H.cones(*(q_[i0 + i] for q_ in ARM[s])) for s in 'LR']); A[:, :3] += off; A[:, 3:6] += off; out_ = []
    for p, r in ST_:
        t = np.linspace(0, 1, 7)[None, :, None]; ax = (A[:, None, :3] + (A[:, None, 3:6] - A[:, None, :3]) * t).reshape(-1, 3); ra = (A[:, None, 6] + (A[:, None, 7] - A[:, None, 6]) * t[..., 0]).ravel(); room = (np.linalg.norm(p[:, None] - ax[None], axis=2) - ra - .021).min(1); r2 = np.minimum(r, np.maximum(room, .018)); out_.append(np.concatenate([p[:-1], p[1:], r2[:-1, None], r2[1:, None]], 1))
    return np.concatenate(out_)
def go(a, b, ca, cb, **k): cl.frame(ca, cb, pin=pin, P0=PP, P1=PP, Q=(a[0], b[0], a[1], b[1], .0040), gz=.4465, zbox=(-.75, .75, -.222, .212), **k)
if all_ or '--move' in ARGS:
    F0, B0_ = field(0), body(0); cl.muq = .05; cl.kc = .003; [go(F0, F0, B0_, B0_, damp=.90) for _ in range(6)]; mv = [cl.X.copy()]
    for i in range(1, i1 - i0 + 1): F1, B1_ = field(i), body(i); go(F0, F1, B0_, B1_, damp=.955, sub=32); F0, B0_ = F1, B1_; mv.append(cl.X.copy())
    pickle.dump(mv, open(MV, 'wb'))
else: mv = pickle.load(open(MV, 'rb'))
mv = np.array(mv, np.float32); full = np.repeat(X0[None].astype(np.float32), len(mv), 0); full[:, use] = mv; print('moving part', len(mv), 'frames', round(time.time() - t0, 1), 's; a point travels at most mm', round(float(np.linalg.norm(mv - mv[0], axis=2).max()) * 1000), 'in one frame', round(float(np.linalg.norm(np.diff(mv, axis=0), axis=2).max()) * 1000)); np.savez(G + '/data/lap_tea.npz', X=out, M=full, f=fr_[i0:i1 + 1])
if not all_ and '--see' not in ARGS: sys.exit()
bn = np.load(F.GS + '/data/prop_bench.npz'); ims = []
for i in range(3, len(mv), 6):
    ms = [(mv[i].astype(float), t, (.10, .135, .185)), (bn['V'] - (.38 - x0, 0, 0), bn['T'], (.30, .19, .11))] + [(SX[s][i], qq['T'], (.13, .17, .23)) for s, qq in (('L', q2), ('R', q))]; e_ = np.array([.38, -.14, 1.22]) - (.38 - x0, 0, 0); ims += [pv.label(pv.shot(ms, e_, (x0 - .14, -.12, .60), 34, (640, 400), sun=(-.55, -.75, .38)), str(fr_[i0 + i])), pv.shot(ms[:2], e_, (x0 - .14, -.12, .60), 34, (640, 400), sun=(-.55, -.75, .38))]
pv.sheet(ims, G + '/tmp/lap_move.jpg', 6)
