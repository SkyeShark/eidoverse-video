"""ksolve.py: dresses a knitted graph on a hand (round cones, smoothly joined) and against props; position based, millimetres."""
import numpy as np
from nbx import nb
from math import sqrt

@nb.njit(fastmath=True, cache=True)
def cone(px, py, pz, C):
    ax, ay, az, bx, by, bz, ra, rb = C[0], C[1], C[2], C[3], C[4], C[5], C[6], C[7]
    dx, dy, dz = bx - ax, by - ay, bz - az; q = dx * dx + dy * dy + dz * dz
    t = ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / (q + 1e-9); t = min(1., max(0., t))
    ex, ey, ez = px - ax - t * dx, py - ay - t * dy, pz - az - t * dz
    return sqrt(ex * ex + ey * ey + ez * ez) - (ra + (rb - ra) * t)

@nb.njit(fastmath=True, cache=True)
def hand_d(px, py, pz, caps, k, scale):
    d = 1e9
    for i in range(caps.shape[0]):
        C = caps[i]; e = cone(px, py, pz, C) + (1 - scale) * (C[6] + C[7]) * .5
        h = max(k - abs(d - e), 0.) / k; d = min(d, e) - h * h * k * .25
    return d

@nb.njit(fastmath=True, cache=True)
def prop_d(px, py, pz, R, kind):
    """R: cylinders / cones of revolution and boxes as round cones too: kind 0 round cone; 1 solid of revolution (cup): axis point, axis, r0, r1, height"""
    if kind == 0: return cone(px, py, pz, R)
    ax, ay, az, bx, by, bz, ra, rb = R[0], R[1], R[2], R[3], R[4], R[5], R[6], R[7]
    dx, dy, dz = bx - ax, by - ay, bz - az; L = sqrt(dx * dx + dy * dy + dz * dz); dx /= L; dy /= L; dz /= L
    t = (px - ax) * dx + (py - ay) * dy + (pz - az) * dz; ex, ey, ez = px - ax - t * dx, py - ay - t * dy, pz - az - t * dz; r = sqrt(ex * ex + ey * ey + ez * ez)
    u = min(1., max(0., t / L)); rr = ra + (rb - ra) * u; q = 3.0; a = r - (rr - q); b = max(-t, t - L) + q
    return min(max(a, b), 0.) + sqrt(max(a, 0.) ** 2 + max(b, 0.) ** 2) - q

@nb.njit(fastmath=True, cache=True)
def gs(D, lo, h, x, y, z):
    a, b, c = (x - lo[0]) / h, (y - lo[1]) / h, (z - lo[2]) / h; i, j, k = int(np.floor(a)), int(np.floor(b)), int(np.floor(c))
    if i < 0 or j < 0 or k < 0 or i >= D.shape[0] - 1 or j >= D.shape[1] - 1 or k >= D.shape[2] - 1: return 99.
    a -= i; b -= j; c -= k
    return ((D[i, j, k] * (1 - a) + D[i + 1, j, k] * a) * (1 - b) + (D[i, j + 1, k] * (1 - a) + D[i + 1, j + 1, k] * a) * b) * (1 - c) + ((D[i, j, k + 1] * (1 - a) + D[i + 1, j, k + 1] * a) * (1 - b) + (D[i, j + 1, k + 1] * (1 - a) + D[i + 1, j + 1, k + 1] * a) * b) * c

@nb.njit(fastmath=True, cache=True)
def solve(X, V, w, E, L, kst, kco, B, BL, kb, caps, sk, scale0, scale1, ngrow, off, props, pk, poff, floor, its, damp, grav, fr, gD, gM, glo, gh, rep):
    """X in place. kst/kco: per edge stiffness when longer / shorter than rest; B: far pairs that resist being closer than BL"""
    n = X.shape[0]; Xp = X.copy()
    for it in range(its):
        sc = scale0 + (scale1 - scale0) * min(1., it / max(1, ngrow))
        for i in range(n):
            if w[i] == 0: continue
            for a in range(3): V[i, a] *= damp
            V[i, 2] += grav; Xp[i, 0], Xp[i, 1], Xp[i, 2] = X[i, 0], X[i, 1], X[i, 2]
            for a in range(3): X[i, a] += V[i, a]
        for s in range(2):
            m = E.shape[0]; st = 1 if (it + s) % 2 == 0 else -1; i0 = 0 if st == 1 else m - 1
            for q in range(m):
                e = i0 + st * q; i, j = E[e, 0], E[e, 1]; dx, dy, dz = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2]; d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-9
                k = kst[e] if d > L[e] else kco[e]; ws = w[i] + w[j]
                if ws == 0: continue
                c = k * (d - L[e]) / d / ws
                X[i, 0] += w[i] * c * dx; X[i, 1] += w[i] * c * dy; X[i, 2] += w[i] * c * dz; X[j, 0] -= w[j] * c * dx; X[j, 1] -= w[j] * c * dy; X[j, 2] -= w[j] * c * dz
        for e in range(B.shape[0]):
            i, j = B[e, 0], B[e, 1]; dx, dy, dz = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2]; d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-9
            if d < BL[e] * .985:
                ws = w[i] + w[j]
                if ws == 0: continue
                c = kb * (d - BL[e] * .985) / d / ws
                X[i, 0] += w[i] * c * dx; X[i, 1] += w[i] * c * dy; X[i, 2] += w[i] * c * dz; X[j, 0] -= w[j] * c * dx; X[j, 1] -= w[j] * c * dy; X[j, 2] -= w[j] * c * dz
        # the hand inside, the props outside, the thumb and the palm against each other through the hand's own parts
        for i in range(n):
            if w[i] == 0: continue
            x, y, z = X[i, 0], X[i, 1], X[i, 2]; hit = False
            d = hand_d(x, y, z, caps, sk, sc) - off
            if d < 0:
                e = .35; gx = hand_d(x + e, y, z, caps, sk, sc) - hand_d(x - e, y, z, caps, sk, sc); gy = hand_d(x, y + e, z, caps, sk, sc) - hand_d(x, y - e, z, caps, sk, sc); gz = hand_d(x, y, z + e, caps, sk, sc) - hand_d(x, y, z - e, caps, sk, sc)
                g = sqrt(gx * gx + gy * gy + gz * gz) + 1e-9; mv = min(-d, 1.5); x += gx / g * mv; y += gy / g * mv; z += gz / g * mv; hit = True
            for p in range(props.shape[0]):
                d = prop_d(x, y, z, props[p], pk[p]) - poff
                if d < 0:
                    e = .35; gx = prop_d(x + e, y, z, props[p], pk[p]) - prop_d(x - e, y, z, props[p], pk[p]); gy = prop_d(x, y + e, z, props[p], pk[p]) - prop_d(x, y - e, z, props[p], pk[p]); gz = prop_d(x, y, z + e, props[p], pk[p]) - prop_d(x, y, z - e, props[p], pk[p])
                    g = sqrt(gx * gx + gy * gy + gz * gz) + 1e-9; mv = min(-d, 1.2); x += gx / g * mv; y += gy / g * mv; z += gz / g * mv; hit = True
            if gD.shape[0] > 1:
                a = gM[0, 0] * x + gM[0, 1] * y + gM[0, 2] * z + gM[0, 3]; b = gM[1, 0] * x + gM[1, 1] * y + gM[1, 2] * z + gM[1, 3]; c = gM[2, 0] * x + gM[2, 1] * y + gM[2, 2] * z + gM[2, 3]; d = gs(gD, glo, gh, a, b, c) - poff
                if d < 0:
                    e = gh * .6; ga = gs(gD, glo, gh, a + e, b, c) - gs(gD, glo, gh, a - e, b, c); gb = gs(gD, glo, gh, a, b + e, c) - gs(gD, glo, gh, a, b - e, c); gc = gs(gD, glo, gh, a, b, c + e) - gs(gD, glo, gh, a, b, c - e); g = sqrt(ga * ga + gb * gb + gc * gc) + 1e-9; mv = min(-d, 1.2) / g
                    x += (gM[0, 0] * ga + gM[1, 0] * gb + gM[2, 0] * gc) * mv; y += (gM[0, 1] * ga + gM[1, 1] * gb + gM[2, 1] * gc) * mv; z += (gM[0, 2] * ga + gM[1, 2] * gb + gM[2, 2] * gc) * mv; hit = True
            if z < floor: z = floor; hit = True
            if hit:
                x -= fr * (x - Xp[i, 0]); y -= fr * (y - Xp[i, 1])
            X[i, 0], X[i, 1], X[i, 2] = x, y, z
        if rep.shape[0] and it % 4 == 0: apart(X, w, rep, 3.4)
        for i in range(n):
            for a in range(3):
                q = X[i, a] - Xp[i, a]; V[i, a] = max(-2., min(2., q))
    return X

@nb.njit(fastmath=True, cache=True)
def apart(X, w, rep, r):
    """points of two parts (thumb / palm) keep the wool's thickness between them: rep = pairs (i, j) near each other in no other way"""
    for e in range(rep.shape[0]):
        i, j = rep[e, 0], rep[e, 1]; dx, dy, dz = X[j, 0] - X[i, 0], X[j, 1] - X[i, 1], X[j, 2] - X[i, 2]; d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-9
        if d < r:
            c = .5 * (d - r) / d; X[i, 0] += c * dx * w[i]; X[i, 1] += c * dy * w[i]; X[i, 2] += c * dz * w[i]; X[j, 0] -= c * dx * w[j]; X[j, 1] -= c * dy * w[j]; X[j, 2] -= c * dz * w[j]

def rot(axis, deg):
    a = np.asarray(axis, float); a = a / np.linalg.norm(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K

# ---- the hand inside the LEFT mitten, millimetres; the wrist at the origin, fingers +Y, thumb +X, the back of the hand +Z
J = dict(hand=(0, 0, 0), block1=(0, 92, 0), block2=(0, 137, 0), thumb1=(24, 16, -8), thumb2=(50, 54, -17))
FING = [((27, 90, 0), 43, 40, 10.2), ((9, 94, 1), 47, 45, 10.6), ((-9, 90, 0.5), 43, 43, 10.2), ((-25.5, 82, -1.5), 35, 34, 9.2)]
def bones(p):
    """pose p (degrees): f1, f2 = how far the two finger blocks curl toward the palm, s1 = the block turned sideways; t = (across the palm, away from it, twist) of the thumb, t2 = its last joint. Returns 3x4 per bone (hand space)"""
    g = lambda k, d=0.0: p.get(k, d); I = np.eye(3); M = {'hand': (I, np.zeros(3))}
    def child(par, name, R): Rp, tp = M[par]; j, jp = np.array(J[name], float), np.zeros(3); M[name] = (Rp @ R, Rp @ j + tp - Rp @ R @ j)
    # each entry maps REST coordinates to POSED coordinates
    child('hand', 'block1', rot((0, 0, 1), g('s1')) @ rot((1, 0, 0), -g('f1')))
    child('block1', 'block2', rot((1, 0, 0), -g('f2')))
    tx = np.array(J['thumb2'], float) - J['thumb1']; tx /= np.linalg.norm(tx)
    child('hand', 'thumb1', rot((0, 1, 0), g('t_in')) @ rot((0, 0, 1), g('t_out')) @ rot(tx, g('t_twist')))
    side = np.cross(tx, (0, 0, 1)); side /= np.linalg.norm(side)
    child('thumb1', 'thumb2', rot((0, 0, 1), g('t2')) @ rot(side, g('t2_in')))
    return M
def fore_R(p):
    """rotation (hand space) that takes the straight forearm to the pose's: p['fore'] = the direction from the wrist to the elbow"""
    d = np.asarray(p.get('fore', (0, -1, 0)), float); d = d / np.linalg.norm(d); a = np.array([0, -1., 0]); ax = np.cross(a, d); n = np.linalg.norm(ax)
    return np.eye(3) if n < 1e-6 else rot(ax, np.degrees(np.arctan2(n, a @ d)))
def capsules(p, fore=True):
    """the hand's flesh in pose p"""
    M = bones(p); out = []; T = lambda b, q: M[b][0] @ np.asarray(q, float) + M[b][1]
    def add(b1, a, b2, c, ra, rb): out.append(np.concatenate([T(b1, a), T(b2, c), [ra, rb]]))
    for (q, l1, l2, r), xw in zip(FING, (13, 4.5, -4.5, -13)):
        q = np.array(q, float); m = q + (-.09 * q[0], l1, 0); e = m + (-.13 * q[0], l2 - r * .85, 0); add('hand', (xw, 6, 0), 'hand', q, 13.5, 12.6 if r > 10 else 11.5); add('block1', q, 'block1', m, r + 1.2, r); add('block2', m, 'block2', e, r, r * .84)
    add('hand', (22, 14, -5), 'hand', (30, 40, -10), 15, 15); add('thumb1', J['thumb1'], 'thumb1', J['thumb2'], 15.5, 12.2); add('thumb2', J['thumb2'], 'thumb2', (62, 82, -20), 12.0, 11.0); add('thumb2', (62, 82, -20), 'thumb2', (68.5, 105, -21), 11.0, 9.6); add('hand', (-20, 12, -6), 'hand', (-24, 55, -5), 14, 13.5)
    if fore:
        Rf = fore_R(p)
        for q in (10, -10): out.append(np.concatenate([Rf @ np.array([q, -95., 0]), Rf @ np.array([q, -2., 0]), [21, 17.5]])); add('hand', (q, -4, 0), 'hand', (q, 10, 0), 17.5, 16.5)
    return np.array(out)
