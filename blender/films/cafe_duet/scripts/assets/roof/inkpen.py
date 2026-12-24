"""inkpen.py (12-22, the lead, by hand): HARD SURFACE DETAIL DRAWN PIXEL BY PIXEL, no detailed model and no bake.
 "it'd be really interesting for hard surface if you could pixel draw elements instead of baking them actually" ... "if it looks good without a baked sculpt also you don't need it".

A drawing is a list of elements on a flat sheet in millimetres. Each is a DISTANCE to a shape (a path with round corners, a disc, a box, a curve, a ring, a key with lobes) and a PROFILE over that distance
(a recess with a round lip, a leaning wall and a round foot; a dome; a hose; a louvre; a weld). Heights add up, so a screw sits in its seat, the seat in a pocket, the pocket in a plate. Slope, tangent normal,
wear and dirt masks and the material come from the same two numbers, exactly, at any size of page. Every texel is evaluated n x n times and averaged, only where something happens.

    s = Sheet(200, 200)
    s.sink(path([(x, y), ...], r=4), 1.6, lip=.35, foot=.3)       a pocket; depth < 0: a raised plate
    s.groove(path(...), 0.8, 1.4)                                  a part line along an outline
    s.hose(curve([...]), r=2.6, braid=1.8)                         a braided hose lying on the floor under it
    m = s.page(2048, n=4)                                          dict: normal (y up), height, ao, edge, deep, albedo, rough, metal
It cannot do undercuts, anything that stands free, or the outline: those stay geometry."""
import numba as nb
import numpy as np

PATH, DISC, BOX, CURVE, RING, LOBES, HEXA, OVAL = range(8)
SINK, DOME, HOSE, RAMP, KNURL, TURNED, BEAD, PAINT = range(8)
NP_, NQ = 8, 9


# ================================================================================================ outlines
def path(pts, r=0.0, fine=0.012):
    """a closed outline through pts with corners of radius r (a number, or one a corner), as a fine polygon"""
    P = np.asarray(pts, float)
    n = len(P)
    R = np.broadcast_to(np.asarray(r, float), (n,))
    out = []
    for i in range(n):
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        u, v = a - b, c - b
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        u, v = u / lu, v / lv
        ang = np.arccos(np.clip(u @ v, -1, 1))
        if R[i] <= 1e-9 or abs(np.pi - ang) < 1e-3:
            out.append(b)
            continue
        t = min(R[i] / np.tan(ang / 2), 0.499 * min(lu, lv))
        rr = t * np.tan(ang / 2)
        m = (u + v) / np.linalg.norm(u + v)
        o = b + m * rr / np.sin(ang / 2)
        p0, p1 = b + u * t - o, b + v * t - o
        a0, a1 = np.arctan2(p0[1], p0[0]), np.arctan2(p1[1], p1[0])
        d = (a1 - a0 + np.pi) % (2 * np.pi) - np.pi
        k = max(int(np.ceil(abs(d) / np.arccos(max(0.0, 1 - fine / max(rr, 0.05))) / 2)), 3)
        for q in np.linspace(0, 1, k + 1):
            out.append(o + rr * np.array([np.cos(a0 + d * q), np.sin(a0 + d * q)]))
    V = np.array(out)
    x, y = V[:, 0], V[:, 1]
    if np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y) < 0:                  # always the same way round, so that inside is one side
        V = V[::-1]
    return V


def rect(x, y, w, h, r=0.0, cut=0.0):
    """a rectangle from its corner; cut: corners taken off at 45 degrees"""
    if cut <= 0:
        return path([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], r)
    c = cut
    return path([(x + c, y), (x + w - c, y), (x + w, y + c), (x + w, y + h - c), (x + w - c, y + h), (x + c, y + h), (x, y + h - c), (x, y + c)], r)


def inset(V, d):
    """the outline moved inwards by d (gentle outlines only: every edge moves along its own normal)"""
    e = np.roll(V, -1, 0) - V
    e /= np.maximum(np.linalg.norm(e, axis=1, keepdims=True), 1e-12)
    n = np.stack([-e[:, 1], e[:, 0]], 1)
    m = n + np.roll(n, 1, 0)
    m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9)
    return V + m * (d / np.maximum((m * n).sum(1, keepdims=True), 0.3))


def curve(pts, step=0.25):
    """a smooth open curve through pts"""
    from scipy.interpolate import CubicSpline
    P = np.asarray(pts, float)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) ** 0.5)]
    c = CubicSpline(t, P)
    f = c(np.linspace(0, t[-1], 400))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(f, axis=0), axis=1))]
    k = max(int(s[-1] / step), 2)
    q = np.linspace(0, s[-1], k + 1)
    return np.stack([np.interp(q, s, f[:, 0]), np.interp(q, s, f[:, 1])], 1)


# ================================================================================================ one element at one place
@nb.njit(cache=True, fastmath=True)
def _d(kind, p, x, y):
    """the small shapes: distance only"""
    u, v = x - p[0], y - p[1]
    if kind == DISC:
        return np.sqrt(u * u + v * v) - p[2]
    if kind == RING:
        return abs(np.sqrt(u * u + v * v) - p[2]) - p[3]
    if kind == LOBES:
        return (np.sqrt(u * u + v * v) - p[2] * (1 + p[4] * np.cos(p[3] * (np.arctan2(v, u) + p[5])))) * 0.86
    c, s = np.cos(p[5]), np.sin(p[5])
    u, v = c * u + s * v, -s * u + c * v
    if kind == BOX:
        qx, qy = abs(u) - p[2] + p[4], abs(v) - p[3] + p[4]
        return np.sqrt(max(qx, 0.0) ** 2 + max(qy, 0.0) ** 2) + min(max(qx, qy), 0.0) - p[4]
    if kind == HEXA:
        return max(0.8660254 * abs(u) + 0.5 * abs(v), abs(v)) - p[2]
    return (np.sqrt((u / p[2]) ** 2 + (v / p[3]) ** 2) - 1) * min(p[2], p[3])


@nb.njit(cache=True, fastmath=True)
def _dist(kind, p, V, S, cand, nc, x, y):
    """-> distance (inside < 0), its slope in x and y, length along a curve, sideways offset on it"""
    if kind == PATH or kind == CURVE:
        best, bi, bt = 1e30, 0, 0.0
        for q in range(nc):
            i = cand[q]
            ax, ay = V[i, 0], V[i, 1]
            dx, dy = V[i, 2] - ax, V[i, 3] - ay
            t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-18)
            t = min(max(t, 0.0), 1.0)
            ex, ey = x - ax - t * dx, y - ay - t * dy
            d2 = ex * ex + ey * ey
            if d2 < best:
                best, bi, bt = d2, i, t
        ax, ay, bx, by = V[bi, 0], V[bi, 1], V[bi, 2], V[bi, 3]
        dx, dy = bx - ax, by - ay
        side = dx * (y - ay) - dy * (x - ax)
        d = np.sqrt(best)
        if d > 1e-7:
            gx, gy = (x - ax - bt * dx) / d, (y - ay - bt * dy) / d
        else:
            L = np.sqrt(dx * dx + dy * dy) + 1e-18
            gx, gy = (dy / L, -dx / L) if side <= 0 else (-dy / L, dx / L)
        if kind == PATH:
            return (-d, -gx, -gy, 0.0, 0.0) if side > 0 else (d, gx, gy, 0.0, 0.0)
        return d - p[0], gx, gy, S[bi] + bt * np.sqrt(dx * dx + dy * dy), (d if side > 0 else -d)
    if kind == DISC or kind == RING:
        u, v = x - p[0], y - p[1]
        r = np.sqrt(u * u + v * v) + 1e-12
        if kind == DISC:
            return r - p[2], u / r, v / r, 0.0, 0.0
        g = 1.0 if r > p[2] else -1.0
        return abs(r - p[2]) - p[3], g * u / r, g * v / r, 0.0, 0.0
    e = 2e-4
    d = _d(kind, p, x, y)
    return d, (_d(kind, p, x + e, y) - _d(kind, p, x - e, y)) / (2 * e), (_d(kind, p, x, y + e) - _d(kind, p, x, y - e)) / (2 * e), 0.0, 0.0


@nb.njit(cache=True, fastmath=True)
def _wall(d, D, lip, foot, draft):
    """a recess of depth D > 0: height (0 outside, -D on the floor) and its slope over d"""
    a = 1.5707963 - draft
    sa, ca = np.sin(a), np.cos(a)
    need = (lip + foot) * (1 - ca)
    if need > D:
        lip, foot = lip * D / need, foot * D / need
    ta = np.tan(a / 2)
    t1, t2, xb, x = lip * ta, foot * ta, D * ca / sa, -d
    if x <= -t1:
        return 0.0, 0.0
    if x <= -t1 + lip * sa:
        u = x + t1
        q = np.sqrt(max(lip * lip - u * u, 1e-12))
        return q - lip, u / q
    if x <= xb + t2 - foot * sa:
        return -x * sa / ca, sa / ca
    if x <= xb + t2:
        u = xb + t2 - x
        q = np.sqrt(max(foot * foot - u * u, 1e-12))
        return -D + foot - q, u / q
    return -D, 0.0


@nb.njit(cache=True, fastmath=True)
def _relief(op, p, q, d, s, o, x, y):
    """the heights with a pattern on them (their slope is taken by differences)"""
    if op == HOSE:
        r = q[0]
        c = abs(o)
        if c >= r or d >= 0:
            return 0.0
        z = q[4] + np.sqrt(r * r - c * c)
        if q[1] > 0:                                                     # a braid: two families of yarns that pass over and under each other
            th = np.arcsin(o / r) / 3.1415927 * q[3]
            a, b = s / q[1] + th, s / q[1] - th
            ia, ib = np.floor(a), np.floor(b)
            fa, fb = 2 * (a - ia) - 1, 2 * (b - ib) - 1                  # across each yarn, -1 to 1
            over = 1.0 if int(ia + ib) % 2 == 0 else -1.0
            w = np.cos(1.5707963 * fb) * over
            u = np.cos(1.5707963 * fa) * over
            ya = np.sqrt(max(1 - 0.94 * fa * fa, 0.0)) + 0.55 * w
            yb = np.sqrt(max(1 - 0.94 * fb * fb, 0.0)) - 0.55 * u
            z += q[2] * (max(ya, yb) - 1.0)
        elif q[1] < 0:                                                   # corrugated
            z += q[2] * np.cos(6.2831853 * s / -q[1])
        return z
    if op == RAMP:                                                       # depth > 0: sinks towards the far side; < 0: a hood that rises towards it
        D = abs(q[0])
        t = min(max(((x - q[4]) * q[6] + (y - q[5]) * q[7]) / q[8], 0.0), 1.0)
        w = _wall(d, D, q[1], q[2], q[3])[0]
        return w * t if q[0] > 0 else -w * np.sin(1.5707963 * t)
    if d >= 0:
        return 0.0
    e = min(-d / q[2], 1.0)
    e = e * e * (3 - 2 * e)
    if op == KNURL:
        a = np.arctan2(y - p[1], x - p[0]) * q[1] / 6.2831853
        f = 2 * (a - np.floor(a)) - 1
        return q[0] * e * (np.sqrt(max(1 - 0.96 * f * f, 0.0)) - 0.6)
    if op == TURNED:
        r = np.sqrt((x - p[0]) ** 2 + (y - p[1]) ** 2)
        return q[0] * e * np.sin(6.2831853 * r / q[1])
    if op == BEAD:
        c = min(abs(o) / p[0], 1.0)
        f = (s + 0.16 * np.sin(2.3 * s) + 0.10 * np.sin(5.1 * s)) / q[1] - 1.5 * np.sqrt(1 - c * c)
        k = np.floor(f)
        f = f - k                                                        # each pass of the torch is a flat scale that overlaps the last one, none like its neighbour
        j = np.sin(12.9898 * k) * 43758.5453
        j = j - np.floor(j)
        return q[0] * (1 - c * c) ** 0.6 * (0.84 + 0.16 * (1 - f) ** 0.7 + 0.10 * (j - 0.5) + 0.06 * np.sin(1.7 * s))
    return 0.0


@nb.njit(cache=True, fastmath=True)
def _height(kind, op, p, q, V, S, cand, nc, x, y):
    """-> height, its slope in x and y, distance"""
    d, gx, gy, s, o = _dist(kind, p, V, S, cand, nc, x, y)
    if op == PAINT:
        return 0.0, 0.0, 0.0, d
    if op == SINK:
        D = q[0]
        if D > 0:
            z, k = _wall(d, D, q[1], q[2], q[3])
        else:
            z, k = _wall(d, -D, q[2], q[1], q[3])
            z, k = -z, -k
        return z, k * gx, k * gy, d
    if op == DOME:
        if d >= 0:
            return 0.0, 0.0, 0.0, d
        t = min(max(1 + d / q[0], 0.0), 1.0)
        k = -2 * q[1] * t / q[0]
        return q[1] * (1 - t * t), k * gx, k * gy, d
    z = _relief(op, p, q, d, s, o, x, y)
    if d >= 0.0 and op != RAMP:
        return 0.0, 0.0, 0.0, d
    e = 3e-4
    d1, _, _, s1, o1 = _dist(kind, p, V, S, cand, nc, x + e, y)
    d2, _, _, s2, o2 = _dist(kind, p, V, S, cand, nc, x, y + e)
    return z, (_relief(op, p, q, d1, s1, o1, x + e, y) - z) / e, (_relief(op, p, q, d2, s2, o2, x, y + e) - z) / e, d


@nb.njit(cache=True, fastmath=True, parallel=True)
def _page(W, H, px, n, K, O, P, Q, BB, REACH, FLOOR, WEAR, MAT, OVER, VI, V, S, TAB, NRM, ZZ, MSK, COL, T):
    ntx, nty = (W + T - 1) // T, (H + T - 1) // T
    ne = len(K)
    for tile in nb.prange(ntx * nty):
        tx, ty = (tile % ntx) * T, (tile // ntx) * T
        w, h = min(T, W - tx), min(T, H - ty)
        zx, zy, zz = np.zeros((h * n, w * n)), np.zeros((h * n, w * n)), np.zeros((h * n, w * n))
        ed, dp = np.zeros((h, w)), np.zeros((h, w))
        mt = np.zeros((h * n, w * n), np.int16)
        cand = np.zeros(len(V) + 1, np.int64)
        x0, y0, x1, y1 = tx / px, ty / px, (tx + w) / px, (ty + h) / px
        cx, cy, rad = 0.5 * (x0 + x1), 0.5 * (y0 + y1), 0.5 * np.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2)
        half = 0.7072 / px
        for i in range(ne):
            if BB[i, 0] > x1 or BB[i, 2] < x0 or BB[i, 1] > y1 or BB[i, 3] < y0:
                continue
            nc, best = 0, 1e30
            if VI[i, 1] > 0:                                             # only the pieces of the outline that can be the nearest to anything in this tile
                a, b = VI[i, 0], VI[i, 0] + VI[i, 1]
                for j in range(a, b):
                    dx, dy = V[j, 2] - V[j, 0], V[j, 3] - V[j, 1]
                    t = min(max(((cx - V[j, 0]) * dx + (cy - V[j, 1]) * dy) / (dx * dx + dy * dy + 1e-18), 0.0), 1.0)
                    best = min(best, (cx - V[j, 0] - t * dx) ** 2 + (cy - V[j, 1] - t * dy) ** 2)
                lim = (np.sqrt(best) + 2 * rad + 1e-6) ** 2
                for j in range(a, b):
                    dx, dy = V[j, 2] - V[j, 0], V[j, 3] - V[j, 1]
                    t = min(max(((cx - V[j, 0]) * dx + (cy - V[j, 1]) * dy) / (dx * dx + dy * dy + 1e-18), 0.0), 1.0)
                    if (cx - V[j, 0] - t * dx) ** 2 + (cy - V[j, 1] - t * dy) ** 2 <= lim:
                        cand[nc] = j
                        nc += 1
            dc = _dist(K[i], P[i], V, S, cand, nc, cx, cy)[0]
            if dc > REACH[i, 0] + rad:                                   # nothing of it here
                continue
            if dc < -REACH[i, 1] - rad and OVER[i] <= -1e8:              # the whole tile lies on its flat floor
                zz += FLOOR[i]
                if O[i] == SINK:
                    for r in range(h):
                        for c in range(w):
                            dp[r, c] = max(dp[r, c] + Q[i, 0], 0.0)
                if MAT[i] >= 0:
                    mt[:] = MAT[i]
                continue
            for r in range(h):
                for c in range(w):
                    x, y = (tx + c + 0.5) / px, (ty + r + 0.5) / px
                    d = _dist(K[i], P[i], V, S, cand, nc, x, y)[0]
                    if d > REACH[i, 0] + half:
                        continue
                    if WEAR[i] > 0:
                        t = d if Q[i, 0] > 0 or O[i] != SINK else d + abs(Q[i, 0]) * np.tan(Q[i, 3])
                        k = Q[i, 1] * 1.1 + 0.12
                        ed[r, c] = max(ed[r, c], WEAR[i] * np.exp(-(t / k) ** 2))
                    flat = d < -REACH[i, 1] - half
                    for b in range(n):
                        for a in range(n):
                            rr, cc = r * n + b, c * n + a
                            if flat and OVER[i] <= -1e8:
                                zz[rr, cc] += FLOOR[i]
                                if MAT[i] >= 0:
                                    mt[rr, cc] = MAT[i]
                                continue
                            z0, gx, gy, d0 = _height(K[i], O[i], P[i], Q[i], V, S, cand, nc, (tx + c + (a + 0.5) / n) / px, (ty + r + (b + 0.5) / n) / px)
                            if OVER[i] > -1e8:                           # a solid thing on its floor: it shows where it is the highest
                                if d0 < 0 and OVER[i] + z0 > zz[rr, cc]:
                                    zz[rr, cc], zx[rr, cc], zy[rr, cc] = OVER[i] + z0, gx, gy
                                    if MAT[i] >= 0:
                                        mt[rr, cc] = MAT[i]
                                continue
                            zz[rr, cc] += z0
                            zx[rr, cc] += gx
                            zy[rr, cc] += gy
                            if MAT[i] >= 0 and d0 < 0:
                                mt[rr, cc] = MAT[i]
                    if O[i] == SINK and d < 0:
                        dp[r, c] = max(dp[r, c] + Q[i, 0], 0.0)
        for r in range(h):
            for c in range(w):
                a0 = a1 = a2 = zs = 0.0
                for b in range(n):
                    for a in range(n):
                        gx, gy = zx[r * n + b, c * n + a], zy[r * n + b, c * n + a]
                        gx, gy = min(max(gx, -40.0), 40.0), min(max(gy, -40.0), 40.0)
                        l = 1.0 / np.sqrt(gx * gx + gy * gy + 1)
                        a0 -= gx * l
                        a1 -= gy * l
                        a2 += l
                        zs += zz[r * n + b, c * n + a]
                        for k in range(TAB.shape[1]):
                            COL[ty + r, tx + c, k] += TAB[mt[r * n + b, c * n + a], k] / (n * n)
                NRM[ty + r, tx + c, 0], NRM[ty + r, tx + c, 1], NRM[ty + r, tx + c, 2] = a0 / (n * n), a1 / (n * n), a2 / (n * n)
                ZZ[ty + r, tx + c] = zs / (n * n)
                MSK[ty + r, tx + c, 0], MSK[ty + r, tx + c, 1] = ed[r, c], dp[r, c]


@nb.njit(cache=True, fastmath=True, parallel=True)
def _open(Z, px, reach, dirs, steps):
    """how much sky every texel sees: the horizon in so many directions"""
    H, W = Z.shape
    out = np.zeros((H, W), np.float32)
    for y in nb.prange(H):
        for x in range(W):
            tot = 0.0
            for k in range(dirs):
                a = 6.2831853 * (k + 0.5 * ((x * 7 + y * 3) % 4) / 4.0) / dirs
                dx, dy = np.cos(a), np.sin(a)
                m = 0.0
                for j in range(1, steps + 1):
                    r = reach * (j / steps) ** 1.7
                    xi, yi = int(x + dx * r * px + 0.5), int(y + dy * r * px + 0.5)
                    if xi < 0 or yi < 0 or xi >= W or yi >= H:
                        break
                    t = (Z[yi, xi] - Z[y, x]) / max(r, 0.5 / px)
                    if t > m:
                        m = t
                tot += 1.0 - m / np.sqrt(1 + m * m)
            out[y, x] = tot / dirs
    return out


# ================================================================================================ the sheet
class Sheet:
    def __init__(self, w, h):
        self.w, self.h = float(w), float(h)
        self.K, self.O, self.P, self.Q, self.BB, self.R, self.F, self.E, self.M, self.VI, self.V, self.S, self.ON = ([] for _ in range(13))
        self.on = None                                                    # the height of the floor that solid things lie on: with s.lying(z): ...
        self.nv = 0
        self.tab = [(0.55, 0.54, 0.51, 0.46, 0.0)]                       # material 0: the sheet (colour linear, roughness, metal)

    def material(self, colour, rough, metal=0.0):
        self.tab.append((*colour, rough, metal))
        return len(self.tab) - 1

    def _put(self, kind, p, op, q, box, reach, floor, wear=0.0, mat=-1, verts=None, closed=True):
        self.K.append(kind)
        self.O.append(op)
        self.P.append(np.r_[np.asarray(p, float), np.zeros(NP_)][:NP_])
        self.Q.append(np.r_[np.asarray(q, float), np.zeros(NQ)][:NQ])
        m = reach[0] + 0.2
        self.BB.append((box[0] - m, box[1] - m, box[2] + m, box[3] + m))
        self.R.append(reach)
        self.F.append(floor)
        self.E.append(wear)
        self.M.append(mat)
        self.ON.append(-1e9 if self.on is None else self.on)
        if verts is None:
            self.VI.append((0, 0))
        else:
            A = np.asarray(verts, float)
            B = np.roll(A, -1, 0) if closed else A[1:]
            A = A if closed else A[:-1]
            self.VI.append((self.nv, len(A)))
            self.V.append(np.c_[A, B])
            L = np.linalg.norm(B - A, axis=1)
            self.S.append(np.r_[0, np.cumsum(L)[:-1]])
            self.nv += len(A)
        return self

    def lying(self, floor):
        """with sheet.lying(-6.3): everything drawn now is a solid thing on that floor and covers what is lower, instead of adding up"""
        sheet = self

        class On:
            def __enter__(self):
                sheet.on = floor

            def __exit__(self, *a):
                sheet.on = None
        return On()

    def paint(self, s, mat):
        """colour only"""
        k, p, b, v = self.shape(s)
        return self._put(k, p, PAINT, [0.0], b, (0.02, 1e9), 0.0, 0.0, mat, v)

    @staticmethod
    def shape(s):
        """a shape is an outline (points), or ('disc', x, y, r), ('box', x, y, w, h, r, turn), ('ring', x, y, r, width), ('lobes', x, y, r, n, deep, turn), ('hex', x, y, across, r, turn), ('oval', x, y, a, b, turn)"""
        if not isinstance(s, tuple):
            V = np.asarray(s)
            return PATH, [], (*V.min(0), *V.max(0)), V
        k, x, y = s[0], s[1], s[2]
        g = list(s[3:]) + [0.0] * 6
        if k == 'disc':
            return DISC, [x, y, g[0]], (x - g[0], y - g[0], x + g[0], y + g[0]), None
        if k == 'ring':
            r = g[0] + g[1] / 2
            return RING, [x, y, g[0], g[1] / 2], (x - r, y - r, x + r, y + r), None
        if k == 'lobes':
            r = g[0] * (1 + g[2])
            return LOBES, [x, y, g[0], g[1], g[2], g[3]], (x - r, y - r, x + r, y + r), None
        if k == 'box':
            r = np.hypot(g[0], g[1]) / 2
            return BOX, [x, y, g[0] / 2, g[1] / 2, g[2], np.radians(g[3])], (x - r, y - r, x + r, y + r), None
        if k == 'hex':
            r = g[0] * 0.6
            return HEXA, [x, y, g[0] / 2, 0, g[1], np.radians(g[2])], (x - r, y - r, x + r, y + r), None
        r = max(g[0], g[1])
        return OVAL, [x, y, g[0], g[1], 0, np.radians(g[2])], (x - r, y - r, x + r, y + r), None

    def sink(self, s, depth, lip=0.3, foot=0.3, draft=6.0, wear=1.0, mat=-1):
        k, p, b, v = self.shape(s)
        D, a = abs(depth), np.radians(90 - draft)
        lo, fo = (lip, foot) if depth > 0 else (foot, lip)
        out = lo * np.tan(a / 2) + 0.02
        return self._put(k, p, SINK, [depth, lip, foot, np.radians(draft)], b, (max(out, 0.35 * wear + 1.6 * lip * (wear > 0)), D / np.tan(a) + fo * np.tan(a / 2) + 0.02), -depth, wear, mat, v)

    def groove(self, outline, width, depth, lip=0.3, foot=0.2, draft=3.0, wear=1.0, mat=-1, closed=True):
        V = np.asarray(outline)
        p = [width / 2]
        a = np.radians(90 - draft)
        return self._put(CURVE, p, SINK, [depth, lip, foot, np.radians(draft)], (V[:, 0].min() - width, V[:, 1].min() - width, V[:, 0].max() + width, V[:, 1].max() + width),
                         (lip * np.tan(a / 2) + 0.3 * wear + 0.05, depth / np.tan(a) + foot * np.tan(a / 2) + 0.02), -depth, wear, mat, V, closed)

    def dome(self, s, r, h, mat=-1):
        k, p, b, v = self.shape(s)
        return self._put(k, p, DOME, [r, h], b, (0.02, 1e9), 0.0, 0.0, mat, v)

    def dent(self, x, y, a, b, h, turn):
        return self._put(OVAL, [x, y, a, b, 0, np.radians(turn)], DOME, [min(a, b), h], (x - max(a, b), y - max(a, b), x + max(a, b), y + max(a, b)), (0.02, 1e9), 0.0)

    def hose(self, c, r, pitch=0.0, amp=0.0, twist=3.0, lift=None, mat=-1):
        """pitch > 0: braided, < 0: corrugated"""
        V = np.asarray(c)
        return self._put(CURVE, [r], HOSE, [r, pitch, amp, twist, r * 0.9 if lift is None else lift], (*(V.min(0) - r), *(V.max(0) + r)), (0.02, 1e9), 0.0, 0.0, mat, V, False)

    def louvre(self, s, depth, start, way, length, lip=0.3, foot=0.3, draft=4.0, wear=1.0, mat=-1):
        k, p, b, v = self.shape(s)
        w = np.asarray(way, float) / np.linalg.norm(way)
        return self._put(k, p, RAMP, [depth, lip, foot, np.radians(draft), start[0], start[1], w[0], w[1], length], b, (lip * 1.1 + 0.3, 1e9), 0.0, wear, mat, v)

    def knurl(self, x, y, r, width, n, amp, soft=0.6, mat=-1):
        k, p, b, v = self.shape(('ring', x, y, r, width))
        return self._put(k, p, KNURL, [amp, n, soft], b, (0.02, 1e9), 0.0, 0.0, mat, v)

    def turned(self, s, pitch=0.35, amp=0.004, soft=0.5):
        k, p, b, v = self.shape(s)
        return self._put(k, p, TURNED, [amp, pitch, soft], b, (0.02, 1e9), 0.0)

    def weld(self, c, r, h, pitch, mat=-1):
        V = np.asarray(c)
        return self._put(CURVE, [r], BEAD, [h, pitch, 0.35], (*(V.min(0) - r), *(V.max(0) + r)), (0.02, 1e9), 0.0, 0.0, mat, V, False)

    # ---------------------------------------------------------------------------------------- things made of several strokes
    def screw(self, x, y, r=2.4, turn=0.0, seat=0.0, mat=-1, kind='lobes'):
        """a screw: its seat (seat > 0: sunk that deep), the head with its round edge and slight dome, the key"""
        if seat > 0:
            self.sink(('disc', x, y, r * 1.28), seat, 0.32, 0.25, 8)
            self.sink(('disc', x, y, r), -seat * 0.86, 0.34, 0.06, 3, mat=mat)
        else:
            self.sink(('disc', x, y, r + 0.16), 0.5, 0.12, 0.05, 2, wear=0.4)
            self.sink(('disc', x, y, r), -0.5, 0.18, 0.04, 2, wear=0.6, mat=mat)
        self.dome(('disc', x, y, r * 0.97), r * 0.97, 0.10 * r / 2.4)
        if kind == 'lobes':
            self.sink(('lobes', x, y, r * 0.47, 6, 0.16, turn), 0.34 * r, 0.10, 0.10, 4, wear=0.8)
        elif kind == 'hex':
            self.sink(('hex', x, y, r * 0.96, 0.05, np.degrees(turn)), 0.42 * r, 0.10, 0.10, 3, wear=0.8)
        else:
            self.sink(('box', x, y, r * 1.5, r * 0.26, 0.05, np.degrees(turn)), 0.24 * r, 0.09, 0.06, 3, wear=0.8)
        return self

    def rivet(self, x, y, r=1.1, h=0.55, mat=-1):
        self.sink(('disc', x, y, r + 0.10), 0.12, 0.10, 0.04, 6, wear=0.0)
        return self.dome(('disc', x, y, r), r, h, mat)

    def nicks(self, outline, n, rng, size=(0.12, 0.5), deep=(0.03, 0.14)):
        """small knocks along an edge, as a part collects them"""
        V = np.asarray(outline)
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[V, V[:1]], axis=0), axis=1))]
        W = np.r_[V, V[:1]]
        spots = rng.random(max(n // 5, 1)) * L[-1]                       # they come in groups
        for q in range(n):
            s = (rng.choice(spots) + rng.normal(0, 2.5)) % L[-1] if rng.random() < 0.6 else rng.random() * L[-1]
            x, y = np.interp(s, L, W[:, 0]), np.interp(s, L, W[:, 1])
            a = rng.uniform(*size) * rng.choice([1, 1, 1, 1.8])
            self.dent(x + rng.normal(0, 0.12), y + rng.normal(0, 0.12), a, a * rng.uniform(0.35, 0.9), -rng.uniform(*deep), rng.uniform(0, 180))
        return self

    def scratches(self, box, n, rng, way=0.0, spread=14.0, long=(4, 22), wide=0.05, deep=0.010):
        for _ in range(n):
            x, y = rng.uniform(box[0], box[2]), rng.uniform(box[1], box[3])
            a, L = np.radians(way + rng.normal(0, spread)), rng.uniform(*long)
            self.dent(x, y, L / 2, wide * rng.uniform(0.6, 1.8), -deep * rng.uniform(0.4, 1.4), np.degrees(a))
        return self

    # ---------------------------------------------------------------------------------------- the page
    def page(self, size, n=3, ao_reach=9.0, skin=0.0, seed=3, shares=False):
        """skin: how strongly the moulded surface ripples by itself (orange peel), 1 = a well painted shell. shares: also how much of every texel each material has (m['share'], in the order they were made)"""
        px = size / self.w
        W, H = int(size), int(round(self.h * px))
        V = np.concatenate(self.V) if self.V else np.zeros((1, 4))
        S = np.concatenate(self.S) if self.S else np.zeros(1)
        tab = np.array(self.tab, float)
        if shares:
            tab = np.c_[tab, np.eye(len(tab))]
        N, Z, M, C = np.zeros((H, W, 3)), np.zeros((H, W)), np.zeros((H, W, 2)), np.zeros((H, W, tab.shape[1]))
        _page(W, H, px, n, np.array(self.K), np.array(self.O), np.array(self.P), np.array(self.Q), np.array(self.BB), np.array(self.R, float), np.array(self.F, float), np.array(self.E, float),
              np.array(self.M), np.array(self.ON, float), np.array(self.VI), V, S, tab, N, Z, M, C, 32)
        if skin > 0:
            from scipy import ndimage
            r = np.random.default_rng(seed)
            f = sum(a * ndimage.gaussian_filter(r.standard_normal((H, W)), l * px, mode='wrap') * l * px * 3.5 for l, a in ((0.45, 0.0012), (1.3, 0.0035), (9.0, 0.02)))
            gy, gx = np.gradient(f * skin * px)
            N[..., 0] -= gx * N[..., 2]
            N[..., 1] -= gy * N[..., 2]
        l = np.linalg.norm(N, axis=-1)
        ao = _open(Z.astype(np.float32), px, ao_reach, 12, 14)
        nn = N / l[..., None]
        nn[..., 1] *= -1                                                  # the picture's y runs down, the tangent's up
        more = dict(share=C[..., 5:].astype(np.float32)) if shares else {}
        return dict(more, normal=nn.astype(np.float32), rounded=np.clip(l, 0, 1).astype(np.float32), height=Z.astype(np.float32), ao=ao, edge=np.clip(M[..., 0], 0, 1).astype(np.float32),
                    deep=M[..., 1].astype(np.float32), albedo=C[..., :3].astype(np.float32), rough=C[..., 3].astype(np.float32), metal=C[..., 4].astype(np.float32))
