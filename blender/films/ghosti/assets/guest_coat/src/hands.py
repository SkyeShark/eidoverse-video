"""hands.py: the two sleeves, sewn round the arms and moved through the film's poses (system Python, CPU). Rig space of guest_hands_rig.
    python hands.py --clip tea --side L [--h .55] [--out name]   -> data/sim_<clip>_<side>.npz (X: frames, points, 3)"""
import os, sys, time; os.environ.setdefault('NUMBA_NUM_THREADS', '2'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import numpy as np, pattern as PT, mesh2d as M2, wool as WL
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
UP, FO = .285, .275                                                  # shoulder to elbow, elbow to wrist, metres
u_ = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
# ------------------------------------------------------------------------------------------------ the sewn sleeve, flat and round the arm
def fold(y):
    """the front fold and the back fold of the flat tube at y (cm)"""
    q = []
    for f, d in ((PT.fline, PT.FT), (PT.hline, PT.HT)):
        a, b = (f(d, PT.CAP), f(-d, PT.CAP)) if f is PT.fline else (f(d, 5.0), f(-d, 5.0)); q.append((np.interp(y, a[:, 1], a[:, 0]) + np.interp(y, b[:, 1], b[:, 0])) / 2)
    return q
SY, SW, SL = PT.HEM - 8.2, 2.1, 10.2                                  # the cuff strap: the height of its middle, half its width, from the hind seam to its button (cm)
def strap_at(): c = PT.hline(PT.HT, 5.0); return float(np.interp(SY, c[:, 1], c[:, 0]))              # where it is sewn into the hind seam
TOP = -10.0                                                          # through their eyes the sleeve runs on past its armhole: the cloth of the shoulder, one piece with it here
def tall(P):
    """the sleeve's two pieces carried on straight above the armhole seam"""
    out = {}
    for k in ('top', 'under'):
        e = dict(P[k]); h, f = e['hind'], e['fore']; a, b = np.array([h[0, 0], TOP]), np.array([f[-1, 0], TOP]); out[k] = [('cap', PT.ln(b, a, 40)), ('hind', np.concatenate([PT.ln(a, h[0], 20)[:-1], h])), ('hem', e['hem']), ('fore', np.concatenate([f, PT.ln(f[-1], b, 20)[1:]]))]
    return out
def sleeve(h=.50, strap=True, high=True):
    """-> dict: uv (per triangle corner, metres, each piece's own flat place), T (welded), the flat place of every point, th, stiff, who (piece per triangle), the rows we need"""
    P = PT.pieces(); P = {**P, **tall(P)} if high else P; num = lambda c: max(2, int(round(PT.length(c) / h))); N = {}
    for k in ('top', 'under'): N[k] = {n: num(c) for n, c in P[k]}
    for e in ('fore', 'hind'): N['under'][e] = N['top'][e]
    V, T, ids = {}, {}, {}
    for k in ('top', 'under'): V[k], T[k], ids[k] = M2.mesh(P[k], N[k], h)
    nt = len(V['top']); m = np.arange(len(V['under'])) + nt; m[ids['under']['fore']] = ids['top']['fore']; m[ids['under']['hind']] = ids['top']['hind']; used = np.unique(np.concatenate([np.arange(nt), m])); new = np.full(m.max() + 1, -1); new[used] = np.arange(len(used)); m = new[m]
    flat = np.zeros((len(used), 2)); piece = np.zeros(len(used), int); flat[m] = V['under']; piece[m] = 1; flat[:nt] = V['top']; piece[:nt] = 0; Tw = np.concatenate([T['top'], m[T['under']]]); uv = np.concatenate([V['top'][T['top']], V['under'][T['under']]]) * .01; who = np.concatenate([np.zeros(len(T['top']), int), np.ones(len(T['under']), int)])
    x = np.where(piece == 1, -flat[:, 0], flat[:, 0]); y = flat[:, 1]; f, b = fold(y); t = (x - f) / (b - f); ang = np.where(piece == 1, -np.pi * t, np.pi * t); r = (b - f) / np.pi * .01; cap = np.unique(np.concatenate([ids['top']['cap'], m[ids['under']['cap']]])); hem = np.unique(np.concatenate([ids['top']['hem'], m[ids['under']['hem']]])); seam = np.unique(np.concatenate([ids['top']['fore'], ids['top']['hind']]))
    from scipy.spatial import cKDTree
    c = uv.mean(1) * 100; stiff = np.ones(len(Tw)); heavy = np.ones(len(Tw))
    for k in (0, 1): i = who == k; pn = ('top', 'under')[k]; sd = np.concatenate([V[pn][ids[pn]['fore']], V[pn][ids[pn]['hind']]]); d = cKDTree(sd).query(c[i])[0]; stiff[i] = np.where(d < .9, 2.6, 1); heavy[i] = np.where(d < 1.3, 2., 1)
    hm = PT.HEM - c[:, 1]; stiff = np.maximum(stiff, 1 + 2.6 * np.clip((5.0 - hm) / 1.8, 0, 1)); heavy = np.where(hm < 4.0, 2.2, heavy)
    # the strap: under it the sleeve is stiffer and drawn in a little, so that it gathers beside it
    xs = strap_at(); q = (who == 0) & (np.abs(c[:, 1] - SY) < SW + .2) & (c[:, 0] > xs - SL - 1.2); dr = np.clip((c[:, 0] - (xs - SL - .4)) / .8, 0, 1) * np.clip((SW + .3 - np.abs(c[:, 1] - SY)) / .5, 0, 1); stiff = np.where(q, np.maximum(stiff, 1 + 3.2 * dr), stiff); heavy = np.where(q, np.maximum(heavy, 2.0), heavy); uv_sim = uv.copy(); mx = uv_sim[..., 0].mean(1, keepdims=True); uv_sim[..., 0] = np.where(q[:, None], mx + (uv_sim[..., 0] - mx) * (1 - .060 * dr[:, None]), uv_sim[..., 0])
    # long threads: what hangs far below is held at once, as in real cloth
    L2, LL = [], []
    for k in (0, 1):
        i = np.where(piece == k)[0] if k == 0 else np.unique(m); pf = flat.copy()
        if k == 1: pf[m] = V['under']
        t = cKDTree(pf[i])
        for dy in (6., 15., 30.): d, j = t.query(pf[i] - (0, dy)); ok = d < h * .8; a, b = i[ok], i[j[ok]]; L2.append(np.stack([a, b], 1)); LL.append(np.linalg.norm(pf[a] - pf[b], axis=1) * .01)
        for dx in (6.,): d, j = t.query(pf[i] - (dx, 0)); ok = d < h * .8; a, b = i[ok], i[j[ok]]; L2.append(np.stack([a, b], 1)); LL.append(np.linalg.norm(pf[a] - pf[b], axis=1) * .01)
    return dict(uv_sim=uv_sim, L2=np.concatenate(L2), LL=np.concatenate(LL), T=Tw, uv=uv, flat=flat, piece=piece, ang=ang, r=r, y=y * .01, cap=cap, hem=hem, seam=seam, stiff=stiff, heavy=heavy, who=who, edges={(k, e): (ids[k][e] if k == 'top' else m[ids[k][e]]) for k in ids for e in ids[k]}, h=h)
# ------------------------------------------------------------------------------------------------ the arm
def arm(z, clip, side):
    """S, E, W per frame, and the crook's direction at the elbow"""
    s = 1. if side == 'L' else -1.; W = z[f'{clip}|hand_{side}'][:, :3, 3].astype(float); d = z[f'{clip}|fore_{side}'][:, :3, 1].astype(float); E = W + u_(d) * FO
    if f'{clip}|body_{side}' in z.files: b = z[f'{clip}|body_{side}']; by = np.interp(z[f'{clip}|frames'], b[:, 0], b[:, 1])
    else: c = (z[f'{clip}|hand_L'][:, :3, 3] + z[f'{clip}|hand_R'][:, :3, 3]) / 2; by = np.degrees(np.arctan2(-c[:, 0], np.maximum(.05, -c[:, 1]))) * .7
    a = np.radians(-by); S = np.stack([s * .160 * np.cos(a), .045 + s * .160 * np.sin(a), np.full(len(a), .510)], 1); S = E + u_(S - E) * UP
    a, f_ = u_(E - S), u_(W - E); fx = np.arccos(np.clip((a * f_).sum(1), -1, 1)); lim = np.radians(100. if clip == 'tea' else 82.); k = u_(a - f_ * (a * f_).sum(1, keepdims=True)); a2 = f_ * np.cos(lim) + k * np.sin(lim); S = np.where((fx > lim)[:, None], E - a2 * UP, S)                 # nobody folds a heavy sleeve further than this: the shoulder (never seen) makes room
    return S, E, W
def frame(S, E, W, side):
    """upper arm axis, forearm axis, crook direction on each"""
    a, f = u_(E - S), u_(W - E); k = u_(f - a * (a * f).sum(-1, keepdims=True)); kf = u_(-a + f * (a * f).sum(-1, keepdims=True)); return a, f, k, kf
ST_U, ST_F = np.array([1., .62, .36, .17, .05, 0.]), np.array([0., .06, .18, .36, .69, 1.])                       # stations along the upper arm (from the shoulder to the elbow) and along the forearm
def cones(S, E, W):
    """the arm in its jumper, as round cones. In the crook of a bent elbow the flesh gives way: there is always room for the cloth that is folded into it"""
    a, f = u_(E - S), u_(W - E); La, Lf = np.linalg.norm(E - S), np.linalg.norm(W - E); fx = np.arccos(np.clip(a @ f, -1, 1)); half = np.sin((np.pi - fx) / 2); k = u_(f - a * (a @ f)) if fx > .05 else np.zeros(3); kf = u_(-a + f * (a @ f)) if fx > .05 else np.zeros(3); r0 = float(np.interp(np.degrees(fx), (50, 90, 135), (.046, .038, .030))); P, R = [], []
    for ax, L, ks, st, rr, sg in ((a, La, k, ST_U, (.054, .052, .049, .046, r0, r0), -1), (f, Lf, kf, ST_F, (r0, r0, .043, .041, .036, .022), 1)):
        for t, ro in zip(st, rr): s = t * L; ri = min(ro, max(.004, s * half - .014)) if fx > .6 else ro; P.append(E + ax * s * sg - ks * (ro - ri) / 2); R.append((ro + ri) / 2)
    P, R = np.array(P), np.array(R); return np.stack([np.concatenate([P[i], P[i + 1], [R[i], R[i + 1]]]) for i in range(len(P) - 1) if i != 5])
def thin(C, O, least, m=3, gap=.004):
    """cones C in shorter pieces, each no thicker than the others (O) leave room for, but never under `least`"""
    t = np.linspace(0, 1, 13)[:, None]; ax = np.concatenate([o[:3] + (o[3:6] - o[:3]) * t for o in O]); ra = np.concatenate([o[6] + (o[7] - o[6]) * t[:, 0] for o in O]); u = np.linspace(0, 1, m + 1)[:, None]; out = []
    for c in C: p = c[:3] + (c[3:6] - c[:3]) * u; r = c[6] + (c[7] - c[6]) * u[:, 0]; r = np.minimum(r, np.maximum((np.linalg.norm(p[:, None] - ax[None], axis=2) - ra).min(1) - gap, least)); out += [np.concatenate([p[k], p[k + 1], r[k:k + 2]]) for k in range(m)]
    return np.array(out)
def cuff_table(z, side, na=72, dy=.003, yarn=.0021):
    """radii of the mitten round the hand bone's y axis: rows from -75 to +57 mm"""
    H = z['bone|hand_' + side]; q = (z['cage_rest_' + side] - H[:3, 3]) @ H[:3, :3]; y0 = -.075; n = 45; an = (np.arctan2(q[:, 2], q[:, 0]) / (2 * np.pi) + 1) % 1; r = np.hypot(q[:, 0], q[:, 2]); R = np.zeros((n, na))
    for i in range(n):
        m = np.abs(q[:, 1] - max(y0 + i * dy, -.0675)) < .0035
        for j in range(na): d = np.abs((an[m] - j / na + .5) % 1 - .5) < .011; R[i, j] = np.percentile(r[m][d], 85) if d.any() else np.nan
        k = np.isnan(R[i]); R[i, k] = np.interp(np.where(k)[0], np.where(~k)[0], R[i, ~k], period=na) if k.any() and (~k).any() else R[i, k]
    from scipy.ndimage import gaussian_filter; return gaussian_filter(R, (1., 1.), mode=('nearest', 'wrap')) + yarn, np.array([y0, dy])
def mitten_tubes(z, clip, side):
    """the collision shape of the mitten at the wrist, frame by frame: the hand's tube, the forearm's, and two between them that bridge the bend"""
    from scipy.spatial.transform import Rotation as Ro, Slerp
    p_ = f'{G}/data/tubes_{clip}_{side}.npz'
    if os.path.exists(p_) and os.path.getmtime(p_) > os.path.getmtime(G + '/data/poses.npz'): q_ = np.load(p_); return q_['A'].astype(float), q_['TR'].astype(float), q_['ty'], q_['yr']
    Rt, ty = cuff_table(z, side); HB = z[f'{clip}|hand_{side}'].astype(float); FB = z[f'{clip}|fore_{side}'].astype(float) @ (np.linalg.inv(z['bone|fore_' + side]) @ z['bone|hand_' + side]); out = [HB, FB]
    for u in (.3, .6):
        M = HB.copy()
        for i in range(len(M)): r = Slerp([0, 1], Ro.from_matrix(np.stack([HB[i, :3, :3], FB[i, :3, :3]]))); M[i, :3, :3] = r(u).as_matrix(); M[i, :3, 3] = HB[i, :3, 3] * (1 - u) + FB[i, :3, 3] * u
        out.append(M)
    A = np.stack(out, 1); yr = np.array([(-.004, .050), (-.0705, .000), (-.016, .012), (-.024, .006)]); H = z['bone|hand_' + side]; qy = ((z['cage_rest_' + side] - H[:3, 3]) @ H[:3, :3])[:, 1]; n, na = Rt.shape; TR = np.empty((len(A), 4, n, na)); from scipy.ndimage import gaussian_filter, maximum_filter
    for f in range(len(A)):                                                                   # its real shape on this frame: the radii are read from the posed knitting itself
        c = z[f'{clip}|cage_{side}'][f].astype(float)
        for k in range(4):
            m = (qy > yr[k, 0] - .012) & (qy < yr[k, 1] + .012); p = (c[m] - A[f, k, :3, 3]) @ A[f, k, :3, :3]; r = np.hypot(p[:, 0], p[:, 2]); i = np.round((p[:, 1] - ty[0]) / ty[1]).astype(int).clip(0, n - 1); j = np.round((np.arctan2(p[:, 2], p[:, 0]) / (2 * np.pi) + 1) * na).astype(int) % na; R = np.zeros((n, na)); np.maximum.at(R, (i, j), r); R = np.where(R > 0, R, maximum_filter(R, (3, 3), mode=('nearest', 'wrap'))); R = np.where(R > 0, R, Rt - .0021); TR[f, k] = gaussian_filter(np.maximum(R, gaussian_filter(R, .8, mode=('nearest', 'wrap'))), .6, mode=('nearest', 'wrap')) + .0021
    np.savez(p_, A=A, TR=TR.astype(np.float32), ty=ty, yr=yr); return A, TR, ty, yr
def smooth(a, k):
    from scipy.ndimage import gaussian_filter1d; return gaussian_filter1d(a, k, axis=0, mode='nearest')
def run(z, sl, clip, side, up0=.006, pre=(8, 34, 16), log=True, sub=26, SEW=None, over=None):
    S, E, W = arm(z, clip, side) if SEW is None else SEW; n = len(S); S = smooth(S, 2.) if n > 4 else S; a, f, k, kf = frame(S, E, W, side); sg = 1. if side == 'L' else -1.; O = lambda a, k: np.cross(k, a) * sg
    # sewn round a straight arm first: the upper arm as it will be, the forearm in line with it
    a0, k0 = a[0], k[0]; o0 = O(a0, k0); ca, sa = np.cos(sl['ang'])[:, None], np.sin(sl['ang'])[:, None]; X = S[0] + a0 * (up0 + sl['y'])[:, None] + (k0 * ca + o0 * sa) * sl['r'][:, None]; T = sl['T'] if side == 'L' else sl['T'][:, ::-1]; uv = sl['uv_sim'] if side == 'L' else sl['uv_sim'][:, ::-1]
    hm = PT.HEM * .01 - sl['y']; th = np.append(np.where(hm < .040, .0034, .0024), .001); n_ = len(X); X = np.vstack([X, S[0] + a0 * (np.linalg.norm(E[0] - S[0]) + np.linalg.norm(W[0] - E[0]))]); cl = WL.Wool(X, T, uv, th, stiff=sl['stiff'], heavy=sl['heavy'], sub=sub, B=arg('--B', 3.5e-5), mu=arg('--mu', .4), kc=.008); cl.ties(sl['L2'], sl['LL'], (.9, 0.)); cl.ties(np.stack([sl['hem'], np.full(len(sl['hem']), n_)], 1), .068 if clip != 'tea' else .057, (.06, 0.)); pin = sl['cap'];                              # the mouth of the sleeve catches on the thick knitted cuff: it never climbs far past it
    loc = np.stack([(X[pin] - S[0]) @ a0, (X[pin] - S[0]) @ k0, (X[pin] - S[0]) @ o0], 1); cl.w[pin] = 0; cl.w[n_] = 0; pin = np.append(pin, n_)
    slip = np.load(f'{G}/data/slip_{clip}_{side}.npy') if os.path.exists(f'{G}/data/slip_{clip}_{side}.npy') and over is None else np.zeros(n)                       # the shoulder comes along when they reach: how far, frame by frame (slip.py)
    pins = lambda i, w=None: np.vstack([S[i] + (loc[:, :1] + slip[i]) * a[i] + loc[:, 1:2] * k[i] + loc[:, 2:3] * O(a[i], k[i]), W[i] if w is None else w])
    # the mitten inside: how far its knitting reaches out round the wrist, read from its cage; one part rides the hand's bone, one the forearm's
    AT, TR, ty, yr = mitten_tubes(z, clip, side)
    ang0 = np.arccos(np.clip(a0 @ f[0], -1, 1)); ax = u_(np.cross(a0, f[0]))
    def rot(A): K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(A) * K + (1 - np.cos(A)) * K @ K
    def bent(u): R = rot(-(1 - u) * ang0); Wb = E[0] + R @ (W[0] - E[0]); M = np.eye(4); M[:3, :3] = R; M[:3, 3] = E[0] - R @ E[0]; return cones(S[0], E[0], Wb), M @ AT[0], Wb
    if arg('--half', 0) == 2:                                                                  # goes on where the first half stopped
        import pickle; cl, out = pickle.load(open(f'{G}/tmp/half_{clip}_{side}.pkl', 'rb')); Cn = [cones(S[i], E[i], W[i]) for i in range(n)]; t0 = time.time(); QF = [None] * n
        if clip == 'tea' and side == 'L':                                                      # the right arm goes home close under this one: the sleeve lies on it, and where the two arms would press into each other this one gives way
            So, Eo, Wo = arm(z, clip, 'R'); ho = z[f'{clip}|hand_R'][:, :3, 1].astype(float)
            for i in range(n): O_ = np.array([np.concatenate([Eo[i], Wo[i], [.054, .051]]), np.concatenate([Wo[i], Wo[i] + u_(ho[i]) * .105, [.051, .044]])]); C = thin(Cn[i], O_, .034); Cn[i] = np.concatenate([C, thin(O_, C, .008)])
        if clip == 'tea' and side == 'R':                                                      # and this one slides along under the left sleeve as that lies
            ol = np.load(f'{G}/data/sim_tea_L.npz'); QF = [(x.astype(float), -WL.normals(x.astype(float), ol['T'])) for x in ol['X']]; cl.muq = .05; Sl, El, Wl = arm(z, clip, 'L'); Cn = [thin(Cn[i], cones(Sl[i], El[i], Wl[i]) + np.array([0, 0, 0, 0, 0, 0, .006, .006]), .034) for i in range(n)]
        for i in range(n // 2, n): Q = None if QF[i] is None else (QF[i - 1][0], QF[i][0], QF[i - 1][1], QF[i][1], .0012); cl.frame(Cn[i - 1], Cn[i], pin, pins(i - 1), pins(i), Q, tube=(AT[i - 1], AT[i], TR[i - 1], TR[i], ty, yr), gz=.0008, zbox=(-1.13, .37, -.222, .212) if clip == 'tea' else (9., 9., 9., 9.)); out.append(cl.X.copy())
        print(clip, side, 'second half', round(time.time() - t0, 1), 's; the hem lies', round(float(((out[-1][sl['hem']] - W[-1]) @ -f[-1]).mean() * 1000)), 'mm up from the wrist', flush=True); return np.array(out, np.float32)[:, :n_], dict(S=S, E=E, W=W, T=T)
    P0 = pins(0); zb = (-1.13, .37, -.222, .212) if clip == 'tea' else (9., 9., 9., 9.); gz = .0008; t0 = time.time(); ez = lambda t: t * t * (3 - 2 * t); st = bent(0.)
    for i in range(pre[0]): cl.frame(st[0], st[0], pin, pins(0, st[2]), pins(0, st[2]), tube=(st[1], st[1], TR[0], TR[0], ty, yr), damp=.95)
    for i in range(pre[1]): e = bent(ez((i + 1) / pre[1])); cl.frame(st[0], e[0], pin, pins(0, st[2]), pins(0, e[2]), tube=(st[1], e[1], TR[0], TR[0], ty, yr), gz=gz, zbox=zb, damp=.975); st = e
    for i in range(pre[2]): cl.frame(st[0], st[0], pin, P0, P0, tube=(st[1], st[1], TR[0], TR[0], ty, yr), gz=gz, zbox=zb, damp=.96)
    out = [cl.X.copy()]; Cn = [cones(S[i], E[i], W[i]) for i in range(n)]
    if over is not None:                                                                       # something lies over it (a blanket): it comes down on the settled sleeve, then moves with the frames
        I, N = over(0); cl.qm = np.interp(sl['y'], (.20, .30), (.35, 0.))                       # on the upper arm it presses the cloth in; at the elbow the cloth keeps its place
        for j in range(20): d0, d1 = .035 * (1 - j / 20), .035 * (1 - (j + 1) / 20); cl.frame(Cn[0], Cn[0], pin, P0, P0, (I - N * d0, I - N * d1, N, N, .0006), tube=(AT[0], AT[0], TR[0], TR[0], ty, yr), gz=gz, zbox=zb, damp=.96)
        out = [cl.X.copy()]
    import pickle; half = arg('--half', 0); st_ = f'{G}/tmp/half_{clip}_{side}.pkl'; mid = n // 2                              # a long clip in two sittings of less than a minute (--half 1, then --half 2)
    if half == 1: n = mid
    for i in range(1, n):
        Q = None if over is None else (over(i - 1)[0], over(i)[0], over(i - 1)[1], over(i)[1], .0006); cl.frame(Cn[i - 1], Cn[i], pin, pins(i - 1), pins(i), Q, tube=(AT[i - 1], AT[i], TR[i - 1], TR[i], ty, yr), gz=gz, zbox=zb); out.append(cl.X.copy())
    if half == 1: pickle.dump((cl, out), open(st_, 'wb')); print(clip, side, 'first half', round(time.time() - t0, 1), 's', flush=True); sys.exit()
    if log: f_ = f[-1]; print(clip, side, len(X), 'points', len(T), 'triangles', n, 'frames', round(time.time() - t0, 1), 's; the hem lies', round(float(((out[-1][sl['hem']] - W[-1]) @ -f_).mean() * 1000)), 'mm up from the wrist; stretch %', [round(float(v), 1) for v in np.percentile((np.linalg.norm(cl.X[T[:, 1]] - cl.X[T[:, 0]], axis=1) / np.linalg.norm(uv[:, 1] - uv[:, 0], axis=1) - 1) * 100, (1, 50, 99))], flush=True)
    return np.array(out, np.float32)[:, :n_], dict(S=S, E=E, W=W, T=T)
UPS = {'tea': dict(L=-.004, R=.038), 'pour_tea': dict(L=.022, R=.012), 'give': dict(L=.030, R=.024), 'rest': dict(L=-.004, R=-.004)}                       # how far down the arm the sleeve is hung in each clip, so that its hem comes to lie about three centimetres above the wrist
HOLDS = ('rest', 'hold_pot', 'pour', 'offer', 'open', 'hold_pot_l', 'pour_l')
if __name__ == '__main__':
    z = np.load(G + '/data/poses.npz'); sl = sleeve(arg('--h', .50), True); sides = arg('--side', 'LR'); tag = arg('--tag', '')
    for clip in arg('--clip', 'tea').replace('holds', ','.join(HOLDS)).split(','):
        for s in sides: X, k = run(z, sl, clip, s, up0=arg('--up', UPS.get(clip, dict(L=.018, R=.016))[s]), sub=arg('--sub', 28)); np.savez(f'{G}/data/sim_{arg("--out", clip)}{tag}_{s}.npz', X=X, **k)
