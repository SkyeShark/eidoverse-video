"""THE PLUMAGE: every contour feather grown from its own root on the skin, each made of a shaft and its barbs (curves),
laid like shingles along the flow of the body; and the blades of wing and tail as tables. Millimetres, numpy only."""
import numpy as np
from robin_geo import *

FOLDED = np.array([[-4.5, -5.5], [-5.0, 0], [-3.5, 6.5], [3, 11.0], [14, 12.3], [26, 11.6], [37, 9.6], [45, 7.2], [52, 3.6], [62, 0.2], [73, -4.4],
                   [70, -7.3], [55, -8.6], [40, -9.4], [28, -9.6], [16, -8.6], [6, -7.6], [-4.5, -5.5]])     # the folded wing's outline (a, b)


def poly_in(a, b, P):
    """signed distance to a closed polygon: positive inside"""
    p = np.stack([a, b], -1)[..., None, :]; u, v = P[:-1], P[1:]; e = v - u
    t = np.clip(((p - u) * e).sum(-1) / (e ** 2).sum(-1), 0, 1); d = np.linalg.norm(p - (u + t[..., None] * e), axis=-1).min(-1)
    y0, y1, x0, x1 = u[:, 1], v[:, 1], u[:, 0], v[:, 0]
    c = ((y0 > p[..., 1]) != (y1 > p[..., 1])) & (p[..., 0] < (x1 - x0) * (p[..., 1] - y0) / np.where(y1 == y0, 1e-9, y1 - y0) + x0)
    return np.where(c.sum(-1) % 2 == 1, d, -d)


def wing_ab(P):
    q = P[..., 1:] - WRIST_YZ; return q @ W_A, q @ W_B


class Patch:
    """a rectangular piece of skin on the wing (the forearm's coverts): rows along a, columns along b"""
    wrap = False

    def __init__(s, side, nu=26, nv=26):
        s.side, s.nu, s.nv = side, nu, nv
        a = np.linspace(-4.0, 13.4, nu)[:, None]; b = np.linspace(-8.0, 11.5, nv)[None]
        q = np.sqrt(np.clip(((a - 5.6) / np.where(a < 5.6, 9.6, 8.4)) ** 2, 0, 1) ** 1.25 + np.clip((b - 1.6) / 10.2, -1, 1) ** 2); s.q = np.broadcast_to(q, (nu, nv)); e = np.clip(1.12 - q, 0, 1)
        h = -2.0 + 3.75 * np.sqrt(1 - (1 - e) ** 2)
        s.a, s.b = np.broadcast_arrays(a, b)
        s.B, _, _ = sheet(s.a, s.b, h); M = np.array([side, 1, 1.0]); s.B = s.B * M
        s.Pu, s.Pv = np.gradient(s.B, axis=0), np.gradient(s.B, axis=1)
        s.N = nrm(np.cross(s.Pu, s.Pv)) * side

    def at(s, A, u, v):
        u = np.clip(u, 0, s.nu - 1.0001); v = np.clip(v, 0, s.nv - 1.0001); i, j = u.astype(int), v.astype(int); fu, fv = u - i, v - j
        if A.ndim == 3: fu, fv = fu[..., None], fv[..., None]
        return (A[i, j] * (1 - fv) + A[i, j + 1] * fv) * (1 - fu) + (A[i + 1, j] * (1 - fv) + A[i + 1, j + 1] * fv) * fu


def scatter(S, spacing, ok, seed, over=16):
    """blue-noise roots over a grid surface, `spacing` (nu, nv) mm between feathers -> u, v"""
    rg = np.random.default_rng(seed); nv = S.nv if getattr(S, 'wrap', True) else S.nv - 1
    A = np.linalg.norm(np.cross(S.Pu, S.Pv), axis=-1)[:-1, :nv]; w = A * ok[:-1, :nv] / spacing[:-1, :nv] ** 2; tot = w.sum() * 1.155
    n = int(tot * over); c = np.cumsum(w.ravel()); k = np.searchsorted(c, rg.random(n) * c[-1]); i, j = np.unravel_index(k, w.shape)
    u, v = i + rg.random(n), j + rg.random(n); P = S.at(S.B, u, v); r = S.at(spacing, u, v) * .775
    cell = max(r.max(), .5); g = np.floor(P / cell).astype(int); H = {}; keep = []
    nb = [(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1)]
    PL, rL, gL = P.tolist(), r.tolist(), g.tolist()
    for q in range(n):
        x, y, z = PL[q]; gx, gy, gz = gL[q]; rr = rL[q]; good = True
        for dx, dy, dz in nb:
            for m in H.get((gx + dx, gy + dy, gz + dz), ()):
                o = PL[m]; R = min(rr, rL[m])
                if (o[0] - x) ** 2 + (o[1] - y) ** 2 + (o[2] - z) ** 2 < R * R: good = False; break
            if not good: break
        if good: H.setdefault((gx, gy, gz), []).append(q); keep.append(q)
    return u[keep], v[keep]


def march(S, u, v, T, L, M=9, flow=None):
    """lay each feather's shaft on the skin: from the root along T, following the surface -> C, Tt, Bt, Nt (F, M+1, 3)"""
    F = len(u); C = np.zeros((F, M + 1, 3)); N = np.zeros_like(C); ds = (L / M)[:, None]
    C[:, 0], N[:, 0] = S.at(S.B, u, v), nrm(S.at(S.N, u, v)); n = N[:, 0]; T = nrm(T - dot(T, n)[:, None] * n); u, v = u.copy(), v.copy(); T0 = T
    for k in range(M):
        Pu, Pv = S.at(S.Pu, u, v), S.at(S.Pv, u, v); d = T * ds
        a, b, c = dot(Pu, Pu), dot(Pu, Pv), dot(Pv, Pv); x, y = dot(d, Pu), dot(d, Pv); D = np.maximum(a * c - b * b, 1e-9)
        u2, v2 = u + np.clip((c * x - b * y) / D, -9, 9), v + np.clip((a * y - b * x) / D, -9, 9)
        p, m = S.at(S.B, u2, v2), nrm(S.at(S.N, u2, v2)); st = p - C[:, k]; bad = (np.linalg.norm(st, axis=1) < .55 * ds[:, 0]) | (dot(nrm(st), T) < .5)
        p = np.where(bad[:, None], C[:, k] + d, p); m = np.where(bad[:, None], N[:, k], m)
        C[:, k + 1], N[:, k + 1] = p, m; u, v = u2, v2
        T2 = nrm(p - C[:, k])
        if flow is not None: T2 = nrm(T2 + .22 * flow(u, v))
        T = nrm(T2 - dot(T2, m)[:, None] * m)
    Tt = nrm(np.gradient(C, axis=1)); N = nrm(N - dot(N, Tt)[..., None] * Tt); return C, Tt, np.cross(N, Tt), N


def lateral_drop(S, u, v, B):
    """how fast the skin falls away across a feather (1/mm)"""
    Pu, Pv = S.at(S.Pu, u, v), S.at(S.Pv, u, v); a, b, c = dot(Pu, Pu), dot(Pu, Pv), dot(Pv, Pv); D = np.maximum(a * c - b * b, 1e-9)
    x, y = dot(B, Pu), dot(B, Pv); du, dv = (c * x - b * y) / D, (a * y - b * x) / D
    n1, n0 = S.at(S.N, u + du, v + dv), S.at(S.N, u - du, v - dv); return np.clip(dot(nrm(n1) - nrm(n0), B) / 2, -.05, .25)


def barbs(C, Tt, Bt, Nt, kap, L, hw, Th, loose, cup, col, dark, streak, nb, npt, rg, over=None, t0=.30, w0=.055):
    """the barbs of F feathers: (F, J, npt) points with normals, colours and radii. J = 2 nb barbs + the shaft"""
    F, M = len(L), C.shape[1] - 1; J = 2 * nb + 1
    sg = np.concatenate([np.ones(nb), -np.ones(nb), [0]])[None, :, None]
    tj = np.concatenate([np.linspace(t0, .97, nb), np.linspace(t0, .97, nb), [0]])[None] + rg.normal(0, .012, (F, J))
    tau = np.linspace(0, 1, npt)[None, None]; Lj, W = L[:, None, None], hw[:, None, None]
    shape = lambda t: np.where(t > .62, np.sqrt(np.clip(1 - (np.clip(t - .62, 0, 1) / .41) ** 2, 0, 1)), .72 + .28 * np.clip(t / .62, 0, 1))
    dl = (.34 + .20 * loose[:, None]) * (1 - .50 * tj) * np.clip(rg.normal(1, .10, (F, J)), .7, 1.35); t1 = np.minimum(tj + dl, 1.0)
    b1 = shape(t1 - .03) * np.clip(rg.normal(1, .07, (F, J)), .7, 1.25); a1 = t1 * (1.015 - .05 * b1 ** 2)
    # neighbouring barbs hook together and part from the next group: tips gather
    grp = (np.arange(J) // 5)[None] + 0; gr = rg.random((F, J // 5 + 1)); gk = np.take_along_axis(gr, np.broadcast_to(grp, (F, J)), 1)
    ks = (.10 + .75 * loose[:, None]) * gk
    ga = np.stack([a1[:, grp[0] == g].mean(1) for g in range(J // 5 + 1)], 1); gb = np.stack([(b1 * sg[..., 0])[:, grp[0] == g].mean(1) for g in range(J // 5 + 1)], 1)
    a1 = lerp(a1, np.take_along_axis(ga, np.broadcast_to(grp, (F, J)), 1), ks); b1s = lerp(b1 * sg[..., 0], np.take_along_axis(gb, np.broadcast_to(grp, (F, J)), 1), ks * .8)
    lo = loose[:, None]; a1 = a1 + rg.normal(0, .035, (F, J)) * lo * 1.6; b1s = b1s + rg.normal(0, .16, (F, J)) * lo; hz = rg.normal(.02, .30, (F, J)) * lo
    ca, cb = tj + (.38 - .10 * np.clip(loose[:, None], 0, 1)) * (a1 - tj), (.66 - .10 * np.clip(loose[:, None], 0, 1)) * b1s                                       # leaves the shaft at a wide angle, bends to the tip
    a = ((1 - tau) ** 2 * tj[..., None] + 2 * tau * (1 - tau) * ca[..., None] + tau ** 2 * a1[..., None])
    b = (2 * tau * (1 - tau) * cb[..., None] + tau ** 2 * b1s[..., None])
    a[:, -1], b[:, -1] = np.linspace(.12, .985, npt), 0                            # the shaft
    ta = np.clip(a, 0, 1.12); h = Th[:, None, None] * (1 - (1 - np.minimum(ta, 1)) ** 1.75) + hz[..., None] * tau ** 1.5
    h = h - cup[:, None, None] * b ** 2 * W + .012
    if over is not None: h = h + np.stack([np.interp(ta[f].ravel(), np.linspace(0, 1, M + 1), over[f]).reshape(ta[f].shape) for f in range(F)])
    x = np.clip(ta * M, 0, M - 1e-6); i = x.astype(int); fr = (x - i)[..., None]; fi = np.arange(F)[:, None, None]
    S = lambda A: A[fi, i] * (1 - fr) + A[fi, i + 1] * fr
    Cc, Tc, Bc, Nc = S(C), S(Tt), S(Bt), S(Nt); bm = b * W
    ext = np.maximum(ta - 1, 0)[..., None] * Lj[..., None] * Tc
    P = Cc + ext + Bc * bm[..., None] + Nc * (h - .5 * kap[:, None, None] * bm ** 2)[..., None]
    # the vane's own roundness and its rise from the skin turn the light; a little scatter from barb to barb
    sl = Th[:, None, None] * 1.75 * (1 - np.minimum(ta, 1)) ** .75 / Lj
    n = Nc - Tc * (sl * .55 - .42 * sstep(.80, 1.02, ta))[..., None] + Bc * (b * .50 + kap[:, None, None] * bm)[..., None] + (rg.normal(0, .06, (F, J, 1, 3)) + rg.normal(0, .09, (F, 1, 1, 3)))
    n = nrm(n)
    # colour: grey down at the base, the feather's colour toward the tip, darker along the shaft, paler at the fringe
    f = sstep(.16, .50, a)[..., None]; c = lerp(dark[:, None, None], col[:, None, None], f)
    e = np.abs(b) + .55 * sstep(.86, 1.0, a); s_ = streak[:, None, None]
    c = c * (1 - s_ * .5 + s_ * np.clip(e, 0, 1.2))[..., None] * (1 + rg.normal(0, .040, (F, J, 1, 1))) * lerp(.68, 1.0, sstep(.25, .75, a))[..., None]
    rad = w0 * lerp(1.0, .30, tau ** 1.3) * np.clip(hw[:, None, None] / 1.7, .55, 1.15); rad = np.broadcast_to(rad, P.shape[:3]).copy(); rad[:, -1] *= .9
    return P, n, np.clip(c, 0, 1), rad


# --------------------------------------------------------------------------------------------- wing and tail blades
# name: base (a0, b0), b at a = 36, tip (a1, b1), outer vane, inner vane (mm), height over the sheet, kind
FLIGHT = {
    'P9': (15, -3.6, -7.7, 64.5, -6.9, 1.1, 3.6, .00, 'P'), 'P8': (14, -3.2, -6.9, 71.0, -6.1, 1.3, 4.2, .11, 'P'),
    'P7': (12.5, -2.8, -6.2, 72.5, -5.3, 1.4, 4.4, .22, 'P'), 'P6': (11, -2.4, -5.5, 71.0, -4.5, 1.5, 4.5, .33, 'P'),
    'P5': (9.5, -2.0, -4.9, 67.5, -3.9, 1.7, 4.5, .43, 'P'), 'P4': (8, -1.6, -4.4, 63.5, -3.4, 1.9, 4.5, .52, 'P'),
    'P3': (6.5, -1.2, -4.0, 60.0, -2.9, 2.0, 4.5, .60, 'P'), 'P2': (5, -.8, -3.6, 58.0, -2.5, 2.1, 4.5, .67, 'P'),
    'P1': (3.5, -.4, -3.2, 56.5, -2.1, 2.2, 4.5, .74, 'P'),
    'S1': (7, -.5, -4.1, 55.5, -2.9, 2.3, 4.8, .85, 'S'), 'S2': (8, 1.0, -3.2, 55.2, -2.1, 2.3, 4.8, .96, 'S'),
    'S3': (9, 2.2, -2.3, 54.8, -1.3, 2.3, 4.8, 1.07, 'S'), 'S4': (10, 3.4, -1.4, 54.2, -.5, 2.3, 4.8, 1.18, 'S'),
    'S5': (11, 4.8, -.5, 53.4, .3, 2.3, 4.7, 1.29, 'S'), 'S6': (12, 6.0, .5, 52.2, 1.1, 2.4, 4.6, 1.40, 'S'),
    'T1': (13, 7.0, 2.1, 50.0, 2.3, 2.9, 4.4, 1.56, 'T'), 'T2': (13.5, 8.0, 4.4, 45.0, 4.3, 3.1, 4.0, 1.74, 'T'),
    'T3': (14, 9.0, 6.9, 37.5, 6.8, 3.0, 3.4, 1.92, 'T'),
}
COVERTS = {'PC4': (12, -4.4, None, 31.5, -8.0, 1.2, 2.2, .98, 'PC'), 'PC3': (10, -3.8, None, 30.2, -7.0, 1.4, 2.3, 1.08, 'PC'),
           'PC2': (8, -3.2, None, 28.4, -5.9, 1.5, 2.4, 1.18, 'PC'), 'PC1': (6, -2.6, None, 26.2, -4.8, 1.6, 2.4, 1.28, 'PC'),
           'A3': (2, -3.0, None, 21.5, -7.4, 1.4, 2.4, 1.40, 'A'), 'A2': (1, -2.0, None, 15.5, -6.3, 1.4, 2.2, 1.52, 'A'), 'A1': (0, -1.0, None, 10.5, -5.2, 1.3, 2.0, 1.64, 'A')}
for _k in range(9):
    COVERTS[f'GC{_k + 1}'] = (4 + .7 * _k, -1.4 + 1.25 * _k, None, 23.4 + 3.1 * np.sin(np.pi * (_k + .8) / 9.6), -4.3 + 1.52 * _k, 1.9, 2.8, 1.74 + .10 * _k, 'GC')
for _k in range(8):
    COVERTS[f'MC{_k + 1}'] = (1.5 + .6 * _k, -3 + 1.5 * _k, None, 14.2 + 2.6 * np.sin(np.pi * (_k + .8) / 8.6), -4.2 + 1.75 * _k, 1.9, 2.3, 2.42 + .07 * _k, 'MC')
BLADES = {**FLIGHT, **COVERTS}


def blade_grid(name, nl=30):
    """one folded wing feather -> across x along grids: a, b, h and its own millimetres (across: outer vane negative)"""
    a0, b0, bm, a1, b1, wo, wi, h, kind = BLADES[name]; t = np.sin(np.linspace(0, 1, nl) * np.pi / 2) ** .92; wi = wi + {'P': 3.0, 'S': 2.4}.get(kind, 0); a = lerp(a0, a1, t)
    if bm is None: b = lerp(b0, b1, t) + .35 * 4 * t * (1 - t)
    else:
        m = (36 - a0) / (a1 - a0); k = (bm - lerp(b0, b1, m)) / (m * (m - 1)); b = lerp(b0, b1, t) + k * t * (t - 1)
    tc, pw = {'P': (.56, 1.7), 'S': (.80, 2.0), 'T': (.60, 2.0), 'PC': (.55, 1.8), 'A': (.55, 1.8), 'GC': (.62, 2.1), 'MC': (.5, 2.1)}[kind]
    f = sstep(-.02, .16, t) * np.where(t > tc, (1 - np.clip((t - tc) / (1 - tc), 0, 1) ** pw) ** (1 / pw), 1)
    so = f.copy(); si = f * (1 if kind != 'P' else lerp(1, .55, sstep(.50, .92, t)))
    if kind == 'P': so = so * lerp(1.0, .74, sstep(.42, .62, t))                  # the outer vane narrows toward the tip (emargination)
    uo = np.array([-1, -.93, -.8, -.55, -.28, -.08]); ui = np.array([.08, .3, .6, .85, 1.0]); U = np.concatenate([uo, [0], ui])
    x = np.where(U[None] < 0, U[None] * wo * so[:, None], U[None] * wi * si[:, None])
    da, db = np.gradient(a), np.gradient(b); L = np.hypot(da, db); ta, tb = da / L, db / L; s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(a), np.diff(b)))])
    A, Bb = a[:, None] - tb[:, None] * x, b[:, None] + ta[:, None] * x
    ridge = np.exp(-(U / .05) ** 2)[None] * lerp(.16, .03, t)[:, None]
    H = h * .74 + ridge - .035 * (x / 2.5) ** 2 - .10 * sstep(.86, 1, t)[:, None] * (kind in 'PST')
    return A, Bb, H, x, np.broadcast_to(s[:, None], x.shape), wo * so, wi * si, s[-1], kind


# the open left wing seen from above: l out from the shoulder, c back; angles from straight back toward the wing's tip
OPEN_S, OPEN_E, OPEN_W, OPEN_H = np.array([0, 0.]), np.array([12, 10.]), np.array([32, -2.]), np.array([47.5, .5])


def open_spec(name):
    k = int(name[-1]); K_ = name[:-1]; up = {'P': 0, 'S': .1, 'T': .25, 'PC': .5, 'A': .7, 'GC': .8, 'MC': 1.2}[K_]
    if K_ == 'P': return lerp(OPEN_W, OPEN_H, (k - .5) / 8.8), 9 + 7.6 * k, up - .03 * k
    if K_ == 'S': return lerp(OPEN_W, OPEN_E, (k - .5) / 6.5), 13 - 4.0 * k, up + .02 * k
    if K_ == 'T': return OPEN_E + np.array([-1.6 * k, -.8]), -11 - 9.0 * k, up + .05 * k
    if K_ == 'PC': return lerp(OPEN_W, OPEN_H, (k - .5) / 4.1) + [0, -.8], 10 + 17 * k, up - .03 * k
    if K_ == 'A': return lerp(OPEN_W, OPEN_H, .12 * (4 - k)) + [0, -1.4], 68 + 5 * k, up
    if K_ == 'GC': return lerp(OPEN_W, OPEN_E, (k - .5) / 9.0) + [0, -.8], 12 - 3.0 * k, up + .02 * k
    if K_ == 'MC': return lerp(OPEN_W, OPEN_E, (k - .5) / 8.0) + [0, -1.8], 12 - 3.2 * k, up + .02 * k


def rectrix(k, nl=30):
    """tail feather k (1 the middle pair ... 6 the outermost), left side, straight back: x across (outer +), s along, h"""
    L = [57, 57.5, 57.5, 57.2, 56.5, 55.0][k - 1]; wo = [3.6, 2.9, 2.6, 2.3, 2.0, 1.5][k - 1]; wi = [3.6, 4.3, 4.6, 4.7, 4.7, 4.5][k - 1]
    t = np.sin(np.linspace(0, 1, nl) * np.pi / 2) ** .92; tc = .84; f = sstep(-.03, .22, t) * lerp(.62, 1.0, sstep(.1, .8, t)); e = np.clip((t - tc) / (1 - tc), 0, 1)
    so, si = f * np.sqrt(1 - e ** 2.4), f * (1 - e ** 1.7) ** .62
    U = np.array([-1, -.85, -.6, -.3, -.08, 0, .08, .3, .6, .85, .94, 1.0]); x = np.where(U[None] < 0, U[None] * wi * si[:, None], U[None] * wo * so[:, None])
    s = t * L; H = np.exp(-(U / .05) ** 2)[None] * lerp(.20, .04, t)[:, None] - .012 * x ** 2 - .9 * t[:, None] ** 2 * .6
    return x, np.broadcast_to(s[:, None], x.shape), H, wo * so, wi * si, L


# ------------------------------------------------------------------------------------------------ the arm of the open wing
ARM_FOLDED = .30                                            # the arm's size inside the folded wing
ARM_LE = np.array([[-5, -3.5], [4, -4.6], [14, -6.4], [25, -6.8], [33, -5.8], [41, -3.6], [51, -.6]]); ARM_TE = np.array([[-5, 17], [5, 18], [13, 15.5], [22.5, 9.5], [32, 4.8], [40.5, 3.4], [51.4, 1.0]])


class ArmSkin:
    """the feathered arm, in the open wing's own plane (l out, c back, h up): sections along the span, closed loops"""
    wrap = True

    def __init__(s, nu=34, nv=30):
        s.nu, s.nv = nu, nv; q = np.linspace(0, 6, nu); le, te = Spline(ARM_LE)(q), Spline(ARM_TE)(q); T = np.interp(q, [0, 2, 4, 6], [4.6, 3.6, 2.6, .9]); th = np.arange(nv) / nv * TAU; x = .5 - .5 * np.cos(th); up = np.sin(th)
        h = np.where(up > 0, 1.55 * np.sqrt(x) * (1 - x) ** .8 * 1.35, -.55 * np.sqrt(x) * (1 - x) * 2.0); lc = le[:, None] + (te - le)[:, None] * x[None, :, None]; s.x, s.top = np.broadcast_to(x, (nu, nv)), np.broadcast_to(up > 0, (nu, nv))
        s.B = np.concatenate([lc, (T[:, None] * h[None] + .5)[..., None]], -1); s.Pu, s.Pv = np.gradient(s.B, axis=0), (np.roll(s.B, -1, 1) - np.roll(s.B, 1, 1)) * .5; s.N = nrm(np.cross(s.Pu, s.Pv)); c = s.B.mean(1, keepdims=True)
        if dot(s.N, s.B - c).mean() < 0: s.N = -s.N
        # who carries each point: shoulder, elbow, wrist, hand
        p = s.B[..., :2]; A = np.array([OPEN_S, OPEN_E, OPEN_W]); M = np.linalg.inv(np.concatenate([A.T, np.ones((1, 3))])); b = np.einsum('ij,...j', M, np.concatenate([p, np.ones(p.shape[:-1] + (1,))], -1)); b = np.clip(b, 0, None); b /= b.sum(-1, keepdims=True)
        g = np.clip((p[..., 0] - OPEN_W[0]) / (OPEN_H[0] - OPEN_W[0]), 0, 1); s.w = np.concatenate([b * (1 - g)[..., None], g[..., None]], -1); w0 = s.w[..., 2].copy()

    at = None


def _at(s, A, u, v):
    u = np.clip(u, 0, s.nu - 1.0001); v = np.mod(v, s.nv); i = u.astype(int); j = v.astype(int); fu, fv = (u - i), (v - j); j1 = (j + 1) % s.nv
    if A.ndim == 3: fu, fv = fu[..., None], fv[..., None]
    return (A[i, j] * (1 - fv) + A[i, j1] * fv) * (1 - fu) + (A[i + 1, j] * (1 - fv) + A[i + 1, j1] * fv) * fu


ArmSkin.at = _at
