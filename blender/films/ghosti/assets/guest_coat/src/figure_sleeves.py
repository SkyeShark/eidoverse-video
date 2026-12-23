"""figure_sleeves.py (system Python, CPU): the figure's two sleeves from the lap to the mouth and back: the same pattern, coarser cloth, simulated as the dial `sip` goes from 0 to 1 -> data/fsleeve_L.npz, _R.npz
(X: one settled shape per value of sip in U, bench space at x = X0; the forearm's frame F for each)"""
import os, sys; os.environ.setdefault('GUEST_X', '.27'); HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); sys.path.insert(0, HERE)
import numpy as np, hands as H, pv; sys.path.append(os.path.join(G, '..', 'guest', 'src')); import body as B
from scipy.spatial.transform import Rotation as Ro
U = np.array([0, .12, .25, .38, .5, .62, .74, .86, 1.])
def pose(z, s, us):
    """hand, forearm and knitting at every value of sip, laid out as hands.py reads them"""
    P = np.load(os.path.join(G, '..', 'guest', 'data', 'pose_offer.npz')); sg = 1 if s == 'L' else -1; Hb, Fb = z['bone|hand_' + s], z['bone|fore_' + s]; out = {k: [] for k in ('hand', 'fore', 'cage', 'S', 'E', 'W')}; V = np.c_[P[f'offer_{s}_pose'] * .001, np.ones(9288)]
    for u in us:
        M = B.pose(sip=float(u)); cp = B.cup_at(float(u)); S, E, W = B.arm(sg, float(u), (M['sh_' + s] @ np.append(B.pt('sh', sg), 1))[:3], cp); hm = cp @ B.WH[s]; hd = hm @ np.diag([1. if np.linalg.det(hm[:3, :3]) > 0 else -1., 1, 1, 1]); d = (E - W) / np.linalg.norm(E - W); y = -hd[:3, 1]; ax = np.cross(y, d); an = np.arctan2(np.linalg.norm(ax), y @ d); R = Ro.from_rotvec(ax / (np.linalg.norm(ax) + 1e-12) * an).as_matrix(); fb = np.eye(4); fb[:3, :3] = R @ hd[:3, :3]; fb[:3, 3] = W; out['hand'].append(hd); out['fore'].append(fb @ np.linalg.inv(Hb) @ Fb); out['cage'].append((V @ hm.T)[:, :3]); out['S'].append(S); out['E'].append(E); out['W'].append(W)
    return {k: np.array(v) for k, v in out.items()}
def covers(us):
    """the blanket's inner face at every value of sip, blended as the rig blends it"""
    import figure as F; b = F.blanket(); I0, _ = b['base']; k = np.where((I0[:, 2] > .55))[0]; mu = None; P = {n: b[n][0][k] for n in ('base', 'sip_1', 'sip_2', 'sip_3')}; Nn = {n: b[n][1][k] for n in P}
    def at(u): w = dict(sip_1=max(0, 1 - abs(u - .34) / .34), sip_2=max(0, 1 - abs(u - .67) / .33), sip_3=max(0, (u - .67) / .33)); r = 1 - sum(w.values()); X = P['base'] * r; N = Nn['base'] * max(r, 0); return X + sum(P[n] * v for n, v in w.items()), H.u_(N + sum(Nn[n] * v for n, v in w.items()))
    c = {}
    def f(i): u = round(float(us[i]), 5); c.clear() if len(c) > 3 else None; c[u] = c[u] if u in c else at(u); return c[u]
    return f
if __name__ == '__main__':
    z0 = np.load(G + '/data/poses.npz'); sl = H.sleeve(.80, True, False); n = 46; us = np.concatenate([np.zeros(1), H.np.array([B.ease((i + 1) / n) for i in range(n)]), np.ones(18)])
    for s in H.arg('--side', 'LR'):
        z = {k: z0[k] for k in z0.files if k.startswith(('bone', 'cage'))}; q = pose(z0, s, us); z.update({f'sip|hand_{s}': q['hand'], f'sip|fore_{s}': q['fore'], f'sip|cage_{s}': q['cage'], 'sip|frames': np.arange(len(us))})
        z = type('Z', (dict,), {'files': property(lambda self: list(self))})(z); S = q['S']; E = q['E']; W = q['W']; a, f = H.u_(E - S), H.u_(W - E); fx = np.degrees(np.arccos((a * f).sum(1))); lim = np.radians(np.minimum(fx, 141)); k = H.u_(a - f * (a * f).sum(1, keepdims=True)); a2 = f * np.cos(lim)[:, None] + k * np.sin(lim)[:, None]; S2 = E - a2 * np.linalg.norm(E - S, axis=1)[:, None]
        X, kk = H.run(z, sl, 'sip', s, up0=H.arg('--up', -.010), SEW=(S2, E, W), sub=28, over=covers(us)); i = [int(np.argmin(np.abs(us[:n + 1] - u))) for u in U[:-1]] + [len(us) - 1]; np.savez(f'{G}/data/fsleeve_{s}.npz', X=X[i], U=us[i], T=kk['T'], fore=q['fore'][i], cage=q['cage'][i], S=S[i], E=E[i], W=W[i]); f = H.u_(W[i] - E[i]); print(s, 'flexion', fx[i].round(), 'hem mm', [round(float(((X[j][sl['hem']] - W[j]) @ -H.u_(W[j] - E[j])).mean() * 1000)) for j in i])
