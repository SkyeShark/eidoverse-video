"""prep.py: the solved shot -> what Blender needs: the cages frame by frame (coat, two sleeves, two mittens) and, for the coat's body, the thick cloth, stitches and buttons that sit on its cage.
The sleeves' fine cloth (seams, strap, button, hairs) is the one made for guest_coat; here it only gets new cages, read off the one garment by its flat pattern. -> data/parts.npz"""
import os, sys; os.environ['GUEST_X'] = '.38'; HERE = os.path.dirname(os.path.abspath(__file__)); FPV = os.path.dirname(HERE); GUEST = os.path.dirname(FPV); CO = os.path.join(GUEST, '..', 'guest_coat'); sys.path[:0] = [HERE, os.path.join(GUEST, 'src'), os.path.join(CO, 'src')]
import numpy as np
import act as A
ARGV = sys.argv[1:]; sys.argv = sys.argv[:1]
import prep_figure as PF, prep_hands as PH, figure as F, hands as H, wool as WL, trim as TM, pattern as PT, detail as DT
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
F.LONG, F.BUT = -22., (12., 26., 40., 54.)                                                    # a short coat here: it ends on the lap. The long one's skirts folded through each other when they turn to the side
OUT, IN = PF.OUT, PF.IN; i0 = A.F0 - A.PRE; out = {}
d = dict(np.load(FPV + '/data/coat.npz')); o = dict(np.load(FPV + '/data/act.npz')); T, uv, who = d['T'], d['UV'], d['who']; X = d['X'].astype(float); n = X.shape[1]; order = [str(q) for q in d['order']]
# ------------------------------------------------------------------------------------------------ the garment itself: evenly woven, no tremble
sm = PH.smoother(T, n, 3); X = np.stack([sm(x) for x in X]); j0 = np.linalg.norm(np.diff(X[i0:], 3, axis=0), axis=2) * 1000; X = gaussian_filter1d(X, 1.15, axis=0, mode='nearest')[i0:]; j1 = np.linalg.norm(np.diff(X, 3, axis=0), axis=2) * 1000; print('coat, how its motion changes (mm per frame^3): 99 % under', np.percentile(j0, 99).round(1), '->', np.percentile(j1, 99).round(1), 'worst', j0.max().round(1), '->', j1.max().round(1), flush=True); out['X_coat'] = X.astype(np.float32); base = X[0]
sl = np.array([q.startswith(('top', 'under')) for q in order])[who]; a, b = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; hand = np.sign(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]); seat = PH.Seat(T, uv, 1.); at0 = seat.at
def at(tri, W, h, off=None): s = np.stack([np.ones(len(tri)), hand[tri], np.ones(len(tri))], 1); return at0(tri, W, h, None if off is None else np.asarray(off) * s)
seat.at = at; crs = PF.sat_in(T, uv, who, order, n); body = ~sl; out['T'] = T[body]; S, Fc, U, Wh, P, rv = PF.thick(T, uv, who, body, seat, n); c_ = U.mean(1) * 100; f_ = np.array([q.startswith('front') for q in order])[Wh]; e_ = np.where(np.array([q.endswith('L') for q in order])[Wh], c_[:, 0], -c_[:, 0]) + 3.6
P = np.where((f_ & (e_ < 11.)) | (c_[:, 1] > 87.2 + F.LONG - 4.2) | np.isin(Wh, [i for i, q in enumerate(order) if q.startswith('collar')]), 0, P); S['off'][:, 2] += (crs[S['i']] * S['w']).sum(1); out.update({f'body_{k}': v for k, v in S.items()}); out['body_F'], out['body_U'], out['body_P'], out['body_rim'] = Fc, U + (Wh[:, None, None] * np.array([.37, .11])), P, rv; print('body of the coat', len(Fc), 'triangles', flush=True)
# ---- stitches down both front edges and along the hem, five horn buttons (prep_figure.py's own way of sewing them on)
S, Fs, Us, M = [], [], [], []; nv = 0; pc = {q: i for i, q in enumerate(order)}; fr = dict(F.pieces()['front'])
def put(q, places, offs, f, mat, u=None):
    global nv; sg = 1 if q.endswith('L') else -1; fl = PF.Flat(T, uv, np.where(who == pc[q])[0]); tri, w = fl.at(places * (sg, 1) * .01); S.append(seat.at(tri, w, (crs[T[tri]] * w).sum(1), offs * (sg, 1, 1))); g = f if (hand[tri[0]] > 0) == (sg > 0) else f[:, ::-1]; g = g[:, ::-1] if sg < 0 else g; Fs.append(g + nv); Us.append((np.zeros((len(places), 2)) if u is None else u)[g]); M.append(np.broadcast_to(mat, (len(f),)).astype(int)); nv += len(places)
rng = np.random.default_rng(3); t = np.array([0, .10, .30, .70, .90, 1.]); lift = np.array([-.60, -.24, -.07, -.07, -.24, -.60]) * 1e-3; e, hm = fr['edge'], fr['hem']
def off(c, q): g = np.gradient(c, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); return c + np.stack([g[:, 1], -g[:, 0]], 1) * q
for q in ('frontL', 'frontR'):
    C_, O_, F_, V_ = [], [], [], []; kk = 0
    for c, w_, y0 in ((e, .2, 2.), (e, .8, 2.), (hm, 3.0, 0.), (hm, 3.6, 0.)):
        r = off(c, w_); m = int(PT.length(r) / DT.STITCH); z = PT.resample(r, m * 4)
        for i in range(m):
            a_, b_ = z[i * 4], z[i * 4 + 4]
            if a_[1] < y0: continue
            Cc = np.zeros((6, 3)); Cc[:, :2] = a_ + (b_ - a_) * (.03 + .94 * t[:, None]) + rng.normal(0, .012, 2); Cc[:, 2] = OUT + lift; p, of, f = TM.tube(Cc, np.repeat((b_ - a_)[None], 6, 0), np.full(6, .00022), 3); C_.append(p); O_.append(of); F_.append(f + kk); V_.append(np.stack([np.repeat(t * 3.4 + rng.random() * 9, 3), np.tile((np.arange(3) + .5) / 3, 6)], 1)); kk += len(p)
    put(q, np.concatenate(C_), np.concatenate(O_), np.concatenate(F_), 1, np.concatenate(V_))
for i, y in enumerate(F.BUT):
    bV, bF, bp = TM.button(R=.0135, seed=20 + i, k=2.6); an = rng.uniform(-1, 1); R = np.array([[np.cos(an), -np.sin(an), 0], [np.sin(an), np.cos(an), 0], [0, 0, 1]]); bV = bV @ R.T; bV[:, 2] += OUT + .0012 + bV[:, 0] * rng.normal(0, .04) + bV[:, 1] * rng.normal(0, .04); put('frontL', np.repeat([[0., y]], len(bV), 0), bV, bF, np.where(bp == 1, 1, 2), bV[:, :2] * 1000)
S = PH.cat(S); out.update({f'trim_{k}': v for k, v in S.items()}); out['trim_F'], out['trim_U'], out['trim_M'] = np.concatenate(Fs), np.concatenate(Us), np.concatenate(M); print('stitches and buttons', len(out['trim_F']), 'triangles', flush=True)
# ------------------------------------------------------------------------------------------------ the sleeves: the fine cages of guest_coat, laid on the garment by the pattern they share
SL = H.sleeve(); m = len(SL['y']); flat, piece = SL['flat'], SL['piece']; cu = {k: dict(PT.pieces()[k])['cap'] for k in ('top', 'under')}
for s, sg in (('L', 1), ('R', -1)):
    Ts = SL['T'][:, ::-1] if s == 'L' else SL['T']; us = SL['uv'][:, ::-1] if s == 'L' else SL['uv']; I, W = np.zeros((m, 3), int), np.zeros((m, 3)); above = np.zeros(m)
    for pk, k in enumerate(('top', 'under')):
        q = np.where(piece == pk)[0]; tri = np.where(who == pc[k + s])[0]; P = flat[q].copy(); c = cu[k]; i_ = np.argsort(c[:, 0]); yc = np.interp(P[:, 0], c[i_, 0], c[i_, 1]); above[q] = yc - P[:, 1]; P[:, 1] = np.maximum(P[:, 1], yc + .02); tt, w, _ = PH.locate(uv[tri], P * (sg, 1) * .01); w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True); I[q] = T[tri[tt]]; W[q] = w
    sm = PH.smoother(Ts, m, 2); fx = np.unique(np.concatenate([SL['hem'], np.where(above > 0)[0]])); C = np.empty((len(X), m, 3), np.float32); dn = np.where(above > .0)[0]; tr = cKDTree(flat[above <= 0]); lo = np.where(above <= 0)[0]
    for f in range(len(X)):
        x = (X[f][I] * W[:, :, None]).sum(1); x = PH.even(sm(x), Ts, us, m, fx, 8)
        if len(dn):                                                                             # what lies above the armhole seam slips in under the shoulder
            N = WL.normals(x, Ts); j = tr.query(flat[dn] + [0, 1.4])[1]; g = x[dn] - x[lo[j]]; g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9; h = np.minimum(above[dn], 1.4) * .01; x[dn] = x[dn] + g * h[:, None] - N[dn] * np.minimum(h * .6 + .0025, .0055)[:, None]
        C[f] = x
    out['X_sleeve_' + s] = C; out['above_' + s] = above.astype(np.float32); print('sleeve', s, 'laid on;', int((above > 1.4).sum()), 'of', m, 'points lie past the seam and go', flush=True)
# ---- the jumper under the coat: what one sees in the cuff when they reach
na, nr = 28, 20; an = np.linspace(0, 2 * np.pi, na, endpoint=False); ts = np.linspace(0, 1, nr)
for s in 'LR':
    J = np.empty((len(X), na * nr, 3), np.float32)
    for f in range(len(X)):
        i = f + i0; E, W = o['E_' + s][i], o['W_' + s][i]; w = W[:3, 3]; ax = (E - w) / np.linalg.norm(E - w); xx = W[:3, 0] - ax * (W[:3, 0] @ ax); xx /= np.linalg.norm(xx); zz_ = np.cross(ax, xx); L = np.linalg.norm(E - w)
        for k, t_ in enumerate(ts): d_ = .040 + (L - .055) * t_; rib = 1 + .010 * np.sin(k * 2.6); ra, rb = np.interp(t_, (0, .18, 1), (.0275, .0300, .0400)) * rib, np.interp(t_, (0, .18, 1), (.0195, .0245, .0370)) * rib; J[f, k * na:(k + 1) * na] = w + ax * d_ + np.cos(an)[:, None] * xx * ra + np.sin(an)[:, None] * zz_ * rb
    out['X_jumper_' + s] = J
out['jumper_F'] = np.array([(k * na + j, k * na + (j + 1) % na, (k + 1) * na + (j + 1) % na, (k + 1) * na + j) for k in range(nr - 1) for j in range(na)])
z = np.load(FPV + '/data/mitts.npz')
from scipy.ndimage import minimum_filter
def under(P, s, gap, least=.014, part=1.):
    """wherever the coat's sleeve lies over the forearm, the soft things under it (the mitten's cuff, the jumper) stay under it: their distance from the arm's axis is held below the sleeve's"""
    K = np.ones(P.shape[:2]); C = out['X_sleeve_' + s].astype(float); ok = out['above_' + s] <= 0; Pol = []
    for f in range(len(P)):
        i = f + i0; E, W = o['E_' + s][i], o['W_' + s][i]; w = W[:3, 3]; ax = (E - w) / np.linalg.norm(E - w); xx = W[:3, 0] - ax * (W[:3, 0] @ ax); xx /= np.linalg.norm(xx); zz_ = np.cross(ax, xx); B = np.stack([xx, zz_, ax], 1)
        q = (C[f][ok] - w) @ B; q = q[(q[:, 2] > -.07) & (q[:, 2] < .16)]; R = np.full((47, 28), 9.); np.minimum.at(R, (((q[:, 2] + .07) / .005).astype(int).clip(0, 46), (np.arctan2(q[:, 1], q[:, 0]) / (2 * np.pi) * 28).astype(int) % 28), np.hypot(q[:, 0], q[:, 1])); R = minimum_filter(R, (3, 3), mode=('nearest', 'wrap'))
        p = (P[f] - w) @ B; r = np.hypot(p[:, 0], p[:, 1]) + 1e-9; it = ((p[:, 2] + .07) / .005).astype(int); on = (it >= 0) & (it < 47); L = np.full(len(p), 9.); L[on] = R[it[on], (np.arctan2(p[on, 1], p[on, 0]) / (2 * np.pi) * 28).astype(int) % 28]; K[f] = np.clip(np.maximum(L - gap, least) / r, .2, 1.); Pol.append((w, B, p))
    K = 1 - (1 - K) * part; Ks = np.minimum(K, gaussian_filter1d(minimum_filter(K, (3, 1)), 1.0, axis=0, mode='nearest')); Q_ = np.empty_like(P, dtype=np.float32); far = 0.
    for f, (w, B, p) in enumerate(Pol): g = p * np.stack([Ks[f], Ks[f], np.ones(len(p))], 1); far = max(far, float(np.linalg.norm(g - p, axis=1).max())); Q_[f] = g @ B.T + w
    print('under the sleeve', s, 'gave way by at most', round(far * 1000, 1), 'mm'); return Q_
cuff = np.clip((14. - np.load(GUEST + '/data/mitten_rest.npz')['X'][:, 1]) / 16., 0, 1)                                              # only the cuff gives way, not the hand (millimetres from the wrist)
import heel, kgraph; from view import tri as tri_; span = heel.spanner(np.load(GUEST + '/data/mitten_rest.npz')['X'], tri_(kgraph.mitten().F)[0], np.array([25., 16., -9.]), 26., 54., 120)                                                       # (no bare thumb joint under the wool: heel.py)
for s in 'LR': out['X_mitt_' + s] = under(np.stack([span(c) for c in z['cage_' + s][i0:].astype(float)]), s, .0052, part=cuff); out['X_jumper_' + s] = under(out['X_jumper_' + s].astype(float), s, .0075, .012)
# ------------------------------------------------------------------------------------------------ the trousers and boots, whole this time: their thighs show where the coat opens
from skimage.measure import marching_cubes
C, wh = F.B.capsules(coat=.0); C = C[[i for i, w in enumerate(wh) if w == 'legs']].astype(float); C[:, 6:] += .001; lo, hi = np.minimum(C[:, :3], C[:, 3:6]).min(0) - .14, np.maximum(C[:, :3], C[:, 3:6]).max(0) + .14; hs = .0075; D = F.B._grid(lo, np.ceil((hi - lo) / hs).astype(int), hs, C, .02); V, Fl, _, _ = marching_cubes(D, 0.0); V = V * hs + lo; Fl = Fl[:, ::-1]; nr = WL.normals(V, Fl); sd = np.sign(V[:, 0] - F.X0); y, zz = V[:, 1], V[:, 2]
kn = np.exp(-(((y + .46) / .10) ** 2 + ((zz - .53) / .12) ** 2)); sh = np.clip((.50 - zz) / .1, 0, 1) * np.clip((zz - .16) / .05, 0, 1); th = np.clip((-y) / .1, 0, 1) * np.clip((zz - .45) / .05, 0, 1); an = np.arctan2(V[:, 0] - F.X0 - sd * .108, -(y + .46)); rng = np.random.default_rng(4); w = np.zeros(len(V)); w2 = np.zeros(len(V))
for k in range(9): f_ = rng.uniform(16, 40); w += np.sin(zz * f_ + 1.6 * np.sin(an + rng.random() * 6) + rng.random() * 6 + y * f_ * .7) * rng.uniform(.4, 1.) / 9; g_ = rng.uniform(14, 34); w2 += np.sin(y * g_ + 1.8 * np.sin((V[:, 0] - F.X0) * rng.uniform(16, 30) + rng.random() * 6) + rng.random() * 6) * rng.uniform(.4, 1.) / 9
w = np.where(w > 0, w * 1.6, w * .8); V = V + nr * (w * (.0060 * sh + .0045 * kn + .0025) + w2 * .0045 * th + .004 * np.exp(-((zz - .235) / .03) ** 2))[:, None]; G_ = o['M_legs'][0]; V = V @ G_[:3, :3].T + G_[:3, 3]
nr = WL.normals(V, Fl); idb = np.unique(T[body]); need = np.zeros(len(V)); Ls = PH.smoother(Fl, len(V), 1, .6, .6)
for f in range(0, len(X), 12):                                                                  # beneath the coat, never through it: how deep, over the whole shot; then that depth is spread over the cloth, so that no single point is pulled out
    Nb = WL.normals(X[f], T)[idb]; dd, j = cKDTree(X[f][idb]).query(V); s2 = ((V - X[f][idb][j]) * Nb[j]).sum(1); ok = (dd < .022) & ((nr * Nb[j]).sum(1) > .35); need = np.maximum(need, np.where(ok & (s2 > -.006), np.minimum(s2 + .006, .016), 0))
w_ = need.copy()
for _ in range(14): w_ = np.maximum(Ls(w_[:, None])[:, 0], need * .9)
for _ in range(5): w_ = Ls(w_[:, None])[:, 0]
V = PH.smoother(Fl, len(V), 5)(V - nr * w_[:, None]); print('trousers pushed in by at most', round(float(w_.max()) * 1000, 1), 'mm')
out['legs_V'], out['legs_F'], out['legs_M'] = V.astype(np.float32), Fl, ((V[Fl].mean(1)[:, 2]) < .205).astype(int); print('legs', len(Fl))
np.savez(FPV + '/data/parts.npz', **out); print('saved', round(os.path.getsize(FPV + '/data/parts.npz') / 1e6), 'MB')
