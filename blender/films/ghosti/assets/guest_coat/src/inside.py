"""inside.py [clip] [step]: is the knitted cuff really inside the sleeve? From every point of it a ray goes straight out from the arm: it must cross the cloth an odd number of times. Also the arm-side gap."""
import sys, os; A = sys.argv[1:]; sys.argv = ['x']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hands as H, numpy as np, numba as nb
@nb.njit(fastmath=True, cache=True)
def cross(P, D, V, T, out, near):
    for i in range(P.shape[0]):
        n = 0; best = 1e9
        for t in range(T.shape[0]):
            a, b, c = V[T[t, 0]], V[T[t, 1]], V[T[t, 2]]; e1x, e1y, e1z = b[0] - a[0], b[1] - a[1], b[2] - a[2]; e2x, e2y, e2z = c[0] - a[0], c[1] - a[1], c[2] - a[2]; dx, dy, dz = D[i, 0], D[i, 1], D[i, 2]; hx, hy, hz = dy * e2z - dz * e2y, dz * e2x - dx * e2z, dx * e2y - dy * e2x; det = e1x * hx + e1y * hy + e1z * hz
            if abs(det) < 1e-14: continue
            f = 1 / det; sx, sy, sz = P[i, 0] - a[0], P[i, 1] - a[1], P[i, 2] - a[2]; u = f * (sx * hx + sy * hy + sz * hz)
            if u < 0 or u > 1: continue
            qx, qy, qz = sy * e1z - sz * e1y, sz * e1x - sx * e1z, sx * e1y - sy * e1x; v = f * (dx * qx + dy * qy + dz * qz)
            if v < 0 or u + v > 1: continue
            w = f * (e2x * qx + e2y * qy + e2z * qz)
            if w > 0: n += 1; best = min(best, w)
        out[i] = n; near[i] = best
z = np.load(H.G + '/data/poses.npz'); clip = A[0] if A else 'tea'; st = int(A[1]) if len(A) > 1 else 12
for s in 'LR':
    q = np.load(f'{H.G}/data/sim_{clip}_{s}.npz'); Hr = z['bone|hand_' + s]; ry = ((z['cage_rest_' + s] - Hr[:3, 3]) @ Hr[:3, :3])[:, 1] * 1000; sl = H.sleeve(); r = []
    for f in range(0, len(q['X']), st):
        X = q['X'][f].astype(float); W, E = q['W'][f], q['E'][f]; ax = H.u_(W - E); hem = ((X[sl['hem']] - W) @ ax); c = z[f'{clip}|cage_{s}'][f].astype(float); a = (c - W) @ ax; ok = np.where((ry < -8) & (a < hem.min() - .006))[0][::3]; P = c[ok]; D = P - W - ax * a[ok][:, None]; D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-12; n = np.zeros(len(P), np.int64); w = np.zeros(len(P)); nr = X[q['T']]; m = np.linalg.norm(nr.mean(1) - W, axis=1) < .16; cross(P, D, X, q['T'][m].astype(np.int64), n, w); bad = n % 2 == 0; g = w[(~bad)] * 1000; r.append((f, len(P), int(bad.sum()), round(float(g.min()), 1) if len(g) else None))
    print(clip, s, '(frame, points inside the sleeve, points outside its cloth, least way from the knitting to the cloth mm)', r)
