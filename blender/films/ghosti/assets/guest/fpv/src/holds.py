"""holds.py: how the two mittens hold the cup, the pot's handle, the lap; solved again for the guest's own view. The old holds let both thumbs stand up over the rim like ears.
Everything in the frame of what is held (metres, z up): F = away from the guest, R = their right. The hand model is the LEFT hand's (millimetres); the right hand is its mirror image.
    python holds.py [cup pot lap] -> data/holds.npz + looks"""
import os, sys, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); FPV = os.path.dirname(HERE); GUEST = os.path.dirname(FPV); sys.path[:0] = [HERE, os.path.join(GUEST, 'src'), os.path.join(GUEST, '..', 'guest_coat', 'src')]
import kgraph, ksolve as Q, mitten as M, poses as PS, see as pv
from view import tri, capsule_mesh
from scipy.optimize import minimize
F, R, U = np.array([0., 1, 0]), np.array([1., 0, 0]), np.array([0, 0, 1.])                          # here the guest looks along +Y; act.py turns it to where they really look
ANG = PS.ANG; TIP = 4.0                                                                             # mm: the thumb fills its knitting to the very end
# ---- a fuller thumb end than the old one had: the knitting there stood empty and drew to a point
_caps = Q.capsules
def capsules(p, fore=True):
    C = _caps(p, fore); i = 15; a, b = C[i, :3], C[i, 3:6]; d = (b - a) / (np.linalg.norm(b - a) + 1e-9); C[i, 3:6] = b + d * TIP; C[i, 6:] = (11.3, 10.6); C[14, 6:] = (12.2, 11.3); return C
Q.capsules = capsules
rot = Q.rot
def frame(side, fingers, dorsal, at, touch): return PS.frame(side, fingers, dorsal, at, touch)
def dist(g, W, p, ts=np.linspace(0, 1, 9)):
    """each part of the hand against the thing: millimetres of room between its flesh and the surface, along the part"""
    C = Q.capsules(p, fore=False); P = C[:, None, :3] * (1 - ts)[None, :, None] + C[:, None, 3:6] * ts[None, :, None]; r = C[:, None, 6] * (1 - ts) + C[:, None, 7] * ts; w = (P * .001) @ W[:3, :3].T + W[:3, 3]; D, lo, h = g; q = (w - lo) / h; i = np.floor(q).astype(int); ok = ((i >= 0) & (i < np.array(D.shape) - 1)).all(-1); d = np.full(P.shape[:2], 60.); j = i[ok]; f = q[ok] - j; v = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): v = v + D[j[:, 0] + a, j[:, 1] + b, j[:, 2] + c] * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    d[ok] = v * 1000; return d - r, w, r
LIM = dict(f1=(12, 62), f2=(16, 72), s1=(-8, 8), t_in=(-30, 74), t_out=(-44, 12), t2=(-26, 14), t2_in=(-4, 46))                                     # how far a hand's joints go without strain
PARTS = dict(index=(1, 2), middle=(4, 5), ring=(7, 8), little=(10, 11), palm=(0, 3, 6, 9), thumb=(14, 15))
def grid(name):
    g = np.load(f'{GUEST}/data/prop_{name}.npz'); return g['D'].astype(float), g['lo'].astype(float), float(g['h'])
def fit(side, W0, p, g, free, thumb=None, touch=(), wool=3.0, move=(6., 8.), keep=.010, floor=None, plane=None, extra=None, its=2600, tdir=None):
    """closes the hand on the thing. move: how far the wrist itself may shift (mm) and turn (degrees). thumb: where its pad should lie (metres, thing's frame); floor: height of the table; plane: (n, d) the hand stays on its side of it"""
    x0 = np.array([p.get(q, 0.) for q in free] + [0.] * 6); n = len(free)
    def parts(x):
        A = W0.copy(); rv = x[n + 3:] * move[1]; a = np.linalg.norm(rv); A[:3, :3] = (rot(rv / a, a) if a > 1e-6 else np.eye(3)) @ W0[:3, :3]; A[:3, 3] = W0[:3, 3] + x[n:n + 3] * move[0] * .001; return A, dict(p, **dict(zip(free, x[:n])))
    def cost(x, full=False):
        A, q = parts(x); d, w, r = dist(g, A, q); d = d - wool; c = (np.minimum(d, 0) ** 2).sum() * .6 + keep * ((x[:n] - x0[:n]) ** 2).sum() + .9 * (x[n:] ** 2).sum() + sum(.06 * (max(0., LIM[k_][0] - q[k_]) ** 2 + max(0., q[k_] - LIM[k_][1]) ** 2) for k_ in free)
        for t in touch: c += 1.0 * np.clip(d[t].min(), 0, 14) ** 2
        if thumb is not None: tip = w[15, -2]; c += .10 * (((tip - thumb) * 1000) ** 2).sum()
        if tdir is not None: v = w[15, -1] - w[15, 0]; v = v / np.linalg.norm(v); c += 60 * (1 - v @ tdir)
        if floor is not None: c += (np.minimum((w[..., 2] - floor) * 1000 - r - 2.4, 0) ** 2).sum() * .5
        if plane is not None: c += (np.minimum(((w @ plane[0]) - plane[1]) * 1000 - r - 2.2, 0) ** 2).sum() * .5
        if extra is not None: c += extra(w, r, q)
        return (c, d, A, q, w) if full else c
    best = None
    for k in range(3):
        o = minimize(cost, x0 if best is None else best.x, method='Powell' if k == 0 else 'Nelder-Mead', options=dict(maxiter=its if k else 12, maxfev=its * 3, xtol=1e-3, ftol=1e-4) if k == 0 else dict(maxiter=its, xatol=1e-3, fatol=1e-3, adaptive=True)); best = o
    c, d, A, q, w = cost(best.x, True); print('  ', side, 'cost', round(c, 2), {k: round(q[k]) for k in free}, 'wrist moved mm', np.round(best.x[n:n + 3] * move[0], 1), 'turned', np.round(best.x[n + 3:] * move[1], 1), '| deepest', round(float(d.min()), 1), '| room mm', {k: round(float(d[list(v)].min()), 1) for k, v in PARTS.items()}, flush=True); return A, q
