"""prep_hands.py (system Python): the simulated sleeves -> what Blender needs: the cage (the cloth's middle surface) in the forearm bone's rest space with its keyed shapes, and the cloth one sees
(outside, rolled hem, turned-up hem, lining), the hairs, all seated on the cage's triangles by weights -> data/hands_L.npz, hands_R.npz"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import numpy as np, pattern as PT, hands as H, wool as WL
import trim as TM, detail as DT
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix, diags
CLIPS = ('tea', 'pour_tea', 'give'); HOLDS = H.HOLDS; HEM = PT.HEM
def smoother(T, n, k=3, a=.42, b=-.44):
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); A = csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); A = ((A + A.T) > 0).astype(float); L = diags(1 / np.asarray(A.sum(1)).ravel()) @ A
    def f(X):
        for _ in range(k):
            for q in (a, b): X = X + (L @ X - X) * q
        return X
    return f
_ev = {}
def even(X, T, uv, n, hem, k=16, a=.6):
    """the cloth slides within itself until its threads lie evenly: what the solver bunched up from triangle to triangle would make every seam wriggle. The shape stays (only the part of the move that lies in the surface is taken)"""
    if id(T) not in _ev:
        A = csr_matrix((n, n))                                                                  # each neighbour pulls as much as its place on the flat pattern says: an undistorted cloth stays as it is
        for i in range(3): a_, b_, c_ = uv[:, i], uv[:, (i + 1) % 3], uv[:, (i + 2) % 3]; p, q = b_ - a_, c_ - a_; ct = np.clip((p * q).sum(1) / (np.abs(p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]) + 1e-15), .02, 8.); A = A + csr_matrix((ct, (T[:, (i + 1) % 3], T[:, (i + 2) % 3])), (n, n))
        A = (A + A.T).tocsr(); L = diags(1 / np.asarray(A.sum(1)).ravel()) @ A; free = np.ones(n); free[hem] = 0; near = np.asarray((A[:, hem] > 0).sum(1)).ravel() > 0; free[near] *= .5; m = len(T); _ev[id(T)] = L.tocsr(), free[:, None], csr_matrix((np.ones(3 * m), (T.T.ravel(), np.tile(np.arange(m), 3))), (n, m)), T
    L, free, I, _ = _ev[id(T)]
    for q in range(k):
        if q % 4 == 0: N = I @ np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-15
        d = L @ X - X; d -= N * (d * N).sum(1, keepdims=True); X = X + d * a * free
    return X
def keys(P, tol=.0006, worst=.0030, most=70):
    """the frames that must be kept so that a straight line between them stays within tol of the rest"""
    n = len(P); K = [0, n - 1] if n > 1 else [0]; seen = {}
    def bad(a, b):
        if (a, b) not in seen:
            f = np.arange(a + 1, b); u = ((f - a) / (b - a))[:, None, None]; d = np.linalg.norm(P[f] - (P[a] * (1 - u) + P[b] * u), axis=2); s = np.maximum(np.percentile(d, 98, axis=1) / tol, d.max(1) / worst); i = s.argmax(); seen[(a, b)] = (float(s[i]), int(f[i]))
        return seen[(a, b)]
    while len(K) < min(n, most):
        K.sort(); w = max((bad(a, b) for a, b in zip(K[:-1], K[1:]) if b - a > 1), default=(0, None))
        if w[0] <= 1: break
        K.append(w[1])
    return sorted(K)
def locate(uvT, P):
    """flat points -> triangle, weights. uvT (m, 3, 2)"""
    c = uvT.mean(1); t = cKDTree(c); _, J = t.query(P, k=16); best = np.zeros(len(P), int); W = np.zeros((len(P), 3)); bs = np.full(len(P), -9.)
    for k in range(J.shape[1]):
        a = uvT[J[:, k]]; d1, d2, q = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0], P - a[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; w1 = (q[:, 0] * d2[:, 1] - q[:, 1] * d2[:, 0]) / det; w2 = (d1[:, 0] * q[:, 1] - d1[:, 1] * q[:, 0]) / det; w = np.stack([1 - w1 - w2, w1, w2], 1); m = w.min(1); g = m > bs; bs[g] = m[g]; best[g] = J[g, k]; W[g] = w[g]
    return best, W, bs
class Seat:
    """points seated on the cage: triangle corners, weights, height, an offset in the cloth's own frame (across, down, out)"""
    def __init__(s, T, uv, sg): s.T, s.uv, s.sg = T, uv, sg; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; s.ac = np.stack([d2[:, 1], -d1[:, 1]], 1) / det[:, None]; s.area = np.abs(det) / 2
    def at(s, tri, W, h, off=None): n = len(tri); o = np.zeros((n, 3)) if off is None else np.asarray(off, float) * (1, s.sg, 1); o = o + np.array([0, 0, 1.]) * np.broadcast_to(np.asarray(h, float), (n,))[:, None]; return dict(i=s.T[tri], w=W, ac=s.ac[tri] * .001, off=o)
def cat(ds): return {k: np.concatenate([d[k] for d in ds]) for k in ds[0]}
FACE, INN, LIN = .0014, -.0035, -.0039
def cloth(sl, seat, fine=22.):
    """the cloth one sees"""
    T, uv, who, n = sl['T'], sl['uv'], sl['who'], len(sl['y']); cy = uv.mean(1)[:, 1] * 100; E = {}
    for t in T[cy > fine]:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E[(min(a, b), max(a, b))] = 0
    first = np.zeros(n, int); first[T.ravel()] = np.repeat(np.arange(len(T)), 3); corner = (T[first] == np.arange(n)[:, None]).astype(float); vt, vw = [first], [corner]; k = n; tri_of = {}
    for q, t in enumerate(T):
        for i in range(3):
            a, b = t[i], t[(i + 1) % 3]; e = (min(a, b), max(a, b))
            if e in E and e not in tri_of: w = np.zeros(3); w[i] = w[(i + 1) % 3] = .5; tri_of[e] = (q, w); E[e] = k; k += 1
    es = sorted(E, key=E.get); vt.append(np.array([tri_of[e][0] for e in es])); vw.append(np.array([tri_of[e][1] for e in es])); F, UV, WHO = [], [], []
    for q, t in enumerate(T):
        m = [E.get((min(t[i], t[(i + 1) % 3]), max(t[i], t[(i + 1) % 3]))) for i in range(3)]; c = uv[q]; mu = [(c[i] + c[(i + 1) % 3]) / 2 for i in range(3)]; s = [x is not None for x in m]; z = sum(s)
        if z == 0: f = [((t[0], c[0]), (t[1], c[1]), (t[2], c[2]))]
        elif z == 3: f = [((t[0], c[0]), (m[0], mu[0]), (m[2], mu[2])), ((m[0], mu[0]), (t[1], c[1]), (m[1], mu[1])), ((m[2], mu[2]), (m[1], mu[1]), (t[2], c[2])), ((m[0], mu[0]), (m[1], mu[1]), (m[2], mu[2]))]
        else:
            r = s.index(True) if z == 1 else (s.index(False) + 1) % 3; g = lambda i: (t[(r + i) % 3], c[(r + i) % 3]); M = lambda i: (m[(r + i) % 3], mu[(r + i) % 3])
            f = [(g(0), M(0), g(2)), (M(0), g(1), g(2))] if z == 1 else [(g(0), M(0), g(2)), (M(0), M(1), g(2)), (M(0), g(1), M(1))]
        for a in f: F.append([p[0] for p in a]); UV.append([p[1] for p in a]); WHO.append(who[q])
    S = [seat.at(np.concatenate(vt), np.concatenate(vw), FACE)]; F, UV, WHO = np.array(F), np.array(UV), np.array(WHO); part = np.zeros(len(F), int)
    # the hem: over the edge, up inside, then the lining. Its columns are the points of the hem line, in order round the arm
    nv = k; hem = {k_: sl['edges'][(k_, 'hem')] for k_ in ('top', 'under')}; colsT = {}
    for pk, pn in ((0, 'top'), (1, 'under')):
        h = hem[pn]; row = []
        for a, b in zip(h[:-1], h[1:]): row += [a, E[(min(a, b), max(a, b))]]
        row.append(h[-1]); row = np.array(row); px = []
        iT = np.where(who == pk)[0]; fl = {}; [fl.setdefault(int(v), uv[q][i]) for q in iT for i, v in enumerate(T[q])]; P = np.array([fl[int(v)] for v in h]); x = np.empty(2 * len(h) - 1); x[::2] = P[:, 0]; x[1::2] = (P[1:, 0] + P[:-1, 0]) / 2; y0 = HEM * .01; prof = [(-.0011, .0009, 0), (-.0019, -.0003, 0), (-.0021, -.0012, 0), (-.0017, -.0024, 0), (-.0007, -.0031, 0), (.0015, INN, 0), (.006, INN, 0), (.013, INN + .0001, 0), (.0205, INN + .0002, 0), (.0207, LIN + .0002, 1), (.0215, LIN - .0003, 1), (.0240, LIN, 1), (.030, LIN + .0003, 1), (.038, -.0032, 1), (.048, -.0024, 1), (.062, -.0022, 1), (.080, -.0022, 1), (.100, -.0022, 1)]; uvT = uv[iT]; prev, pu = row, np.stack([x, np.full(len(x), y0)], 1)
        for d, hh, lin in prof:
            q = np.stack([x, np.full(len(x), y0 - max(d, 0.))], 1); q[:, 0] += (np.interp(y0 - max(d, 0), (y0 - .12, y0), ((-.30 if pk == 0 else .0) * 0, 0))); t_, w_, _ = locate(uvT, q); w_ = np.clip(w_, 0, 1); w_ /= w_.sum(1, keepdims=True); S.append(seat.at(iT[t_], w_, hh, np.stack([0 * x, np.full(len(x), -min(d, 0.)), 0 * x], 1))); cur = np.arange(nv, nv + len(x)); nv += len(x); cu = np.stack([x, np.full(len(x), y0 - d)], 1)
            for i in range(len(x) - 1): F = np.concatenate([F, [[prev[i], prev[i + 1], cur[i + 1]], [prev[i], cur[i + 1], cur[i]]]]) if False else F; colsT.setdefault('F', []).extend([[prev[i], cur[i + 1], prev[i + 1]], [prev[i], cur[i], cur[i + 1]]]); colsT.setdefault('U', []).extend([[pu[i], cu[i + 1], pu[i + 1]], [pu[i], cu[i], cu[i + 1]]]); colsT.setdefault('P', []).extend([lin + 1 if lin else 0] * 2); colsT.setdefault('W', []).extend([pk] * 2)
            prev, pu = cur, cu
    f2, u2 = np.array(colsT['F']), np.array(colsT['U']); 
    if pk is not None:                                                                         # the same turning as the outside
        a = u2[:, 1] - u2[:, 0]; b = u2[:, 2] - u2[:, 0]
    de = {(int(a[i]), int(a[(i + 1) % 3])) for a in F for i in range(3)}; wp = np.array(colsT['W'])
    for pk, pn in ((0, 'top'), (1, 'under')):                                                  # it turns on over the edge with the outside's own winding
        h0 = hem[pn]; a0, b0 = int(h0[0]), E[(min(h0[0], h0[1]), max(h0[0], h0[1]))]; q = wp == pk
        if (a0, b0) not in de: f2[q], u2[q] = f2[q][:, ::-1], u2[q][:, ::-1]
    F = np.concatenate([F, f2]); UV = np.concatenate([UV, u2]); WHO = np.concatenate([WHO, colsT['W']]); part = np.concatenate([part, colsT['P']]); return cat(S), F, UV, WHO, part
def hairs(sl, seat, n, seed, lo=16., lmean=.0014, rad=1.7e-5, pts=3, rim=None):
    """short felted hairs, thick on the forearm, none where nobody looks"""
    rng = np.random.default_rng(seed); uv = sl['uv']; d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; A = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]); cy = uv.mean(1)[:, 1] * 100; p = A * np.interp(cy, [lo - 12, lo, 30, HEM - 3, HEM], [0, .5, .95, 1, 1.6]) * (1 if rim is None else rim); p /= p.sum(); f = rng.choice(len(A), n, p=p); u, v = rng.random((2, n)); q = u + v > 1; u, v = np.where(q, 1 - u, u), np.where(q, 1 - v, v); W = np.stack([1 - u - v, u, v], 1)
    az = rng.normal(np.pi / 2, .9, n); lay = rng.random(n) < .66; el = np.where(lay, rng.normal(.18, .12, n), rng.normal(.85, .32, n)).clip(.02, 1.45); L = rng.gamma(4, lmean / 4, n).clip(.0004, lmean * 2.2); d = np.stack([np.cos(az) * np.cos(el), np.sin(az) * np.cos(el), np.sin(el)], 1); c = rng.normal(size=(n, 3)); c -= d * (c * d).sum(1, keepdims=True); t = np.linspace(0, 1, pts); O = d[:, None] * (L[:, None] * t)[..., None] + c[:, None] * (L[:, None] * t ** 2)[..., None] * .30; O[..., 2] = np.maximum(O[..., 2], -.0001) + FACE - .0001
    s = seat.at(f, W, 0.); r = (rad * rng.lognormal(0, .3, n))[:, None] * np.interp(t, [0, .6, 1], [1, .8, .3])[None]; return dict(i=s['i'], w=s['w'], ac=s['ac'], off=(O.reshape(-1, 3) * (1, seat.sg, 1)), rad=r.ravel(), uv=(uv[f] * W[..., None]).sum(1), who=sl['who'][f], n=n, pts=pts)
def atlas(uv_cm, piece):
    if piece == 'strap': s0, s1 = DT.OX['strap']; return np.stack([(uv_cm[..., 0] + s0) / DT.A_CM, 1 - (uv_cm[..., 1] + s1) / DT.A_CM], -1)
    return np.stack([(uv_cm[..., 0] + DT.OX[piece]) / DT.A_CM, 1 - (uv_cm[..., 1] + DT.OY) / DT.A_CM], -1)
def trims(sl, seat, sg, nz, seed):
    """strap, stitches, button, snow: one mesh. mats: 0 wool, 1 thread, 2 horn, 3 ice, 4 water"""
    rng = np.random.default_rng(seed); uv, who = sl['uv'], sl['who']; S, F, M, U, A = [], [], [], [], []; nv = 0
    def put(piece, flat, off, f, mat, uvm=None, at=None):
        nonlocal nv; pk = 0 if piece != 'under' else 1; iT = np.where(who == pk)[0]; t, w, _ = locate(uv[iT], flat * .01); w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True); S.append(seat.at(iT[t], w, 0., off)); f = f[:, ::-1] if sg < 0 else f; F.append(f + nv); M.append(np.broadcast_to(mat, (len(f),)).astype(int)); u = np.zeros((len(flat), 2)) if uvm is None else uvm; U.append(u[f]); A.append((np.zeros((len(flat), 2)) if at is None else at)[f]); nv += len(flat)
    V, Z, f = TM.strap(); put('top', TM.on_sleeve(V), np.stack([0 * Z, 0 * Z, Z], 1), f, 0, V * .01 + .7, atlas(V, 'strap'))
    for k, (P, O, f, tu) in TM.stitches().items():
        if k == 'strap': put('top', TM.on_sleeve(P), np.stack([-O[:, 1], O[:, 0], O[:, 2]], 1), f, 1, tu)
        else: put(k, P, O, f, 1, tu)
    bV, bF, bp = TM.button(seed=seed); a = rng.uniform(.2, .7) * rng.choice((-1, 1)); R = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); tl = rng.normal(0, .035, 2); bV = bV @ R.T; bV[:, 2] += bV[:, 0] * tl[0] + bV[:, 1] * tl[1] + TM.STRAP_TOP + .0013; c = TM.on_sleeve(np.array([[H.SW, H.SL]])); put('top', np.repeat(c, len(bV), 0), bV, bF, np.where(bp == 1, 1, 2), bV[:, :2] * 1000)
    q = np.where((uv.mean(1)[:, 1] > .10) & (uv.mean(1)[:, 1] < PT.HEM * .01 - .004))[0]; ar = seat.area[q] * np.clip((nz[q] - .62) / .25, 0, 1) ** 1.5
    if ar.sum() > 0:
        for fn, n, m in ((TM.shards, 58, 3), (TM.drops, 7, 4)):
            O, f, g = fn(n, rng); t = rng.choice(q, n, p=ar / ar.sum()); w = rng.dirichlet((1, 1, 1), n); w = w[g]; tr = t[g]; o = O + np.array([0, 0, FACE + (.0005 if m == 3 else .0001)]); S.append(seat.at(tr, w, 0., o)); f = f[:, ::-1] if sg < 0 else f; F.append(f + nv); M.append(np.full(len(f), m)); U.append(np.zeros((len(f), 3, 2))); A.append(np.zeros((len(f), 3, 2))); nv += len(O)
    return cat(S), np.concatenate(F), np.concatenate(M), np.concatenate(U), np.concatenate(A)
if __name__ == '__main__':
    arg = H.arg; z = np.load(G + '/data/poses.npz'); sl = H.sleeve(arg('--h', .50)); tag = arg('--tag', '')
    for s in arg('--side', 'LR'):
        T = sl['T'][:, ::-1] if s == 'L' else sl['T']; uv = sl['uv'][:, ::-1] if s == 'L' else sl['uv']; sm0 = smoother(T, len(sl['y'])); fr_ = np.unique(np.concatenate([sl['hem'], sl['cap']])); sm = lambda x: even(sm0(x), T, uv, len(sl['y']), fr_); BR = z['bone|fore_' + s]; S2 = dict(sl, T=T, uv=uv); sg = -1. if s == 'L' else 1.; seat = Seat(T, uv, sg); out = {}; names = []
        for c in HOLDS + CLIPS:
            p = f'{G}/data/sim_{c}{tag}_{s}.npz'
            if not os.path.exists(p): print('no', p); continue
            X = np.load(p)['X'].astype(float)
            if X.shape[1] != len(sl['y']): print('other mesh, left out:', s, c); continue
            M = BR @ np.linalg.inv(z[f'{c}|fore_{s}'].astype(float)); P = np.stack([sm(x) @ M[i, :3, :3].T + M[i, :3, 3] for i, x in enumerate(X)]); K = keys(P, most=96) if c == 'tea' else keys(P, .0011, .0045, 46); names.append(c); out[f'K_{c}'] = P[K].astype(np.float32); out[f't_{c}'] = z[f'{c}|frames'][K]; print(s, c, len(X), 'frames ->', len(K), 'shapes', flush=True)
        # where the folds have always been: the mean bend of the cloth over all it does; and what faces the sky while the tea is poured
        n = len(sl['y']); e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); Lp = csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)); Lp = ((Lp + Lp.T) > 0).astype(float); Lp = diags(1 / np.asarray(Lp.sum(1)).ravel()) @ Lp; bend = np.zeros(n); up = np.zeros(len(T)); m = 0; rim = np.full(len(T), .07); eye = np.array([.38, -.14, 1.22]) - (.38, 0, .445)                       # most hairs stand where the cloth turns away from their eyes
        for c in names:
            X = np.load(f'{G}/data/sim_{c}{tag}_{s}.npz')['X'].astype(float); st = max(1, len(X) // 12)
            for x in X[::st]:
                x = sm(x); N = WL.normals(x, T); b = ((Lp @ x - x) * N).sum(1); wt = 3. if len(X) == 1 else 1.; bend += b * wt; m += wt
                if c == 'tea': fn = np.cross(x[T[:, 1]] - x[T[:, 0]], x[T[:, 2]] - x[T[:, 0]]); fv = eye - x[T].mean(1); fc = (fn * fv).sum(1) / (np.linalg.norm(fn, axis=1) * np.linalg.norm(fv, axis=1) + 1e-12); rim = np.maximum(rim, np.exp(-(fc / .20) ** 2)); up += fn[:, 2] / (np.linalg.norm(fn, axis=1) + 1e-12) / len(X[::st])
        bend = Lp @ (Lp @ (bend / m)); fold = np.clip(bend / (np.abs(bend).std() * 2.2), -1, 1)
        C, F, UV, WHO, part = cloth(S2, seat); hr = hairs(S2, seat, arg('--hairs', 26000), 5 if s == 'L' else 6, rim=rim); tC, tF, tM, tU, tA = trims(S2, seat, sg, up, 7 if s == 'L' else 8); AT = np.where((WHO == 0)[:, None, None], atlas(UV * 100, 'top'), atlas(UV * 100, 'under'))
        np.savez(f'{G}/data/hands_{s}.npz', names=np.array(names), T=T, F=F, UV=UV, AT=AT, who=WHO, part=part, fold=(fold[C['i']] * C['w']).sum(1), t_F=tF, t_M=tM, t_U=tU, t_A=tA, **{'c_' + k: v for k, v in C.items()}, **{'x_' + k: v for k, v in tC.items()}, **{'h_' + k: v for k, v in hr.items()}, **out); print(s, 'cage', n, 'points', len(T), '| cloth', len(F), 'triangles | trim', len(tF), 'triangles | hairs', hr['n'])
