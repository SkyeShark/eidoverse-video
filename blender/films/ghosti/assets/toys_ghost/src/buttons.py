"""THE EYES ARE BUTTONS, SEWN ON. A button has its own even back; the patch of cloth under it lies flat against that back, the cloth around it follows, and a fold that hangs in front of a
button lies over it.
    seats(X, n, P, F)        -> for each eye: where its middle is sewn (a place in the net), how the threads run there, and the even seat it sits on
    sew(X, n, P, F, S, rest) -> the cloth with both buttons sewn on
    buttons(P, F, S, er, es) -> the two buttons' points
X the cloth's net (n*n, 3) metres, P the core, F the face (moves.py). Everything is measured from the middle of the head: a direction (degrees round, degrees up) and a distance."""
import numpy as np, numba as nb
import cloth as C
HW, HH = 7.1, 11.6                                                                       # half the width and half the height of an open eye, degrees seen from the head's middle
SHUT = .87                                                                               # how much of its height a closed eye loses (the last shot, seen from further off, keeps a thicker line: ghostmesh.main)
RISE, SUNK = 1.42, .20                                                                   # mm: how high the button's middle stands, how deep its rim is pressed in
def head(P): return C.from_core(np.array([[0, 0, C.ZH]]), P)[0], P[3:12].reshape(3, 3), np.array([P[12], P[13], P[14]])
def shape(F, sg):
    """where eye sg looks from: middle (deg), half sizes, how shut, its tilt, the bow of a closed lid"""
    ex, ey, bl, wide, smile, tilt, yaw = F[:7]; bl = float(np.clip(bl, 0, 1)); return sg * 20.5 + ex + (F[7 + (sg > 0)] if len(F) > 7 else 0.), (F[9 + (sg > 0)] if len(F) > 9 else 0.) + 5 + ey - sg * tilt * .35, HW * (1 + .10 * wide), HH * (1 + .15 * wide) * (1 - SHUT * bl), bl, np.radians(-tilt), bl * (2.3 if smile < .5 else -4.2)
def cheat(P, F, cam, most=58., give=.28):
    """F with five numbers more: how far each eye is slid toward the lens (left, right), and up (0), and how far round a button a fold is pushed aside (ghostmesh.POSE changes them for single poses). The one that has almost gone round the head is brought back until it can be read as a whole oval"""
    o, R, s = head(P); c = R.T @ (np.asarray(cam, float) - o); at = np.degrees(np.arctan2(c[0], -c[1])); out = []
    for sg in (-1, 1): q = (sg * 20.5 + F[0] - at + 180) % 360 - 180; out.append(0. if abs(q) <= most else np.sign(q) * (most + (min(abs(q), 100.) - most) * give) - q if abs(q) < 100. else np.sign(q) * (most + (100. - most) * give - 100.) * max(0., (130. - abs(q)) / 30.))
    return np.concatenate([np.asarray(F, float)[:7], out, [0., 0., 4.]])
def ray(az, el, P):
    """directions (deg) -> unit vectors in the world, and the bare head's distance that way (m)"""
    o, R, s = head(P); az, el = np.radians(az), np.radians(el); d = np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1) * s; L = np.linalg.norm(d, axis=-1, keepdims=True); return (d / L) @ R.T, C.RH * L[..., 0]
def place(F, sg, uu, vv):
    """a place on eye sg (1 its rim) -> its direction (deg)"""
    a0, e0, hw, hh, bl, tl, bow = shape(F, sg); u, v = uu * hw, vv * hh + bow * (uu ** 2 - .35); return a0 + u * np.cos(tl) - v * np.sin(tl), e0 + u * np.sin(tl) + v * np.cos(tl)
_T = {}
def tris(n, side=.132):
    if n not in _T: import pre; T = pre.grid_tris(n); u = (np.arange(n) / (n - 1) - .5) * side; c = np.stack([u[T // n].mean(1), u[T % n].mean(1)], 1); _T[n] = T[(np.hypot(*c.T) < .056) & (-(c[:, 0] + c[:, 1]) / np.sqrt(2) > -.004)]
    return _T[n]
def hit(X, n, o, d, least=.012):
    """the innermost thread the ray meets: its place in the net (real numbers), its distance; None if there is no cloth"""
    T = tris(n); a, b, c = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; e1, e2 = b - a, c - a; p = np.cross(d, e2); det = (e1 * p).sum(1); s = o - a; u = (s * p).sum(1) / (det + 1e-18); r = np.cross(s, e1); v = (r @ d) / (det + 1e-18); t = (e2 * r).sum(1) / (det + 1e-18); m = (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > least)
    if not m.any(): return None
    i = int(np.argmin(np.where(m, t, 9.))); w = np.array([1 - u[i] - v[i], u[i], v[i]]); g = np.stack([T[i] // n, T[i] % n], 1); return w @ g, float(t[i])
THREADS = np.array([[.7071, -.7071], [.7071, .7071]])                                     # how the net lies on a face at rest: columns = the net's i and j, rows = across, up
def seats(X, n, P, F):
    """[(place in the net, threads 2 x 2, (off the head mm, lean across, lean up))] for the left and the right eye"""
    o, R, s = head(P); S = []; h = .132 / (n - 1)
    for sg in (-1, 1):
        a0, e0, hw, hh, bl, tl, bow = shape(F, sg); hv = max(hh, 5.) / max(hh, 1e-6); G = [(0, 0)] + [(q * np.cos(a), q * np.sin(a)) for q in (.35, .65, .9) for a in np.arange(12) * np.pi / 6]; K = []
        for uu, vv in G:
            az, el = place(F, sg, uu, vv * hv); d, rh = ray(np.array([az]), np.array([el]), P); q = hit(X, n, o, d[0], .8 * rh[0]); K.append((uu, vv, *(q[0] if q else (np.nan, np.nan)), (q[1] - rh[0]) * 1000 if q else np.nan))
        K = np.array(K); ok = np.isfinite(K[:, 2])
        if ok.sum() < 6: S.append((np.array([n / 2 + sg * 3., n / 2 - 9.]), THREADS.copy(), (.8, 0., 0.))); continue
        k = K[ok]; w = np.ones(len(k)); B = np.stack([np.ones(len(k)), k[:, 0], k[:, 1]], 1); c = np.array([np.median(k[:, 4]), 0, 0])
        for _ in range(10): e = k[:, 4] - B @ c; w = (1 + 1.5 * (e < 0)) / (1 + (np.abs(e) / .35) ** 2); W = np.sqrt(w)[:, None]; c = np.linalg.solve((B * W).T @ (B * W) + np.diag([0, 1.5, 1.5]), (B * W).T @ (k[:, 4] * W[:, 0]))
        good = np.abs(k[:, 4] - B @ c) < .9; c[1], c[2] = np.clip(c[1], -.8, .8), np.clip(c[2], -1.0, 1.0); c[0] = np.clip(c[0], .45 + .5 * abs(c[1]) + .5 * abs(c[2]), 9.)
        r_ = C.RH * 1000 * (P[12] + P[14]) / 2 + c[0]; mm = np.stack([k[:, 0] * np.radians(hw) * r_ * np.cos(np.radians(e0)), k[:, 1] * np.radians(max(hh, 5.)) * r_], 1); ij = k[:, 2:4] * h * 1000; g = good if good.sum() > 7 else np.ones(len(k), bool)     # net places against millimetres on the face
        A = np.linalg.lstsq(np.c_[ij[g], np.ones(g.sum())], mm[g], rcond=None)[0]; J = A[:2].T; U, sv, Vt = np.linalg.svd(J); Q = U @ Vt; turned = np.linalg.det(Q) * np.linalg.det(THREADS) < 0 or (Q * THREADS).sum() < 1.0; Q = THREADS.copy() if turned else Q
        mid = np.median(ij[g] - mm[g] @ Q, 0) if g.any() else ij[0]; S.append((mid / (h * 1000), Q, tuple(float(q) for q in c)))
    return S
def seat_r(q, uu, vv, rh): m = np.maximum(np.hypot(uu, vv), 1.); k = np.minimum(m, 1.6) / m; return rh + (q[0] + q[1] * uu * k + q[2] * vv * k) * .001
@nb.njit(cache=True, fastmath=True)
def _relax(X, X0, w, near, n, L0, it, O, RT, s, rh0, E, dome):
    """w: 0 a held point ... 1 free. near: the cloth right around a button (1 left, 2 right one). E: two eyes (a0, e0, hw, hh, tl, bow, off, la, lv) ; dome: height (m)"""
    LD = L0 * math_sqrt2
    for t in range(it):
        for col in range(2):
            for i in range(n):
                for j in range(col, n - 1, 2):
                    a = i * n + j; b = a + 1; W = w[a] + w[b]
                    if W > 0: _pull(X, a, b, L0, w[a] / W, w[b] / W, 1.0)
            for i in range(col, n - 1, 2):
                for j in range(n):
                    a = i * n + j; b = a + n; W = w[a] + w[b]
                    if W > 0: _pull(X, a, b, L0, w[a] / W, w[b] / W, 1.0)
        for i in range(n - 1):
            for j in range(n - 1):
                for d in range(2):
                    a = i * n + j + d; b = a + n + 1 - 2 * d; W = w[a] + w[b]
                    if W > 0: _pull(X, a, b, LD, w[a] / W, w[b] / W, .15)
        for dr in range(2):
            st = 1 if dr == 0 else n
            for i in range(n):
                for j in range(1, n - 1):
                    m = i * n + j if dr == 0 else j * n + i; a, b = m - st, m + st; W = w[a] + 4 * w[m] + w[b]
                    if W > 0:
                        for q in range(3): e = .35 * (X[a, q] - 2 * X[m, q] + X[b, q]) / W; X[a, q] -= w[a] * e; X[m, q] += 2 * w[m] * e; X[b, q] -= w[b] * e
        for k in range(n * n):
            if w[k] <= 0: continue
            q = .010 + .05 * (1 - w[k])
            for c in range(3): X[k, c] += q * (X0[k, c] - X[k, c])
            x, y, z = X[k, 0] - O[0], X[k, 1] - O[1], X[k, 2] - O[2]; r = np.sqrt(x * x + y * y + z * z) + 1e-12; a, b, c_ = (RT[0, 0] * x + RT[0, 1] * y + RT[0, 2] * z) / s[0], (RT[1, 0] * x + RT[1, 1] * y + RT[1, 2] * z) / s[1], (RT[2, 0] * x + RT[2, 1] * y + RT[2, 2] * z) / s[2]; L = np.sqrt(a * a + b * b + c_ * c_) + 1e-12; a /= L; b /= L; c_ /= L
            rh = rh0 * np.sqrt((a * s[0]) ** 2 + (b * s[1]) ** 2 + (c_ * s[2]) ** 2); lo = 0.0
            if c_ > -.55 and r > .55 * rh and r < rh + .00035: lo = rh + .00035
            az = np.degrees(np.arctan2(a, -b)); el = np.degrees(np.arcsin(min(1., max(-1., c_))))
            for e in range(2):
                u = az - E[e, 0]; v = el - E[e, 1]
                if abs(u) > 24 or abs(v) > 30: continue
                cu, su = np.cos(E[e, 4]), np.sin(E[e, 4]); u, v = u * cu + v * su, -u * su + v * cu; uu = u / E[e, 2]; vv = (v - E[e, 5] * (uu * uu - .35)) / E[e, 3]; m = np.sqrt(uu * uu + vv * vv); mm = max(m, 1.); f = min(mm, 1.6) / mm; at = rh + E[e, 6] + E[e, 7] * uu * f + E[e, 8] * vv * f
                if m > 1.7 or r < at - .0008 or r > at + .012: continue
                if near[k] == e + 1:                                                                          # the button's own layer never climbs over its rim
                    if m < 1.10 and r > at: r = at; X[k, 0] = O[0] + x * r / Lx(x, y, z); X[k, 1] = O[1] + y * r / Lx(x, y, z); X[k, 2] = O[2] + z * r / Lx(x, y, z)
                    continue
                if near[k] == e + 11:                                                                         # the fold that starts beside it is pushed aside, it does not lie over the edge
                    if m < 1.22:
                        f = 1.22 / (m + 1e-6); uu *= f; vv *= f; u = uu * E[e, 2]; v = vv * E[e, 3] + E[e, 5] * (uu * uu - .35); az = np.radians(E[e, 0] + u * cu - v * su); el = np.radians(E[e, 1] + u * su + v * cu); a, b, c_ = np.sin(az) * np.cos(el) * s[0], -np.cos(az) * np.cos(el) * s[1], np.sin(el) * s[2]; L = r / Lx(a, b, c_); a *= L; b *= L; c_ *= L
                        x, y, z = RT[0, 0] * a + RT[1, 0] * b + RT[2, 0] * c_, RT[0, 1] * a + RT[1, 1] * b + RT[2, 1] * c_, RT[0, 2] * a + RT[1, 2] * b + RT[2, 2] * c_; X[k, 0] = O[0] + x; X[k, 1] = O[1] + y; X[k, 2] = O[2] + z
                    break
                g = max(0., m - .40)
                if g < 1.: lo = max(lo, at + .00030 + dome[e] * np.sqrt(1 - g * g))
            if lo > r: g = lo / r; X[k, 0] = O[0] + x * g; X[k, 1] = O[1] + y * g; X[k, 2] = O[2] + z * g
@nb.njit(cache=True, fastmath=True)
def _apart(X, w, idx, rad, n, cs, head, nxt):
    """the layers of cloth keep their distance (idx: the points looked at; w 0: a point that stays where it is)"""
    M = len(head); head[:] = -1
    for a in range(len(idx)): k = idx[a]; q = (int(np.floor(X[k, 0] / cs)) * 73856093 ^ int(np.floor(X[k, 1] / cs)) * 19349663 ^ int(np.floor(X[k, 2] / cs)) * 83492791) % M; nxt[a] = head[q]; head[q] = a
    for a in range(len(idx)):
        k = idx[a]; i, j = k // n, k % n; ca, cb, cc = int(np.floor(X[k, 0] / cs)), int(np.floor(X[k, 1] / cs)), int(np.floor(X[k, 2] / cs))
        for da in range(-1, 2):
            for db in range(-1, 2):
                for dc in range(-1, 2):
                    b = head[((ca + da) * 73856093 ^ (cb + db) * 19349663 ^ (cc + dc) * 83492791) % M]
                    while b >= 0:
                        o = idx[b]
                        if b > a and w[k] + w[o] > 0 and (abs(o // n - i) > 1 or abs(o % n - j) > 1):
                            dx, dy, dz = X[o, 0] - X[k, 0], X[o, 1] - X[k, 1], X[o, 2] - X[k, 2]; r2 = dx * dx + dy * dy + dz * dz; d = rad[k] + rad[o]
                            if 1e-14 < r2 < d * d: r = np.sqrt(r2); e = (d - r) / r / (w[k] + w[o]); X[k, 0] -= w[k] * e * dx; X[k, 1] -= w[k] * e * dy; X[k, 2] -= w[k] * e * dz; X[o, 0] += w[o] * e * dx; X[o, 1] += w[o] * e * dy; X[o, 2] += w[o] * e * dz
                        b = nxt[b]
@nb.njit(cache=True, fastmath=True)
def _ease(X, X0, w, near, n, L0, it, O, RT, s, rh0, E, dome, held, seat, idx, rad, cs, head, nxt, jump):
    """as _relax, but nothing jumps: the patch travels to its seat, no point is moved more than `jump` in one turn, and no layer gets past another on the way. w: 0 a held point ... 1 free. near: the cloth right around a button (1 left, 2 right one). E: two eyes (a0, e0, hw, hh, tl, bow, off, la, lv) ; dome: height (m)"""
    LD = L0 * math_sqrt2
    for t in range(it):
        a = min(1.0, (t + 1) / (.5 * it))
        for k in held:
            for c in range(3): X[k, c] = X0[k, c] + a * (seat[k, c] - X0[k, c])
        for col in range(2):
            for i in range(n):
                for j in range(col, n - 1, 2):
                    a = i * n + j; b = a + 1; W = w[a] + w[b]
                    if W > 0: _pull(X, a, b, L0, w[a] / W, w[b] / W, 1.0)
            for i in range(col, n - 1, 2):
                for j in range(n):
                    a = i * n + j; b = a + n; W = w[a] + w[b]
                    if W > 0: _pull(X, a, b, L0, w[a] / W, w[b] / W, 1.0)
        for i in range(n - 1):
            for j in range(n - 1):
                for d in range(2):
                    a = i * n + j + d; b = a + n + 1 - 2 * d; W = w[a] + w[b]
                    if W > 0: _pull(X, a, b, LD, w[a] / W, w[b] / W, .15)
        for dr in range(2):
            st = 1 if dr == 0 else n
            for i in range(n):
                for j in range(1, n - 1):
                    m = i * n + j if dr == 0 else j * n + i; a, b = m - st, m + st; W = w[a] + 4 * w[m] + w[b]
                    if W > 0:
                        for q in range(3): e = .35 * (X[a, q] - 2 * X[m, q] + X[b, q]) / W; X[a, q] -= w[a] * e; X[m, q] += 2 * w[m] * e; X[b, q] -= w[b] * e
        for k in range(n * n):
            if w[k] <= 0: continue
            ox, oy, oz = X[k, 0], X[k, 1], X[k, 2]
            q = .010 + .05 * (1 - w[k])
            for c in range(3): X[k, c] += q * (X0[k, c] - X[k, c])
            x, y, z = X[k, 0] - O[0], X[k, 1] - O[1], X[k, 2] - O[2]; r = np.sqrt(x * x + y * y + z * z) + 1e-12; a, b, c_ = (RT[0, 0] * x + RT[0, 1] * y + RT[0, 2] * z) / s[0], (RT[1, 0] * x + RT[1, 1] * y + RT[1, 2] * z) / s[1], (RT[2, 0] * x + RT[2, 1] * y + RT[2, 2] * z) / s[2]; L = np.sqrt(a * a + b * b + c_ * c_) + 1e-12; a /= L; b /= L; c_ /= L
            rh = rh0 * np.sqrt((a * s[0]) ** 2 + (b * s[1]) ** 2 + (c_ * s[2]) ** 2); lo = 0.0
            if c_ > -.55 and r > .55 * rh and r < rh + .00035: lo = rh + .00035
            az = np.degrees(np.arctan2(a, -b)); el = np.degrees(np.arcsin(min(1., max(-1., c_))))
            for e in range(2):
                u = az - E[e, 0]; v = el - E[e, 1]
                if abs(u) > 24 or abs(v) > 30: continue
                cu, su = np.cos(E[e, 4]), np.sin(E[e, 4]); u, v = u * cu + v * su, -u * su + v * cu; uu = u / E[e, 2]; vv = (v - E[e, 5] * (uu * uu - .35)) / E[e, 3]; m = np.sqrt(uu * uu + vv * vv); mm = max(m, 1.); f = min(mm, 1.6) / mm; at = rh + E[e, 6] + E[e, 7] * uu * f + E[e, 8] * vv * f
                if m > 1.7 or r < at - .0008 or r > at + .012: continue
                if near[k] == e + 1:                                                                          # the button's own layer never climbs over its rim
                    if m < 1.10 and r > at: r = at; X[k, 0] = O[0] + x * r / Lx(x, y, z); X[k, 1] = O[1] + y * r / Lx(x, y, z); X[k, 2] = O[2] + z * r / Lx(x, y, z)
                    continue
                if near[k] == e + 11:                                                                         # the fold that starts beside it is pushed aside, it does not lie over the edge
                    if m < 1.22:
                        f = 1.22 / (m + 1e-6); uu *= f; vv *= f; u = uu * E[e, 2]; v = vv * E[e, 3] + E[e, 5] * (uu * uu - .35); az = np.radians(E[e, 0] + u * cu - v * su); el = np.radians(E[e, 1] + u * su + v * cu); a, b, c_ = np.sin(az) * np.cos(el) * s[0], -np.cos(az) * np.cos(el) * s[1], np.sin(el) * s[2]; L = r / Lx(a, b, c_); a *= L; b *= L; c_ *= L
                        x, y, z = RT[0, 0] * a + RT[1, 0] * b + RT[2, 0] * c_, RT[0, 1] * a + RT[1, 1] * b + RT[2, 1] * c_, RT[0, 2] * a + RT[1, 2] * b + RT[2, 2] * c_; X[k, 0] = O[0] + x; X[k, 1] = O[1] + y; X[k, 2] = O[2] + z
                    break
                g = max(0., m - .40)
                if g < 1.: lo = max(lo, at + .00030 + dome[e] * np.sqrt(1 - g * g))
            if lo > r: g = lo / r; X[k, 0] = O[0] + x * g; X[k, 1] = O[1] + y * g; X[k, 2] = O[2] + z * g
            dx, dy, dz = X[k, 0] - ox, X[k, 1] - oy, X[k, 2] - oz; d = np.sqrt(dx * dx + dy * dy + dz * dz)
            if d > jump: d = jump / d; X[k, 0] = ox + dx * d; X[k, 1] = oy + dy * d; X[k, 2] = oz + dz * d
        _apart(X, w, idx, rad, n, cs, head, nxt)
math_sqrt2 = 1.4142135623730951
@nb.njit(cache=True, fastmath=True)
def Lx(x, y, z): return np.sqrt(x * x + y * y + z * z) + 1e-12
@nb.njit(cache=True, fastmath=True)
def _pull(X, a, b, L0, wa, wb, k):
    dx, dy, dz = X[b, 0] - X[a, 0], X[b, 1] - X[a, 1], X[b, 2] - X[a, 2]; L = np.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12; e = k * (L - L0) / L; X[a, 0] += wa * e * dx; X[a, 1] += wa * e * dy; X[a, 2] += wa * e * dz; X[b, 0] -= wb * e * dx; X[b, 1] -= wb * e * dy; X[b, 2] -= wb * e * dz
def sew(X, n, P, F, S, rest=1.0, it=140, gentle=False):
    """the patch under each button is laid on its seat, thread by thread; then the cloth within a finger's breadth is let go for a moment and finds its way round the button"""
    X0 = X.copy(); X = X.copy(); h = .132 / (n - 1); o, R, s = head(P); I, J = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); I, J = I.ravel(), J.ravel(); w = np.zeros(n * n); held = np.zeros(n * n, bool); near = np.zeros(n * n, np.int64); E = np.zeros((2, 9)); dome = np.zeros(2)
    for e, (sg, (mid, Q, c)) in enumerate(zip((-1, 1), S)):
        a0, e0, hw, hh, bl, tl, bow = shape(F, sg); hb = max(hh, 5.); r_ = C.RH * 1000 * (P[12] + P[14]) / 2 + c[0]; mm = np.stack([I - mid[0], J - mid[1]], 1) * h * 1000 * rest @ Q.T; uu = mm[:, 0] / (np.radians(hw) * r_ * np.cos(np.radians(e0))); vv = mm[:, 1] / (np.radians(hb) * r_); rho = np.hypot(uu, vv); k = np.flatnonzero(rho < 1.12)
        a0_, e0_ = place(F, sg, uu[k], vv[k] * hb / hh); d, rh = ray(a0_, e0_, P); X[k] = o + d * seat_r(c, uu[k], vv[k], rh)[:, None]; held[k] = True; near[(rho < (F[11] if len(F) > 11 else 4.0)) & (near == 0)] = e + 11; near[rho < 2.4] = e + 1; mc = o + ray(np.array([a0]), np.array([e0]), P)[0][0] * (r_ * .001); D = np.minimum(np.linalg.norm(X0 - mc, axis=1), np.hypot(*mm.T) * .001 * .8); w = np.maximum(w, np.clip((.0165 - D) / .0055, 0, 1))
        E[e] = a0, e0, hw, hb, tl, bow, c[0] * .001, c[1] * .001, c[2] * .001; dome[e] = RISE * .001 * (1 - .66 * bl)
    w[held] = 0.
    if not gentle: _relax(X, X0, w, near, n, h * rest, it, o, R.T.copy(), s, C.RH, E, dome); return X
    seat = X; X = X0.copy(); idx = np.flatnonzero(np.minimum(*[np.linalg.norm(X0 - (o + ray(np.array([E[e, 0]]), np.array([E[e, 1]]), P)[0][0] * .024), axis=1) for e in (0, 1)]) < .036); rad = np.where((np.minimum(I, J) == 0) | (np.maximum(I, J) == n - 1), .00100, .46 * h); _ease(X, X0, w, near, n, h * rest, 2 * it, o, R.T.copy(), s, C.RH, E, dome, np.flatnonzero(held), seat, idx, rad, .0021, np.empty(4 * len(idx) + 7, np.int64), np.empty(len(idx), np.int64), .00015); return X
def buttons(P, F, S, er, es):
    """[points of the left one, of the right one]: the middle, then er rings of es points"""
    o = head(P)[0]; a = np.arange(es) * 2 * np.pi / es; rr = np.linspace(0, 1, er + 1)[1:] ** .85; uu, vv = np.concatenate([[0], (rr[:, None] * np.cos(a)).ravel()]), np.concatenate([[0], (rr[:, None] * np.sin(a)).ravel()]); rho = np.concatenate([[0], np.repeat(rr, es)]); out = []
    for sg, (mid, Q, c) in zip((-1, 1), S): bl, hh = shape(F, sg)[4], shape(F, sg)[3]; d, rh = ray(*place(F, sg, uu, vv), P); out.append(o + d * (seat_r(c, uu, vv * hh / max(hh, 5.), rh) + .0001 + (RISE * (1 - .66 * bl) * np.sqrt(np.maximum(0, 1 - rho ** 2)) - SUNK) * .001)[:, None])
    return out
