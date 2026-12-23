"""coat.py: the whole coat, one garment, worn by the one body of act.npz: sewn round it at rest, then it turns to the cup with them and lives through every frame of the shot. Nothing of it is cut away.
    python coat.py [--sub 22]  -> data/coat.npz (X: frames, points, 3, world; the garment's own numbering, as guest_coat/data/figure.npz)"""
import os, sys, time; os.environ.setdefault('NUMBA_NUM_THREADS', '2'); os.environ['GUEST_X'] = '.38'
HERE = os.path.dirname(os.path.abspath(__file__)); FPV = os.path.dirname(HERE); GUEST = os.path.dirname(FPV); CS = os.path.join(GUEST, '..', 'guest_coat', 'src'); sys.path[:0] = [HERE, os.path.join(GUEST, 'src'), CS]
import numpy as np
import act as A
ARGV = sys.argv[1:]; sys.argv = sys.argv[:1]
import figure as F, hands as H, wool2 as WL, pattern as PT
from scipy.spatial import cKDTree
F.LONG, F.BUT = -22., (12., 26., 40., 54.)                                                    # a short coat here: it ends on the lap. The long one's skirts folded through each other when they turn to the side
arg = lambda k, d: type(d)(ARGV[ARGV.index(k) + 1]) if k in ARGV else d
u_ = A.u_
def trunk(M_): return F.B.capsules({**M_, 'neck': M_['chest'], 'head': M_['chest'], **{a + s: np.eye(4) for a in ('arm_', 'fore_', 'hand_') for s in 'LR'}}, coat=.0)
_, WH = trunk({k: np.eye(4) for k in ('hips', 'spine', 'chest', 'legs')}); KEEP = [i for i, w in enumerate(WH) if w in ('hips', 'spine', 'chest', 'legs', 'neck')]
def cones(M_, arms):
    """hips, spine, chest, shoulders, neck, legs; the arms in their jumper; the mitten's cuff and palm. Always the same number, so that they can move from frame to frame"""
    C, _ = trunk(M_); C = C[KEEP].astype(float); w = [WH[i] for i in KEEP]
    for i, n in enumerate(w): C[i, 6:] += .006 if n == 'legs' else .004
    out = [C]
    for s in 'LR':
        S, E, Wm = arms[s]; W = Wm[:3, 3]; a = H.cones(S, E, W); out.append(a); f = u_(W - E); x, y = Wm[:3, 0], Wm[:3, 1]; sd = u_(x - f * (x @ f))
        out.append(np.array([np.concatenate([W - f * .072 + sd * q, W + sd * q, [.0245, .0205]]) for q in (.009, -.009)] + [np.concatenate([W + x * q, W + y * .085 + x * q * 2.2, [.0205, .0195]]) for q in (.011, -.011)]))
    return np.concatenate(out)
def pose_rest(turn):
    """at rest, sitting straight, the forearms in the lap; the whole body already turned the way the lap will point"""
    R = A.Rz(np.array(-A.HIPS * turn)); X = np.array([F.X0, 0, 0]); p0 = X + (0, .045, .505); t = p0 + (np.array([A.PELV[0], A.PELV[1], .505]) - p0) * turn; G_ = np.eye(4); G_[:3, :3] = R; G_[:3, 3] = t - R @ p0; arms = {}
    for s, m in (('L', 1), ('R', -1)): S, E, W = F.B.arm(m, 0., F.B.pt('sh', m), F.B.cup_at(0.)); Wm = F.B.cup_at(0.) @ F.B.WH[s]; Wm = Wm.copy(); Wm[:3, 3] = W; ap = lambda q: G_[:3, :3] @ q + G_[:3, 3]; arms[s] = (ap(S), ap(E), G_ @ Wm)
    return {k: G_.copy() for k in ('hips', 'spine', 'chest', 'legs')}, arms
def frame_pose(o, i): return {k: o['M_' + k][i] for k in ('hips', 'spine', 'chest', 'legs')}, {s: (o['S_' + s][i], o['E_' + s][i], o['W_' + s][i]) for s in 'LR'}
def blend(p, q, u):
    """from one pose to another: bones turn, shoulders and wrists travel, the elbow stays an elbow"""
    from scipy.spatial.transform import Rotation as Ro
    def rm(a, b): D = a.T @ b; return a @ Ro.from_rotvec(Ro.from_matrix(D).as_rotvec() * u).as_matrix()
    M = {}
    for k in p[0]: a, b = p[0][k], q[0][k]; c = np.array(dict(hips=(F.X0, .045, .505), legs=(F.X0, .045, .505), spine=(F.X0, .07, .73), chest=(F.X0, .075, .955))[k]); pa, pb = a[:3, :3] @ c + a[:3, 3], b[:3, :3] @ c + b[:3, 3]; m = np.eye(4); m[:3, :3] = rm(a[:3, :3], b[:3, :3]); m[:3, 3] = pa * (1 - u) + pb * u - m[:3, :3] @ c; M[k] = m
    arms = {}
    for s in p[1]: S, E, W = (p[1][s][j] for j in range(3)); S2, E2, W2 = (q[1][s][j] for j in range(3)); Sx = S * (1 - u) + S2 * u; Wm = np.eye(4); Wm[:3, :3] = rm(W[:3, :3], W2[:3, :3]); Wm[:3, 3] = W[:3, 3] * (1 - u) + W2[:3, 3] * u + np.array([0, 0, .07]) * np.sin(np.pi * u); pole = (E - (S + W[:3, 3]) / 2) * (1 - u) + (E2 - (S2 + W2[:3, 3]) / 2) * u; Ex = A._ik(Sx[None], Wm[:3, 3][None], F.B.L1, F.B.L2, pole[None])[0]; arms[s] = (Sx, Ex, Wm)
    return M, arms
arms0 = lambda s: pose_rest(0.)[1][s]
def dress():
    """figure.py's own sewing and first drape, on the resting body"""
    h = F.h; t0 = time.time(); X, Fl, T, UV, who, order, sew, off, ids, V = F.garment(); C = cones(*pose_rest(0.)); tf = cKDTree(V['front']); bt = []
    for y in F.BUT:
        for i in F.patch(V['front'], (0., y), 1.7): p = V['front'][i]; j = tf.query((-p[0], p[1]))[1]; bt.append((i + off[('front', 1)], j + off[('front', -1)]))
    bt = np.array(bt); cl = WL.Wool(X, T, UV, .002, B=1e-5, ds=0., mu=.1, sub=14, grav=1.0, kc=.03, kw=(300., 300., 20.)); cl.ds = 0.; cl.ties(sew, 0., (.02, .02)); cl.ties(bt, .005, (.02, .02)); n0 = 46; print('sewing', len(X), 'points', round(time.time() - t0, 1), 's', flush=True)
    for f in range(n0): cl.LK[:] = .015 + .6 * (f / n0) ** 2; cl.frame(C, C, damp=.90)
    Y, _, inv, u = F.weld(cl.X, Fl, T, sew); Tw = inv[T]; n = len(Y); kind = np.array([order[q][0] for q in who]); side = np.array([order[q][1] for q in who]); c = UV.mean(1) * 100; c[:, 0] *= side
    # hems, front edges and collar are stiffer and heavier, as in figure.py
    st, hv = np.ones(len(T)), np.ones(len(T)); hem = np.where(np.isin(kind, ('top', 'under')), PT.HEM - c[:, 1], np.where(kind == 'front', 87.2 + F.LONG - c[:, 1], 99)); st = np.maximum(st, 1 + 2.4 * np.clip((5 - hem) / 1.8, 0, 1)); hv = np.where(hem < 4, 2., hv); fe = np.where(kind == 'front', c[:, 0] + 3.6, 99); st = np.maximum(st, 1 + 1.6 * np.clip((9 - fe) / 2, 0, 1)); hv = np.where(fe < 8, 1.8, hv); col = kind == 'collar'; st = np.where(col, np.where(np.abs(c[:, 1]) < .7, .15, 2.2), st); hv = np.where(col, 2., hv)
    # two more points, one in each wrist: the hem of a sleeve cannot slip further from the hand than a coat lets it
    Y = np.concatenate([Y, [arms0(s)[2][:3, 3] + u_(arms0(s)[1] - arms0(s)[2][:3, 3]) * .040 for s in 'LR']]); th = np.full(n + 2, .0022); th[n:] = .001; cl = WL.Wool(Y, Tw, UV, th, stiff=st, heavy=hv, B=3.5e-5, ds=.0070, mu=.14, sfr=.10, sub=24, kc=.012); cl.w[n:] = 0
    hems = {s: np.unique(np.concatenate([inv[ids[k]['hem'] + off[(k, sg)]] for k in ('top', 'under')])) for s, sg in (('L', 1), ('R', -1))}; [cl.ties(np.stack([hems[s], np.full(len(hems[s]), n + i)], 1), (.057), (arg('--tie', .30), 0.)) for i, s in enumerate('LR')]
    for k, s_ in order:
        i0 = off[(k, s_)]; P = V[k]; tr = cKDTree(P)
        for dv in ((0, 8.), (0, 22.), (8., 0)): d, j = tr.query(P - dv); ok = d < h * .8; a, b = np.where(ok)[0], j[ok]; cl.ties(np.stack([inv[a + i0], inv[b + i0]], 1), np.linalg.norm(P[a] - P[b], axis=1) * .01, (.85, 0.))
    cl.ties(inv[bt], .0065, (.7, .7)); print('sewn and buttoned', round(time.time() - t0, 1), 's', flush=True); return cl, n, dict(T=Tw, UV=UV, who=who, inv=inv, Fl=Fl, order=np.array([f'{k}{"L" if s_ > 0 else "R"}' for k, s_ in order]))
SEAT = dict(gz=.4465, zbox=(-.75, .75, -.222, .212))
RAIL = np.array([np.concatenate([(x, .193 + .010, .46), (x * 1.06, .285, .905), [.010, .009]]) for x in (.0, .125, .25, .375, .5)] + [np.array([-.2, .292, .93, .75, .292, .93, .022, .022])])
TY, YR = np.array([-.075, .003]), np.array([(-.004, .050), (-.0705, .000), (-.016, .012), (-.024, .006)])
def cuffs(o, m, i):
    """both mittens at the wrist as they really are on this frame: four short tubes each (the hand's, the forearm's, two between), their radii read from the posed knitting"""
    from scipy.ndimage import gaussian_filter, maximum_filter
    from scipy.spatial.transform import Rotation as Ro, Slerp
    A_, R_ = [], []
    for s in 'LR':
        W = o['W_' + s][i].copy(); f = u_(W[:3, 3] - o['E_' + s][i]); y = W[:3, 1]; ax = np.cross(y, f); an = np.arctan2(np.linalg.norm(ax), y @ f); Q = Ro.from_rotvec(u_(ax) * an); fr = []
        for u in (0., 1., .3, .6): B_ = np.eye(4); B_[:3, :3] = Ro.from_rotvec(u_(ax) * an * u).as_matrix() @ W[:3, :3]; B_[:3, 3] = W[:3, 3]; fr.append(B_)
        c = m['cage_' + s][i].astype(float); rest = ((c - W[:3, 3]) ** 2).sum(1) < .115 ** 2; c = c[rest]
        for k in range(4):
            p = (c - fr[k][:3, 3]) @ fr[k][:3, :3]; q = (p[:, 1] > YR[k, 0] - .012) & (p[:, 1] < YR[k, 1] + .012) & (np.abs(p[:, 0]) < .062) & (np.abs(p[:, 2]) < .045); p = p[q]; r = np.hypot(p[:, 0], p[:, 2]); ii = np.round((p[:, 1] - TY[0]) / TY[1]).astype(int).clip(0, 44); j = np.round((np.arctan2(p[:, 2], p[:, 0]) / (2 * np.pi) + 1) * 72).astype(int) % 72; T_ = np.zeros((45, 72)); np.maximum.at(T_, (ii, j), r)
            for _ in range(5): T_ = np.where(T_ > 0, T_, maximum_filter(T_, (3, 3), mode=('nearest', 'wrap')))
            T_ = np.where(T_ > 0, T_, .024); A_.append(fr[k]); R_.append(gaussian_filter(T_, (.8, 1.), mode=('nearest', 'wrap')) + .0016)
    return np.array(A_), np.array(R_)
YR8 = np.concatenate([YR, YR])
def run():
    o = dict(np.load(FPV + '/data/act.npz')); mt = dict(np.load(FPV + '/data/mitts.npz')); t0 = time.time(); tb = [cuffs(o, mt, i) for i in range(A.N)]; print('cuffs read', round(time.time() - t0, 1), 's', flush=True); tube = lambda i, j: (tb[i][0], tb[j][0], tb[i][1], tb[j][1], TY, YR8); cl, nc, D = dress(); lim = arg('--sub', 24); add = lambda C: np.concatenate([C, RAIL]); pin = np.array([nc, nc + 1]); wr = lambda ar: np.array([ar[s][2][:3, 3] + u_(ar[s][1] - ar[s][2][:3, 3]) * .040 for s in 'LR']); r0 = pose_rest(0.); C = cones(*r0)
    w0 = wr(r0[1])
    for f in range(44): cl.frame(C, C, pin, w0, w0, damp=.96, **SEAT)
    # they turn toward the cup and take hold: cloth, body and arms together, slowly
    r1 = pose_rest(1.); ang = np.radians(-A.HIPS); G_ = r1[0]['hips']; cl.X[:] = cl.X @ G_[:3, :3].T + G_[:3, 3]; cl.V[:] = 0; C = cones(*r1)
    w0 = wr(r1[1])
    for f in range(16): cl.frame(C, C, pin, w0, w0, damp=.95, **SEAT)
    p1 = frame_pose(o, 0); n = 84; Cp = C
    for f in range(n): e = A.s5((f + 1) / n); q = blend(r1, p1, float(e)); C = cones(*q); w1 = wr(q[1]); cl.mu = .05; cl.frame(Cp, C, pin, w0, w1, damp=.98, **SEAT); Cp, w0 = C, w1
    print('turned to the cup', round(time.time() - t0, 1), 's', flush=True); C = add(Cp)
    for f in range(70): cl.mu = .03 if f < 50 else .15; cl.frame(C, C, pin, w0, w0, damp=.975 if f < 50 else .955, tube=tube(0, 0), **SEAT)
    out = [cl.X[:nc].copy()]; cl.mu = .20; Cp = C; np.savez(FPV + '/data/coat_start.npz', X=cl.X[:nc], **D)
    for i in range(1, A.N):
        q = frame_pose(o, i); C = add(cones(*q)); w1 = wr(q[1]); cl.frame(Cp, C, pin, w0, w1, tube=tube(i - 1, i), damp=.976, **SEAT); Cp, w0 = C, w1; out.append(cl.X[:nc].copy())
        if i % 24 == 0: print('frame', A.PRE + i, round(time.time() - t0, 1), 's; fastest point', round(float(np.linalg.norm(cl.V, axis=1).max()), 2), 'm/s', flush=True)
    np.savez(FPV + '/data/' + arg('--out', 'coat') + '.npz', X=np.array(out, np.float32), **D); print('saved', np.array(out).shape, round(time.time() - t0, 1), 's')
if __name__ == '__main__': run()
