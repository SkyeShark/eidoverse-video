"""THE OIL CLOTH: a linen rag gathered under my right hand and drawn along the seat. The path of the hand is shared by my arm (shots_b.oil) and by the cloth.
   python film/rag.py          lets the rag fall, gathers it under the hand (its shape: art/oil/hand.npz), drags it through the shot
   -> art/oil/rag.npz          x (frames, points, 3) in the bench's own space, faces, uv, f0
   -> art/oil/wet.png          where the cloth has touched the wood and when: red = moment (0..1 over the shot), green = ever (soft edge)"""
import math, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(os.path.dirname(HERE), 'art', 'oil'); FPS = 24
T0, T1 = 108.0, 112.0; ZTOP = .445
STROKES = ((108.35, 109.78, .600, .010), (109.92, 111.32, .010, -.585))                                   # two long wipes, one after the other: begin, end, from x, to x (they lie under the two wiping sounds)
def seat(x, y):
    """the height of the dished seat (bench.py's T)"""
    return ZTOP - sum(.0090 * math.exp(-(abs((x - c) / .285) ** 2.6 + abs((y - .002) / .150) ** 2.8)) for c in (-.355, .355))
def pad(t):
    """where the hand is at second t: x, y in the bench's space, its turn (rad, the fingers from +y toward -x), how much it presses 0..1"""
    x, y, s = STROKES[0][2], .004, 0.0; th = math.radians(8)
    for k, (a, b, x0, x1) in enumerate(STROKES):
        if t >= a: u = min(1.0, (t - a) / (b - a)); e = u * u * u * (10 - 15 * u + 6 * u * u); e = .55 * e + .45 * u * u * (3 - 2 * u); x = x0 + (x1 - x0) * e; y = .004 - .026 * math.sin(math.pi * e) * (1 if k == 0 else .8); th = math.radians(8 + 24 * e)
        if t >= b and k + 1 < len(STROKES): v = min(1.0, (t - b) / (STROKES[k + 1][0] + .25 - b)); v = v * v * (3 - 2 * v); th = math.radians(32 - 24 * v)            # between the wipes the wrist turns back while I step
    if t >= STROKES[1][0]: u = min(1.0, (t - STROKES[1][0]) / (STROKES[1][1] - STROKES[1][0])); w = min(1.0, max(0.0, (t - STROKES[0][1]) / (STROKES[1][0] + .25 - STROKES[0][1]))); w = w * w * (3 - 2 * w); th = math.radians(32 - 24 * w + 24 * u * u * (3 - 2 * u))
    p = min(1.0, max(0.0, (t - T0 - .05) / .25)); return x, y, th, p * p * (3 - 2 * p)
TOUCH = ((-.034, -.022), (.042, -.022), (.045, -.022), (-.017, .130), (.007, .130), (.030, .128), (.052, .109))                 # where my hand bears down, in its own frame: the heel, the four fingertips
def frame(t):
    """the pad's frame as a 4x4 list: lying on the seat with heel and fingertips, however the seat is hollowed; z up out of the wood, y the way of the fingers, x to the little finger's side"""
    x, y, th, p = pad(t); c, s = math.cos(th), math.sin(th); P = [(a * c - b * s, a * s + b * c) for a, b in TOUCH]; n = len(P); X = [q[0] for q in P]; Y = [q[1] for q in P]; Z = [seat(x + a, y + b) for a, b in P]; mx, my, mz = sum(X) / n, sum(Y) / n, sum(Z) / n; xx, yy, xy = sum((a - mx) ** 2 for a in X), sum((b - my) ** 2 for b in Y), sum((a - mx) * (b - my) for a, b in zip(X, Y)); xz, yz = sum((a - mx) * (h - mz) for a, h in zip(X, Z)), sum((b - my) * (h - mz) for b, h in zip(Y, Z)); D = xx * yy - xy * xy; sx, sy = (xz * yy - yz * xy) / D, (yz * xx - xz * xy) / D
    z = mz - sx * mx - sy * my + max(0.0, max(h - (mz + sx * (a - mx) + sy * (b - my)) for a, b, h in zip(X, Y, Z))) * .7; L = math.sqrt(sx * sx + sy * sy + 1); n = (-sx / L, -sy / L, 1 / L); f = (-s, c, 0.0); k = sum(a * b for a, b in zip(f, n)); f = tuple(a - k * b for a, b in zip(f, n)); L = math.sqrt(sum(q * q for q in f)); f = tuple(q / L for q in f); r = (f[1] * n[2] - f[2] * n[1], f[2] * n[0] - f[0] * n[2], f[0] * n[1] - f[1] * n[0]); z += .0016 * (1 - p)
    return [[r[0], f[0], n[0], x], [r[1], f[1], n[1], y], [r[2], f[2], n[2], z], [0, 0, 0, 1]]
if __name__ == '__main__':
    import numpy as np, numba as nb, cv2, sys, time
    nb.set_num_threads(4); F0 = int(round(1 + FPS * T0)); F1 = int(round(1 + FPS * T1)) - 1; H = np.load(os.path.join(OUT, 'hand.npz')); HG, HLO, HH = H['grid'], H['lo'], float(H['h'])       # my hand as a distance field in the pad's frame
    V_ = [float(q) for q in os.environ.get('RAG', '.320,.300,3,12,.078,.100,40').split(',')]; NAME = os.environ.get('RAG_OUT', 'rag'); W, L, S = V_[0], V_[1], .0026; R = .00095; DMIN = .0020; nu, nv = int(W / S) + 1, int(L / S) + 1; idx = lambda i, j: i * nv + j; r = np.random.default_rng(11)
    U, V = np.meshgrid(np.linspace(-.5, .5, nu), np.linspace(-.5, .5, nv), indexing='ij'); U, V = U.ravel(), V.ravel()
    @nb.njit(cache=True, fastmath=True)
    def ground(x, y):
        z = .445
        for c in (-.355, .355): z -= .0090 * math.exp(-(abs((x - c) / .285) ** 2.6 + abs((y - .002) / .150) ** 2.8))
        return z
    @nb.njit(cache=True, fastmath=True)
    def hand(px, py, pz, g, lo, h):
        """distance to the hand and the way out, in the pad's frame"""
        x, y, z = (px - lo[0]) / h, (py - lo[1]) / h, (pz - lo[2]) / h; a, b, c = int(math.floor(x)), int(math.floor(y)), int(math.floor(z))
        if a < 0 or b < 0 or c < 0 or a >= g.shape[0] - 1 or b >= g.shape[1] - 1 or c >= g.shape[2] - 1: return 1.0, 0.0, 0.0, 0.0
        u, v, w = x - a, y - b, z - c; f = lambda i, j, k: g[a + i, b + j, c + k]
        c00, c10, c01, c11 = f(0, 0, 0) * (1 - u) + f(1, 0, 0) * u, f(0, 1, 0) * (1 - u) + f(1, 1, 0) * u, f(0, 0, 1) * (1 - u) + f(1, 0, 1) * u, f(0, 1, 1) * (1 - u) + f(1, 1, 1) * u; d = (c00 * (1 - v) + c10 * v) * (1 - w) + (c01 * (1 - v) + c11 * v) * w
        gx = ((f(1, 0, 0) - f(0, 0, 0)) * (1 - v) + (f(1, 1, 0) - f(0, 1, 0)) * v) * (1 - w) + ((f(1, 0, 1) - f(0, 0, 1)) * (1 - v) + (f(1, 1, 1) - f(0, 1, 1)) * v) * w; gy = (c10 - c00) * (1 - w) + (c11 - c01) * w; gz = (c01 - c00) * (1 - v) + (c11 - c10) * v; n = math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-9; return d, gx / n, gy / n, gz / n
    @nb.njit(cache=True, fastmath=True)
    def step(x, v, w, tgt, C, rest, comp, M0, M1, usehand, g, lo, h, sub, dt, mu, damp, wall, d_min, near):
        """one frame: small steps, each: move, hold the threads' lengths, stay off the wood, off the hand, off itself"""
        n = len(x); hdt = dt / sub; lam = 0.0; p = np.empty_like(x)
        for s in range(sub):
            u0, u1 = s / sub, (s + 1) / sub; A = M0 * (1 - u1) + M1 * u1; B = M0 * (1 - u0) + M1 * u0
            for i in range(n):
                p[i] = x[i]
                if w[i] == 0.0: q = tgt[i]; x[i, 0] = A[0, 0] * q[0] + A[0, 1] * q[1] + A[0, 2] * q[2] + A[0, 3]; x[i, 1] = A[1, 0] * q[0] + A[1, 1] * q[1] + A[1, 2] * q[2] + A[1, 3]; x[i, 2] = max(A[2, 0] * q[0] + A[2, 1] * q[1] + A[2, 2] * q[2] + A[2, 3], ground(x[i, 0], x[i, 1]) + .00095); continue
                v[i, 2] -= 9.81 * hdt; v[i] *= damp
                x[i] += v[i] * hdt
            for k in range(len(C)):
                a, b = C[k, 0], C[k, 1]; wa, wb = w[a], w[b]
                if wa + wb == 0.0: continue
                dx, dy, dz = x[a, 0] - x[b, 0], x[a, 1] - x[b, 1], x[a, 2] - x[b, 2]; l = math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; al = comp[k] / (hdt * hdt); c = (l - rest[k]) / (wa + wb + al) / l
                x[a, 0] -= wa * c * dx; x[a, 1] -= wa * c * dy; x[a, 2] -= wa * c * dz; x[b, 0] += wb * c * dx; x[b, 1] += wb * c * dy; x[b, 2] += wb * c * dz
            if s % 2 == 0 or s == sub - 1: apart(x, w, d_min, near)
            for i in range(n):
                if w[i] == 0.0: continue
                if wall[0] > 0.0:                                              # while it is drawn together: four boards and a lid that close in on it
                    dx, dy, dz = x[i, 0] - A[0, 3], x[i, 1] - A[1, 3], x[i, 2] - A[2, 3]; a, b, c = A[0, 0] * dx + A[1, 0] * dy + A[2, 0] * dz - wall[3], A[0, 1] * dx + A[1, 1] * dy + A[2, 1] * dz - wall[4], A[0, 2] * dx + A[1, 2] * dy + A[2, 2] * dz; rx = wall[0] * (1 + .10 * math.sin(31 * b + 1)); ry = wall[1] * (1 + .12 * math.sin(27 * a + 2)); a, b, c = min(max(a, -rx), rx) + wall[3], min(max(b, -ry), ry) + wall[4], min(c, wall[2])
                    x[i, 0] = A[0, 0] * a + A[0, 1] * b + A[0, 2] * c + A[0, 3]; x[i, 1] = A[1, 0] * a + A[1, 1] * b + A[1, 2] * c + A[1, 3]; x[i, 2] = A[2, 0] * a + A[2, 1] * b + A[2, 2] * c + A[2, 3]
                if usehand:
                    dx, dy, dz = x[i, 0] - A[0, 3], x[i, 1] - A[1, 3], x[i, 2] - A[2, 3]; a, b, c = A[0, 0] * dx + A[1, 0] * dy + A[2, 0] * dz, A[0, 1] * dx + A[1, 1] * dy + A[2, 1] * dz, A[0, 2] * dx + A[1, 2] * dy + A[2, 2] * dz; d, gx, gy, gz = hand(a, b, c, g, lo, h)
                    if d < .0012:
                        e = min(.0012 - d, .0025); a += gx * e; b += gy * e; c += gz * e; ox, oy = p[i, 0] - B[0, 3], p[i, 1] - B[1, 3]; oz = p[i, 2] - B[2, 3]; a0, b0 = B[0, 0] * ox + B[1, 0] * oy + B[2, 0] * oz, B[0, 1] * ox + B[1, 1] * oy + B[2, 1] * oz; f = min(1.0, 1.2 * e / (math.sqrt((a - a0) ** 2 + (b - b0) ** 2) + 1e-9)); a += (a0 - a) * f; b += (b0 - b) * f
                        x[i, 0] = A[0, 0] * a + A[0, 1] * b + A[0, 2] * c + A[0, 3]; x[i, 1] = A[1, 0] * a + A[1, 1] * b + A[1, 2] * c + A[1, 3]; x[i, 2] = A[2, 0] * a + A[2, 1] * b + A[2, 2] * c + A[2, 3]
                z = ground(x[i, 0], x[i, 1]) + .00095
                if x[i, 2] < z:
                    e = z - x[i, 2]; x[i, 2] = z; dx, dy = x[i, 0] - p[i, 0], x[i, 1] - p[i, 1]; f = min(1.0, mu * (e + 4e-6) / (math.sqrt(dx * dx + dy * dy) + 1e-9)); x[i, 0] -= dx * f; x[i, 1] -= dy * f
            for i in range(n):
                for k in range(3):
                    q = (x[i, k] - p[i, k]) / hdt; v[i, k] = max(-2.5, min(2.5, q))
    @nb.njit(cache=True, fastmath=True)
    def apart(x, w, d, near):
        """the cloth has a thickness: no two threads that are not neighbours come closer than d"""
        n = len(x); c = 1.0 / d; lo0, lo1, lo2 = x[:, 0].min(), x[:, 1].min(), x[:, 2].min(); size = 1 << 16; head = np.full(size, -1, np.int32); nxt = np.empty(n, np.int32); key = lambda a, b, e: ((a * 73856093) ^ (b * 19349663) ^ (e * 83492791)) & (size - 1)
        for i in range(n): k = key(int((x[i, 0] - lo0) * c), int((x[i, 1] - lo1) * c), int((x[i, 2] - lo2) * c)); nxt[i] = head[k]; head[k] = i
        for i in range(n):
            a, b, e = int((x[i, 0] - lo0) * c), int((x[i, 1] - lo1) * c), int((x[i, 2] - lo2) * c)
            for da in (-1, 0, 1):
                for db in (-1, 0, 1):
                    for de in (-1, 0, 1):
                        j = head[key(a + da, b + db, e + de)]
                        while j >= 0:
                            if j > i and w[i] + w[j] > 0:
                                i0, j0 = i // near, i % near; i1, j1 = j // near, j % near
                                if abs(i0 - i1) > 1 or abs(j0 - j1) > 1:
                                    dx, dy, dz = x[i, 0] - x[j, 0], x[i, 1] - x[j, 1], x[i, 2] - x[j, 2]; l2 = dx * dx + dy * dy + dz * dz
                                    if l2 < d * d and l2 > 1e-14: l = math.sqrt(l2); q = .5 * (d - l) / l / (w[i] + w[j]); x[i, 0] += dx * q * w[i]; x[i, 1] += dy * q * w[i]; x[i, 2] += dz * q * w[i]; x[j, 0] -= dx * q * w[j]; x[j, 1] -= dy * q * w[j]; x[j, 2] -= dz * q * w[j]
                            j = nxt[j]
    # ---- the threads
    C, rest, comp = [], [], []
    def tie(i, j, k, l, c):
        if 0 <= k < nu and 0 <= l < nv: C.append((idx(i, j), idx(k, l))); rest.append(math.hypot((i - k) * W / (nu - 1), (j - l) * L / (nv - 1))); comp.append(c)
    for i in range(nu):
        for j in range(nv): tie(i, j, i + 1, j, 1e-9); tie(i, j, i, j + 1, 1e-9); tie(i, j, i + 1, j + 1, 4e-7); tie(i, j, i + 1, j - 1, 4e-7); tie(i, j, i + 2, j, 4e-7 * V_[2]); tie(i, j, i, j + 2, 4e-7 * V_[2]); tie(i, j, i + 5, j, 5e-6 * V_[3]); tie(i, j, i, j + 5, 5e-6 * V_[3])
    C, rest, comp = np.array(C, np.int64), np.array(rest), np.array(comp); order = r.permutation(len(C)); C, rest, comp = C[order], rest[order], comp[order]
    M = lambda t: np.array(frame(t)); up = lambda A, dz: A @ np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, dz], [0, 0, 0, 1.]]); A = M(T0); t_ = time.time()
    # ---- it falls a little rumpled, is drawn together, and the hand comes down on it
    a = math.radians(V_[6]); lx, ly = U * W, V * L; X = np.stack([np.cos(a) * lx - np.sin(a) * ly, np.sin(a) * lx + np.cos(a) * ly + .030, np.zeros(len(U))], 1); nz = sum(r.uniform(.4, 1) * np.sin(r.uniform(18, 60) * (lx * math.cos(q) + ly * math.sin(q)) + r.uniform(0, 6)) for q in r.uniform(0, math.pi, 9)); X[:, 2] = .018 + .006 * nz / nz.std() * .7
    x = X @ A[:3, :3].T + A[:3, 3]; v = np.zeros_like(x); w = np.ones(len(x)); tgt = np.zeros_like(x); N0 = 64; ez = lambda u: (lambda q: q * q * (3 - 2 * q))(min(1.0, max(0.0, u)))
    for k in range(N0):
        dz = lambda q: .070 * (1 - ez((q - 22) / 22)); e = ez((k - 2) / 20); wall = np.array([.55 * W - (.55 * W - V_[4]) * e, .56 * L - (.56 * L - V_[5]) * e, .045 - .012 * e, .010, .034]) if k < 48 else np.zeros(5)
        step(x, v, w, tgt, C, rest, comp, up(A, dz(k)), up(A, dz(k + 1)), True, HG, HLO, HH, 30, 1 / 24, .08 if k < 26 else .6, .990 if k < 48 else .97, wall, DMIN, nv)
        if k == 47:                                                                                        # the hand has it: from here on what it presses goes where it goes
            loc = (x - A[:3, 3]) @ A[:3, :3]; press = np.zeros(len(x), bool)
            for q in (0, .002, .004, .006, .008): press |= np.array([hand(*(p + (0, 0, q)), HG, HLO, HH)[0] for p in loc]) < .0022
            w[press] = 0.0; tgt[press] = loc[press]; print('gathered: extent mm', ((loc.max(0) - loc.min(0)) * 1000).round(), 'pressed', int(press.sum()), 'of', len(x), round(time.time() - t_), 's', flush=True)
    # cloth clings to cloth: where two layers lie on each other they hold on to one another, so the folds stay folds while it is dragged
    from scipy.spatial import cKDTree
    pr = np.array(sorted(cKDTree(x).query_pairs(1.75 * DMIN)), np.int64); far = (abs(pr[:, 0] // nv - pr[:, 1] // nv) > 3) | (abs(pr[:, 0] % nv - pr[:, 1] % nv) > 3); pr = pr[far]; pr = pr[r.random(len(pr)) < .5]; C = np.concatenate([C, pr]); rest = np.concatenate([rest, np.linalg.norm(x[pr[:, 0]] - x[pr[:, 1]], axis=1)]); comp = np.concatenate([comp, np.full(len(pr), 2e-7)]); order = r.permutation(len(C)); C, rest, comp = C[order], rest[order], comp[order]; print('layers that cling', len(pr), flush=True)
    keep = [x.copy()]; ts = [1 / FPS * (f - 1) for f in range(F0, F1 + 3)]
    for f0_, f1_ in zip(ts, ts[1:]): step(x, v, w, tgt, C, rest, comp, M(f0_), M(f1_), True, HG, HLO, HH, 40, 1 / 24, .20, .9965, np.zeros(5), DMIN, nv); keep.append(x.copy())
    @nb.njit(cache=True, fastmath=True)
    def iron(x, A, g, lo, h, nu, nv, w):
        """the teeth of the grid ironed out, a little; and nothing of the cloth in the wood or in my hand afterwards"""
        for _ in range(4):
            y = x.copy()
            for i in range(nu):
                for j in range(nv):
                    k = i * nv + j; s0 = s1 = s2 = 0.0; c = 0
                    for a, b in ((i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)):
                        if 0 <= a < nu and 0 <= b < nv: q = a * nv + b; s0 += y[q, 0]; s1 += y[q, 1]; s2 += y[q, 2]; c += 1
                    if c == 4 or (c == 3): x[k, 0] += .5 * (s0 / c - y[k, 0]) * (1.0 if c == 4 else .25); x[k, 1] += .5 * (s1 / c - y[k, 1]) * (1.0 if c == 4 else .25); x[k, 2] += .5 * (s2 / c - y[k, 2])
        for i in range(len(x)):
            for _ in range(3):
                dx, dy, dz = x[i, 0] - A[0, 3], x[i, 1] - A[1, 3], x[i, 2] - A[2, 3]; a, b, c = A[0, 0] * dx + A[1, 0] * dy + A[2, 0] * dz, A[0, 1] * dx + A[1, 1] * dy + A[2, 1] * dz, A[0, 2] * dx + A[1, 2] * dy + A[2, 2] * dz; d, gx, gy, gz = hand(a, b, c, g, lo, h)
                if d < .0011: e = .0011 - d; a += gx * e; b += gy * e; c += gz * e; x[i, 0] = A[0, 0] * a + A[0, 1] * b + A[0, 2] * c + A[0, 3]; x[i, 1] = A[1, 0] * a + A[1, 1] * b + A[1, 2] * c + A[1, 3]; x[i, 2] = A[2, 0] * a + A[2, 1] * b + A[2, 2] * c + A[2, 3]
                x[i, 2] = max(x[i, 2], ground(x[i, 0], x[i, 1]) + .00075)
    for q, x_ in zip(ts, keep): iron(x_, M(q), HG, HLO, HH, nu, nv, w)
    K = np.array(keep, np.float32); still = np.linalg.norm(K[-8] - K[-3], axis=1).max() * 1000; print('while the hand lies still, the cloth creeps by at most', round(float(still), 2), 'mm in 5 frames; between two frames of the wipe a thread leaves its own path by at most', round(float(np.linalg.norm(K[2:] - 2 * K[1:-1] + K[:-2], axis=2).max() * 1000), 1), 'mm'); faces = np.array([(idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)) for i in range(nu - 1) for j in range(nv - 1)], np.int32)
    np.savez_compressed(os.path.join(OUT, NAME + '.npz'), x=K, faces=faces, uv=np.stack([U + .5, V + .5], 1).astype(np.float32), f0=F0, press=press); print('dragged', K.shape, round(time.time() - t_), 's', flush=True)
    # ---- the oil: every place the cloth has lain on, and when
    px = 2000.0; w_, h_ = int(1.5 * px), int(.44 * px); when = np.full((h_, w_), 9.0, np.float32)
    for k in range(F1 - F0 + 1):
        X_ = K[k]; g = np.array([ground(a, b) for a, b in X_[:, :2]]); low = (X_[:, 2] - g < .0036); ok = low[faces].all(1); P = np.stack([(X_[:, 0] + .75) * px, (X_[:, 1] + .22) * px], 1); m = np.zeros((h_, w_), np.uint8); [cv2.fillConvexPoly(m, q, 255, cv2.LINE_8, 4) for q in np.round(P[faces[ok]] * 16).astype(np.int32)]
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)); when[(m > 0) & (when > 5)] = k / (F1 - F0)
    rg = np.random.default_rng(5); n = lambda sx, sy: (lambda q: q / q.std())(cv2.GaussianBlur(rg.normal(size=(h_, w_)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy)); xx, yy = np.meshgrid(np.arange(w_, dtype=np.float32), np.arange(h_, dtype=np.float32))
    warp = lambda q, i: cv2.remap(q, xx + 9 * n(40, 3), yy + 2.2 * n(60, 5) + 1.0 * n(14, 1.5), i, borderMode=cv2.BORDER_REPLICATE)                                      # oil runs along the grain: the edge frays that way
    ever = (when < 5).astype(np.float32); big = when.copy()
    for _ in range(40): d = cv2.erode(big, np.ones((3, 3), np.uint8)); big = np.where(big > 5, d, big)                                                                # the moment goes on past the edge, so that the edge itself is only the soft mask
    big = np.where(big > 5, 1.0, big); st = np.random.default_rng(5); rg = np.random.default_rng(5); e = warp(ever, cv2.INTER_LINEAR); rg = np.random.default_rng(5); b = warp(big.astype(np.float32), cv2.INTER_LINEAR); e = cv2.GaussianBlur(e, (0, 0), 2.2); im = np.zeros((h_, w_, 3), np.uint16); im[..., 2] = np.clip(b, 0, 1) * 65535; im[..., 1] = np.clip(e, 0, 1) * 65535; cv2.imwrite(os.path.join(OUT, NAME + '_wet.png' if NAME != 'rag' else 'wet.png'), im[::-1]); print('wet share of the seat', round(float(ever.mean()), 2), 'rows', (np.where(ever.any(1))[0][[0, -1]] / px - .22).round(3), round(time.time() - t_), 's')
