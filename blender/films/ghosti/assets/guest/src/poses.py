"""poses.py: the five holds. Everything is written in the frame of what is held (the cup's or the pot's: metres, Z up; +R = the guest's right, +F = away from them), and solved for the LEFT-hand model
(the right hand is its mirror image). python poses.py [names] -> data/poses.npz + a contact sheet"""
import os, sys, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import kgraph, ksolve as Q, mitten as M
from view import view, tri, sheet, capsule_mesh
R, F, U = np.array([-1., 0, 0]), np.array([0, -1., 0]), np.array([0, 0, 1.])                                  # the guest looks along -Y
n1 = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def frame(side, fingers, dorsal, at, touch=(0, 80, -16)):
    """wrist matrix (metres) of a hand whose fingers point along `fingers`, whose back looks along `dorsal`, whose point `touch` (hand space, mm) is at `at`.
    Columns: hand x (toward the thumb for the left hand), y (fingers), z (back). For the right hand the model is mirrored in x."""
    y = n1(fingers); z = np.asarray(dorsal, float); z = n1(z - y * (z @ y)); x = np.cross(y, z) * (1 if side == 'L' else -1); A = np.eye(4); A[:3, :3] = np.stack([x, y, z], 1); A[:3, 3] = np.asarray(at, float) - A[:3, :3] @ (np.asarray(touch, float) * .001); return A
mirror = lambda side, v: np.asarray(v, float) * ((1, 1, 1) if side == 'L' else (-1, 1, 1))
def dirv(yaw, pitch=0):
    """a direction in the guest's view: yaw degrees to their right of straight ahead, pitch up"""
    a, b = np.radians(yaw), np.radians(pitch); return (F * np.cos(a) + R * np.sin(a)) * np.cos(b) + U * np.sin(b)
def poses():
    P = {}
    # the cup held in both hands: palms on its sides, the fingers round the far side, the thumbs on the near side
    c = np.array([0, 0, .034]); q = {}
    for s, m in (('L', -1), ('R', 1)):
        a = np.radians(-19); con = c + (R * m * np.cos(a) + F * np.sin(a)) * .0375 - U * .019; q[s] = dict(W=frame(s, dirv(-m * 13, 3), R * m * .92 - U * .36 - F * .06, con, (4, 88, -16.8)), p=dict(f1=36, f2=46, t_in=45, t_out=-30, t2=-6, t2_in=30), fit=dict(free=('f1', 'f2', 't_in', 't_out', 't2_in'), thumb=np.array([34, 42, -44.]), touch=(1, 2, 4, 5, 7, 8)))
    P['offer'] = dict(hands=q, prop='cup', elbow=dict(L=-R * .175 - F * .32 - U * .165, R=R * .175 - F * .32 - U * .165))
    # letting go: the hands have opened like a book and drawn a little back
    q = {}
    for s, m in (('L', -1), ('R', 1)): q[s] = dict(W=frame(s, dirv(m * 8, 14), R * m * .84 - U * .54 - F * .05, c + R * m * .080 - F * .014 - U * .026, (4, 90, -16.5)), p=dict(f1=16, f2=22, t_in=20, t_out=-14, t2=-6, t2_in=8))
    P['open'] = dict(hands=q, prop='cup', elbow=P['offer']['elbow'])
    # the pot: its handle toward the guest's right hand, the spout away to the left; pot axes: X toward the spout
    yaw = -52; sx = dirv(yaw); sy = np.cross(U, sx); pot = np.eye(4); pot[:3, :3] = np.stack([sx, sy, U], 1); T = lambda x, y, z: sx * x + sy * y + U * z; q = {}
    # right: the palm against the side of the handle, the thumb over its top, the fingers along the belly
    q['R'] = dict(W=frame('R', T(.80, -.60, -.02), T(-.60, -.80, .16), T(-.092, -.0085, .058), (6, 62, -17)), p=dict(f1=16, f2=30, t_in=40, t_out=-22, t2=-6, t2_in=6), fit=dict(free=('f1', 'f2', 't_in', 't_out', 't2_in'), touch=(2, 5, 8, 15)))
    # left: the palm over the knob, the fingers down over the lid
    q['L'] = dict(W=frame('L', dirv(56, -13), U * .93 - R * .10 + F * .20, np.array([0, 0, .1125]), (0, 136, -14.5)), p=dict(f1=9, f2=30, t_in=34, t_out=2, t2=0, t2_in=16), fit=dict(free=('f1', 'f2', 't_in', 't2_in'), touch=(4, 5, 8)))
    P['hold_pot'] = dict(hands=q, prop='pot', prop_M=pot, elbow=dict(L=-R * .33 - F * .20 + U * .02, R=R * .24 - F * .25 - U * .05))
    # resting in the lap, the left over the right
    q = dict(R=dict(W=frame('R', dirv(-58, -4), U * .985 + F * .1, np.array([0, 0, .0]) + R * .012 - F * .004, (0, 95, -17)), p=dict(f1=9, f2=13, t_in=-26, t_out=-2, t2_in=-4)), L=dict(W=frame('L', dirv(52, -9), U * .97 + F * .16, np.array([0, 0, .0440]) - R * .010 + F * .006, (0, 98, -17)), p=dict(f1=27, f2=20, t_in=-16, t_out=-10, t2_in=0)))
    P['rest'] = dict(hands=q, prop='lap', elbow=dict(L=-R * .21 - F * .20 + U * .05, R=R * .21 - F * .20 + U * .05))
    for v in P.values():
        for s, h in v['hands'].items(): W = h['W']; d = v['elbow'][s] - W[:3, 3]; h['p']['fore'] = tuple(W[:3, :3].T @ n1(d)); h['bend'] = np.degrees(np.arccos(np.clip(-h['p']['fore'][1], -1, 1)))
    return P
def weights(k, X):
    """how much of each bone (hand, block1, block2, thumb1, thumb2, fore) each corner follows, smoothed over the fabric"""
    n = len(X); W = np.zeros((n, 6)); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); part = np.zeros(n, int) - 1; row = np.zeros(n)
    for s in k.S:
        for c in ('bl', 'br', 'tl', 'tr'):
            if s['part'] == 6 or part[s[c]] != 6: part[s[c]] = s['part'] if s['part'] in (4, 6) or part[s[c]] in (-1,) else part[s[c]]; row[s[c]] = s['row']
    y = X[:, 1]; a, b = ss(74, 110, y), ss(120, 154, y); W[:, 0] = 1 - a; W[:, 1] = a * (1 - b); W[:, 2] = a * b; f = ss(10, -22, y); W[:, 5] = f; W[:, 0] *= 1 - f
    g = part == 4; e = ss(12, 60, y[g]); W[g] = 0; W[g, 0] = 1 - e; W[g, 3] = e; t = part == 6; W[t] = 0; W[t, 4] = 1; keep = t & (row > 103)
    A = k.arrays()['E']; 
    for it in range(34):
        S = np.zeros_like(W); c = np.zeros(n); np.add.at(S, A[:, 0], W[A[:, 1]]); np.add.at(S, A[:, 1], W[A[:, 0]]); np.add.at(c, A[:, 0], 1); np.add.at(c, A[:, 1], 1); N = .5 * W + .5 * S / c[:, None]; N[keep] = W[keep]; W = N
    W[W < .004] = 0; return W / W.sum(1, keepdims=True)
ANG = ('f1', 'f2', 's1', 't_in', 't_out', 't_twist', 't2', 't2_in')
BONES = ('hand', 'block1', 'block2', 'thumb1', 'thumb2')
def skin(X, W, p):
    M_ = Q.bones(p); R0 = Q.bones(M.REST); A = np.zeros((len(X), 3, 4))
    for i, b in enumerate(BONES): Rr, tr = R0[b]; Rp, tp = M_[b]; Rm = Rp @ Rr.T; A += W[:, i, None, None] * np.concatenate([Rm, (tp - Rm @ tr)[:, None]], 1)
    A += W[:, 5, None, None] * np.concatenate([Q.fore_R(p), np.zeros((3, 1))], 1); return A
apply = lambda A, X: np.einsum('nij,nj->ni', A[:, :, :3], X) + A[:, :, 3]
def unskin(A, Y): return np.einsum('nij,nj->ni', np.linalg.inv(A[:, :, :3]), Y - A[:, :, 3])
def prop_grid(name, h, W, prop_M=None):
    g = np.load(f'{G}/data/prop_{name}.npz'); A = np.linalg.inv(np.eye(4) if prop_M is None else prop_M) @ W; A = A.copy(); A[:3, :3] = A[:3, :3]; A[:3, 3] *= 1000; return (g['D'] * 1000).astype(np.float32), A[:3], g['lo'].astype(float) * 1000, float(g['h']) * 1000
def gsd(g, X):
    D, A, lo, h = g; P = ((X @ A[:, :3].T + A[:, 3]) - lo) / h; i = np.floor(P).astype(int); ok = ((i >= 0) & (i < np.array(D.shape) - 1)).all(1); out = np.full(len(X), 40.); i, f = i[ok], (P - i)[ok]; v = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): v = v + D[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    out[ok] = v; return out
def fit(p, g, free, thumb=None, touch=(), wool=3.2, keep=.012, plane=None):
    """closes the hand on what it holds: free = the joints that may move; thumb = where its tip wants to be (hand space, mm); touch = which finger capsules should reach the surface"""
    from scipy.optimize import minimize
    x0 = np.array([p.get(q, 0.) for q in free]); ts = np.linspace(0, 1, 7)
    def cost(x, full=False):
        q = dict(p, **dict(zip(free, x))); C = Q.capsules(q, fore=False); P = (C[:, None, :3] * (1 - ts)[None, :, None] + C[:, None, 3:6] * ts[None, :, None]); r = C[:, None, 6] * (1 - ts) + C[:, None, 7] * ts; d = gsd(g, P.reshape(-1, 3)).reshape(P.shape[:2]) - r - wool; c = (np.minimum(d, 0) ** 2).sum() * .5 + keep * ((x - x0) ** 2).sum()
        if plane is not None: c += (np.minimum(P @ plane[:3] + plane[3] - r - 2.6, 0) ** 2).sum() * .5
        for t in touch: c += 1.2 * np.clip(np.abs(d[t]).min(), 0, 12) ** 2
        if thumb is not None: c += .06 * ((C[14, 3:6] - thumb) ** 2).sum()
        return (c, d) if full else c
    o = minimize(cost, x0, method='Nelder-Mead', options=dict(maxiter=900, xatol=.1, fatol=.01)); p.update({q: float(v) for q, v in zip(free, o.x)}); c, d = cost(o.x, True); print('  fit', {q: round(p[q]) for q in free}, 'deepest', d.min().round(1), 'mm'); return p
def fit_all(P):
    """capsules: 0..11 = palm, block1, block2 of index, middle, ring, little; 12 = heel; 13 = thumb's root; 14 = its middle ... (see ksolve.capsules)"""
    for nm, z in P.items():
        if z['prop'] == 'lap' or nm == 'open': continue
        for s, h in z['hands'].items():
            if 'fit' in h:
                f = dict(h['fit']); W = h['W']
                if nm == 'offer': m = -1 if s == 'L' else 1; n = W[:3, :3].T @ (R * m); f['plane'] = np.append(n, (W[:3, 3] @ (R * m)) * 1000)      # each stays on its own side
                fit(h['p'], prop_grid(z['prop'], None, W, z.get('prop_M')), **f)
    return P
if __name__ == '__main__':
    k = kgraph.mitten(); X0 = np.load(G + '/data/mitten_rest.npz')['X']; W = weights(k, X0); T, I = tri(k.F); C = M.colours(k, I); P = poses(); names = [a for a in sys.argv[1:] if a in P] or list(P); P = fit_all({q: P[q] for q in names}); out = dict(W=W); shots = []; fast = '--fast' in sys.argv
    for nm in names:
        pz = P[nm]; ms = []; t0 = time.time(); pr = pz['prop']
        if pr != 'lap': g = np.load(f'{G}/data/prop_{pr}.npz'); PM = pz.get('prop_M', np.eye(4)); ms.append((g['V'] @ PM[:3, :3].T + PM[:3, 3], g['T'], (.42, .50, .58)))
        other = None
        for s in ('R', 'L'):
            h = pz['hands'][s]; A = skin(X0, W, h['p']); X = apply(A, X0); kw = {}
            if pr != 'lap': kw['grid'] = prop_grid(pr, None, h['W'], pz.get('prop_M'))
            props = []
            Wi = np.linalg.inv(h['W']); pk = []; at_ = lambda q: (Wi @ np.append(q, 1))[:3] * 1000
            if other is not None:
                for c in other[:-4]: props.append(np.concatenate([at_(c[:3]), at_(c[3:6]), c[6:] + 2.6])); pk.append(0)
            if pr == 'lap': props.append(np.concatenate([at_(np.array([0, 0, -.07])), at_(np.array([0, 0, -.0135])), [260, 260]])); pk.append(1)
            Y = M.dress(k, h['p'], X, its=60 if fast else 900, grow=1, s0=1.0, props=props or None, pk=pk or None, damp=.86, fr=.45, **kw) if not '--raw' in sys.argv else X
            cp = Q.capsules(h['p']); Wm = h['W']; other = [np.concatenate([(Wm @ np.append(c[:3] * .001, 1))[:3], (Wm @ np.append(c[3:6] * .001, 1))[:3], c[6:]]) for c in cp]; V = (Y * .001) @ Wm[:3, :3].T + Wm[:3, 3]; TT = T if s == 'L' else T[:, ::-1]; ms.append((V, TT, C)); out[f'{nm}_{s}'] = unskin(A, Y) - X0; out[f'{nm}_{s}_pose'] = Y
            for c in cp[-4:]:
                v, t = capsule_mesh(c); ms.append(((v * .001) @ Wm[:3, :3].T + Wm[:3, 3], t, (.16, .19, .24)))
        print(nm, round(time.time() - t0, 1), 's  wrist bend', {s: round(pz['hands'][s]['bend']) for s in 'LR'}, 'corrective mm', {s: np.abs(out[f'{nm}_{s}']).max().round(1) for s in 'LR'})
        at = np.array([0, 0, .05]); eye = at - F * .30 + U * .44
        shots += [view(ms, eye, at, 42, (640, 480)), view(ms, at + F * .42 + U * .12 - R * .12, at, 42, (640, 480)), view(ms, at + U * .5 - F * .01, at, 42, (640, 480), up=F), view(ms, at - R * .45 + U * .08 - F * .05, at, 42, (640, 480))]
        if '--raw' not in sys.argv:
            z = {q: out[q] for q in out if q.startswith(nm + '_') or q == 'W'}
            for s in 'LR': h = pz['hands'][s]; z[f'M_{s}'] = h['W']; z[f'p_{s}'] = np.array([h['p'].get(q, 0.) for q in ANG]); z[f'fore_{s}'] = np.array(h['p']['fore']); z[f'elbow_{s}'] = pz['elbow'][s]
            z['prop_M'] = pz.get('prop_M', np.eye(4)); np.savez(f'{G}/data/pose_{nm}.npz', **z)
    sheet(shots, G + f'/tmp/poses_{names[0]}.jpg', 4)
