"""petals_ribbon_sim.py <out folder> <seed> <length 1> <length 2> <wind m/s>: true cloth. The two tails of a silk ribbon hang from a knot (their gathered upper ends are held); a light, uneven wind moves them for 17 seconds.
Position-based cloth (threads that do not stretch, soft shear, a little stiffness in bending), silk of 60 g a square metre, air pressure on every face from the wind relative to it. Then the movement is taken apart into a mean shape and ten movements (principal components) whose
strengths repeat after 12 seconds without a seam: ribbon_<seed>.npz. venue/parts/traces.py turns the movements into shape keys, venue/anim_traces.py plays them. Knot at 0, -z down, -y towards the viewer."""
import math, os, sys
import numpy as np
OUT, SEED, LEN, WIND = sys.argv[1], int(sys.argv[2]), (float(sys.argv[3]), float(sys.argv[4])), float(sys.argv[5]); os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(SEED); W, NU = .036, 10; sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); ph = R.uniform(0, 6.28, 16); REST, MOVE, NV = [], [], []
def wind(P, t):
    """gusts that travel, small eddies that ride on them; mostly out of the gorge (towards the viewer), swinging from side to side"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; g = .42 + .38 * math.sin(.83 * t + ph[0]) + .26 * math.sin(1.9 * t + ph[1]) + .16 * math.sin(3.7 * t + ph[2]); e = lambda a, b, c, d: np.sin(a * x + b * z + c * t + d)
    return WIND * np.stack([.55 * math.sin(.61 * t + ph[3]) * math.sin(1.27 * t + ph[4]) + .34 * e(9, 14, 4.1, ph[5]) + .26 * e(-17, 31, 7.3, ph[6]), -max(g, -.15) + .36 * e(13, 19, -5.2, ph[7]) + .26 * e(21, 37, -9.9, ph[8]), .12 * e(7, 9, 3.3, ph[9])], -1)
for k, L in enumerate(LEN):
    nv = int(round(L / .0098)); NV.append(nv); sg = -1 if k == 0 else 1; lean, yaw = math.radians(R.uniform(7, 12)) * sg, math.radians(R.uniform(20, 65)) * -sg; s = np.linspace(0, L, nv + 1)[:, None]; u = np.linspace(-W / 2, W / 2, NU + 1)[None]; g = .30 + .70 * sm(s / .085); a = np.sqrt(np.maximum(0, (W / NU) ** 2 - (W / NU * g) ** 2)) / 2; zig = np.where(np.arange(NU + 1) % 2, 1., -1.)[None]
    x, y = u * g, a * zig - .004 * k; x, y = x * math.cos(yaw) - y * math.sin(yaw), x * math.sin(yaw) + y * math.cos(yaw); P = np.stack([sg * .0065 + x + s * math.sin(lean), y - .002 - .010 * np.sin(np.minimum(1, s / .08) * 1.57), -.007 - s * math.cos(lean) + 0 * x], -1); V = np.zeros_like(P); du, dv = W / NU, L / nv; area = du * dv; m = .060 * area; w = np.full(P.shape[:2], 1 / m); w[:2] = 0
    C = []      # (slice a, slice b, rest length, compliance), every group free of shared points
    def link(di, dj, rest, comp):
        """threads between (i, j) and (i + di, j + dj), split into groups that share no point"""
        I, J = np.mgrid[0:nv + 1 - di, max(0, -dj):NU + 1 - max(0, dj)]; I, J = I.ravel(), J.ravel(); key = (I // max(di, 1)) % 2 if di else (J // abs(dj)) % 2
        for q in (0, 1): n = key == q; C.append((I[n] * (NU + 1) + J[n], (I[n] + di) * (NU + 1) + J[n] + dj, rest, comp))
    link(1, 0, dv, 0.); link(0, 1, du, 2e-6 / m * 1e-7); link(1, 1, math.hypot(du, dv), 6e-5); link(1, -1, math.hypot(du, dv), 6e-5); link(2, 0, 2 * dv, 3e-2); link(0, 2, 2 * du, 1.2e-2)
    fps, sub = 24, 20; h = 1 / fps / sub; X = []; f_ = np.arange(nv + 1)
    for fr in range(420):
        for q in range(sub):
            t = fr / fps + q * h; e1, e2 = np.gradient(P, axis=1), np.gradient(P, axis=0); n = np.cross(e1, e2); n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12); vr = wind(P, t) - V; vn = (vr * n).sum(-1, keepdims=True); F = .5 * 1.2 * 1.9 * area * np.abs(vn) * vn * n + .5 * 1.2 * .05 * area * np.linalg.norm(vr, axis=-1, keepdims=True) * (vr - vn * n)
            A = F * w[..., None] + np.array([0, 0, -9.81]) * (w[..., None] > 0); V = V + h * A; V *= 1 - (.9 if fr < 40 else .25) * h; Q = (P + h * V).reshape(-1, 3); W_ = w.reshape(-1)
            for a_, b_, rest, comp in C:
                d = Q[a_] - Q[b_]; l = np.linalg.norm(d, axis=1); wa, wb = W_[a_], W_[b_]; lam = (l - rest) / (wa + wb + comp / h ** 2 + 1e-30) / np.maximum(l, 1e-12)
                if rest > 1.5 * max(du, dv): lam = np.where(l < rest, lam, 0.)      # bending only pushes apart
                c = d * lam[:, None]; Q[a_] -= c * wa[:, None]; Q[b_] += c * wb[:, None]
            Q = Q.reshape(P.shape); Q[..., 1] = np.minimum(Q[..., 1], .007 - .019 * sm((-Q[..., 2] - .012) / .040)); V = (Q - P) / h; P = Q
        X.append(P.copy())
        if fr % 105 == 104: print('FRAME', SEED, k, fr, 'end', np.round(P[-1, NU // 2], 3).tolist(), 'stretch', round(float(np.linalg.norm(np.diff(P, axis=0), axis=-1).max() / dv), 3), flush=True)
    X = np.array(X[72:408]).reshape(336, -1); MOVE.append(X)
X = np.concatenate(MOVE, 1); M = X.mean(0); U, S, Vt = np.linalg.svd(X - M, full_matrices=False); K = 12; C = U[:, :K] * S[:K]; b = sm(np.linspace(0, 1, 48))[:, None]; C[:48] = C[:48] * b + C[288:336] * (1 - b); C = C[:288]; n = np.abs(C).max(0); C /= n; T = (Vt[:K] * n[:, None]).reshape(K, -1, 3)
print('RIBBON', SEED, 'the movements hold', round(float((S[:K] ** 2).sum() / (S ** 2).sum()), 4), 'of the motion, largest', np.round(np.abs(T).max((1, 2)), 3).tolist(), flush=True)
np.savez_compressed(f'{OUT}/ribbon_{SEED}.npz', rest=M.reshape(-1, 3).astype('f4'), moves=T.astype('f4'), time=C.astype('f4'), nu=NU, nv=np.array(NV), width=W, lengths=np.array(LEN), film=X[::6].reshape(-1, X.shape[1] // 3, 3).astype('f2'))
