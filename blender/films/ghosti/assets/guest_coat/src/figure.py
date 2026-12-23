"""figure.py: the whole coat, sewn round the seated guest, under their blanket (system Python, CPU). Bench space, the guest at x = X0 (the nearer seat).
    python figure.py [--h .85] [--dry]  -> data/figure.npz: the settled cloth and one shape per dial (lean_1..3, sip_1..3, breath)"""
import os, sys, time; os.environ.setdefault('NUMBA_NUM_THREADS', '2'); os.environ.setdefault('GUEST_X', '.27'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE); GS = os.path.join(G, '..', 'guest')
import numpy as np, pattern as PT, mesh2d as M2, wool as WL, pv
sys.path.append(os.path.join(GS, 'src')); import body as B
from hands import fold, u_, HOLDS
from scipy.spatial import cKDTree
arg = lambda k, d: type(d)(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
X0 = B.X0; h = arg('--h', .85); BACK = 60.0                                                     # seated: the back of the skirt ends on the seat; the sides are open below the hip
LONG = 4.0                                                                                       # a hand longer in front than the flat draft: seated, its hem lies on the knees
BUT = (12., 26., 40., 54., 68.)                                                                 # the buttons down the front
def cut(c, us):
    """a curve cut at the given fractions of its length"""
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); us = [0.] + list(us) + [1.]; out = []
    for a, b in zip(us[:-1], us[1:]): q = np.linspace(a, b, max(3, int(80 * (b - a)) + 2)) * d[-1]; out.append(np.stack([np.interp(q, d, c[:, k]) for k in (0, 1)], 1))
    return out
def pieces():
    """the left half's pieces with their sewn edges cut where the seams of the neighbours meet them"""
    P = {k: dict(v) for k, v in PT.pieces().items()}; ln = PT.length; T, U, Bk, Fr = P['top'], P['under'], P['back'], P['front']; Fr = dict(Fr, edge=PT.ln(Fr['edge'][0], Fr['edge'][-1] + (0, LONG), 90), hem=Fr['hem'] + (0, LONG), side=PT.ln(Fr['side'][0] + (0, LONG), Fr['side'][-1], 90))
    cap = T['cap']; k0 = cap[:, 1].argmin(); toF, toH = cap[:k0 + 1], cap[k0:]; A, Bb, C = ln(toH), ln(U['cap']), ln(toF); S = A + Bb + C; a1, a2 = A / S, (A + Bb) / S; D, E = ln(Bk['arm']), ln(Fr['arm']); b1 = D / (D + E)
    out = {}
    out['top'] = [('cap_f', toF), ('cap_h', toH), ('hind', T['hind']), ('hem', T['hem']), ('fore', T['fore'])]
    # under: its cap runs fore -> hind in the draft; mirrored it stays in that order
    k = (a2 - b1) / (a2 - a1); uf, uh = cut(U['cap'], [k]); out['under'] = [('cap_f', uf), ('cap_h', uh), ('hind', U['hind']), ('hem', U['hem']), ('fore', U['fore'])]
    ba, bb = cut(Bk['arm'], [a1 / b1]); sd = Bk['side']; q = (BACK - 26.5) / 59.5; side = sd[:max(2, int(len(sd) * q))]; side[-1] = np.array([np.interp(BACK, sd[:, 1], sd[:, 0]), BACK]); out['back'] = [('neck', Bk['neck']), ('shoulder', Bk['shoulder']), ('arm_t', ba), ('arm_u', bb), ('side', side), ('hem', PT.ln(side[-1], (0, BACK), 40)), ('cb', PT.ln((0, BACK), (0, 0), 60))]
    fa, fb = cut(Fr['arm'], [(a2 - b1) / (1 - b1)]); fs = Fr['side'][::-1]; m = np.array([np.interp(27.1 + BACK - 26.5, fs[:, 1], fs[:, 0]), 27.1 + BACK - 26.5]); out['front'] = [('neck', Fr['neck']), ('top', Fr['top']), ('edge', Fr['edge']), ('hem', Fr['hem']), ('vent', PT.ln(Fr['hem'][-1], m, 40)), ('side', PT.ln(m, Fr['side'][-1], 40)), ('arm_u', fa), ('arm_t', fb), ('shoulder', Fr['shoulder'])]
    nb = ln(Bk['neck']) / (ln(Bk['neck']) + ln(Fr['neck'])); c0, c1 = cut(P['collar']['neck'], [nb]); out['collar'] = [('neck_b', c0), ('neck_f', c1), ('end', P['collar']['end']), ('outer', P['collar']['outer']), ('cb', P['collar']['cb'])]; return out
SEW = [('top', 'fore', 'under', 'fore'), ('top', 'hind', 'under', 'hind'), ('top', 'cap_h', 'back', 'arm_t'), ('under', 'cap_h', 'back', 'arm_u'), ('under', 'cap_f', 'front', 'arm_u'), ('top', 'cap_f', 'front', 'arm_t'), ('back', 'side', 'front', 'side'), ('back', 'shoulder', 'front', 'shoulder'), ('collar', 'neck_b', 'back', 'neck'), ('collar', 'neck_f', 'front', 'neck')]
FLIP = {('top', 'cap_h', 'back', 'arm_t'): False, ('under', 'cap_h', 'back', 'arm_u'): True, ('under', 'cap_f', 'front', 'arm_u'): True, ('top', 'cap_f', 'front', 'arm_t'): False, ('back', 'side', 'front', 'side'): True, ('back', 'shoulder', 'front', 'shoulder'): True, ('collar', 'neck_b', 'back', 'neck'): False, ('collar', 'neck_f', 'front', 'neck'): False, ('top', 'fore', 'under', 'fore'): False, ('top', 'hind', 'under', 'hind'): False}
# ------------------------------------------------------------------------------------------------ where each piece starts, round the body
ea, eb = .232, .165                                                                              # the coat's ring round the chest
_t = np.linspace(0, np.pi, 400); _p = np.stack([ea * np.sin(_t), eb * np.cos(_t)], 1); _s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(_p, axis=0), axis=1))]); HALF = _s[-1]
def ring(s):
    """s: 0 at the middle of the back .. 1 at the middle of the front -> x, y"""
    q = np.clip(s, 0, 1.12) * HALF; e = np.maximum(q - HALF, 0); return np.interp(q, _s, _p[:, 0]) - e, np.interp(q, _s, _p[:, 1])
def smooth01(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def place(k, V, arm):
    """flat cm -> 3D for the left half (x >= 0 relative to the guest)"""
    x, y = V[:, 0], V[:, 1]
    if k == 'back': a, b = ring(x / 60.6); z = 1.052 - y * .01; lift = smooth01((3 - y) / 26.) * .5; return np.stack([a * (1 - .08 * lift), .052 + b * (1 - .35 * lift), z + .012 * lift], 1)
    if k == 'front':
        s = (31.0 + 29.6 - x) / 60.6; a, b = ring(s); yf = y * .01; z0 = .652; y0 = 1.076 - z0 + .075; t = np.maximum(yf - y0, 0); z = np.maximum(1.076 - yf * (1.076 - z0) / y0, z0); w = smooth01(t / .16); lift = smooth01((3 - y) / 26.) * .5; xf = x * .01; fx = a * (1 - w) + (xf + .0) * w; fy = (.052 + b * (1 - .30 * lift)) * (1 - w) + (.052 - eb) * w - t; return np.stack([fx, fy, z], 1)
    if k == 'collar':
        s = x / 24.3; r = .078 + .010 * s; th = s * np.pi * .86; up = np.where(y > 0, (PT.STAND - y) * .01, PT.STAND * .01); dn = np.where(y < 0, -y * .01, 0.); r = r + np.where(y < 0, .010 + dn * .55, 0.) ; z = 1.050 + up - dn * .80 - .055 * s ** 2; return np.stack([np.sin(th) * r * 1.05, .064 + np.cos(th) * r, z], 1)
    S, E, W = arm; piece = k; xx = -x if k == 'under' else x; f, b = fold(y); tt = (xx - f) / (b - f); an = np.where(k == 'under', -np.pi * tt, np.pi * tt); r = (b - f) / np.pi * .01
    a, c = u_(E - S), u_(W - E); L1, L2 = np.linalg.norm(E - S), np.linalg.norm(W - E); s = y * .01 + .030; R = .085; flex = np.arccos(np.clip(a @ c, -1, 1)); tl = R * np.tan(flex / 2); arc = R * flex; crook = u_(c - a * (a @ c)); s1, s2 = L1 - tl, L1 - tl + arc; ph = np.clip((s - s1) / R, 0, flex); P = S + a * np.minimum(s, s1)[:, None] + (a[None] * np.sin(ph)[:, None] + crook[None] * (1 - np.cos(ph))[:, None]) * R; d = a[None] * np.cos(ph)[:, None] + crook[None] * np.sin(ph)[:, None]; P = P + d * np.maximum(s - s2, 0)[:, None]; k_ = crook[None] * np.cos(ph)[:, None] - a[None] * np.sin(ph)[:, None]; o = np.cross(k_, d); Q = P + (k_ * np.cos(an)[:, None] + o * np.sin(an)[:, None]) * r[:, None]; Q[:, 2] = np.where(Q[:, 2] < .662, .662 - (.662 - Q[:, 2]) * .06, Q[:, 2]); return Q
def garment():
    P = pieces(); num = {}; ln = PT.length
    for a, e, b, g in SEW: n = max(2, int(round(ln(dict(P[a])[e]) / h))); num[(a, e)] = num[(b, g)] = n
    V, T, ids = {}, {}, {}
    for k, v in P.items():
        n = {e: num.get((k, e), max(2, int(round(ln(c) / h)))) for e, c in v}; V[k], T[k], ids[k] = M2.mesh(v, n, h, seed=3)
    S, E, W = B.arm(1, 0., B.pt('sh', 1), B.cup_at(0.)); arm = tuple(q - (X0, 0, 0) for q in (S, E, W)); order = [(k, s) for k in P for s in (1, -1)]; off, X, Fl, Tr, UV, who = {}, [], [], [], [], []; n = 0
    for i, (k, s) in enumerate(order):
        off[(k, s)] = n; p = place(k, V[k], arm); p = p * (s, 1, 1); p[:, 0] += X0
        if k == 'front': u = smooth01((5. - V[k][:, 0]) / 6.); nrm = np.stack([0 * u, -np.ones_like(u), 0 * u], 1); t = smooth01((V[k][:, 1] - 40) / 8); nrm = nrm * (1 - t)[:, None] + np.array([0, 0, 1.]) * t[:, None]; p = p + nrm * (u * (.0075 if s > 0 else -.0))[:, None]                 # the left front lies over the right one
        t = T[k] if s > 0 else T[k][:, ::-1]; N = WL.normals(p, t); axis = np.array([X0, .055, 0]) if k not in ('top', 'under') else np.array([X0 + s * .205, .03, 0]); d = (p - axis) * (1, 1, 0) if k != 'front' else (p - axis) * (1, 1, 0) * (p[:, 2:] > .68) + np.array([0, 0, 1.]) * (p[:, 2:] <= .68)
        if (N * d).sum() < 0: t = t[:, ::-1]                                                       # every piece turns its face outward
        X.append(p); Fl.append(V[k] * (s, 1)); Tr.append(t + n); UV.append((V[k] * (s, 1))[t] * .01); who += [i] * len(t); n += len(p)
    X, Fl, Tr, UV, who = np.concatenate(X), np.concatenate(Fl), np.concatenate(Tr), np.concatenate(UV), np.array(who); sew = []
    for s in (1, -1):
        for a, e, b, g in SEW: i, j = ids[a][e] + off[(a, s)], ids[b][g] + off[(b, s)]; d0, d1 = (np.linalg.norm(X[i] - X[q], axis=1).sum() for q in (j, j[::-1])); j = j[::-1] if d1 < d0 else j; sew.append(np.stack([i, j], 1))
    for k in ('back', 'collar'): sew.append(np.stack([ids[k]['cb'] + off[(k, 1)], ids[k]['cb'] + off[(k, -1)]], 1))
    sew = np.concatenate(sew); return X, Fl, Tr, UV, who, order, sew, off, ids, V
def weld(X, Fl, T, sew):
    p = np.arange(len(X))
    def f(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for a, b in sew: a, b = f(a), f(b); p[max(a, b)] = min(a, b)
    r = np.array([f(a) for a in range(len(X))]); u, inv = np.unique(r, return_inverse=True); Y = np.zeros((len(u), 3)); c = np.zeros(len(u)); np.add.at(Y, inv, X); np.add.at(c, inv, 1); return Y / c[:, None], T, inv, u
def blanket(tag='_near'):
    z = np.load(GS + f'/data/blanket_mesh{tag}.npz'); m = int(z['dims'][0]) * int(z['dims'][1]); mu, mv = (int(q) for q in z['dims']); g = np.arange(m).reshape(mv, mu); T = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], -1).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], -1).reshape(-1, 3)]); out = {}
    for n in ('base', 'breath', 'lean_1', 'lean_2', 'lean_3', 'sip_1', 'sip_2', 'sip_3'):
        O, I = z['V_' + n][:m].astype(float), z['V_' + n][m:2 * m].astype(float); N = I - O; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; out[n] = (I, N)
    return out
def view(X, T, col, Bk=None, M=None, out=None, extra=()):
    ms = [(X, T, col)]; bn = np.load(GS + '/data/prop_bench.npz'); ms.append((bn['V'], bn['T'], (.30, .19, .11))); BV, BF = B.body_mesh(M, h=.014); ms.append((BV, BF, (.25, .16, .14)))
    return ms
def dress(t):
    """the seam and hem stiffness of every triangle"""
    return t
def bodies(M=None, breath=0.):
    C, wh = B.capsules(M, coat=.0, breath=breath); C = C.astype(float); C[[i for i, w in enumerate(wh) if w == 'legs'], 6:] += .006; C[[i for i, w in enumerate(wh) if w in ('chest', 'spine', 'hips')], 6:] += .004; return C
def patch(V, at, r): return np.where(np.linalg.norm(V - np.array(at), axis=1) < r)[0]
def sim(log=True):
    t0 = time.time(); X, Fl, T, UV, who, order, sew, off, ids, V = garment(); C = bodies(); tf = cKDTree(V['front']); bt = []
    for y in BUT:                                                                                # a button holds a patch of cloth, not a point
        for i in patch(V['front'], (0., y), 1.7): p = V['front'][i]; j = tf.query((-p[0], p[1]))[1]; bt.append((i + off[('front', 1)], j + off[('front', -1)]))
    bt = np.array(bt); cl = WL.Wool(X, T, UV, .002, B=1e-5, ds=0., mu=.1, sub=14, grav=1.0, kc=.03, kw=(300., 300., 20.)); cl.ds = 0.; cl.ties(sew, 0., (.02, .02)); ns = len(sew); cl.ties(bt, .005, (.02, .02)); n0 = 46; print('sewing', len(X), 'points', round(time.time() - t0, 1), 's', flush=True)
    for f in range(n0): k = .015 + .6 * (f / n0) ** 2; cl.LK[:] = k; cl.frame(C, C, damp=.90)
    g = np.linalg.norm(cl.X[sew[:, 0]] - cl.X[sew[:, 1]], axis=1) * 1000; print('seams closed to mm', np.percentile(g, (50, 95, 100)).round(1), round(time.time() - t0, 1), 's', flush=True); shots = [pic(cl.X, T, who)] if '--pics' in sys.argv else []
    Y, _, inv, u = weld(cl.X, Fl, T, sew); Tw = inv[T]; n = len(Y); kind = np.array([order[q][0] for q in who]); side = np.array([order[q][1] for q in who]); c = UV.mean(1) * 100; c[:, 0] *= side; st, hv = np.ones(len(T)), np.ones(len(T)); hem = np.where(np.isin(kind, ('top', 'under')), PT.HEM - c[:, 1], np.where(kind == 'front', 87.2 + LONG - c[:, 1], 99)); st = np.maximum(st, 1 + 2.4 * np.clip((5 - hem) / 1.8, 0, 1)); hv = np.where(hem < 4, 2., hv); fe = np.where(kind == 'front', c[:, 0] + 3.6, 99); st = np.maximum(st, 1 + 1.6 * np.clip((9 - fe) / 2, 0, 1)); hv = np.where(fe < 8, 1.8, hv); col = kind == 'collar'; st = np.where(col, np.where(np.abs(c[:, 1]) < .7, .15, 2.2), st); hv = np.where(col, 1.8, hv)
    cl = WL.Wool(Y, Tw, UV, np.full(n, .0022), stiff=st, heavy=hv, B=3.5e-5, ds=.0070, mu=.14, sub=24, kc=.012)
    for k, s_ in order:                                                                          # long threads, piece by piece
        i0 = off[(k, s_)]; P = V[k]; tr = cKDTree(P)
        for dv in ((0, 8.), (0, 22.), (8., 0)): d, j = tr.query(P - dv); ok = d < h * .8; a, b = np.where(ok)[0], j[ok]; cl.ties(np.stack([inv[a + i0], inv[b + i0]], 1), np.linalg.norm(P[a] - P[b], axis=1) * .01, (.85, 0.))
    cl.ties(inv[bt], .0065, (.7, .7)); bl = blanket(); inn = lambda n0, n1: (bl[n0][0][BQ], bl[n1][0][BQ], bl[n0][1][BQ], bl[n1][1][BQ], .0006); BQ = np.where(bl['base'][0][:, 2] > .40)[0]; far = lambda q, d: (q[0] - q[2] * d, q[1] - q[3] * d, q[2], q[3], q[4]); kw = dict(gz=.4465, zbox=(-.75, .75, -.222, .212))
    N = 56
    for f in range(N): cl.frame(C, C, damp=.96, **kw)
    for f in range(16): cl.frame(C, C, damp=.93, Q=far(inn('base', 'base'), .030 * (1 - (f + 1) / 16)), **kw)                       # the blanket is drawn close over it
    for f in range(44): cl.frame(C, C, damp=.95 if f < 24 else .90, Q=inn('base', 'base'), **kw)
    cl.mu = .35
    shots += [pic(cl.X, Tw, who)] if '--pics' in sys.argv else []; print('draped', round(time.time() - t0, 1), 's; moving mm/s', round(float(np.percentile(np.linalg.norm(cl.V, axis=1), 95)) * 1000), flush=True); D = dict(base=cl.X.copy(), T=Tw, UV=UV, who=who, inv=inv, u=u, Fl=Fl, order=np.array([f'{k}{"L" if s_ > 0 else "R"}' for k, s_ in order]), but=inv[bt], butf=bt)
    np.savez(G + '/data/figure.npz', **D)
    def go(stops, sec, rest):
        cl.X[:] = D['base']; cl.V[:] = 0; prev, pn, Cp = {}, 'base', C
        for tag, ps in stops:
            m, r = int(sec * 24), int(rest * 24)
            for f in range(m + r):
                e0, e = (B.ease(min(1., (f + q) / m)) for q in (0, 1)); mixd = lambda e: {k: prev.get(k, 0.) * (1 - e) + ps.get(k, 0.) * e for k in set(prev) | set(ps)}; q = mixd(e); Cn = bodies(B.pose(**q), q.get('breath', 0.)); A0, A1 = inn(pn, tag)[0], inn(pn, tag)[1]; N0, N1 = inn(pn, tag)[2], inn(pn, tag)[3]; cl.frame(Cp, Cn, damp=None if f < m else .92, Q=(A0 + (A1 - A0) * e0, A0 + (A1 - A0) * e, N0, N1 if e > .5 else N0, .0006), **kw); Cp = Cn
            D[tag] = cl.X.copy(); prev, pn = ps, tag; print(tag, round(time.time() - t0, 1), 's moved mm', (np.percentile(np.linalg.norm(D[tag] - D['base'], axis=1), (50, 95, 100)) * 1000).round(), flush=True)
        if '--pics' in sys.argv: shots.append(pic(cl.X, Tw, who, B.pose(**prev)))
        np.savez(G + '/data/figure.npz', **D)
    if '--still' not in sys.argv: go([('sip_1', dict(sip=.34)), ('sip_2', dict(sip=.67)), ('sip_3', dict(sip=1.))], .8, .5); go([('lean_1', dict(lean=.34)), ('lean_2', dict(lean=.67)), ('lean_3', dict(lean=1.))], .8, .5); go([('breath', dict(breath=1.))], .8, .5)
    return cl, D, shots, C
def skin(M=None, h=.010):
    from skimage.measure import marching_cubes
    C = bodies(M); lo, hi = np.minimum(C[:, :3], C[:, 3:6]).min(0) - .15, np.maximum(C[:, :3], C[:, 3:6]).max(0) + .15; n = np.ceil((hi - lo) / h).astype(int); V, F, _, _ = marching_cubes(B._grid(lo, n, h, C, .012), 0.0); return V * h + lo, F[:, ::-1]
COLS = np.array([(.10, .135, .185), (.125, .16, .21), (.105, .14, .19), (.115, .15, .20), (.13, .165, .215)])
def pic(X, T, who, M=None, body=True, vs=((1.3, -1.7, 1.35), (.0, -.14 + .055, 1.62), (-1.2, 1.7, 1.35))):
    bn = np.load(GS + '/data/prop_bench.npz'); ms = [(X, T[who // 2 == q], COLS[q % 5]) for q in range(who.max() // 2 + 1)] + [(bn['V'], bn['T'], (.30, .19, .11))]; BV, BF = skin(M); ms.append((BV, BF, (.25, .16, .14))); return [pv.shot(ms, (X0 + e[0], e[1], e[2]), (X0, -.12, .74) if i != 1 else (X0, -.30, .62), 48 if i != 1 else 34, (760, 600), up=(0, 0, 1) if i != 1 else (0, -1, 0)) for i, e in enumerate(vs)]
if __name__ == '__main__':
    from scipy.spatial import cKDTree
    cl, D, shots, C = sim(); pv.sheet([q for s in shots for q in s], G + '/tmp/fig1.jpg', 3) if shots else None
