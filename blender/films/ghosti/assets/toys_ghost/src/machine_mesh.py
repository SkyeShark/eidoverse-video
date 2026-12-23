"""THE MACHINE'S PARTS, modelled in millimetres from one layout. Each half of the tower is ONE shell bent round two corners: everything on it (frames, rivets, straps,
flanges, doors, windows) is laid out flat on the unrolled sheet (s along the sheet, z up) and bent with it. The painter (paint.py) reads the same layout.
    parts() -> {part name: Part}, LAY -> what lies where, for the painter"""
import numpy as np
from kit import *
import machine as K
W2, D2, RB = 22.4, 28.4, 1.2; A_ = W2 - RB; Q = np.pi / 2 * RB; B_ = 2 * (D2 - RB); S = 2 * (A_ + Q) + B_; SB = A_ + Q; SC = SB + B_ + Q; MID = SB + B_ / 2; ZB = K.ZB
ATLAS = 204.8; UR, UL = 1.0, 103.0                                                                             # the painted sheet: 204.8 mm square; where each half lies on it
FRAME, THK = .95, 1.2
def stations(): return sorted([A_ + Q * k / 6 for k in range(7)] + [SB + B_ + Q * k / 6 for k in range(7)])
ST = stations()
def wrap(P, half, N=None):
    """(s, z, w) on the flat sheet -> (x, y, z) on the half shell"""
    s, z, w = P.T; x, y, a = np.empty_like(s), np.empty_like(s), np.empty_like(s); m = s <= A_; x[m] = s[m]; y[m] = -D2; a[m] = -np.pi / 2; c = [(A_, SB, W2 - RB, -D2 + RB, -np.pi / 2), (SB + B_, SC, W2 - RB, D2 - RB, 0.0)]
    m = (s > SB) & (s <= SB + B_); x[m] = W2; y[m] = -D2 + RB + s[m] - SB; a[m] = 0; m = s > SC; x[m] = W2 - RB - (s[m] - SC); y[m] = D2; a[m] = np.pi / 2
    for s0, s1, cx, cy, a0 in c: m = (s > s0) & (s <= s1); a[m] = a0 + (s[m] - s0) / RB; x[m] = cx + RB * np.cos(a[m]); y[m] = cy + RB * np.sin(a[m])
    ca, sa = np.cos(a), np.sin(a); out = np.stack([x + w * ca, y + w * sa, z], 1); g = 1 if half == 'R' else -1; out[:, :2] *= g
    if N is None: return out
    n = np.stack([-sa * N[:, 0] + ca * N[:, 2], ca * N[:, 0] + sa * N[:, 2], N[:, 1]], 1); n[:, :2] *= g; return out, n
fx = lambda x, half: x if half == 'R' else S + x                                                             # a place on the front, by x
sy = lambda y, half: MID + y if half == 'R' else MID - y                                                      # a place on the outer wall, by y
LAY = {'L': [], 'R': []}                                                                                      # (kind, geometry, level) for the painter
class Half(Part):
    """a part that lives on one half's sheet"""
    def __init__(s, half): super().__init__(); s.h = half
    def lay(s, VNF, mat='steel', at=None, kind=None, geom=None, level=0.0):
        V, N, F = VNF; V = V.copy()
        if at is not None: V += np.array([at[0], at[1], at[2] if len(at) > 2 else 0.0])
        uv = np.stack([(V[:, 0] + (UR if s.h == 'R' else UL)) / ATLAS, V[:, 1] / ATLAS], 1); P, n = wrap(V, s.h, N); s.add(P, n, F, uv, mat)
        if kind: LAY[s.h].append((kind, geom, level))
        return s
    def sheet(s, poly, t, w0=0.0, r=.25, mat='steel', kind='plate'): return s.lay(plate(poly, t, r, w0, stations=ST), mat, kind=kind, geom=poly, level=w0 + t)
    def rivets(s, pts, w=FRAME, r=.95, h=.62):
        for k, (a, b) in enumerate(pts): a, b = a + RNG.normal() * .05, b + RNG.normal() * .05; s.lay(rivet(r, h, 12, int(a * 100 + b * 10) + k), at=(a, b, w), kind='rivet', geom=Point(a, b).buffer(r), level=w + h)
        return s
    def bolt(s, a, b, w, r=.95, h=.75, mat='steel'): return s.lay(plate(affinity.rotate(Polygon([(a + r * np.cos(q), b + r * np.sin(q)) for q in np.radians(np.arange(6) * 60)]), RNG.uniform(0, 60), origin=(a, b)), h, .16, w), mat, kind='rivet', geom=Point(a, b).buffer(r), level=w + h)
RNG = np.random.default_rng(66)
rr = lambda x0, y0, x1, y1, r=.8: sbox(x0 + r, y0 + r, x1 - r, y1 - r).buffer(r, 5)
def spread(a, b, d): n = max(1, int(round((b - a) / d))); return a + (np.arange(n) + .5) * (b - a) / n
def block(b, half):
    """one storey of one half"""
    p = Half(half); z0, z1 = ZB[b] + .10, ZB[b + 1] - .10; F = half == 'R'; lamp = fx(10.8, 'R'), 47.5; skin = sbox(.12, z0, S - .12, z1); holes = []
    arch = lambda c, w, a, h: sbox(c - w / 2, a, c + w / 2, a + h - w / 2).union(Point(c, a + h - w / 2).buffer(w / 2, 12)); door = arch(fx(-10.6, 'L'), 10.8, 4.9, 22.4); wins = [fx(x, half) for x in ((-14.2, -7.0) if half == 'L' else (7.0, 14.2))]; win = [rr(x - 2.15, 103.9, x + 2.15, 114.6, .35) for x in wins]
    if b == 0 and half == 'L': holes.append(door)
    if b == 3: holes += win
    sp = [z for z in K.ZSP if z0 < z < z1] if half == 'L' else []; holes += [Point(MID, z).buffer(3.7, 12) for z in sp]
    p.sheet(skin.difference(unary_union(holes)) if holes else skin, THK, -THK, .18, kind='skin')
    # the frame: a sheet with its panels cut out, bent with the shell
    z0f, z1f = (z0 + 4.3, z1 - 4.3); panels = [rr(4.1, z0f, 17.3, z1f, 1.2), rr(SB + 5.2, z0f, SB + B_ - 5.2, z1f, 1.2), rr(SC + 4.0, z0f, S - 4.1, z1f, 1.2)]; p.sheet(skin.difference(unary_union(panels)), FRAME, 0.0, .28, kind='frame')
    for z in (z0 + 2.15, z1 - 2.15):
        zz = z + (1.7 if b == 0 and z < 5 else 0)
        p.rivets([(a, zz) for a in np.r_[spread(.6, A_ + .4, 5.4), spread(SB - .2, SB + B_ + .2, 5.8), spread(SC - .4, S - .6, 5.4)]])
    for a in (2.05, 19.3, SB + 2.6, SB + B_ - 2.6, SC + 2.0, S - 2.05): p.rivets([(a, z) for z in spread(z0 + 4.8, z1 - 4.8, 5.6)])
    if b: p.lay(bead([(k, z0 - .05, FRAME - .02) for k in np.r_[np.linspace(.3, S - .3, 220)]], 1.45, .55, .55, 7 * b + F), kind='weld', geom=LineString([(.3, z0), (S - .3, z0)]).buffer(.72), level=FRAME + .45)
    else:
        p.sheet(sbox(.12, .05, S - .12, 2.6), 1.7, FRAME, .35); [p.bolt(a, 1.35, FRAME + 1.7, .8, .6) for a in np.r_[spread(1, A_, 9), spread(SB, SB + B_, 11), spread(SC, S - 1, 9)]]
    fc = 10.7 if F else S - 10.7                                                                               # the middle of the front panel
    if b == 0 and half == 'L':
        c = fc + .1; ring = door.buffer(1.7, 10).difference(door.buffer(.02)); p.sheet(ring, 1.55, 0, .28); [p.rivets([(q.x, q.y)], 1.55, .42, .3) for q in (door.buffer(.95).exterior.interpolate(t) for t in np.arange(3, door.buffer(.95).exterior.length - 9, 3.6)) if q.y > 5.4]
        for k in range(4): x = c - 3.9 + 2.6 * k; top = 4.9 + 22.4 - 5.4 + np.sqrt(max(0, 5.4 ** 2 - (x - c) ** 2)); p.lay(tube([(x, z, -.15) for z in np.linspace(4.0, top + .8, 7)], .62, 10))
        p.sheet(rr(c - 5.6, 15.2, c + 5.6, 17.0, .3), .7, -.1, .2)
        for z in (9.0, 21.2): p.sheet(rr(c - 7.4, z - .95, c - 2.9, z + .95, .7), .65, 1.0, .2); p.rivets([(c - 6.6, z)], 1.6, .42, .3)
        p.sheet(rr(c + 3.4, 13.4, c + 7.0, 18.8, .5), 1.1, 1.0, .3); p.lay(plate(Point(c + 5.2, 16.6).buffer(.55, 8).union(sbox(c + 4.98, 15.0, c + 5.42, 16.6)), .05, .01, 2.1), 'void', kind='hole', geom=Point(c + 5.2, 16.4).buffer(.6), level=2.0)
        d = door.buffer(.3); e = np.array(d.exterior.coords)[:-1]; n = len(e); V = np.concatenate([np.c_[e, np.full(n, -.9)], np.c_[e, np.full(n, -7.0)]]); i = np.arange(n); j = (i + 1) % n; en = np.concatenate([np.c_[norm(np.array(d.centroid.coords)[0] - e), np.zeros(n)]] * 2); p.lay((V, en, np.stack([i, n + i, n + j, j], 1)), 'void'); p.lay(plate(d, .1, .01, -7.1), 'void', kind='hole', geom=door, level=-6)
    if b == 0 and F:
        c = fc; p.sheet(rr(c - 5.2, 8.2, c + 5.2, 22.6, .9), .8, 0, .25); p.rivets([(c + i, 8.2 + j) for i in (-3.9, 0, 3.9) for j in (1.35, 13.05)], .8, .62, .42)
    if b == 1 and half == 'L':
        for k in range(5): z = 40.2 + 3.6 * k; p.lay(bead([(x, z + .3, -.02) for x in np.linspace(fc - 5.2, fc + 5.2, 30)], 2.1, 1.15, 50, k, 9), kind='rib', geom=LineString([(fc - 5.2, z + .3), (fc + 5.2, z + .3)]).buffer(.9), level=.9); p.lay(plate(rr(fc - 4.8, z - 1.45, fc + 4.8, z - .55, .4), .04, .01, 0), 'void', kind='hole', geom=rr(fc - 4.8, z - 1.45, fc + 4.8, z - .55, .4), level=0)
    if b == 1 and F:
        c, z = lamp; prof = round_profile([(7.0, 0), (7.0, 1.5), (5.9, 1.5), (5.75, 2.3), (5.0, 2.3), (5.0, .8)], .3, 4); p.lay(lathe(prof, 40), at=(c, z, 0), kind='plate', geom=Point(c, z).buffer(7), level=1.6); [p.bolt(c + 6.4 * np.cos(a), z + 6.4 * np.sin(a), 1.45, .5, .4) for a in np.radians(np.arange(6) * 60 + 30)]
        th = np.linspace(0, np.pi / 2, 12); p.lay(lathe(np.stack([4.95 * np.cos(th) + 1e-4, .9 + 5.1 * np.sin(th)], 1), 40), 'lampglass', at=(c, z, 0), kind='lamp', geom=Point(c, z).buffer(5), level=5)
        for a in (np.radians(45), np.radians(135)): t = np.linspace(-1, 1, 25); hoop = np.stack([5.55 * np.sin(t * np.pi / 2) * np.cos(a), 5.55 * np.sin(t * np.pi / 2) * np.sin(a), 1.7 + 5.35 * np.cos(t * np.pi / 2) ** .8], 1); p.lay(tube(hoop, .40, 8), at=(c, z, 0))
    if b == 2:
        a, bz = (4.3, 67.6) if F else (S - 4.3, 67.6); c, d = (17.0, 89.4) if F else (S - 17.0, 89.4); a, c = (a, c); L = LineString([(c, bz), (a, d)]) ; st = L.buffer(1.75, cap_style=2).intersection(sbox(min(a, c) - 1.6, 65.2, max(a, c) + 1.6, 91.8)); p.sheet(st, .85, FRAME - .02, .25); q = [L.interpolate(k, normalized=True) for k in (.06, .30, .5, .70, .94)]; p.rivets([(i.x, i.y) for i in q], FRAME + .83, .72, .48)
    if b == 3:
        for x, w in zip(wins, win):
            p.sheet(w.buffer(.95, 6).difference(w.buffer(-.02)), 1.15, 0, .25); p.sheet(rr(x - 2.3, 108.95, x + 2.3, 109.6, .1), .5, -.35, .15); p.sheet(rr(x - .32, 103.8, x + .32, 114.7, .1), .5, -.35, .15); p.lay(plate(w.buffer(.3), .05, .01, -.75), 'glass%d' % (((0, 1) if half == 'L' else (2, 3))[wins.index(x)]), kind='glass', geom=w, level=-.5); p.sheet(rr(x - 3.3, 102.1, x + 3.3, 103.1, .25), 1.9, 0, .3)
    # the outer wall
    for z in sp:
        ring = Point(MID, z).buffer(5.7, 16).difference(Point(MID, z).buffer(3.65, 12)); p.sheet(ring, 1.5, 0, .35); [p.bolt(MID + 4.75 * np.cos(a), z + 4.75 * np.sin(a), 1.5, .5, .4) for a in np.radians((45, 135, 225, 315))]
        th = np.linspace(0, 2 * np.pi, 24, endpoint=False); e = np.stack([MID + 3.7 * np.cos(th), z + 3.7 * np.sin(th)], 1); n = 24; i = np.arange(n); j = (i + 1) % n; p.lay((np.concatenate([np.c_[e, np.full(n, .6)], np.c_[e, np.full(n, -9.0)]]), np.concatenate([np.c_[-np.cos(th), -np.sin(th), np.zeros(n)]] * 2), np.stack([i, n + i, n + j, j], 1)), 'void'); p.lay(plate(Point(MID, z).buffer(3.8), .05, .01, -9.0), 'void', kind='hole', geom=Point(MID, z).buffer(3.7), level=-6)
    if half == 'R' or b == 0:
        for y in ((-9.5, 9.5) if half == 'R' else (0,)): s = sy(y, half); p.sheet(rr(s - 1.8, z0 + 2.9, s + 1.8, z1 - 2.9, .5), .8, FRAME - .02, .25); p.rivets([(s, z) for z in spread(z0 + 3.4, z1 - 3.4, 5.6)], FRAME + .78, .7, .46)
    return p
def flat_uv(V, x0, y0, ax=(0, 1)): return np.stack([(x0 + V[:, ax[0]]) / ATLAS, (y0 + V[:, ax[1]]) / ATLAS], 1)
def lid(b, half):
    """the plate that closes a storey while nothing stands on it yet"""
    p = Part(); g = 1 if half == 'R' else -1; V, N, F = plate(sbox(.2, -D2 + .4, W2 - .4, D2 - .4), 1.0, .2, ZB[b + 1] - 1.6); V, N = V * [g, g, 1], N * [g, g, 1]; p.add(V, N, F, flat_uv(V, 140 + 25 * (g < 0), 165), 'steel')
    for x in (5, 17):
        for y in (-22, -7, 7, 22): v, n, f = rivet(); v = v * [g, g, 1] + [x * g, y, ZB[b + 1] - .6]; p.add(v, n * [g, g, 1], f, flat_uv(v, 140 + 25 * (g < 0), 165), 'steel')
    return p
def roof(half):
    p = Part(); g = 1 if half == 'R' else -1; z = ZB[4] + .05; out = [(sbox(.15, -D2 - 3.4, W2 + 3.4, D2 + 3.4).buffer(-1.5).buffer(1.5, 6).union(sbox(.15, -D2 - 3.4, 5, D2 + 3.4)), 2.3, .7, z), (sbox(.15, -D2 - 1.0, W2 + 1.0, D2 + 1.0), 1.0, .3, z + 2.3), (sbox(.15, -D2 - .6, 2.6, D2 + .6), .9, .3, z + 3.3)]
    for poly, t, r, w in out: V, N, F = plate(poly, t, r, w, 4); V, N = V * [g, g, 1], N * [g, g, 1]; p.add(V, N, F, flat_uv(V, 60 if g > 0 else 95, 165), 'steel')
    for y in np.r_[spread(-29, 29, 6.2)]:
        for x in (W2 - .9, 1.4): v, n, f = rivet(.85, .55); v = v * [g, g, 1] + [x * g, y, z + (4.2 if x < 3 else 3.3)]; p.add(v, n * [g, g, 1], f, flat_uv(v, 60 if g > 0 else 95, 165), 'steel')
    for x in spread(4, W2 - 2, 6):
        for y in (-D2 + .6, D2 - .6): v, n, f = rivet(.85, .55); v = v * [g, g, 1] + [x * g, y, z + 3.3]; p.add(v, n * [g, g, 1], f, flat_uv(v, 60 if g > 0 else 95, 165), 'steel')
    return p
def chimney():
    p = Part(); z = ZB[4] + 3.2; pr = round_profile([(6.6, z), (6.6, z + 1.5), (4.75, z + 1.7), (4.6, z + 3.2), (4.55, z + 21.5), (5.15, z + 21.5), (5.15, z + 24.2), (4.55, z + 24.2), (4.5, z + 28.5), (5.3, z + 28.9), (5.3, z + 30.2), (4.1, z + 30.3), (3.75, z + 29.6), (3.7, z + 17)], .35, 4); V, N, F = lathe(pr, 36); a = np.arctan2(V[:, 1], V[:, 0]); V[:, 0] += 11.0; uv = np.stack([(8 + (a / np.pi + 1) * 14) / ATLAS, (130 + V[:, 2] - z) / ATLAS], 1); p.add(V, N, F, uv, 'steel')
    for k in range(8): q = k * np.pi / 4 + .2; v, n, f = rivet(.6, .42, 10, k); R = np.stack([[-np.sin(q), np.cos(q), 0], [0, 0, 1], [np.cos(q), np.sin(q), 0]]); v = v @ R + [11 + 5.12 * np.cos(q), 5.12 * np.sin(q), z + 22.85]; p.add(v, n @ R, f, np.stack([np.full(len(v), (8 + (q / np.pi + 1) * 14) / ATLAS), (130 + v[:, 2] - z) / ATLAS], 1), 'steel')
    for k in range(4): q = k * np.pi / 2 + .785; v, n, f = rivet(.6, .42, 10, k); v = v + [11 + 5.7 * np.cos(q), 5.7 * np.sin(q), z + 1.45]; p.add(v, n, f, np.stack([np.full(len(v), 20 / ATLAS), np.full(len(v), 131 / ATLAS)], 1), 'steel')
    V, N, F = lathe([(3.72, z + 17.2), (1e-4, z + 17.2)], 24); V[:, 0] += 11; p.add(V, N, F, np.zeros((len(V), 2)), 'void'); return p
def slab(half):
    """half of the concrete seat: cast in one, edges eased, a little out of true. local x = 0 is the top face"""
    p = Part(); L, D, t, r, h = 124.6, 2 * D2 - .5, 9.5, 1.5, .55; e = np.pi / 2 * r + 8.0; a, b = np.arange(-e, L + e + h, h), np.arange(-e, D + e + h, h); A, B = np.meshgrid(a, b, indexing='ij'); hinge = 1.5                                                             # the inner end is cut square for the hinge
    q0, q1 = np.clip(A, r, L - r), np.clip(B, r, D - r); d0, d1 = A - q0, B - q1; d = np.hypot(d0, d1); th = np.minimum(d / r, np.pi / 2); u0, u1 = d0 / (d + 1e-9), d1 / (d + 1e-9); down = np.maximum(0, d - r * np.pi / 2); P = np.stack([q0 + u0 * r * np.sin(th), q1 + u1 * r * np.sin(th), -r + r * np.cos(th) - down], -1); N = np.stack([u0 * np.sin(th), u1 * np.sin(th), np.cos(th)], -1)
    g = np.random.default_rng(5 if half == 'L' else 9); wob = lambda c, s: s * sum(np.sin(2 * np.pi * (g.normal() * A + g.normal() * B) / c + g.uniform(0, 6)) for _ in range(4)) / 2; chip = np.zeros_like(A)
    from tx import soft_noise
    rag = soft_noise(A.shape, 2.2 / h, 5) + .6 * soft_noise(A.shape, 1.1 / h, 6); worn = np.clip(1 - np.abs(np.minimum(np.minimum(A, L - A), np.minimum(B, D - B)) - .3) / 1.6, 0, 1); chip += .10 * worn * np.clip(.5 + .7 * rag, 0, 1.6)
    for _ in range(30):                                                                                        # knocked arrises
        side = g.integers(3); c0, c1 = (g.uniform(4, L - 4), (0, D)[g.integers(2)]) if side else ((0, L)[g.integers(2)], g.uniform(4, D - 4)); s = g.uniform(.6, 1.9) * (1.7 if g.random() < .15 else 1); chip += s * .36 * np.clip(1 - np.sqrt(((P[..., 0] - c0) / g.uniform(.9, 1.7)) ** 2 + (P[..., 1] - c1) ** 2 + (P[..., 2] * .8) ** 2) / (s * 1.35) + .16 * rag, 0, 1)
    P += N * (wob(60, .10) + wob(19, .035) - np.minimum(chip, 1.1))[..., None]; du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); N = norm(np.cross(du, dv)); m, n = A.shape; i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); f = np.stack([i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1], 1)
    g_ = 1 if half == 'R' else -1; P, N = P.reshape(-1, 3), N.reshape(-1, 3); Z, Y, X = P[:, 0] + .2, P[:, 1] - D / 2, P[:, 2]                                       # up the tower, away, towards the cut
    V = np.stack([-g_ * X, Y * 1.0, Z], 1); Nn = np.stack([-g_ * N[:, 2], N[:, 1], N[:, 0]], 1); f = f if g_ < 0 else f[:, ::-1]; U = (150 + g_ * A.ravel()) / 300; Vv = (B.ravel() + 14) / 85; p.add(V, Nn, f, np.stack([U, Vv], 1), 'concrete'); return p
def spike(seed=0):
    """one red spike, its point at x = -52, turned about x; a bare shaft behind"""
    p = Part(); t = np.linspace(0, 1, 26); pr = np.concatenate([[(2.9, 1.3), (3.4, .9), (3.55, 0)], np.stack([3.55 * (1 - t) ** .80 * (1 + .10 * t) + .16 * np.sqrt(np.maximum(0, 1 - ((t - .985) / .015).clip(0) ** 2)) * (t < 1), -52 * t], 1)]); pr[-1, 0] = 1e-4; V, N, F = lathe(pr[::1] * [1, -1], 28); a = np.arctan2(V[:, 1], V[:, 0]); uv = np.stack([.60 + (a / np.pi + 1) * .10, .02 + np.clip(V[:, 2], 0, 52) / 110], 1); R = np.stack([[0, 1.0, 0], [0, 0, 1.0], [-1.0, 0, 0]]); m = np.array([f'enamel{seed % 3 + 1}' if V[f[0], 2] > -.5 else 'bare' for f in F]); q = Part(); tw = np.radians(-60 + 24 * seed); C = np.array([[np.cos(tw), np.sin(tw), 0], [-np.sin(tw), np.cos(tw), 0], [0, 0, 1.0]]); V2, N2 = V @ C @ R, N @ C @ R
    for k in (f'enamel{seed % 3 + 1}', 'bare'): s = m == k; s.any() and q.add(V2, N2, F[s], uv, k)
    return q
def hinge():
    """the pin the two halves turn on, knuckle by knuckle"""
    p = Part(); e = 30.4; pr = [(1e-4, -e)] + [(1.5, -e), (2.15, -e + .5)]; edges = np.linspace(-e + .5, e - .5, 8)
    for a, b in zip(edges, edges[1:]): pr += [(2.15, a + .22), (2.15, b - .22), (1.85, b - .1), (1.85, b + .1)]
    pr = np.array(pr[:-2] + [(2.15, e - .5), (1.5, e), (1e-4, e)]); V, N, F = lathe(pr, 20); V = np.stack([V[:, 0], V[:, 2], V[:, 1]], 1); N = np.stack([N[:, 0], N[:, 2], N[:, 1]], 1); p.add(V, N, F, flat_uv(V, 175, 150, (1, 0)), 'steel'); return p
def rod(): p = Part(); V, N, F = lathe([(2.6, -26), (2.6, -.5)], 24); V = np.stack([-V[:, 2], V[:, 0], V[:, 1]], 1); N = np.stack([-N[:, 2], N[:, 0], N[:, 1]], 1); p.add(V, N, F, np.zeros((len(V), 2)), 'bare'); return p
def leg(half):
    """two flat bars, a foot to bolt down, a rod across: hinged at the origin, hanging down (-z)"""
    p = Part(); g = 1 if half == 'R' else -1; import moves as M; tl = np.tan(np.radians(M.TILT)); T = 24.0 + 7.0; H = M.ZS + (-g) * tl * 101 - T / np.cos(np.radians(M.TILT)) + (1.0 if g < 0 else -1.0) * 0
    for y in (-20.5, 20.5):
        out = rr(y - 3.4, -H + .4, y + 3.4, 3.2, 1.2); V, N, F = plate(out, 2.4, .3, -1.2, 3); Vb, Nb, Fb = V * [1, 1, -1], N * [1, 1, -1], F[:, ::-1]
        for v, n, f in ((V, N, F), (Vb, Nb, Fb)): v = np.stack([g * 0 + v[:, 2] - 1.2 * 0, v[:, 0], v[:, 1]], 1); n = np.stack([n[:, 2], n[:, 0], n[:, 1]], 1); p.add(v, n, f, flat_uv(v, 160, 150, (1, 2)), 'steel')
        V, N, F = plate(rr(-5.4, y - 5.2, 5.4, y + 5.2, 1.0), 1.7, .35, -H); p.add(V, N, F, flat_uv(V, 190, 190), 'steel'); V, N, F = plate(Polygon([(3.6 * -g * -1 + 1.1 * np.cos(q), y + 3.0 + 1.1 * np.sin(q)) for q in np.radians(np.arange(6) * 60 + 10)]), 1.0, .2, -H + 1.7); p.add(V, N, F, flat_uv(V, 190, 190), 'steel')
        V, N, F = tube([(0, y - 4.2, .6), (0, y, .6), (0, y + 4.2, .6)], 2.1, 14); p.add(V, N, F, flat_uv(V, 180, 150, (1, 2)), 'steel')
    if H > 30: V, N, F = tube([(0, y, -H * .52) for y in np.linspace(-20, 20, 5)], 1.0, 10); p.add(V, N, F, flat_uv(V, 160, 150, (1, 2)), 'steel')
    p.H = H; return p
def wedge(seed=0):
    """bent and welded plate, painted: the ridge runs across the seat. base on z = 0"""
    EN = f'enamel{seed + 1}'; p = Part(); w, h, d = K.WB, K.WH, D2 - 1.6; tri = soft(Polygon([(-w, 0), (w, 0), (0, h * 1.02)]), .9); V, N, F = plate(tri, 2 * d, .75, -d, 4); Vb, Nb, Fb = plate(tri, .02, .01, -d - .0); Vf = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1); Nf = np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1); L = np.hypot(w, h)
    def uv(v, n):
        s = np.hypot(w - np.abs(v[:, 0]), v[:, 2]); a = np.stack([.02 + (v[:, 1] + d) / 110 + np.where(v[:, 0] > 0, .0, .0), np.where(v[:, 0] > 0, .02, .50) + s / 110], 1); b = np.stack([.62 + (v[:, 0] + w) / 110 + np.where(n[:, 1] < 0, 0, .0), .55 + v[:, 2] / 110], 1); return np.where((np.abs(n[:, 1]) > .72)[:, None], b, a)
    half = Vf[:, 1] < 0; p.add(Vf, Nf, F, uv(Vf, Nf), EN); m = Vf * [1, -1, 1]; keep = np.array([(np.abs(N[f, 2]) > .02).any() for f in F]); p.add(m, Nf * [1, -1, 1], F[keep][:, ::-1], uv(m, Nf * [1, -1, 1]), EN)
    for g in (-1, 1):
        V, N, F = plate(rr(w - 1.0, -d + .6, w + 5.6, d - .6, .8), 1.3, .3); V, N = V * [g, g, 1], N * [g, g, 1]; p.add(V, N, F, np.stack([.02 + (V[:, 1] + d) / 110, .94 + (V[:, 0] * g - w) / 110], 1), EN); b = bead([(g * (w - .1), y * g, 1.0) for y in np.linspace(-d + 1.5, d - 1.5, 60)], 1.7, .6, .6, 3 + g + seed); p.add(b[0], b[1], b[2], np.stack([.02 + (b[0][:, 1] + d) / 110, np.full(len(b[0]), .93)], 1), EN)
        for y in (-19, 0, 19): V, N, F = plate(affinity.rotate(Polygon([(g * (w + 3.1) + 1.35 * np.cos(q), y + 1.35 * np.sin(q)) for q in np.radians(np.arange(6) * 60)]), y * 7 + 11 * g + 17 * seed, origin='centroid'), 1.2, .22, 1.3); p.add(V, N, F, flat_uv(V, 190, 190), 'steel')
        Lz = np.hypot(w - 1.2, h - 3.0); V, N, F = bead([(q, 0, 0) for q in np.linspace(0, Lz, 60)], .95, .42, .5, 11 + g + seed); T = np.array([-g * (w - 1.2) / Lz, 0, (h - 3.0) / Lz]); O = np.array([0, -1.0, 0]); C = np.cross(O, T); m = np.stack([T, C, O]); p.add(V @ m + [g * (w - .9), -d + .05, 1.5], N @ m, F, np.stack([.70 + V[:, 0] / 300, .56 + V[:, 1] / 300], 1), EN)
    return p
def parts():
    LAY['L'].clear(); LAY['R'].clear(); P = {}
    for b in range(4):
        for h in 'LR': P[f'block{b + 1}_{h}'] = block(b, h); P[f'lid{b + 1}_{h}'] = lid(b, h)
    for h in 'LR': P[f'roof_{h}'] = roof(h); P[f'slab_{h}'] = slab(h); P[f'leg_{h}'] = leg(h)
    P['chimney'] = chimney(); P['hinge'] = hinge()
    for k in range(6): P[f'spike{k + 1}'] = spike(k); P[f'rod{k + 1}'] = rod()
    for k in range(3): P[f'wedge{k + 1}'] = wedge(k)
    return P
if __name__ == '__main__':
    P = parts(); print({k: (len(v.get()[0]), len(v.get()[2])) for k, v in P.items()}); print('sheet length', S, 'legs', P['leg_L'].H, P['leg_R'].H)
