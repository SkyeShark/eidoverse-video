"""python ghostmesh.py 1|2   from the simulated cloth to everything one sees: the linen, its rolled and whipped hem, the darn, the eyes.
-> sim/g1.npz (one shape per pose on threes) / sim/g2.npz (one per frame): V (k, n, 3), quads, material and uv per corner. Same topology all through."""
import os, sys, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cloth as C, preview as PV, buttons as BT
ROOT = PV.ROOT; MM = .001
LINEN, HEM, THREAD, DARN_A, DARN_B, EYE = range(6)
def bs(t): return np.stack([(1 - t) ** 3, 3 * t ** 3 - 6 * t ** 2 + 4, -3 * t ** 3 + 3 * t ** 2 + 3 * t + 1, t ** 3], -1) / 6
def dbs(t): return np.stack([-(1 - t) ** 2 / 2, (9 * t ** 2 - 12 * t) / 6, (-9 * t ** 2 + 6 * t + 3) / 6, t ** 2 / 2], -1)
class Surface:
    """the smooth surface over the simulated net at fixed places (u, v in grid units): weights once, then any pose"""
    def __init__(s, n, u, v):
        s.n = n; u, v = np.clip(u, 0, n - 1 - 1e-6), np.clip(v, 0, n - 1 - 1e-6); s.i, s.j = u.astype(int), v.astype(int); s.wu, s.wv, s.du, s.dv = bs(u - s.i), bs(v - s.j), dbs(u - s.i), dbs(v - s.j)
    def __call__(s, X):
        n = s.n; G = X.reshape(n, n, 3); E = np.empty((n + 2, n + 2, 3)); E[1:-1, 1:-1] = G; E[0, 1:-1] = 2 * G[0] - G[1]; E[-1, 1:-1] = 2 * G[-1] - G[-2]; E[:, 0] = 2 * E[:, 1] - E[:, 2]; E[:, -1] = 2 * E[:, -2] - E[:, -3]
        k = np.arange(4); P = E[(s.i[:, None] + k)[:, :, None], (s.j[:, None] + k)[:, None, :]]; f = lambda a, b: np.einsum('pa,pb,pabk->pk', a, b, P); p, pu, pv = f(s.wu, s.wv), f(s.du, s.wv), f(s.wu, s.dv); nn = np.cross(pu, pv); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-15; return p, pu, pv, nn
def comb(X, n, k=1):
    """takes out the zigzag at the net's own pitch and leaves every fold alone"""
    G = X.reshape(n, n, 3).copy()
    for _ in range(k):
        for ax in (0, 1):
            A = np.moveaxis(G, ax, 0); E = np.concatenate([[3 * A[0] - 2 * A[1]], [2 * A[0] - A[1]], A, [2 * A[-1] - A[-2]], [3 * A[-1] - 2 * A[-2]]]); G = np.moveaxis((-E[:-4] + 4 * E[1:-3] + 10 * E[2:-2] + 4 * E[3:-1] - E[4:]) / 16, 0, ax)
    return G.reshape(-1, 3)
def norm(a): return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-15)
def tube_faces(rings, m, closed=False, cap=False):
    k, j = np.meshgrid(np.arange(rings if closed else rings - 1), np.arange(m), indexing='ij'); k, j = k.ravel(), j.ravel(); k1, j1 = (k + 1) % rings, (j + 1) % m; return np.stack([k * m + j, k * m + j1, k1 * m + j1, k1 * m + j], 1)
class Ghost:
    gentle = False                                                                        # True: no fold gets through another while the eyes are sewn on (the toy stage; main)
    def __init__(s, n, side):
        s.n, s.side = n, side; h = side / (n - 1); r = np.random.default_rng(1912); F, M, UV = [], [], []; s.off = 0; s.blocks = []
        def add(nv, f, m, uv): F.append(f + s.off); M.append(np.full(len(f), m)); UV.append(uv[f] if uv.ndim == 2 else uv); s.off += nv
        # ---- the cloth itself
        i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing='ij'); a = (i * n + j).ravel(); f = np.stack([a, a + n, a + n + 1, a + 1], 1); I, J = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); add(n * n, f, LINEN, np.stack([I.ravel(), J.ravel()], 1) / (n - 1))
        # ---- the hem: the edge rolled over a needle toward the inside and whipped down
        rc = 1.3 * MM; L = side - 2 * rc; q = np.pi / 2 * rc; per = 4 * (L + q); m = int(per / (.62 * MM)); t = np.arange(m) * per / m; uv = np.zeros((m, 2)); al = np.zeros((m, 2))
        for k in range(m):
            z = t[k]; e = int(z // (L + q)); z -= e * (L + q)
            if z < L: p, d = np.array([rc + z, 0]), np.array([1.0, 0])
            else: w = (z - L) / rc; p, d = np.array([side - rc + rc * np.sin(w), rc - rc * np.cos(w)]), np.array([np.cos(w), np.sin(w)])
            for _ in range(e): p = np.array([side - p[1], p[0]]); d = np.array([-d[1], d[0]])
            uv[k], al[k] = p, d
        s.m, s.al = m, al; s.edge = Surface(n, uv[:, 0] / h, uv[:, 1] / h); st = []; z = .8 * MM
        while z < per - 1.2 * MM: st.append(z); z += r.uniform(2.15, 2.95) * MM
        s.st = np.array(st); pinch = sum(np.exp(-(((t - k + per / 2) % per - per / 2) / (.42 * MM)) ** 2) for k in s.st); s.pinch = pinch; wob = np.convolve(np.tile(r.normal(size=m), 3), np.hanning(9) / 4.5, 'same')[m:2 * m]; s.rad = (.74 + .07 * wob) * MM * (1 - .20 * pinch); s.kr = 10
        a = np.arange(s.kr) / s.kr; add(m * s.kr, tube_faces(m, s.kr, True), HEM, np.zeros((0, 0, 0)))
        k, jj = np.meshgrid(np.arange(m), np.arange(s.kr), indexing='ij'); uh = np.stack([np.stack([t[k] / side, .31 + jj * .74 * 2 * np.pi / s.kr * MM / side], -1), np.stack([t[k] / side, .31 + (jj + 1) * .74 * 2 * np.pi / s.kr * MM / side], -1), np.stack([t[k] / side + per / m / side, .31 + (jj + 1) * .74 * 2 * np.pi / s.kr * MM / side], -1), np.stack([t[k] / side + per / m / side, .31 + jj * .74 * 2 * np.pi / s.kr * MM / side], -1)], 2).reshape(-1, 4, 2); UV[-1] = uh
        # ---- each stitch: up through the cloth, slanting over the roll, in behind it
        s.sr = r.uniform(.135, .165, len(s.st)) * MM; s.sl = r.uniform(.75, 1.15, len(s.st)) * MM; s.sin = r.uniform(1.45, 1.95, len(s.st)) * MM; s.ks, s.kp = 5, 9; f = np.concatenate([tube_faces(s.kp, s.ks) + q_ * s.ks * s.kp for q_ in range(len(s.st))]); u = np.tile(np.stack([np.repeat(np.linspace(0, 1, s.kp), s.ks), np.tile(np.arange(s.ks) / s.ks, s.kp)], 1), (len(s.st), 1)); u[:, 0] += np.repeat(np.arange(len(s.st)), s.ks * s.kp) * .37; add(len(u), f, THREAD, u); s.per, s.t = per, t
        # ---- one tiny darn, woven like the old samplers: a cross whose arms run into the sound cloth
        fr, rt = np.array([-1, -1]) / np.sqrt(2), np.array([1, -1]) / np.sqrt(2); c = side / 2 + (.0475 * fr + .0105 * rt); K, P = 11, .43 * MM; s.kd, s.kq = 4, 22; s.darn = []; us, vs, hs = [], [], []
        for d in range(2):
            for k in range(K):
                o = (k - (K - 1) / 2) * P + r.normal() * .03 * MM; l0, l1 = -(4.35 + .35 * r.uniform(-1, 1)) * MM, (4.35 + .35 * r.uniform(-1, 1)) * MM; w = np.linspace(l0, l1, s.kq); side_ = o + .05 * MM * np.convolve(r.normal(size=s.kq + 4), np.hanning(5) / 2, 'valid')
                inside = np.abs(w) < (K / 2) * P; over = np.where(inside, np.cos(np.pi * w / P + np.pi * (k + d)), .35 + .55 * np.cos(2 * np.pi * w / (4 * P) + k * 1.57)); ends = np.clip((np.abs(w - np.where(w < 0, l0, l1))) / (.30 * MM), 0, 1); hh = (.20 + .085 * over) * MM * ends - .16 * MM * (1 - ends); us.append(c[0] + (w if d == 0 else side_)); vs.append(c[1] + (side_ if d == 0 else w)); hs.append(hh)
        s.dh = np.concatenate(hs); s.dsurf = Surface(n, np.concatenate(us) / h, np.concatenate(vs) / h); s.nd = len(us); s.dr = .175 * MM; f = np.concatenate([tube_faces(s.kq, s.kd) + q_ * s.kd * s.kq for q_ in range(K)]); u = np.tile(np.stack([np.repeat(np.linspace(0, 6, s.kq), s.kd), np.tile(np.arange(s.kd) / s.kd, s.kq)], 1), (K, 1)); add(len(u), f, DARN_A, u); add(len(u), f, DARN_B, u)
        # ---- the eyes: two smooth dark domes
        s.er, s.es = 8, 26; f = [np.stack([np.full(s.es, 0), np.arange(s.es) + 1, (np.arange(s.es) + 1) % s.es + 1], 1)]; q4 = np.concatenate([np.stack([1 + k * s.es + np.arange(s.es), 1 + (k + 1) * s.es + np.arange(s.es), 1 + (k + 1) * s.es + (np.arange(s.es) + 1) % s.es, 1 + k * s.es + (np.arange(s.es) + 1) % s.es], 1) for k in range(s.er - 1)]); fan = np.stack([f[0][:, 0], f[0][:, 1], f[0][:, 2], f[0][:, 2]], 1); nv = 1 + s.er * s.es; f = np.concatenate([fan, q4]); rr = np.linspace(0, 1, s.er + 1)[1:] ** .85; ea = np.arange(s.es) * 2 * np.pi / s.es; eu = .5 + .5 * np.concatenate([[[0, 0]], np.stack([(rr[:, None] * np.cos(ea)).ravel(), (rr[:, None] * np.sin(ea)).ravel()], 1)]); add(nv, f, EYE, eu); add(nv, f, EYE, eu)          # (uv of an eye: across and up, its rim the circle round .5 .5)
        s.F, s.M, s.UV = np.concatenate(F), np.concatenate(M), np.concatenate(UV)
    def tubes(s, P, N, k, m, rad):
        """round threads along runs of k points (all runs one after another): P the paths, N any side vector"""
        Q = P.reshape(-1, k, 3); T = np.gradient(Q, axis=1); T = norm(T).reshape(-1, 3); B = norm(np.cross(T, N)); A = np.cross(B, T); a = np.arange(m) * 2 * np.pi / m; rad = np.broadcast_to(np.asarray(rad), (len(P),))[:, None, None]; return (P[:, None] + rad * (np.cos(a)[None, :, None] * A[:, None] + np.sin(a)[None, :, None] * B[:, None])).reshape(-1, 3)
    def pose(s, X, P, F, S=None):
        """S: the buttons' seats, if they were found before"""
        X = comb(X.astype(float), s.n, 3); S = S or BT.seats(X, s.n, P, F); X = BT.sew(X, s.n, P, F, S, gentle=s.gentle); out = [X]
        # hem
        p, pu, pv, nn = s.edge(X); al = norm(pu * s.al[:, :1] + pv * s.al[:, 1:]); sm = lambda a, k=3: sum(np.roll(a, i, 0) * w for i, w in zip(range(-k, k + 1), np.hanning(2 * k + 3)[1:-1])); nn = norm(sm(nn)); al = norm(sm(al, 1)); inn = norm(np.cross(nn, al)); nn = np.cross(al, inn)
        rad = s.rad[:, None]; ce = p + inn * .30 * MM - nn * (rad - .10 * MM); ph = np.arange(s.kr) * 2 * np.pi / s.kr; ring = ce[:, None] + rad[:, None] * (np.cos(ph)[None, :, None] * -inn[:, None] + np.sin(ph)[None, :, None] * nn[:, None]); out.append(ring.reshape(-1, 3))
        # stitches
        g = np.linspace(-.5, .5, s.kp); pts = []; m = s.m
        ang = np.radians([0, 0, 0, 78, 38, -8, -56, -104, -142]); kind = np.array([0, 0, 0, 1, 1, 1, 1, 1, 1])
        for q in range(len(s.st)):
            z = ((s.st[q] + s.sl[q] * g) % s.per) / s.per * m; i = z.astype(int) % m; w = (z - np.floor(z))[:, None]; j = (i + 1) % m; L = lambda a: a[i] * (1 - w) + a[j] * w; pp, ii, nk, cc, rr = L(p), L(inn), L(nn), L(ce), L(rad) + .06 * MM
            on = cc + rr * (np.cos(ang)[:, None] * -ii + np.sin(ang)[:, None] * nk); fl = pp + ii * np.array([s.sin[q], s.sin[q] - .10 * MM, s.sin[q] * .56] + [0] * 6)[:, None] + nk * (np.array([-.20, .12, .17] + [0] * 6)[:, None] * MM); pts.append(np.where(kind[:, None] == 1, on, fl))
        pts = np.concatenate(pts); side = np.repeat(al[(s.st / s.per * m).astype(int) % m], s.kp, 0); out.append(s.tubes(pts, side, s.kp, s.ks, np.repeat(s.sr, s.kp)))
        # darn
        p, pu, pv, nn = s.dsurf(X); out.append(s.tubes(p + nn * s.dh[:, None], nn, s.kq, s.kd, s.dr))
        # eyes
        out += BT.buttons(P, F, S, s.er, s.es)
        return np.concatenate(out)
    def rethread(s, V0, V):
        """where the roll of the hem was pressed against something (V0 before, V after lie_on) its stitches lie round it as it is now, not round the one it was"""
        o1 = s.n ** 2; o2 = o1 + s.m * s.kr; ns = len(s.st); R0, R = V0[o1:o2].reshape(s.m, s.kr, 3), V[o1:o2].reshape(s.m, s.kr, 3); k0 = (s.st / s.per * s.m).astype(int) % s.m; hit = np.linalg.norm(R - R0, axis=2).max(1) > .15 * MM; hit = hit | np.roll(hit, 1) | np.roll(hit, -1); q = np.flatnonzero(hit[k0])
        if not len(q): return V
        V = V.copy(); T = V[o2:o2 + ns * s.kp * s.ks].reshape(ns, s.kp, s.ks, 3); C_ = T.mean(2); g = np.linspace(-.5, .5, s.kp); mid = R.mean(1)
        for i, a in zip(range(3, 9), (78, 38, -8, -56, -104, -142)): z = ((s.st + s.sl * g[i]) % s.per) / s.per * s.m; k = np.floor(z).astype(int) % s.m; w = (z - np.floor(z))[:, None]; k1 = (k + 1) % s.m; p = (a % 360) * s.kr / 360; j = int(p); u = p - j; at = lambda k: R[k, j % s.kr] * (1 - u) + R[k, (j + 1) % s.kr] * u; x = at(k) * (1 - w) + at(k1) * w; C_[:, i] = x + norm(x - mid[k] * (1 - w) - mid[k1] * w) * .06 * MM
        T[q] = s.tubes(C_[q].reshape(-1, 3), np.repeat(norm(mid[(k0[q] + 1) % s.m] - mid[k0[q] - 1]), s.kp, 0), s.kp, s.ks, np.repeat(s.sr[q], s.kp)).reshape(len(q), s.kp, s.ks, 3); V[o2:o2 + ns * s.kp * s.ks] = T.reshape(-1, 3); return V
def steady(X, P, k):
    """on ones, the cloth must not shiver: what changes from frame to frame and back is taken out, seen from the moving body; every swing stays"""
    Q = np.stack([C.to_core(x.astype(float), p) for x, p in zip(X, P)])
    for _ in range(k): E = np.concatenate([Q[:1], Q[:1], Q, Q[-1:], Q[-1:]]); Q = (-E[:-4] + 4 * E[1:-3] + 10 * E[2:-2] + 4 * E[3:-1] - E[4:]) / 16
    return np.stack([C.from_core(q, p) for q, p in zip(Q, P)])
def off_the_beam(X, d=.0006):
    """what the calming has pressed into the beam lies on it again"""
    import moves as M; P = M.beam_planes(); X = X.copy()
    for x in X:
        for _ in range(2): s = x @ P[:, :3].T - P[:, 3]; j = s.argmax(1); q = d - s[np.arange(len(x)), j]; i = np.where(q > 0)[0]; x[i] += P[j[i], :3] * q[i, None]
    return X
def lie_on_the_hill(V, d=.00045):
    """scene 2: hem and stitches lie on the beam and on the wooden seat, not in them. Both are smooth functions of the place, so nothing jumps from one frame to the next"""
    import moves as M; from scipy.ndimage import binary_erosion; W = off_the_beam(V.astype(float), d); D = np.load(os.path.join(ROOT, 'sim', 'seat.npz')); X, Y = D['x'], D['y']; on = binary_erosion(np.isfinite(D['H']) & (D['H'] > .435), iterations=2)
    for x in W:                                                                                               # (only where there is seat: beside its end the cloth hangs free)
        i, j = np.round((x[:, 0] - X[0]) / (X[1] - X[0])).astype(int), np.round((x[:, 1] - Y[0]) / (Y[1] - Y[0])).astype(int); o = (i >= 0) & (j >= 0) & (i < len(X)) & (j < len(Y)); o[o] = on[i[o], j[o]]; q = M.seat_z(x[:, 0], x[:, 1]) + d - x[:, 2]; m = o & (q > 0) & (q < .0035); x[m, 2] += q[m]
    return W
def lens(scene, f):
    """where the camera stands at film frame f"""
    t = (f - 1) / 24
    if scene == 1: import cams; return cams.shot_at(int(f)).pos(t)
    import title_mesh as TM; return TM.shots()[0].pos(t)
POSE = {1693: (2., 0., 0., 0., 0.), 1696: (3., 0., 0., 0., 0.), 1747: (4., 0., 0., 0., 0.)}      # single poses: a fold hangs or flies before the left eye; the eye is slid a little toward the other one until it is whole
def calm(S, k):
    """the buttons' seats on ones: their places and leans without the shiver"""
    A = np.array([[np.concatenate([q[0], np.ravel(q[1]), q[2]]) for q in s] for s in S])
    for _ in range(k): E = np.concatenate([A[:1], A[:1], A, A[-1:], A[-1:]]); A = (E[:-4] + 4 * E[1:-3] + 6 * E[2:-2] + 4 * E[3:-1] + E[4:]) / 16
    out = []
    for a in A:
        s = []
        for q in a: U, _, Vt = np.linalg.svd(q[2:6].reshape(2, 2)); s.append((q[:2], U @ Vt, tuple(q[6:9])))
        out.append(s)
    return out
_SKIN = {}
def skins():
    """places all over the skin of the seat, the wedges and the storeys, half a millimetre apart (m), and which way is out there"""
    if not _SKIN:
        import machine_mesh as MM; from scipy.spatial import cKDTree; r = np.random.default_rng(3)
        for name, p in MM.parts().items():
            if not name.startswith(('wedge', 'slab', 'block', 'lid', 'roof')): continue
            V, N, F, UV, Ms = p.get(); V = np.asarray(V, float) * .001; F = np.asarray(F); T = np.concatenate([F[:, [0, 1, 2]], F[F[:, 2] != F[:, 3]][:, [0, 2, 3]]]); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; fn = np.cross(b - a, c - a); ar = np.linalg.norm(fn, axis=1); fn = norm(fn); fn *= np.sign((fn * np.asarray(N, float)[T].sum(1)).sum(1, keepdims=True) + 1e-12)
            i = np.repeat(np.arange(len(T)), np.maximum(1, np.ceil(ar / 2 / .0005 ** 2).astype(int))); u, v = r.random(len(i)), r.random(len(i)); m = u + v > 1; u[m], v[m] = 1 - u[m], 1 - v[m]; P = a[i] + (b[i] - a[i]) * u[:, None] + (c[i] - a[i]) * v[:, None]; _SKIN[name] = (cKDTree(P), P, fn[i], P.min(0), P.max(0))
            if name.startswith('wedge'):                                                                      # its foot plate with the bolts, as a relief: 0.25 mm a cell, a little wider than it is (cloth does not dip into corners)
                import cv2; H = np.zeros((272, 192), np.float32); q = (P[:, 2] < .0032) & (np.abs(P[:, 0]) > .0128); np.maximum.at(H, (((P[q, 1] + .034) / .00025).astype(int), ((P[q, 0] + .024) / .00025).astype(int)), P[q, 2].astype(np.float32)); H = cv2.dilate(H, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))); H[:, 45:147] = 0; _SKIN[name] += (cv2.GaussianBlur(H, (0, 0), 1.6),)
    return _SKIN
def lie_on(V, t, d=.00045, deep=.0035):
    """the simulation knows the machine as a few plain blocks. Here the visible cloth is lifted off what is really there: the wedges' foot plates and bolts, the relief of the concrete"""
    import machine as K; V = V.astype(float).copy(); most, n = 0.0, 0
    for _ in range(2):
        for name, (M, shown) in K.pose(t).items():
            if not shown or name not in skins(): continue
            tree, P, N, lo, hi = _SKIN[name][:5]; A = M[:3, :3]; L = (V - M[:3, 3]) @ np.linalg.inv(A).T
            if len(_SKIN[name]) > 5:
                import cv2; H = cv2.remap(_SKIN[name][5], ((L[:, 0] + .024) / .00025 - .5).astype(np.float32).reshape(-1, 1), ((L[:, 1] + .034) / .00025 - .5).astype(np.float32).reshape(-1, 1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0).ravel(); m = (H > .00015) & (L[:, 2] < H + d) & (L[:, 2] > -.003) & (np.abs(L[:, 0]) > .0130)
                if m.any(): most = max(most, float((H + d - L[:, 2])[m].max())); n += int(m.sum()) if _ == 0 else 0; L[m, 2] = (H + d)[m]; V[m] = L[m] @ A.T + M[:3, 3]
            q = np.flatnonzero(((L > lo - d) & (L < hi + d)).all(1))
            if not len(q): continue
            r, j = tree.query(L[q], distance_upper_bound=deep); q, j = q[np.isfinite(r)], j[np.isfinite(r)]; s = ((L[q] - P[j]) * N[j]).sum(1); m = s < d
            if m.any(): L[q[m]] += N[j[m]] * (d - s[m])[:, None]; V[q[m]] = L[q[m]] @ A.T + M[:3, 3]; most = max(most, float((d - s[m]).max())); n += int(m.sum()) if _ == 0 else 0
    import moves as MV; h = MV.table(V[:, 0] * 1000, V[:, 1] * 1000) * .001 + d - .0001; m = V[:, 2] < h; most = max(most, float((h - V[:, 2])[m].max()) if m.any() else 0); n += int(m.sum()); V[m, 2] = h[m]                      # and on the boards of the table
    return V, most, n
def main(scene):
    t0 = time.time(); D = np.load(os.path.join(ROOT, 'sim', f's{scene}.npz')); n = int(D['n']); g = Ghost(n, float(D['side'])); g.gentle = scene == 1; fr = D['frames']; XX = off_the_beam(steady(D['X'], D['P'], 2)) if scene == 2 else D['X']; keep = [k for k, f in enumerate(fr) if scene == 2 and f >= 6145 or scene == 1 and (f - 1) % 3 == 0 and f >= 1636]
    import moves as MV; FC = (MV.scene1() if scene == 1 else MV.scene2()).core((fr - 1) / 24)[1]; BT.SHUT = .87 if scene == 1 else .80                      # (the face as the table has it now: a blink can be moved without simulating the cloth again)
    FF = {k: BT.cheat(D['P'][k], FC[k], lens(scene, fr[k])) for k in keep}; FF = {k: q + np.r_[np.zeros(7), POSE.get(int(fr[k]), np.zeros(5))] for k, q in FF.items()}; S = [None] * len(keep)
    if scene == 2: S = calm([BT.seats(comb(XX[k].astype(float), n, 3), n, D['P'][k], FF[k]) for k in keep], 3)
    V = np.stack([g.pose(XX[k], D['P'][k], FF[k], s) for k, s in zip(keep, S)]).astype(np.float32)
    if scene == 2: W = lie_on_the_hill(V); print('lifted off beam and seat: most', round(float(np.abs(W - V).max()) * 1000, 2), 'mm'); V = W.astype(np.float32)
    if scene == 1:
        L = [lie_on(v, (int(fr[k]) - 1) / 24) for k, v in zip(keep, V)]; V = np.stack([g.rethread(v.astype(float), q[0]) for v, q in zip(V, L)]).astype(np.float32); print('lifted off the machine (mm, points):', {int(fr[k]): (round(q[1] * 1000, 1), q[2]) for k, q in zip(keep, L) if q[2]})
    np.savez(os.path.join(ROOT, 'sim', f'g{scene}.npz'), V=V, F=g.F.astype(np.int32), M=g.M.astype(np.int32), UV=g.UV.astype(np.float32), frames=fr[keep], n=n); print('ghost', scene, V.shape, len(g.F), 'faces', round(time.time() - t0, 1), 's'); return V, g
if __name__ == '__main__': main(int(sys.argv[1]))
