"""prep_figure.py (system Python): the whole coat for the figure -> data/fig_parts.npz: the body of the coat (thick cloth, soft rims), split at the waist so that the lap can stay when the rest is hidden; its stitching and
five horn buttons; the two sleeves on the forearm's bone with their shapes along the sip; the trousers and boots under it all"""
import os, sys; ARGV = sys.argv[1:]; os.environ.setdefault('GUEST_X', '.27'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE); sys.argv = [sys.argv[0]]
import numpy as np, figure as F, hands as H, wool as WL, trim as TM, pattern as PT, detail as DT, prep_hands as PH
from scipy.spatial import cKDTree
OUT, IN = .0017, -.0019; SL_ = H.sleeve()
class Flat:
    """places on one flat piece -> the cage's triangles"""
    def __init__(s, T, uv, tri): s.tri, s.uv = tri, uv[tri]
    def at(s, P): t, w, _ = PH.locate(s.uv, np.asarray(P, float)); w = np.clip(w, 0, 1); return s.tri[t], w / w.sum(1, keepdims=True)
def thick(T, uv, who, sel, seat, n):
    """cloth with two faces and a rolled rim wherever it ends. -> seat arrays, faces, uv per corner, which piece, edge mask"""
    t = T[sel]; u = uv[sel]; ids = np.where(sel)[0]; used = np.unique(t); m = np.full(n, -1); m[used] = np.arange(len(used)); k = len(used); first = np.zeros(n, int); first[T[sel].ravel()] = np.repeat(ids, 3); tr = first[used]; w = (T[tr] == used[:, None]).astype(float); S = [seat.at(tr, w, OUT), seat.at(tr, w, IN)]; Fc = [m[t], m[t][:, ::-1] + k]; U = [u, u[:, ::-1]]; Wh = [who[sel], who[sel]]; P = [np.zeros(len(t), int), np.ones(len(t), int)]
    ed = {}
    for q, a in enumerate(t):
        for i in range(3): e = (a[i], a[(i + 1) % 3]); ed.setdefault((min(e), max(e)), []).append((q, i))
    rim = [v[0] for v in ed.values() if len(v) == 1]; nx = {}
    for q, i in rim: a, b = t[q][i], t[q][(i + 1) % 3]; d = u[q][(i + 1) % 3] - u[q][i]; o = np.array([d[1], -d[0]]); c = u[q].mean(0) - u[q][i]; o = -o if o @ c > 0 else o; o = o / (np.linalg.norm(o) + 1e-12); [nx.setdefault(v, []).append((o, ids[q], j)) for v, j in ((a, i), (b, (i + 1) % 3))]
    rv = sorted(nx); rid = {v: j for j, v in enumerate(rv)}; base = 2 * k; nr = len(rv); prof = [(.0010, .0013), (.0016, .0003), (.0016, -.0006), (.0010, -.0015)]
    for d, h in prof: o = np.array([np.append(H.u_(sum(q[0] for q in nx[v])) * d, 0) for v in rv]); tq = np.array([nx[v][0][1] for v in rv]); ww = np.array([np.eye(3)[nx[v][0][2]] for v in rv]); S.append(seat.at(tq, ww, h, o))
    f, uu, wh = [], [], []
    for q, i in rim:
        a, b = t[q][i], t[q][(i + 1) % 3]; ua, ub = u[q][i], u[q][(i + 1) % 3]; row = [(m[a], m[b])] + [(base + r * nr + rid[a], base + r * nr + rid[b]) for r in range(len(prof))] + [(m[a] + k, m[b] + k)]
        for (p0, p1), (r0, r1) in zip(row[:-1], row[1:]): f += [(p0, r0, p1), (p1, r0, r1)]; uu += [(ua, ua, ub), (ub, ua, ub)]; wh += [who[ids[q]]] * 2
    Fc.append(np.array(f)); U.append(np.array(uu)); Wh.append(np.array(wh)); P.append(np.zeros(len(f), int)); S = PH.cat(S); rimv = np.zeros(len(S['i'])); rimv[base:] = 1.; rimv[m[rv]] = .6; return S, np.concatenate(Fc), np.concatenate(U), np.concatenate(Wh), np.concatenate(P), rimv
def smooth_shapes(d, T, names):
    sm = PH.smoother(T, len(d['base']), 3); return {n: sm(d[n].astype(float)) for n in names}
def sat_in(T, uv, who, order, n):
    """the creases that sitting leaves across the fronts of a heavy coat: soft pulls from the hip toward the fork, rolls behind the knee. metres, one value per point of the cage"""
    P = np.zeros((n, 2)); S_ = np.zeros(n)
    for i, o in enumerate(order):
        if o.startswith('front'): q = who == i; [P.__setitem__(T[q][:, k], uv[q][:, k] * 100) for k in range(3)]; [S_.__setitem__(T[q][:, k], 1 if o.endswith('L') else -1) for k in range(3)]
    h = np.zeros(n)
    for sd in (1, -1):
        rng = np.random.default_rng(31 + sd); m = S_ == sd; x, y = P[m, 0] * sd, P[m, 1]; g = np.zeros(m.sum())
        for q in range(34):
            k = rng.random(); cy = rng.normal(53, 3.5) if k < .45 else (rng.normal(79, 4) if k < .7 else rng.uniform(56, 78)); cx = rng.uniform(3, 27); ph = rng.normal(.38 if cy < 60 else -.10, .22); L = rng.uniform(5, 13); w = rng.uniform(.9, 1.7); A = rng.uniform(.0012, .0036) * (1. if k < .7 else .6); u, v = (x - cx) * np.cos(ph) + (y - cy) * np.sin(ph), -(x - cx) * np.sin(ph) + (y - cy) * np.cos(ph); v = v - rng.normal(0, .010) * u ** 2; tp = np.clip(1 - (u / L) ** 2, 0, 1) ** 1.4; g += A * tp * (np.exp(-(v / w) ** 2) - .55 * np.exp(-((np.abs(v) - 1.7 * w) / (1.1 * w)) ** 2))
        h[m] = g * np.clip((y - 40) / 6, 0, 1) * np.clip((91.2 - y) / 4, 0, 1) * np.clip((x + 3.6) / 3, .25, 1)
    return PH.smoother(T, n, 1, .5, .5)(h[:, None])[:, 0]
def swept(x0, T, n, frames, only, most=.045, soft=3, more=0.):
    """the lap gives way to both sleeves, wherever they pass on these frames"""
    x = x0.copy(); off = np.array([.38, 0, .445]) - (.38 - F.X0, 0, 0); sm = PH.smoother(T, n, 1, .7, .7); A = []; more = more if np.ndim(more) else np.full(n, float(more))
    for s in 'LR':
        q = np.load(f'{G}/data/sim_tea_{s}.npz'); X = q['X']; s0 = PH.smoother(q['T'], X.shape[1]); fx = np.unique(np.concatenate([SL_['hem'], SL_['cap']]))
        for f in frames:
            S = PH.even(s0(X[f].astype(float)), q['T'], SL_['uv'][:, ::-1] if s == 'R' else SL_['uv'], X.shape[1], fx) + off; tr = cKDTree(S); near = tr.query(x[only], distance_upper_bound=.07)[0] < .07
            if near.any(): A.append((tr, S, -WL.normals(S, q['T']), only[near]))
    far = 0
    for it in range(46):
        far = 0
        for tr, S, N, on in A:
            dd, j = tr.query(x[on], k=5, distance_upper_bound=.05); ok = np.isfinite(dd[:, 0]); j = np.where(np.isfinite(dd), j, 0); sg = ((x[on][:, None] - S[j]) * N[j]).sum(2); sg = np.where(np.isfinite(dd), sg, 9.).min(1); need = np.zeros(n); need[on] = np.where(ok, np.maximum(.0064 + more[on] - sg, 0), 0); need = np.where(need > most, 0, need); far = max(far, float(need.max()))
            if need.max() <= 0: continue
            nn = np.zeros((n, 3)); nn[on] = N[j[:, 0]]; r = nn * (1, 1, .8) + np.array([0, 0, -.45]); r /= np.linalg.norm(r, axis=1, keepdims=True); D = r * need[:, None] * .75; e = D.copy()
            for _ in range(soft): e = np.where((need > 0)[:, None], D, sm(e) * (.88 if soft < 5 else .96))
            x = x + e
        if far < 8e-4: break
    x[:, 2] = np.maximum(x[:, 2], .4485); return x, far
def tea_lap(B0, T, uv, who, order, n):
    """their own eyes look down past the chest (it is not in the picture): what stands up in front of the belly lies back over the hips instead, and gives way where the right arm rests"""
    x = B0.copy(); z0 = .668; s_ = np.maximum(x[:, 2] - z0, 0); w = np.clip(s_ / .05, 0, 1); rng = np.random.default_rng(12); y = x[:, 1] + s_ * .97; bump = .006 * np.sin(x[:, 0] * 31 + y * 17 + 1) + .004 * np.sin(x[:, 0] * 53 - y * 29 + 2) + .003 * np.sin(y * 71 + x[:, 0] * 22); side = np.clip((np.abs(x[:, 0] - F.X0) - .17) / .06, 0, 1); x = np.stack([x[:, 0], y, np.minimum(x[:, 2], z0) + (bump - .015 * np.clip(s_ / .2, 0, 1) - .05 * side) * w], 1)
    q = np.load(G + '/data/sim_tea_R.npz'); sl = H.sleeve(); off = np.array([.38, 0, .445]) - (.38 - F.X0, 0, 0); tr = q['T'][:, ::-1]; sm = PH.smoother(T, n, 1, .7, .7)
    for it in range(30):                                                                        # the sleeve of the right arm, as it lies during the pour
        far = 0
        for f in (30, 70, 100):
            S = q['X'][f].astype(float) + off; N = -WL.normals(S, q['T']); E, W, Sh = (q[k][f] + off for k in 'EWS'); d = np.array([WL._near(x, np.concatenate([a, b, [ra, rb]])) for a, b, ra, rb in ((Sh, E, .066, .064), (E, W, .062, .052))])[:, 0]; k = d.argmin(0); dm = d.min(0); need = np.maximum(.006 - dm, 0); far = max(far, need.max())
            if need.max() <= 0: continue
            a = np.where((k == 0)[:, None], Sh, E); b = np.where((k == 0)[:, None], E, W); t = np.clip(((x - a) * (b - a)).sum(1) / ((b - a) ** 2).sum(1), 0, 1); r = x - a - (b - a) * t[:, None]; r[:, 2] = np.minimum(r[:, 2], 0) - .02; r = r / (np.linalg.norm(r, axis=1, keepdims=True) + 1e-9); D = r * need[:, None] * .7; e = D.copy()
            for _ in range(4): e = np.where((need > 0)[:, None], D, sm(e) * .9)
            x = x + e
        if far < 5e-4: break
    for it in range(24):                                                                        # and its real folds
        far = 0
        for f in (12, 40, 70, 92, 104):
            S = q['X'][f].astype(float) + off; N = -WL.normals(S, q['T']); dd, j = cKDTree(S).query(x, k=5); s2 = ((x[:, None] - S[j]) * N[j]).sum(2).min(1); need = np.where(dd[:, 0] < .035, np.maximum(.0062 - s2, 0), 0); far = max(far, float(need.max()))
            if need.max() <= 0: continue
            r = N[j[:, 0]] * (1, 1, .6) + np.array([0, 0, -.25]); r /= np.linalg.norm(r, axis=1, keepdims=True); D = r * need[:, None] * .8; e = D.copy()
            for _ in range(3): e = np.where((need > 0)[:, None], D, sm(e) * .88)
            x = x + e
        if far < 8e-4: break
    x[:, 2] = np.maximum(x[:, 2], .4485); print('tea lap: still inside the sleeve by', round(float(far) * 1000, 1), 'mm'); return x
if __name__ == '__main__':
    d = dict(np.load(G + '/data/figure.npz')); T, uv, who = d['T'], d['UV'], d['who']; n = len(d['base']); order = [str(o) for o in d['order']]; sl = np.array([o.startswith(('top', 'under')) for o in order])[who]; N = np.cross(d['base'][T[:, 1]] - d['base'][T[:, 0]], d['base'][T[:, 2]] - d['base'][T[:, 0]]); out = {}
    # each piece keeps its own turning; the seat's frame needs to know whether its flat x, y, out are right- or left-handed
    a = uv[:, 1] - uv[:, 0]; b = uv[:, 2] - uv[:, 0]; hand = np.sign(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]); seat = PH.Seat(T, uv, 1.); at0 = seat.at
    def at(tri, W, h, off=None): s = np.stack([np.ones(len(tri)), hand[tri], np.ones(len(tri))], 1); return at0(tri, W, h, None if off is None else np.asarray(off) * s)
    seat.at = at; names = ['base', 'lean_1', 'lean_2', 'lean_3', 'breath']; X = smooth_shapes(d, T, names); X.update({k: X['base'].copy() for k in ('sip_1', 'sip_2', 'sip_3')}); BL = F.blanket(); L_ = PH.smoother(T, n, 1, .7, .7)
    for k in X:                                                                                # under the blanket in every state: what would stand out through it lies down beneath it
        I, Nb = BL[k]; tr = cKDTree(I); w0 = 0
        for it in range(14):
            x = X[k]; dd, j = tr.query(x, k=4); q = ((x[:, None] - I[j]) * Nb[j]).sum(2); s_ = q.min(1); near = dd[:, 0] < (.045 if it < 6 else .02); need = np.where(near & (s_ < .0045), .0045 - s_, 0.); w0 = max(w0, float(need.max()))
            if need.max() < 1e-4: break
            D_ = Nb[j[:, 0]] * need[:, None]; m_ = need > 0; e = D_.copy()
            for _ in range(5): e = np.where(m_[:, None], D_, L_(e) * .92)
            X[k] = x + e
        print(k, 'pressed in by at most', round(w0 * 1000, 1), 'mm')
    X['tea'] = tea_lap(X['base'], T, uv, who, order, n); lt = G + '/data/lap_tea.npz'; sm2 = PH.smoother(T, n, 2); lz = np.load(lt) if os.path.exists(lt) else None; X['tea'] = sm2(lz['X']) if lz is not None else X['tea']; fsel = np.unique(T[np.array([o.startswith('front') for o in order])[who] & (uv.mean(1)[:, 1] > .33)]); crs = sat_in(T, uv, who, order, n); X['tea'], _ = swept(X['tea'], T, n, [14, 30, 50, 70], fsel, more=np.maximum(crs, 0))
    if lz is not None and 'M' in lz.files:                                                     # and as the arms pass over it: a few frames of the moving cloth, straight lines between them
        fz = lz['f']; K = [k for k in range(len(fz)) if fz[k] in (5532, 5536) or (5538 <= fz[k] <= 5594 and fz[k] % 2 == 0)]; w_ = []
        for k in K: X[f'tea_{int(fz[k])}'], v = swept(sm2(lz['M'][k].astype(float)), T, n, [int(fz[k]) - 5461], fsel, .032, 9, np.maximum(crs, 0)); w_.append(round(v * 1000, 1))
        print('the lap gives way:', len(K), 'shapes; left inside, mm:', w_)
    [out.__setitem__('X_' + k, v.astype(np.float32)) for k, v in X.items()]
    cy = uv.mean(1)[:, 1] * 100; front = np.array([o.startswith('front') for o in order])[who]; lap = front & (cy > 33.0); body = ~sl & ~lap; out['T'] = T[~sl]
    for nm, sel in (('body', body), ('lap', lap)):                                             # P: the facing down the front edge and the turned hem are the coat's own wool, the rest inside is lining; on the lap, where a fold may turn over under their eyes, it is wool on both sides
        S, Fc, U, Wh, P, rv = thick(T, uv, who, sel, seat, n); c_ = U.mean(1) * 100; f_ = np.array([o.startswith('front') for o in order])[Wh]; e_ = np.where(np.array([o.endswith('L') for o in order])[Wh], c_[:, 0], -c_[:, 0]) + 3.6; P = np.where((f_ & (e_ < 11.)) | (c_[:, 1] > 87.2 + F.LONG - 4.2), 0, P) if nm == 'body' else 0 * P; S['off'][:, 2] += (crs[S['i']] * S['w']).sum(1); out.update({f'{nm}_{k}': v for k, v in S.items()}); out[f'{nm}_F'], out[f'{nm}_U'], out[f'{nm}_P'], out[f'{nm}_rim'] = Fc, U + (Wh[:, None, None] * np.array([.37, .11])), P, rv; print(nm, len(S['i']), 'points', len(Fc), 'triangles')
    # stitching: two rows down each front edge and along the hem, and the hem of the back is out of sight
    L87 = float(PT.length(dict(PT.body()[1])['edge'])); S, Fs, Us, M, Hi = [], [], [], [], []; nv = 0; pc = {o: i for i, o in enumerate(order)}; fr = dict(F.pieces()['front'])
    def put(o, places, offs, f, mat, u=None):
        global nv; sg = 1 if o.endswith('L') else -1; fl = Flat(T, uv, np.where(who == pc[o])[0]); tri, w = fl.at(places * (sg, 1) * .01); S.append(seat.at(tri, w, (crs[T[tri]] * w).sum(1), offs * (sg, 1, 1))); f = f if hand[tri[0]] * sg > 0 else f; g = f if (hand[tri[0]] > 0) == (sg > 0) else f[:, ::-1]; g = g[:, ::-1] if sg < 0 else g; Fs.append(g + nv); Us.append((np.zeros((len(places), 2)) if u is None else u)[f if True else g]); M.append(np.broadcast_to(mat, (len(f),)).astype(int)); Hi.append(np.full(len(f), float(np.mean(places[:, 1])) < 36.)); nv += len(places)
    rng = np.random.default_rng(3); t = np.array([0, .10, .30, .70, .90, 1.]); lift = np.array([-.60, -.24, -.07, -.07, -.24, -.60]) * 1e-3; e = fr['edge']; hm = fr['hem']
    def off(c, q): g = np.gradient(c, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); return c + np.stack([g[:, 1], -g[:, 0]], 1) * q
    for o in ('frontL', 'frontR'):
        C_, O_, F_, V_ = [], [], [], []; kk = 0
        for c, q, y0 in ((e, .2, 47.), (e, .8, 47.), (hm, 3.0, 0.), (hm, 3.6, 0.)):
            r = off(c, q); m = int(PT.length(r) / DT.STITCH); z = PT.resample(r, m * 4)
            for i in range(m):
                a_, b_ = z[i * 4], z[i * 4 + 4]
                if a_[1] < y0: continue
                Cc = np.zeros((6, 3)); Cc[:, :2] = a_ + (b_ - a_) * (.03 + .94 * t[:, None]) + rng.normal(0, .012, 2); Cc[:, 2] = OUT + lift; p, of, f = TM.tube(Cc, np.repeat((b_ - a_)[None], 6, 0), np.full(6, .00022), 3); C_.append(p); O_.append(of); F_.append(f + kk); V_.append(np.stack([np.repeat(t * 3.4 + rng.random() * 9, 3), np.tile((np.arange(3) + .5) / 3, 6)], 1)); kk += len(p)
        put(o, np.concatenate(C_), np.concatenate(O_), np.concatenate(F_), 1, np.concatenate(V_))
    for i, y in enumerate(F.BUT):
        bV, bF, bp = TM.button(R=.0135, seed=20 + i, k=2.6 if y > 45 else 4.); an = rng.uniform(-1, 1); R = np.array([[np.cos(an), -np.sin(an), 0], [np.sin(an), np.cos(an), 0], [0, 0, 1]]); bV = bV @ R.T; bV[:, 2] += OUT + .0012 + bV[:, 0] * rng.normal(0, .04) + bV[:, 1] * rng.normal(0, .04); put('frontL', np.repeat([[0., y]], len(bV), 0), bV, bF, np.where(bp == 1, 1, 2), bV[:, :2] * 1000)
    S = PH.cat(S); out.update({f'trim_{k}': v for k, v in S.items()}); out['trim_F'], out['trim_U'], out['trim_M'], out['trim_hi'] = np.concatenate(Fs), np.concatenate(Us), np.concatenate(M), np.concatenate(Hi); ty = (np.concatenate([np.full(len(f), 0) for f in Fs])); print('stitches and buttons', len(out['trim_F']), 'triangles')
    # the sleeves
    R = np.load(G + '/data/figrig.npz'); sm = None
    for s in 'LR':
        q = np.load(f'{G}/data/fsleeve_{s}.npz'); sv = H.sleeve(.80, True, False); Ts = sv['T'][:, ::-1] if s == 'L' else sv['T']; us = sv['uv'][:, ::-1] if s == 'L' else sv['uv']; sg = -1. if s == 'L' else 1.; st = PH.Seat(Ts, us, sg); f = PH.smoother(Ts, len(sv['y'])); Br = R['near|rest|fore_' + s]; P = []
        for x, u in zip(q['X'].astype(float), q['U']):
            i = min(int(round(float(u) * 25)), 25); u0 = i / 25; Bm = R[f'sip_{u0:.2f}|fore_{s}']
            if abs(u0 - u) > 1e-4: j = min(i + 1, 25) if u > u0 else max(i - 1, 0); w = abs(u - u0) * 25; B2 = R[f'sip_{j / 25:.2f}|fore_{s}']; Bm = Bm * (1 - w) + B2 * w; U_, _, Vt = np.linalg.svd(Bm[:3, :3]); Bm[:3, :3] = U_ @ Vt
            A = Br @ np.linalg.inv(Bm); P.append(f(x) @ A[:3, :3].T + A[:3, 3])
        S2 = dict(sv, T=Ts, uv=us); C, Fc, U, Wh, pt = PH.cloth(S2, st, fine=53.5); V, Z, fs = TM.strap(.5); bV, bF, bp = TM.button(seed=9 if s == 'L' else 10, k=3.); iT = np.where(sv['who'] == 0)[0]; Ss, Ff, Mm = [], [], []; k = 0
        for pl, of, ff, mt in ((TM.on_sleeve(V), np.stack([0 * Z, 0 * Z, Z], 1), fs, np.zeros(len(fs), int)), (np.repeat(TM.on_sleeve(np.array([[H.SW, H.SL]])), len(bV), 0), bV + (0, 0, TM.STRAP_TOP + .001), bF, np.where(bp == 1, 1, 2))): tt, w, _ = PH.locate(us[iT], pl * .01); w = np.clip(w, 0, 1); w /= w.sum(1, keepdims=True); Ss.append(st.at(iT[tt], w, 0., of)); Ff.append((ff[:, ::-1] if s == 'L' else ff) + k); Mm.append(mt); k += len(pl)
        Ss = PH.cat(Ss); out.update({f'arm{s}_T': Ts, f'arm{s}_X': np.array(P, np.float32), f'arm{s}_u': q['U'], f'arm{s}_F': Fc, f'arm{s}_U': U, f'arm{s}_who': Wh, f'arm{s}_P': pt, f'atr{s}_F': np.concatenate(Ff), f'atr{s}_M': np.concatenate(Mm)}, **{f'arm{s}_{a_}': v for a_, v in C.items()}, **{f'atr{s}_{a_}': v for a_, v in Ss.items()}); print('sleeve', s, len(Fc), '+', len(out[f'atr{s}_F']), 'triangles', len(P), 'shapes')
    # trousers and boots
    from skimage.measure import marching_cubes
    C, wh = B_ = F.B.capsules(coat=.0); g = [i for i, w in enumerate(wh) if w == 'legs']; C = C[g].astype(float); C[:, 6:] += .002; lo, hi = np.minimum(C[:, :3], C[:, 3:6]).min(0) - .14, np.maximum(C[:, :3], C[:, 3:6]).max(0) + .14; hs = .0115; D = F.B._grid(lo, np.ceil((hi - lo) / hs).astype(int), hs, C, .02); V, Fl, _, _ = marching_cubes(D, 0.0); V = V * hs + lo; Fl = Fl[:, ::-1]; nr = WL.normals(V, Fl); sd = np.sign(V[:, 0] - F.X0); r = V.copy()
    y, z = V[:, 1], V[:, 2]; kn = np.exp(-(((y + .46) / .10) ** 2 + ((z - .53) / .12) ** 2)); sh = np.clip((.50 - z) / .1, 0, 1) * np.clip((z - .16) / .05, 0, 1); an = np.arctan2(V[:, 0] - F.X0 - sd * .108, -(y + .46)); rng = np.random.default_rng(4); w = np.zeros(len(V))
    for k in range(9): f_ = rng.uniform(16, 40); w += np.sin(z * f_ + 1.6 * np.sin(an * 1. + rng.random() * 6) + rng.random() * 6 + y * f_ * .7) * rng.uniform(.4, 1.) / 9
    w = np.where(w > 0, w * 1.6, w * .8); V = V + nr * (w * (.0060 * sh + .0045 * kn + .0025) + .004 * np.exp(-((z - .235) / .03) ** 2))[:, None]; lp = X['base'][np.unique(T[lap])]; NL = WL.normals(X['base'], T)[np.unique(T[lap])]; tl = cKDTree(lp)
    for it in range(12):                                                                       # beneath the coat, never through it
        dd, j = tl.query(V); up_ = np.where((NL[j] * (V - np.array([F.X0, 0, 0]) - 0)).sum(1, keepdims=True) > -9, NL[j], NL[j]); s2 = ((V - lp[j]) * up_).sum(1); need = np.where(dd < .035, np.maximum(s2 + .0065, 0), 0); V = V - up_ * need[:, None]
        if need.max() < 2e-4: break
    print('knees kept under the coat, last push mm', round(float(need.max()) * 1000, 2)); vis = V[Fl].mean(1)[:, 1] < -.40; Fl = Fl[vis]; u_v = np.unique(Fl); mp = np.full(len(V), -1); mp[u_v] = np.arange(len(u_v)); V, Fl = V[u_v], mp[Fl]; out['legs_V'], out['legs_F'], out['legs_M'] = V.astype(np.float32), Fl, (V[Fl].mean(1)[:, 2] < .205).astype(int); print('legs', len(Fl))
    np.savez(G + '/data/fig_parts.npz', **out); print('saved')
