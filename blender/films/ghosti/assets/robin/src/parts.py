"""BILL, MOUTH, EYES, LIDS AND FEET, in millimetres (numpy only). Each returns vertices, faces and per-vertex data."""
import numpy as np
from robin_geo import *


def tube(C, r, seg=14, up=(0, 0, 1), cap=True, sec=None):
    """a swept tube: centres C (n, 3), radii r (n,) or (n, 2) = (side, up); sec(theta, k) scales the section -> V, F"""
    C = np.asarray(C, float); n = len(C); r = np.asarray(r, float); r = np.stack([r, r], -1) if r.ndim == 1 else r
    T = nrm(np.gradient(C, axis=0)); U = np.zeros_like(C); u = np.asarray(up, float)
    for k in range(n):
        u = nrm(u - (u @ T[k]) * T[k]); U[k] = u
    S = np.cross(T, U); th = np.arange(seg) / seg * TAU; V = []
    for k in range(n):
        s = np.ones(seg) if sec is None else sec(th, k)
        V.append(C[k] + (np.cos(th) * r[k, 0] * s)[:, None] * S[k] + (np.sin(th) * r[k, 1] * s)[:, None] * U[k])
    V = np.concatenate(V); F = [(k * seg + j, k * seg + (j + 1) % seg, (k + 1) * seg + (j + 1) % seg, (k + 1) * seg + j) for k in range(n - 1) for j in range(seg)]
    if cap:
        V = np.concatenate([V, C[:1], C[-1:]]); a, b = n * seg, n * seg + 1
        F += [(a, (j + 1) % seg, j) for j in range(seg)] + [(b, (n - 1) * seg + j, (n - 1) * seg + (j + 1) % seg) for j in range(seg)]
    return V, F


# ------------------------------------------------------------------------------------------------ the bill
BILL_O = np.array([0, -30.2, 58.95]); BILL_D = nrm(np.array([0, -1.0, -.075])); BILL_U = np.array([0, BILL_D[2], -BILL_D[1]])
if BILL_U[2] < 0: BILL_U = -BILL_U


def bill_pt(x, l, h):
    return BILL_O + np.stack(np.broadcast_arrays(x, 0 * l, 0 * l), -1) + np.asarray(l)[..., None] * BILL_D + np.asarray(h)[..., None] * BILL_U


def bill(upper=True, ns=64):
    """one mandible: a closed solid, horn outside and the mouth's skin inside"""
    if upper:
        T = Spline([[-4.0, 2.10, 2.75, -.16], [-1.5, 2.36, 2.36, -.10], [0, 2.30, 2.00, -.02], [2.0, 2.12, 1.56, .05], [4.0, 1.84, 1.19, .08], [6.0, 1.45, .87, .06], [8.0, .95, .56, -.03], [9.4, .50, .32, -.16], [10.2, .12, .15, -.31], [10.55, -.27, .05, -.42]])
    else:
        T = Spline([[-4.0, -1.40, 2.60, -.20], [-1.5, -1.66, 2.22, -.15], [0, -1.62, 1.86, -.06], [2.0, -1.44, 1.44, .01], [4.0, -1.20, 1.08, .04], [6.0, -.92, .78, .02], [8.0, -.65, .49, -.07], [9.1, -.50, .28, -.17], [9.75, -.40, .13, -.24], [10.05, -.33, .04, -.28]])
    s = 1 - (1 - np.linspace(0, 1, ns)) ** 1.25; r = T(s * 9); l, hc, w, tm = r.T
    e = np.linspace(-1, 1, 25); V, uv = [], []; pr = 1.75 if upper else 2.1
    for k in range(ns):
        x = w[k] * np.sign(e) * np.abs(e) ** .92; H = hc[k] - tm[k]
        y = tm[k] + H * (1 - np.abs(e) ** pr) ** (1 / 1.35)
        q = np.linspace(.96, -.96, 15); xi = w[k] * q * .93; yi = tm[k] + H * (.10 + .42 * (1 - q ** 2)) * (1 if k < ns - 4 else .3)
        V.append(np.stack([np.concatenate([x, xi]), np.full(40, l[k]), np.concatenate([y, yi])], -1)); uv.append(np.concatenate([np.zeros(25), np.ones(15)]))
    V = np.array(V)
    if upper:                                              # the nostrils: a slit in a shallow groove either side
        for sx in (1, -1):
            d = np.sqrt(((V[..., 1] - 1.55) / 1.05) ** 2 + ((V[..., 2] - .98) / .42) ** 2); on = (np.sign(V[..., 0]) == sx) & (V[..., 2] > .3)
            V[..., 0] -= sx * .34 * np.exp(-d ** 2 * 1.4) * on * (np.array(uv) == 0)
    n = 40; F = [(k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j) for k in range(ns - 1) for j in range(n)]
    F += [tuple(range((ns - 1) * n, ns * n)), tuple(range(n))[::-1]]
    P = V.reshape(-1, 3); inside = np.array(uv).ravel(); ll = P[:, 1].copy()
    return bill_pt(P[:, 0], P[:, 1], P[:, 2]), F, inside, ll


def mouth():
    """the throat behind the bill: a pouch from the gape inward; the last column says how far it follows the jaw"""
    rows = [(-.6, 1.0), (-2.4, .98), (-4.5, .92), (-7, .75), (-9.5, .5), (-11, .12)]; V, J = [], []; m = 28; th = np.arange(m) / m * TAU
    for l, k in rows:
        x = 2.12 * k * np.cos(th) * (1.0 if l > -3 else .95); h = np.where(np.sin(th) > 0, 1.15, 1.0) * k * np.sin(th) - .06
        V.append(bill_pt(x, np.full(m, l), h)); J.append(sstep(.25, -.35, np.sin(th)))
    V = np.concatenate(V); F = [(k * m + j, (k + 1) * m + j, (k + 1) * m + (j + 1) % m, k * m + (j + 1) % m) for k in range(len(rows) - 1) for j in range(m)]
    F.append(tuple(range((len(rows) - 1) * m, len(rows) * m)))
    return V, F, np.concatenate(J)


def tongue():
    s = np.linspace(0, 1, 18); l = lerp(-6, 6.4, s); w = np.interp(s, [0, .3, .6, .9, 1], [.9, .95, .72, .3, .03]); C = bill_pt(0 * s, l, -.55 + .10 * np.sin(s * 3))
    return tube(C, np.stack([w, .22 * np.sqrt(w)], -1), 12, up=BILL_U)


# ------------------------------------------------------------------------------------------------ the eyes
def eye_frame(axis):
    """columns: forward along the eye's slit, up, out along its axis"""
    f = nrm(np.array([0, -1.0, 0]) - np.dot([0, -1.0, 0], axis) * axis); u = np.cross(axis, f); u = u if u[2] > 0 else -u      # (left-handed for the left eye)
    return np.stack([f, u, axis], -1)


def cap(R, c, r, a0, a1, nr, na, ex=1.0, ey=1.0):
    """a band of a sphere round the axis of R from polar angle a0 to a1 (degrees), optionally oval"""
    p = np.radians(np.linspace(a0, a1, nr)); th = np.arange(na) / na * TAU; rr = np.broadcast_to(np.asarray(r, float), (nr,))
    V = np.array([[np.sin(q) * np.cos(t) * k * ex, np.sin(q) * np.sin(t) * k * ey, np.cos(q) * k] for q, k in zip(p, rr) for t in th])
    F = [(i * na + j, (i + 1) * na + j, (i + 1) * na + (j + 1) % na, i * na + (j + 1) % na) for i in range(nr - 1) for j in range(na)]
    if np.linalg.det(R) < 0: F = [f[::-1] for f in F]                       # normals out, on either side
    return V @ R.T + c, F, np.repeat(p, na)


# ------------------------------------------------------------------------------------------------ the feet
FOOT_X = 10.8
TOES = {   # name: (angle outward from straight ahead, length to the claw, claw length, joints)
    'II': (-22.0, 9.6, 4.6, (4.6, 7.8)), 'III': (3.0, 14.2, 5.2, (4.8, 8.8, 12.0)), 'IV': (27.0, 10.8, 4.4, (3.6, 6.2, 8.8)), 'I': (182.0, 8.6, 6.6, (5.4,))}
TOE_BONES = {'II': (0, 4.6, 9.6), 'III': (0, 4.8, 9.4, 14.2), 'IV': (0, 5.0, 10.8), 'I': (0, 5.0, 8.6)}


def on_rail(x, u, h):
    p, n, t = rail_pt(u); return np.stack([np.broadcast_to(x, np.shape(u)), p[..., 0] + n[..., 0] * h, p[..., 1] + n[..., 1] * h], -1), np.stack([0 * np.asarray(u, float), n[..., 0], n[..., 1]], -1)


def toe_r(name, s):
    a, L, cl, jt = TOES[name]; r = lerp(.98, .62, np.clip(s / L, 0, 1)) * (1.06 if name in ('III', 'I') else .95)
    for j in jt: r = r + .10 * np.exp(-((s - j) / .8) ** 2)
    return r


def toe(name, side=1):
    """one toe lying on the rail -> pad centreline, radii, normals, then the claw's; s = mm from the foot's middle"""
    a, L, cl, jt = TOES[name]; an = np.radians(a); s = np.linspace(0, L, 70); r = toe_r(name, s); hgt = r * .92 + 1.0 * np.exp(-(s / 2.2) ** 2)
    P, N = on_rail(side * (FOOT_X + s * np.sin(an)), s * np.cos(an), hgt)
    d = nrm(P[-1] - P[-4]); n = nrm(N[-1] - dot(N[-1], d) * d); q = np.linspace(0, 1, 22); g = np.radians(24 - 88 * q); st = cl / 21
    X = np.cumsum(np.cos(g)) * st, np.cumsum(np.sin(g)) * st; Q = P[-1] - d * .5 + n * .12 + X[0][:, None] * d + X[1][:, None] * n
    return P, r, N, Q, lerp(.50, .045, q ** .8)


ANKLE, KNEE, HIP = np.array([10.2, 17.0, 17.6]), np.array([11.0, -5.5, 27.5]), np.array([8.0, 10.5, 34.0])


def scutes(s, pitch, k):
    """a row of overlapping plates: a step up at each plate's edge"""
    f = (s / pitch) % 1.0; return 1 + k * (f ** 2 - .35) - k * 1.1 * np.exp(-((f - 0.0) / .10) ** 2) - k * 1.1 * np.exp(-((f - 1.0) / .10) ** 2)


def foot(side=1):
    """the pieces of one leg below the feathers: [(V, F, kind)], to be fused into one skin; and the claws"""
    out = []; claws = []
    for name in TOES:
        P, r, N, Q, rc = toe(name, side); s = np.linspace(0, TOES[name][1], len(P)); sk = scutes(s, 1.08, .085)
        sec = lambda th, k, sk=sk: np.where(np.sin(th) > -.1, sk[k], 1 + .05 * np.sin(s[k] * 9.0))
        out.append(tube(P, np.stack([r * .95, r], -1), 20, up=N[0], sec=sec)); claws.append(tube(Q, np.stack([rc * .74, rc], -1), 12, up=N[-1]))
    F0, n0 = on_rail(side * FOOT_X, 0.0, 1.75); A = ANKLE * [side, 1, 1]; t = np.linspace(-.02, 1.0, 90); C = F0 + t[:, None] * (A - F0) + np.sin(t * np.pi)[:, None] * np.array([0, .35, .3])
    L = np.linalg.norm(A - F0); r = lerp(.80, .86, t) + .42 * np.exp(-((t - 1) / .055) ** 2) + .40 * np.exp(-((t - .02) / .065) ** 2); sk = scutes(t * L, 2.6, .05)
    fr = nrm(np.array([0, -1.0, 1.0]))
    out.append(tube(C, np.stack([r * .80, r * 1.06], -1), 22, up=fr, sec=lambda th, k: np.where(np.sin(th) > .1, sk[k], 1.0)))
    B = A + (KNEE * [side, 1, 1] - A) * np.linspace(0, .55, 26)[:, None]; out.append(tube(B, lerp(1.15, 2.0, np.linspace(0, 1, 26)), 18, up=fr))
    return out, claws
