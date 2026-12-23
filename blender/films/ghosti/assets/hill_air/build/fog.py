"""System Python: the fog in the valley, as air: where it lies, how light gets to every part of it, and what of that comes to a camera on the hill.
A fog is a function of place and film time (`Fog`), the same for every shot. `light()` sweeps the moon's or the sun's light through it and through the
trees; `march()` walks out from a camera in all directions of a window and keeps, at 48 distances, how much still comes through (T) and how much light the
fog has added: from the key light for an irradiance of 1 (K), from a sky of radiance 1 (A), from the village's windows (V)."""
import os, math, numpy as np, numba as nb
from view import HILL, DATA, TMP
nj = nb.njit(cache=True, fastmath=True); pj = nb.njit(cache=True, fastmath=True, parallel=True)
# ------------------------------------------------------------------------------------------------ noise
@nb.njit(cache=True, fastmath=True, inline='always')
def _h(i, j, k, s):
    h = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; return (h ^ (h >> 16)) & 0xffffffff
@nb.njit(cache=True, fastmath=True, inline='always')
def _g(h, x, y, z):
    h &= 15; u = x if h < 8 else y; v = y if h < 4 else (x if h == 12 or h == 14 else z); return (u if (h & 1) == 0 else -u) + (v if (h & 2) == 0 else -v)
@nj
def gn(x, y, z, s):
    """gradient noise, about -1..1, wavelength 1"""
    fx, fy, fz = math.floor(x), math.floor(y), math.floor(z); i, j, k = int(fx), int(fy), int(fz); x -= fx; y -= fy; z -= fz; u = x * x * x * (x * (x * 6 - 15) + 10); v = y * y * y * (y * (y * 6 - 15) + 10); w = z * z * z * (z * (z * 6 - 15) + 10)
    a = _g(_h(i, j, k, s), x, y, z); b = _g(_h(i + 1, j, k, s), x - 1, y, z); c = _g(_h(i, j + 1, k, s), x, y - 1, z); d = _g(_h(i + 1, j + 1, k, s), x - 1, y - 1, z)
    e = _g(_h(i, j, k + 1, s), x, y, z - 1); f = _g(_h(i + 1, j, k + 1, s), x - 1, y, z - 1); g = _g(_h(i, j + 1, k + 1, s), x, y - 1, z - 1); h = _g(_h(i + 1, j + 1, k + 1, s), x - 1, y - 1, z - 1)
    p = a + u * (b - a); q = c + u * (d - c); r = e + u * (f - e); t = g + u * (h - g); p = p + v * (q - p); r = r + v * (t - r); return p + w * (r - p)
@nb.njit(cache=True, fastmath=True, inline='always')
def ss(a, b, x): t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
# ------------------------------------------------------------------------------------------------ the land
R0, R1, NR, NA = 84.0, 17600.0, 1000, 4096; X0, Y0, CELL, NX, NY = -6600.0, -14400.0, 12.0, 1100, 1242
def land():
    """ground heights (even in log distance and angle; a square metre-grid near the bench), the river's level and distance, trees and houses"""
    fn = os.path.join(TMP, 'land.npz')
    if os.path.exists(fn): d = np.load(fn); d = {k: d[k] for k in d.files}; d['stands'] = stands(d); return d
    from scipy.ndimage import map_coordinates, gaussian_filter; from scipy.spatial import cKDTree
    F = np.load(os.path.join(HILL, 'data', 'far.npz')); rows, ang, Z = F['rows'], F['ang'], F['Z']; r = R0 * (R1 / R0) ** (np.arange(NR) / (NR - 1)); a = -math.pi + 2 * math.pi * np.arange(NA) / NA; ri = np.interp(r, rows, np.arange(len(rows))); ai = np.interp(a, np.r_[ang, math.pi], np.arange(len(ang) + 1)); Zw = np.concatenate([Z, Z[:, :1]], 1); RI, AI = np.meshgrid(ri, ai, indexing='ij'); Zp = map_coordinates(Zw, [RI, AI], order=1).astype(np.float32)
    riv = F['river']; T = cKDTree(riv[:, :2]); zs = np.convolve(np.pad(riv[:, 2], 60, 'edge'), np.ones(121) / 121, 'valid'); gx = X0 + CELL * np.arange(NX); gy = Y0 + CELL * np.arange(NY); X, Y = np.meshgrid(gx, gy); d, i = T.query(np.stack([X.ravel(), Y.ravel()], 1), workers=4); zr = gaussian_filter(zs[i].reshape(X.shape), 12, mode='nearest').astype(np.float32); dr = d.reshape(X.shape).astype(np.float32)
    g = np.load(os.path.join(DATA, 'geo.npz')); u = np.unique(g['F'][g['M'] == 4].ravel()); P = g['V'][u]; P = P[::3]; n = 240; near = np.full((n, n), -99, np.float32); t = cKDTree(P[:, :2]); NXg, NYg = np.meshgrid(np.arange(n) - n / 2 + .5, np.arange(n) - n / 2 + .5); dd, ii = t.query(np.stack([NXg.ravel(), NYg.ravel()], 1), workers=4); near = P[ii, 2].reshape(n, n).astype(np.float32); near[dd.reshape(n, n) > 3] = -99
    tr = F['trees']; H = F['houses']; out = dict(Zp=Zp, zr=zr, dr=dr, near=near, trees=tr.astype(np.float32), houses=H.astype(np.float32), church=np.array(F['church'], np.float32)); np.savez(fn, **out); out['stands'] = stands(out); return out
WOODS = os.path.join(os.path.dirname(HILL), 'hill_woods', 'data')
def stands(LD):
    """what stands in the light's way: x, y, height, crown's half width, how much light it stops, its foot. The octahedral woods if they are there, else the hill's own trees; the houses and the church"""
    import json; pl = os.path.join(WOODS, 'places.npz')
    if os.path.exists(pl):
        D = np.load(pl); nm = D['name']; r = np.zeros(len(nm)); o = np.zeros(len(nm))
        for n in np.unique(nm):
            j = os.path.join(WOODS, 'imp_%s.json' % n); j = j if os.path.exists(j) else os.path.join(WOODS, 'imp_ash.json'); q = json.load(open(j)); m = nm == n; r[m] = q['E'] * q['wide'] / q['top'] * D['h'][m] * D['build'][m]; o[m] = .88 if q['needles'] else .50
        A = np.column_stack([D['x'], D['y'], D['h'], r, o, D['z']])
    else: t = LD['trees'].astype(float); k = t[:, 3].astype(int); A = np.column_stack([t[:, 0], t[:, 1], t[:, 2], np.where(k < 4, np.array([.24, .20, .22, .17, 0, 0])[k] * t[:, 2], 21.0), np.array([.42, .46, .85, .40, .55, .85])[k], t[:, 4]])
    H = LD['houses']; c = LD['church']; e = np.ones(len(H)); return np.concatenate([A, np.column_stack([H[:, 0], H[:, 1], H[:, 5] + 3, 6 * e, .95 * e, H[:, 8]]), [[c[0] - 11, c[1] - 4, 24, 5, .95, c[2]], [c[0], c[1], 13, 7, .95, c[2]]]]).astype(np.float64)
@nj
def ground(Zp, near, x, y):
    r = math.sqrt(x * x + y * y)
    if r < 96:
        i, j = int(y + 120), int(x + 120); z = near[i, j]
        if z > -90: return z
        r = max(r, 84.01)
    if r >= R1: r = R1 - 1
    f = math.log(r / R0) / math.log(R1 / R0) * (NR - 1); a = (math.atan2(x, -y) + math.pi) / (2 * math.pi) * NA; i = min(int(f), NR - 2); j = int(a); u = f - i; v = a - j; j0 = j % NA; j1 = (j + 1) % NA
    return (Zp[i, j0] * (1 - v) + Zp[i, j1] * v) * (1 - u) + (Zp[i + 1, j0] * (1 - v) + Zp[i + 1, j1] * v) * u
@nj
def bils(M, g, x, y):
    f = min(max((x * .001 - g[0]) / g[2], 0.0), M.shape[1] - 1.001); q = min(max((y * .001 - g[1]) / g[2], 0.0), M.shape[0] - 1.001); j = int(f); i = int(q); u = f - j; v = q - i; return (M[i, j] * (1 - u) + M[i, j + 1] * u) * (1 - v) + (M[i + 1, j] * (1 - u) + M[i + 1, j + 1] * u) * v
@nj
def bil(M, x, y):
    f = (x - X0) / CELL; g = (y - Y0) / CELL; f = min(max(f, 0.0), NX - 1.001); g = min(max(g, 0.0), NY - 1.001); j = int(f); i = int(g); u = f - j; v = g - i; return (M[i, j] * (1 - u) + M[i, j + 1] * u) * (1 - v) + (M[i + 1, j] * (1 - u) + M[i + 1, j + 1] * u) * v
# ------------------------------------------------------------------------------------------------ the fog itself
# P: base, swell, fall, torn, edge, sigma, wx, wy, veil, village, near, houses, woods   (metres above the river, metres, metres, metres, metres, 1/m, m/s, m/s, 0..1, metres more round the village, metres less in the near fields, 1/m among the houses, metres more under the woods to the right)
@pj
def level_map(P, t, zr, dr, seed):
    """how high the fog stands above the river, place by place: deepest over the water, in long swells that travel down the valley"""
    L = np.empty((NY, NX), np.float32); base, swell, fall, wx, wy = P[0], P[1], P[2], P[6], P[7]
    for i in nb.prange(NY):
        y = Y0 + CELL * i
        for j in range(NX):
            x = X0 + CELL * j; X = x - wx * t; Y = y - wy * t; q = gn(X / 1450, Y / 1450, .3, seed) * .8; r = gn(X / 1450, Y / 1450, 7.3, seed + 1) * .8
            n = 1.05 * gn(X / 640 + q, Y / 640 + r, t * .0006, seed + 2) + .62 * gn(X / 290 + q * 1.7, Y / 290 + r * 1.7, t * .0011, seed + 3) + .34 * gn(X / 128, Y / 128, t * .002, seed + 4); d = dr[i, j]
            L[i, j] = base + swell * n - fall * (ss(110.0, 760.0, d) + .5 * ss(700.0, 1700.0, d)) + P[9] * math.exp(-((x - 200) / 330) ** 2 - ((y + 1195) / 125) ** 2) - P[10] * ss(-800.0, -590.0, y) * ss(1500.0, 900.0, abs(x)) + 17.0 * ss(600.0, 1500.0, x) * ss(-950.0, -300.0, y) + P[12] * math.exp(-((x + 960) / 520) ** 2 - ((y + 690) / 330) ** 2)
    return L
@nj
def rho(x, y, hr, t, L, P, seed, octs):
    """how thick the fog is (0..1 of its full extinction) at a place, hr metres above the river"""
    torn, edge = P[3], P[4]
    if hr > L + torn * 1.5: return 0.0
    X = x - P[6] * t; Y = y - P[7] * t; c, s = .60, .80; u = X * c + Y * s; v = -X * s + Y * c; m = .5 + .9 * gn(X / 520, Y / 520, 3.7, seed + 9); m = min(1.0, max(0.0, m))        # u: along the drift; m: 0 smooth here, 1 torn there
    a = gn(u / 170, v / 120, hr / 60 + t * .004, seed + 10); b = gn(u / 170 + 5.2, v / 120 - 3.1, hr / 60 + t * .004, seed + 11); u += 34 * a; v += 26 * b
    n = .62 * gn(u / 92 - t * .0035, v / 58, hr / 24 + t * .010, seed + 12)
    if octs > 1: n += .36 * gn(u / 41 - t * .009, v / 27, hr / 11 + t * .016, seed + 13)
    if octs > 2: n += (.10 + .16 * m) * gn(u / 19 - t * .017, v / 12.5, hr / 5.5 + t * .026, seed + 14)
    if octs > 3: n += (.03 + .12 * m) * gn(u / 8.8 - t * .03, v / 6.2, hr / 2.9 + t * .045, seed + 15)
    if octs > 4: n += (.01 + .07 * m) * gn(u / 4.1, v / 3.0, hr / 1.6 + t * .07, seed + 16)
    d = (L + torn * (.50 + .95 * m) * n - hr) / (edge * (1.40 - .80 * m))
    if d <= 0: return 0.0
    e = d if d < 1 else 1.0; e = e * e * (3 - 2 * e); return e * (.62 + .22 * n + .16 * min(1.0, d * .25))
class Fog:
    """the fog at one moment of the film"""
    def __init__(s, t, LD, P, seed=41, air_t=None): s.t = float(t if air_t is None else air_t); s.LD = LD; s.P = np.array(P, np.float64); s.seed = seed; s.L = level_map(s.P, s.t, LD['zr'], LD['dr'], seed)
# ------------------------------------------------------------------------------------------------ light through it
@nj
def _splat(O, H, tr, u0, v0, du, dv, U, V_, nu, nv, zr, shade):
    """trees and houses as stood in a grid turned to the light: how high, how opaque"""
    for q in range(tr.shape[0]):
        x, y, h, r = tr[q, 0], tr[q, 1], tr[q, 2], tr[q, 3]; r = max(r, .75 * min(du, dv)); top = tr[q, 5] + h - bil(zr, x, y); fu = (x * U[0] + y * U[1] - u0) / du; fv = (x * V_[0] + y * V_[1] - v0) / dv; a, b = int(r / du + 1), int(r / dv + 1)
        for i in range(max(0, int(fu) - a), min(nu - 1, int(fu) + a) + 1):
            for j in range(max(0, int(fv) - b), min(nv - 1, int(fv) + b) + 1):
                d = math.sqrt(((i - fu) * du) ** 2 + ((j - fv) * dv) ** 2) / r
                if d < 1.15: w = tr[q, 4] * shade * (1 - ss(.72, 1.15, d)); O[i, j] = max(O[i, j], w); H[i, j] = max(H[i, j], top - h * .30 * d * d)
@pj
def _sweep(V, O, H, L, P, t, seed, Zp, near, zr, u0, v0, du, dv, h0, dh, U, W, tan_e, sec_e, sig, octs):
    nu, nv, nw = V.shape
    for j in nb.prange(nv):
        zup = 0.0
        for i in range(nu - 1, -1, -1):
            x = (u0 + du * i) * U[0] + (v0 + dv * j) * W[0]; y = (u0 + du * i) * U[1] + (v0 + dv * j) * W[1]; z0 = bil(zr, x, y); g = ground(Zp, near, x, y) - z0; l = bil(L, x, y); o = O[i, j]; ho = H[i, j]
            for k in range(nw):
                h = h0 + dh * k; hc = h if h > g else g
                if i == nu - 1: T = 1.0
                else:
                    f = (h + du * tan_e + z0 - zup - h0) / dh
                    if f >= nw - 1: T = 1.0
                    elif f < 0: T = V[i + 1, j, 0]
                    else: q = int(f); w = f - q; T = V[i + 1, j, q] * (1 - w) + V[i + 1, j, q + 1] * w
                if h < g - 6: T *= .15                                                                    # inside a slope
                else:
                    r = rho(x, y, hc, t, l, P, seed, octs)
                    if r > 0: T *= math.exp(-r * sig * du * sec_e)
                    if o > 0 and h < ho: T *= 1 - o
                V[i, j, k] = T
            zup = z0
    return V
@pj
def _soft(V, a):
    """light spreads sideways as it goes on: a little blur across the beam"""
    nu, nv, nw = V.shape
    for i in nb.prange(nu):
        for k in range(nw):
            p = V[i, 0, k]
            for j in range(1, nv - 1): c = V[i, j, k]; V[i, j, k] = c * (1 - 2 * a) + a * (p + V[i, j + 1, k]); p = c
class Light:
    """how much of the moon's (or the sun's) light is left at every place in the fog; two grids, a fine near one and a coarse far one"""
    def __init__(s, fog, d, octs=3, win=(-30, 30), res=(5.0, 3.4), far=(20.0, 14.0), shade=1.0):
        d = np.asarray(d, float); d /= np.linalg.norm(d); h = math.hypot(d[0], d[1]); s.U = np.array([d[0] / h, d[1] / h]); s.W = np.array([-s.U[1], s.U[0]]); s.d = d; s.G = []; tr = fog.LD['stands']
        az = np.radians(np.linspace(win[0] - 1, win[1] + 1, 40)); tan_e = d[2] / h; reach = min(700.0, 45 / max(tan_e, .02))
        def box(r0, r1): P = np.concatenate([np.stack([r * np.sin(az), -r * np.cos(az)], 1) for r in (r0, r1)]); u, v = P @ s.U, P @ s.W; return u.min() - 20, u.max() + reach, v.min() - 20, v.max() + 20
        for (u0, u1, v0, v1), (du, dv), nw, dh in ((box(230, 3500), res, 26, 1.7), (box(3300, 12500), far, 18, 2.6)):
            if tan_e > .2: du = max(du * .55, 2.6)
            nu, nv = int((u1 - u0) / du) + 1, int((v1 - v0) / dv) + 1; O = np.zeros((nu, nv), np.float32); Hh = np.zeros((nu, nv), np.float32); _splat(O, Hh, tr, u0, v0, du, dv, s.U, s.W, nu, nv, fog.LD['zr'], shade); V = np.ones((nu, nv, nw), np.float32)
            occ = 1 - (1 - O) ** (du / 7.0); _sweep(V, occ, Hh, fog.L, fog.P, fog.t, fog.seed, fog.LD['Zp'], fog.LD['near'], fog.LD['zr'], u0, v0, du, dv, -3.0, dh, s.U, s.W, tan_e, 1 / h, fog.P[5], octs)
            s.G.append((V, np.array([u0, v0, -3.0, du, dv, dh], np.float64)))
@nj
def _vis(V, g, U, W, x, y, h):
    a = (x * U[0] + y * U[1] - g[0]) / g[3]; b = (x * W[0] + y * W[1] - g[1]) / g[4]; c = (h - g[2]) / g[5]; nu, nv, nw = V.shape; a = min(max(a, 0.0), nu - 1.001); b = min(max(b, 0.0), nv - 1.001)
    if c >= nw - 1: return 1.0
    c = max(c, 0.0); i, j, k = int(a), int(b), int(c); a -= i; b -= j; c -= k
    p = (V[i, j, k] * (1 - a) + V[i + 1, j, k] * a) * (1 - b) + (V[i, j + 1, k] * (1 - a) + V[i + 1, j + 1, k] * a) * b; q = (V[i, j, k + 1] * (1 - a) + V[i + 1, j, k + 1] * a) * (1 - b) + (V[i, j + 1, k + 1] * (1 - a) + V[i + 1, j + 1, k + 1] * a) * b; return p * (1 - c) + q * c
@nj
def hg(c, g): return .0795775 * (1 - g * g) / (1 + g * g - 2 * g * c) ** 1.5
# ------------------------------------------------------------------------------------------------ what comes to the camera
def slices(d0, d1, n): return d0 * (d1 / d0) ** (np.arange(n) / (n - 1))
def el_of(s, lo): return lo * (1 - s) ** 1.5                                                                # rows crowd toward the horizon
@pj
def _march(out, C, az, el, ds, L, P, t, seed, Zp, near, zr, V1, g1, V2, g2, U, W, S, mu0, g0, kd, Q1, q1, Q2, q2_, UU, WW, SS, gg, kg, win, wi, hz, octs, sub, SM, sm, lsh):
    """out [slice, row, column, (T, A, K1, K2)]; K1 the first light (moon, or the glow of the dawn), K2 the second (the sun) or the village's windows"""
    ns, ne, na, _ = out.shape; sig = P[5]; veil = P[8]
    for j in nb.prange(na):
        ca, sa = math.sin(az[j]), -math.cos(az[j])
        for i in range(ne):
            ce, se = math.cos(el[i]), math.sin(el[i]); dx, dy, dz = ca * ce, sa * ce, se; cth = dx * S[0] + dy * S[1] + dz * S[2]; p0 = hg(cth, g0); p1 = hg(cth, g0 * .62); p2 = hg(cth, g0 * .36); p3 = hg(cth, .12); ct2 = dx * SS[0] + dy * SS[1] + dz * SS[2]; o0 = hg(ct2, gg); o1 = hg(ct2, gg * .5); two = kg > 0; T = 1.0; K = 0.0; A = 0.0; Vv = 0.0; r = 24.0; rg = 1e9; sh = 1.0
            for k in range(ns):
                r1 = ds[k]
                if lsh > 0: rr = min(r1, rg); sh = 1 - lsh * (1 - bils(SM, sm, C[0] + dx * rr, C[1] + dy * rr))
                if r > rg * 1.22 + 40: out[k, i, j, 0] = T * sh; out[k, i, j, 1] = A; out[k, i, j, 2] = K; out[k, i, j, 3] = Vv; continue
                n = max(1, int(math.ceil((r1 - r) / (sub * (4.5 + .0042 * r1))))); dr = (r1 - r) / n
                for q in range(n):
                    rm = r + (q + .5) * dr; x = C[0] + dx * rm; y = C[1] + dy * rm; z = C[2] + dz * rm; z0 = bil(zr, x, y); hr = z - z0
                    if hr > 62 and (veil <= 0 or rm > 330): continue
                    g = ground(Zp, near, x, y)
                    if z < g:
                        if rg > 1e8: rg = rm
                        z = g; hr = z - z0
                    l = bil(L, x, y); d = 0.0
                    if hr < 60: d = rho(x, y, hr, t, l, P, seed, octs) * sig * (1 - ss(9000.0, 15500.0, rm) * .6)
                    if P[11] > 0 and abs(x - 200) < 760 and abs(y + 1190) < 330:                              # thin smoke-coloured mist among the houses, for their windows to glow in
                        h = z - g; w = math.exp(-((x - 200) / 340) ** 2 - ((y + 1190) / 130) ** 2) * (1 - ss(5.0, 26.0, h))
                        if w > .01: X = x - P[6] * t; Y = y - P[7] * t; d += P[11] * w * (.65 + .8 * gn(X / 46, Y / 30, h / 14 + t * .008, 91) + .35 * gn(X / 19, Y / 12, h / 6 + t * .02, 92))
                    if veil > 0 and rm < 420:                                                              # the breath below the brow: thin, over the falling slope
                        h = z - g; w = ss(30.0, 70.0, rm) * (1 - ss(230.0, 400.0, rm))
                        if h < 16 and w > 0: X = x - P[6] * t * .8; Y = y - P[7] * t * .8; nn = .6 * gn(X / 34, Y / 26, h / 9 + t * .02, 77) + .4 * gn(X / 14, Y / 11, h / 4 + t * .04, 78); d += veil * .0042 * w * ss(-.15, .6, nn) * (1 - ss(2.0, 15.0, h))
                    if d <= 1e-6: continue
                    d = max(d, 0.0); a = 1 - math.exp(-d * dr);
                    if rm < 420 and hr > 60: vis = 1.0
                    elif rm < 3400: vis = _vis(V1, g1, U, W, x, y, hr)
                    else: vis = _vis(V2, g2, U, W, x, y, hr)
                    up = max(0.0, l - hr) * sig; up = min(up, 1.6)                                           # what lies above this place, straight up
                    s1 = math.sqrt(vis); s2 = math.sqrt(s1); jk = p0 * vis + .55 * p1 * s1 + .32 * p2 * s2 + .20 * p3 * math.sqrt(s2) + kd * mu0 * (.135 + .10 * (1 - math.exp(-up))) * (.10 + .90 * vis ** .75); ab = 0.0
                    if hr < 60: ab = (rho(x, y, hr + 2.2, t, l, P, seed, 3) * 3.2 + rho(x, y, hr + 7.0, t, l, P, seed, 2) * 7.0) * sig
                    oc = math.exp(-1.5 * ab); ja = .44 + .52 * oc; jk *= (.55 + .45 * oc) * (bils(SM, sm, x, y) if lsh > 0 else 1.0); jv = 0.0
                    if two:
                        w2 = 1.0 if (rm < 420 and hr > 60) else _vis(Q1, q1, UU, WW, x, y, hr) if rm < 3400 else _vis(Q2, q2_, UU, WW, x, y, hr); z1 = math.sqrt(w2); jv = o0 * w2 + .6 * o1 * z1 + .034 * math.sqrt(z1)
                    if wi.shape[0] and abs(x - 200) < 480 and abs(y + 1220) < 430:
                        for w in range(wi.shape[0]):
                            ax, ay, az_ = x - win[w, 0], y - win[w, 1], z - win[w, 2]; q2 = ax * ax + ay * ay + az_ * az_ * 1.6
                            if q2 < 26000: rr = math.sqrt(q2) + .6; jv += wi[w] * (math.exp(-rr * sig * .45) * (1 - ss(95.0, 160.0, rr))) / (rr * rr) * (.32 + .68 * max(0.0, (ax * win[w, 3] + ay * win[w, 4]) / rr))
                    h = math.exp(-rm / hz); e = T * a; K += e * jk * h; A += e * (ja * h + (1 - h)); Vv += e * jv * h; T *= 1 - a
                r = r1; out[k, i, j, 0] = T * sh; out[k, i, j, 1] = A; out[k, i, j, 2] = K; out[k, i, j, 3] = Vv
    return out
def march(fog, light, C, win, nn, g0=.82, kd=1.0, second=None, gg=.80, lit=30, octs=5, sub=1.0, hz=5600.0, windows=None, shade=None, land=.70):
    """win = (az0, az1, el_lo) degrees; nn = (columns, rows, slices, d0, d1); the lights' own colours and strengths are left out"""
    na, ne, ns, d0, d1 = nn; az = np.radians(win[0] + (win[1] - win[0]) * (np.arange(na) + .5) / na); el = np.radians(el_of((np.arange(ne) + .5) / ne, win[2])); out = np.zeros((ns, ne, na, 4), np.float32); W = np.load(os.path.join(DATA, 'windows.npy')).astype(np.float64) if windows is None else windows; W = W[:0 if second is not None else lit]; wi = np.full(len(W), 1.15 * .85 / math.pi); G = light.G; o = second or light; Q = o.G
    return _march(out, np.array(C, float), az, el, slices(d0, d1, ns), fog.L, fog.P, fog.t, fog.seed, fog.LD['Zp'], fog.LD['near'], fog.LD['zr'], G[0][0], G[0][1], G[1][0], G[1][1], light.U, light.W, light.d, max(light.d[2], 0.0), g0, kd, Q[0][0], Q[0][1], Q[1][0], Q[1][1], o.U, o.W, o.d, gg, 1.0 if second is not None else 0.0, W, wi, hz, octs, sub, shade[0] if shade is not None else np.ones((2, 2), np.float32), np.array(shade[1] if shade is not None else (0, 0, 1), float), land if shade is not None else 0.0)
