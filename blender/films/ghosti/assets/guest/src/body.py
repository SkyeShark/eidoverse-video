"""body.py: the guest's body on the bench (metres, world space: the bench's origin; they face -Y at x = +0.38), as bones and as round cones for the cloth to lie on.
pose(...) moves it: lean (0..1 toward me, -X), breath (0..1), sip (0..1: both hands to the face), yaw / tip / roll of the head (degrees)"""
import numpy as np
from ksolve import rot
import os as _os
X0 = float(_os.environ.get('GUEST_X', .38)); TAG = _os.environ.get('GUEST_TAG', '')                          # where on the bench they sit; the suffix of what is made for that seat
J = dict(hips=(0, .045, .505), spine=(0, .085, .655), chest=(0, .100, .815), neck=(0, .075, 1.005), head=(0, .045, 1.085), top=(0, .01, 1.30),
         sh=(.160, .075, .955), el=(.245, .005, .705), wr=(.105, -.235, .690), hand=(.040, -.315, .700), hip=(.088, .02, .530), knee=(.105, -.455, .535), ank=(.110, -.470, .115), toe=(.125, -.640, .045))
J = {k: np.array(v, float) for k, v in J.items()}
LEAN = 15.                                                                                                   # degrees in all, from the hips up
def pt(k, s=1): return J[k] * np.array([s, 1, 1]) + (X0, 0, 0)
def ik(a, c, l1, l2, pole):
    d = c - a; L = min(np.linalg.norm(d), (l1 + l2) * .999); d = d / np.linalg.norm(d); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = np.sqrt(max(l1 * l1 - x * x, 1e-9)); p = pole - d * (pole @ d); p /= np.linalg.norm(p); return a + d * x + p * h, a + d * L
def ease(u): u = np.clip(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u)
L1, L2 = .262, .285                                                                                          # shoulder to elbow, elbow to wrist
_z = np.load(_os.path.join(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))), 'data', 'pose_offer.npz')); WH = {s: _z[f'M_{s}'] for s in 'LR'}      # the wrists round a cup, in the cup's frame
def cup_at(u):
    """the cup's frame (its foot; upright = identity) at sip u: from the lap to the mouth, its rim tipping toward the face at the end"""
    e = ease(u); p0, p1 = np.array([X0, -.262, .690]), np.array([X0, -.150, 1.052]); p = p0 * (1 - e) + p1 * e + np.array([0, -.055, 0]) * np.sin(np.pi * e); A = np.eye(4); A[:3, :3] = rot((1, 0, 0), 27 * max(0, (u - .72) / .28) ** 1.2); A[:3, 3] = p; return A
def arm(s, u, S, cp):
    """shoulder, elbow, wrist of side s (+1 their left) at sip u, the cup standing at cp"""
    W = (cp @ WH['L' if s > 0 else 'R'])[:3, 3]; e = ease(u); E, W1 = ik(S, W, L1, L2, np.array([s * (.72 - .10 * e), .32 - .16 * e, -1.0])); return S, E, W1
def pose(lean=0., breath=0., sip=0., yaw=0., tip=0., roll=0.):
    """bone name -> 4x4 taking REST points to POSED points"""
    M = {}; I = np.eye(4)
    def about(p, R, t=(0, 0, 0)): A = np.eye(4); A[:3, :3] = R; A[:3, 3] = p - R @ p + np.asarray(t); return A
    ln = lean * LEAN; ry = lambda d: rot((0, 1, 0), -d); sip_bow = sip * 3.0
    M['hips'] = about(pt('hips'), ry(ln * .24), (-.022 * lean, 0, 0)); M['spine'] = M['hips'] @ about(pt('spine'), ry(ln * .36) @ rot((1, 0, 0), sip_bow * .4)); M['chest'] = M['spine'] @ about(pt('chest'), ry(ln * .42) @ rot((1, 0, 0), -breath * 1.1 + sip_bow * .6), (0, 0, breath * .0035))
    M['neck'] = M['chest'] @ about(pt('neck'), rot((0, 0, 1), yaw * .35) @ rot((1, 0, 0), breath * .7 + tip * .35 + sip * 5) @ ry(roll * .3 - ln * .22)); M['head'] = M['neck'] @ about(pt('head'), rot((0, 0, 1), yaw * .65) @ rot((1, 0, 0), tip * .65 + sip * 7) @ ry(roll * .7 - ln * .10))
    ap = lambda A, p: A[:3, :3] @ p + A[:3, 3]; up = breath * .004
    if lean or breath:                                                                                                       # arms, hands and cup are carried by the chest, as in the rig
        q0 = pose(sip=sip); T = M['chest'] @ np.linalg.inv(q0['chest'])
        for k in ('arm_L', 'arm_R', 'fore_L', 'fore_R', 'hand_L', 'hand_R', 'sh_L', 'sh_R'): M[k] = T @ q0[k]
        M['legs'] = I; return M
    cp = cup_at(sip)
    def frame(a, b, side): y = b - a; y /= np.linalg.norm(y); z = np.cross(side, y); z /= np.linalg.norm(z); x = np.cross(y, z); return np.stack([x, y, z], 1)
    def bone(a0, b0, a1, b1, sd0, sd1): A = np.eye(4); R = frame(a1, b1, sd1) @ frame(a0, b0, sd0).T; A[:3, :3] = R; A[:3, 3] = a1 - R @ a0; return A
    for s, n in ((1, 'L'), (-1, 'R')):
        S, E, W = arm(s, 0., pt('sh', s), cup_at(0.)); S1, E1, W1 = arm(s, sip, ap(M['chest'], pt('sh', s)), cp); up0, up1 = np.cross(E - S, W - E), np.cross(E1 - S1, W1 - E1); M['arm_' + n] = bone(S, E, S1, E1, up0, up1); M['fore_' + n] = bone(E, W, E1, W1, up0, up1); M['hand_' + n] = cp @ np.linalg.inv(cup_at(0.)); M['sh_' + n] = M['chest'].copy()
    M['legs'] = I; return M
def capsules(M=None, coat=.018, breath=0.):
    """(cones (n, 8), the bone each rides) with the coat's thickness on"""
    M = M or pose(); out, who = [], []; ap = lambda A, p: A[:3, :3] @ np.asarray(p, float) + A[:3, 3]
    def add(b, a, c, ra, rb, k=coat): a, c = np.asarray(a, float) + (X0, 0, 0), np.asarray(c, float) + (X0, 0, 0); out.append(np.concatenate([ap(M[b], a), ap(M[b], c), [ra + k, rb + k]])); who.append(b)
    for s, n in ((1, 'L'), (-1, 'R')):
        add('hips', (s * .070, .035, .545), (s * .062, .05, .640), .118, .108); add('spine', (s * .058, .055, .66), (s * .060, .055, .80), .106, .112); add('chest', (s * .068, .048, .82), (s * .078, .058, .915), .112 + .004 * breath, .092 + .003 * breath)
        add('chest', (s * .03, .078, .985), (s * .135, .076, .962), .056, .056); S, E, W = arm(s, 0., pt('sh', s), cup_at(0.)); o = np.array([X0, 0, 0]); add('arm_' + n, S - o, E - o, .058, .047); add('fore_' + n, E - o, W - o, .047, .036); add('hand_' + n, W - o, cup_at(0.)[:3, 3] - o + (s * .055, -.02, .02), .036, .034)
        add('legs', J['hip'] * (s, 1, 1), J['knee'] * (s, 1, 1), .088, .066, .012); add('legs', J['knee'] * (s, 1, 1), J['ank'] * (s, 1, 1), .064, .052, .012); add('legs', J['ank'] * (s, 1, 1) + (0, .02, -.02), J['toe'] * (s, 1, 1), .052, .042, .006)
    add('neck', (0, .082, .985), (0, .055, 1.10), .056, .056); add('head', (0, .035, 1.175), (0, .020, 1.205), .092, .096, .012); add('head', (0, -.035, 1.13), (0, -.02, 1.17), .060, .075, .006)
    return np.array(out), who
def ball(c, r, n=24):
    t, p = np.linspace(0, 2 * np.pi, n, endpoint=False), np.linspace(0, np.pi, n // 2 + 1); V = np.array([(np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)) for b in p for a in t]) * r + c; m = n // 2; return V, np.array([(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(m) for j in range(n)])
def body_mesh(M=None, h=.012, k=.045, **kw):
    """the body as one smooth surface"""
    from skimage.measure import marching_cubes
    import ksolve as Q
    C, _ = capsules(M, **kw); lo, hi = C[:, :3].min(0), C[:, :3].max(0); lo = np.minimum(lo, C[:, 3:6].min(0)) - .16; hi = np.maximum(hi, C[:, 3:6].max(0)) + .16; n = np.ceil((hi - lo) / h).astype(int); D = _grid(lo, n, h, C, k); V, F, _, _ = marching_cubes(D, 0.0); return V * h + lo, F[:, ::-1]
from nbx import nb
from ksolve import hand_d
def _dist(V, c): a, b = c[:3], c[3:6]; d = b - a; t = np.clip(((V - a) @ d) / (d @ d + 1e-9), 0, 1); return np.linalg.norm(V - a - t[:, None] * d, axis=1) - (c[6] + (c[7] - c[6]) * t)
@nb.njit(cache=True)
def _grid(lo, n, h, C, k):
    D = np.empty((n[0], n[1], n[2]), np.float32)
    for i in range(n[0]):
        for j in range(n[1]):
            for l in range(n[2]): D[i, j, l] = hand_d(lo[0] + i * h, lo[1] + j * h, lo[2] + l * h, C, k, 1.0)
    return D

if __name__ == '__main__':
    import os; from skimage.measure import marching_cubes; G = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); C, who = capsules(); out = {}
    def skin(ids, h, k, tag):
        c = C[ids]; lo, hi = np.minimum(c[:, :3], c[:, 3:6]).min(0) - .16, np.maximum(c[:, :3], c[:, 3:6]).max(0) + .16; n = np.ceil((hi - lo) / h).astype(int); V, F, _, _ = marching_cubes(_grid(lo, n, h, c, k), 0.0); V = V * h + lo; F = F[:, ::-1]; D = np.stack([_dist(V, q) for q in c], 1); return V, F, D
    tr = [i for i, b in enumerate(who) if b in ('hips', 'spine', 'chest', 'neck', 'legs')]; V, F, D = skin(tr, .009, .045, 'torso'); names = ['hips', 'spine', 'chest', 'neck', 'root']; W = np.zeros((len(V), 5))
    for i, q in enumerate(tr): j = names.index('root' if who[q] == 'legs' else who[q]); W[:, j] = np.maximum(W[:, j], np.exp(-np.maximum(D[:, i] - D.min(1), 0) / .014))
    W /= W.sum(1, keepdims=True); near = D.argmin(1); lg = [i for i, q in enumerate(tr) if who[q] == 'legs']; mat = np.isin(near, lg).astype(int); mat[(V[:, 2] < .21) & (mat == 1)] = 2; out.update(V=V, F=F, W=W, mat=np.array([np.bincount(mat[f]).argmax() for f in F]), bones=np.array(names))
    for s, n in ((1, 'L'), (-1, 'R')):
        ids = [i for i, b in enumerate(who) if b in ('arm_' + n, 'fore_' + n)]; V, F, D = skin(ids, .008, .02, 'arm'); w = 1 / (1 + np.exp((D[:, 1] - D[:, 0]) / .012)); out.update({f'V_{n}': V, f'F_{n}': F, f'W_{n}': np.stack([1 - w, w], 1)})
    np.savez(G + f'/data/body_skin{TAG}.npz', **out); print('torso', len(out['V']), 'arm', len(out['V_L']))
    P = pose(sip=1.); print('sip: elbow', capsules(P)[0][[i for i, b in enumerate(who) if b == 'fore_L'][0], :3].round(3), 'lean shoulder', (pose(lean=1.)['chest'] @ np.append(pt('sh', -1), 1))[:3].round(3), 'rest', pt('sh', -1).round(3))
