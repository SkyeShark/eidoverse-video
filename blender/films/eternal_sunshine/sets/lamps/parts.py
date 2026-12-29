"""parts.py: the pieces of the lamps as geometry (numpy, no bpy): foot, yoke, two arms, neck, head with its twelve lobes, glass, springs. Metres.
Frames: turn: x = forward (the way the arm leans), y = across (the axis of all hinges), z = up. An arm runs along its own +z from its hinge. Head: origin = middle of the ball it hangs on, z = where the face looks, y = up, x = right as one looks at the face."""
import math
import numpy as np
TAU = 2 * math.pi
ENAMEL, BRASS, STEEL, FELT, DARK, CORD, SLOT, TAPE = range(8); FAR = [0]                       # material numbers of every mesh; the glass has its own object

class G:
    """a heap of surfaces: points, faces, a material per face, per point: wear (how much an edge is rubbed), rim (metres to the lobed edge), glow (how much of the screen's light falls on it), edge (metres to the nearest sharp edge), uv"""
    def __init__(s): s.V, s.F, s.M, s.W, s.R, s.L, s.U, s.S, s.E = [], [], [], [], [], [], [], [], []; s.n = 0
    def add(s, V, F, mat, wear=0.0, at=None, rim=None, glow=None, uv=None, smooth=True, edge=None):
        V = np.asarray(V, float); k = len(V)
        if at is not None: at = np.asarray(at, float); V = V @ at[:3, :3].T + at[:3, 3]
        f = lambda q, d: np.full(k, d) if q is None else np.broadcast_to(np.asarray(q, float), (k,)).copy()
        s.V.append(V); s.F += [tuple(int(i) + s.n for i in t) for t in F]; s.M += [mat] * len(F); s.S += [smooth] * len(F); s.W.append(f(wear, 0)); s.R.append(f(rim, 1.0)); s.L.append(f(glow, 0.0)); s.E.append(f(edge, .05)); s.U.append(np.zeros((k, 2)) if uv is None else np.asarray(uv, float)); s.n += k; return s
    def join(s, o, at=None):
        for a in ('V', 'W', 'R', 'L', 'U', 'E'):
            for q in getattr(o, a): getattr(s, a).append(q if a != 'V' or at is None else q @ np.asarray(at)[:3, :3].T + np.asarray(at)[:3, 3])
        s.F += [tuple(i + s.n for i in t) for t in o.F]; s.M += o.M; s.S += o.S; s.n += o.n; return s
    def out(s): return dict(V=np.vstack(s.V), F=s.F, M=np.array(s.M), S=np.array(s.S), wear=np.concatenate(s.W), rim=np.concatenate(s.R), glow=np.concatenate(s.L), edge=np.concatenate(s.E), uv=np.vstack(s.U))
    def tris(s): return sum(len(f) - 2 for f in s.F)

def T(x=0, y=0, z=0): m = np.eye(4); m[:3, 3] = (x, y, z); return m
def Rx(a): c, s = math.cos(a), math.sin(a); m = np.eye(4); m[1:3, 1:3] = ((c, -s), (s, c)); return m
def Ry(a): c, s = math.cos(a), math.sin(a); m = np.eye(4); m[0, 0], m[0, 2], m[2, 0], m[2, 2] = c, s, -s, c; return m
def Rz(a): c, s = math.cos(a), math.sin(a); m = np.eye(4); m[:2, :2] = ((c, -s), (s, c)); return m
ACROSS = Rx(-math.pi / 2)                                 # turns a thing that stands along z into one that lies along y

def fillet(P, seg=4):
    """a profile [(r, z[, corner radius])] with round corners -> points, and how convex each is (for wear)"""
    out, w = [], []; n = len(P)
    if FAR[0]: return np.array([p[:2] for p in P], float), np.array([.6 if len(p) > 2 else 0 for p in P])      # the many: corners stay corners
    for i, p in enumerate(P):
        a = np.array(p[:2], float); r = p[2] if len(p) > 2 else 0
        if r <= 0 or i in (0, n - 1): out.append(a); w.append(.0); continue
        u, v = np.array(P[i - 1][:2]) - a, np.array(P[i + 1][:2]) - a; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / lu, v / lv; c = np.clip(u @ v, -1, 1); half = math.acos(c) / 2
        d = min(r / math.tan(half), .48 * lu, .48 * lv); r = d * math.tan(half); m = a + (u + v) / np.linalg.norm(u + v) * (r / math.sin(half)); p0, p1 = a + u * d, a + v * d; a0, a1 = math.atan2(*(p0 - m)[::-1]), math.atan2(*(p1 - m)[::-1]); da = (a1 - a0 + math.pi) % TAU - math.pi
        cross = u[0] * v[1] - u[1] * v[0]
        for k in range(seg + 1): t = a0 + da * k / seg; out.append(m + r * np.array((math.cos(t), math.sin(t)))); w.append(min(1.0, .0035 / max(r, .0012)) if cross < 0 else 0.0)
    return np.array(out), np.array(w)
def refine(p, w, gap=.0030):
    """long stretches of a profile get points between; -> points, wear, metres to the next outer corner"""
    P, W = [p[0]], [w[0]]
    for a, b, wb in zip(p[:-1], p[1:], w[1:]):
        n = int(np.linalg.norm(b - a) / gap) + 1; P += [a + (b - a) * k / n for k in range(1, n + 1)]; W += [0.0] * (n - 1) + [wb]
    P, W = np.array(P), np.array(W); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); c = s[W > .9]; return P, W, (np.abs(s[:, None] - c[None]).min(1) if len(c) else np.full(len(s), .05))
def lathe(g, P, n, mat, at=None, seg=4, ripple=None, wear=1.0, cap=(False, False), uv=True):
    """turns a profile round z. ripple(theta) -> metres added to r (knurling)"""
    p, w = fillet(P, seg); p, w, e = refine(p, w) if not FAR[0] else (p, w, None); m = len(p); th = np.arange(n) / n * TAU; r = p[:, 0][:, None] + (ripple(th)[None] * (p[:, 0] > .001)[:, None] if ripple else 0); V = np.stack([r * np.cos(th), r * np.sin(th), np.repeat(p[:, 1][:, None], n, 1)], -1).reshape(-1, 3); F = []
    for i in range(m - 1):
        for j in range(n): k = (j + 1) % n; F.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    if cap[0]: F.append(tuple(range(n))[::-1])
    if cap[1]: F.append(tuple((m - 1) * n + j for j in range(n)))
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); U = np.stack([np.tile(th / TAU, m) * .3, np.repeat(s, n)], -1); return g.add(V, F, mat, np.repeat(w, n) * wear, at, uv=U, edge=None if e is None else np.repeat(e, n))
def tube(g, path, r, n, mat, at=None, wear=0.0, ends=True, closed=False, up=(0, 0, 1), uvscale=1.0):
    """a round rod along a line of points"""
    P = np.asarray(path, float); m = len(P); t = np.gradient(P, axis=0) if not closed else np.roll(P, -1, 0) - np.roll(P, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]; a = np.array(up, float); a = a - t[0] * (a @ t[0])
    if np.linalg.norm(a) < 1e-3: a = np.array((1.0, 0, 0)) - t[0] * t[0][0]
    a /= np.linalg.norm(a); A = []
    for i in range(m): a = a - t[i] * (a @ t[i]); a /= np.linalg.norm(a); A.append(a)
    A = np.array(A); B = np.cross(t, A); th = np.arange(n) / n * TAU; R = np.broadcast_to(np.asarray(r, float), (m,))[:, None, None]
    V = (P[:, None] + R * (np.cos(th)[None, :, None] * A[:, None] + np.sin(th)[None, :, None] * B[:, None])).reshape(-1, 3); F = []; M = m if closed else m - 1
    for i in range(M):
        for j in range(n): k = (j + 1) % n; q = (i + 1) % m; F.append((i * n + j, i * n + k, q * n + k, q * n + j))
    if ends and not closed: F += [tuple(range(n))[::-1], tuple((m - 1) * n + j for j in range(n))]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); return g.add(V, F, mat, wear, at, uv=np.stack([np.tile(th / TAU, m), np.repeat(s, n) * uvscale], -1))
def slab(g, out, y0, y1, mat, at=None, b=.0006, wear=1.0):
    """a flat piece: its outline [(x, z)] (counter-clockwise), from y0 to y1, with small round edges; on close pieces rings of points inside, so that every point knows how far it is from the edge"""
    O = np.asarray(out, float); far = FAR[0]
    if not far:                                            # points along long sides
        q = []
        for i in range(len(O)): a, c = O[i], O[(i + 1) % len(O)]; k = int(np.linalg.norm(c - a) / .005) + 1; q += [a + (c - a) * j / k for j in range(k)]
        O = np.array(q)
    n = len(O); e = np.roll(O, -1, 0) - O; e /= np.linalg.norm(e, axis=1)[:, None] + 1e-12; nr = np.stack([e[:, 1], -e[:, 0]], -1); nv = nr + np.roll(nr, 1, 0); nv /= np.linalg.norm(nv, axis=1)[:, None] + 1e-12; nv /= np.maximum(.5, (nv * nr).sum(1))[:, None]; mx = .36 * np.ptp(O, axis=0).min(); h = abs(y1 - y0) / 2
    half = [(b, 0.0, 0), (0.3 * b, b * .3, 0), (0.0, b, 0)] if far else [(min(mx, b + .0032), 0.0, .0032), (min(mx * .8, b + .0014), 0.0, .0014), (b, 0.0, .0001), (.3 * b, .3 * b, 0), (0.0, b, .0001)]                        # (inwards, depth, metres from the edge)
    R = [(i, y0 + d, k) for i, d, k in half] + ([] if far or h < b * 2.5 else [(0.0, (y0 + y1) / 2, h)]) + [(i, y1 - d, k) for i, d, k in half[::-1]]; V, w, ed = [], [], []
    for i, y, k in R: p = O - nv * i; V += [(a[0], y, a[1]) for a in p]; w += [(1.0 if k < .0002 else 0.0) * wear] * n; ed += [k] * n
    m = len(R); F = [tuple(range(n)), tuple((m - 1) * n + j for j in range(n))[::-1]] + [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(m - 1) for j in range(n)]
    V = np.array(V); return g.add(V, F, mat, w, at, uv=np.stack([V[:, 0] + V[:, 1], V[:, 2]], -1), smooth=False, edge=ed)
def bar(z0, z1, w, seg=6):
    """outline of a flat bar along z with round ends, holes not cut"""
    a = np.linspace(0, math.pi, seg + 1); r = w / 2; return [(-r * math.cos(math.pi - t) * -1 * -1, z0 - r * math.sin(t)) for t in a][::1] + [(r * math.cos(t), z1 + r * math.sin(t)) for t in a]
def knob(g, r, y0, y1, mat, n, at, rib=36, deep=.0005, hero=True):
    """a knurled hand screw across the hinge"""
    s = 1 if y1 > y0 else -1; h = abs(y1 - y0); A = at @ T(0, y0, 0) @ (ACROSS if s > 0 else Rx(math.pi / 2)); m = n * 3 if hero else n
    lathe(g, [(0, 0), (r * .62, 0, .0004), (r * .62, h * .18, .0003), (r, h * .24, .0008), (r, h * .86, .0010), (r * .82, h, .0006), (r * .34, h * .96, .0008), (0, h * .92)], m, mat, A, 3 if hero else 1, (lambda th: deep * np.cos(th * rib)) if hero else None)
def nut(g, r, y0, h, mat, at, sides=6):
    a = np.arange(sides) / sides * TAU; O = [(r * math.cos(t), r * math.sin(t)) for t in a]; slab(g, O, min(y0, y0 + h), max(y0, y0 + h), mat, at, .0005)
def coil(g, r, wire, z0, z1, turns, mat, per=14, n=6, hook=.006, at=None):
    """a tension spring along z with an eye at each end"""
    t = np.linspace(0, turns * TAU, int(turns * per) + 1); f = t / t[-1]; e = np.clip(np.minimum(f, 1 - f) * turns / .75, 0, 1); q = r * (.35 + .65 * np.sin(e * math.pi / 2)); P = np.stack([q * np.cos(t), q * np.sin(t), z0 + hook + (z1 - z0 - 2 * hook) * f], -1)
    a = np.linspace(-.5 * math.pi, 1.35 * math.pi, 9); k = hook * .55; e0 = np.stack([k * np.cos(a) * 0 + r * .30, k * np.cos(a), z0 + k * .9 + k * np.sin(a)], -1); e1 = np.stack([a * 0 + r * .30, k * np.cos(a), z1 - k * .9 - k * np.sin(a)], -1)
    tube(g, np.vstack([e0, P, e1[::-1]]), wire, n, mat, at, .25)

# ------------------------------------------------------------------ the shade: twelve lobes
def lobed(th, K):
    """0 in the notch between two lobes .. 1 on the middle of a lobe; the lobes stand like the numbers of a clock, one half to each side of the top"""
    c = np.abs(np.cos(6 * (th - K.get('turn', 0) - math.pi / 12 * K.get('half', 0)))); return c
def dish(K, th, s, back=0.0):
    """the pressed shade: s = 0 at the glass ring .. 1 at the edge. -> x, y, z"""
    c = lobed(th, K); f = np.clip(c, 0, 1); full = (1 - (1 - f) ** K['round']) ** (1 / K['round']); R = K['r0'] + K['len'] - K['notch'] * (1 - full); r = K['r0'] + (R - K['r0']) * s
    lift = K['lift'] * s ** K['bend'] - K['dip'] * np.sin(np.clip(s * 1.05, 0, 1) * math.pi) ** 2 * .3; ridge = K['ridge'] * (1 - full) * np.clip(s * 1.35 - .10, 0, 1) ** 1.3; cup = K['cup'] * (full - .5) * s * s * -1
    return np.stack([r * np.cos(th), r * np.sin(th), K['z0'] + lift + ridge + cup], -1)
def dents(V, D):
    for x, y, r, d in D: q = np.hypot(V[:, 0] - x, V[:, 1] - y) / r; V[:, 2] += d * np.exp(-q * q * 2.2) * (1 - .35 * np.cos(np.clip(q, 0, 2) * math.pi))
    return V
def light_on(V, N, zg, rg, rise, n=14):
    """how much light of the round screen falls on a point with that normal (share of its brightness)"""
    a = (np.arange(n * 3) + .5) / (n * 3) * TAU; r = np.sqrt((np.arange(n) + .5) / n) * rg; Q = np.array([(p * math.cos(t), p * math.sin(t), zg + rise * (1 - (p / rg) ** 2)) for p in r for t in a]); q = np.hypot(Q[:, 0], Q[:, 1]); NQ = np.stack([Q[:, 0] * 2 * rise / rg ** 2, Q[:, 1] * 2 * rise / rg ** 2, np.ones(len(Q))], -1); NQ /= np.linalg.norm(NQ, axis=1)[:, None]; dA = math.pi * rg * rg / len(Q); out = np.zeros(len(V))
    for i in range(0, len(V), 4000):
        d = Q[None] - V[i:i + 4000, None]; L2 = (d ** 2).sum(-1) + 2e-5; c1 = np.clip((d * N[i:i + 4000, None]).sum(-1), 0, None); c2 = np.clip(-(d * NQ[None]).sum(-1), 0, None); out[i:i + 4000] = (c1 * c2 / L2 ** 2).sum(1) * dA / math.pi
    return out
def shade(g, K, q):
    """front and back of the pressed shade and its rolled edge"""
    n, m = K['nth'][q], K['ns'][q]; th = np.arange(n) / n * TAU; s = np.linspace(0, 1, m) ** .9; TH, S = np.meshgrid(th, s); A = dish(K, TH.ravel(), S.ravel());
    if q == 0: A = dents(A, K.get('dents', ()))
    P = A.reshape(m, n, 3); du = np.roll(P, -1, 1) - np.roll(P, 1, 1); dv = np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=-1)[..., None] + 1e-12; N *= np.sign(N[..., 2:3]); N = N.reshape(-1, 3); t = K['thick']; B = A - N * t if q == 0 else A - np.array((0, 0, .0022))                       # (the coarse sheet would come through its own front at the ridges)
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m - 1) for j in range(n)]; full = lobed(TH.ravel(), K)
    edge = P[-1]; rim = np.sqrt(((A.reshape(m, n, 3) - edge[None]) ** 2).sum(-1)); rim = np.minimum(rim, np.minimum(np.roll(rim, 1, 1), np.roll(rim, -1, 1))).ravel(); wear = np.clip(1 - np.clip(full * 5, 0, 1), 0, 1) * np.clip(S.ravel() * 2 - .6, 0, 1) * .7
    # glow: what the screen sends out sideways, and what the bright ring round it scatters
    rr = np.hypot(A[:, 0], A[:, 1]) - K['r0']; glow = light_on(A, N, K['zg'], K['rg'], K['rise']) * 2.6 + .34 * np.exp(-rr / .0165) + .165 * np.exp(-rr / .055); ro = (.55 + .45 * S.ravel()) * .49; ta = TH.ravel(); uv = np.stack([.5 + ro * np.cos(ta), .5 + ro * np.sin(ta)], -1); ub = np.stack([.5 + ro * np.cos(2.0944 - ta), .5 + ro * np.sin(2.0944 - ta)], -1)      # wear is painted on a disc: 1 = the edge, .55 = the glass ring (tex/)
    g.add(A, [f[::1] for f in F], ENAMEL, wear, rim=rim, glow=glow, uv=uv); g.add(B, [f[::-1] for f in F], ENAMEL, wear, rim=rim, uv=ub)
    e = edge - N.reshape(m, n, 3)[-1] * t / 2; k = g.n; tube(g, e, K['bead'], K['nb'][q], ENAMEL, None, 1.0, closed=True); g.R[-1][:] = 0
    g.L[-1][:] = np.repeat(glow.reshape(m, n)[-1], K['nb'][q]) * .7; tb = np.repeat(th, K['nb'][q]); nb = K['nb'][q]; rb = np.hypot(g.V[-1][:, 0], g.V[-1][:, 1]).reshape(-1, nb); rb = .49 * (1 - .022 * ((rb.max(1, keepdims=True) - rb) / (2 * K['bead'])) ** .8).ravel(); g.U[-1][:] = np.stack([.5 + rb * np.cos(tb), .5 + rb * np.sin(tb)], -1); return edge
SHADE = dict(r0=.0800, len=.0540, notch=.0125, round=2.4, lift=.0345, bend=1.45, dip=.003, ridge=.0042, cup=.0058, z0=.0835, thick=.0013, bead=.00165, zg=.0850, rg=.0765, rise=.0125, half=1, nth=(480, 72), ns=(30, 4), nb=(8, 3))

# ------------------------------------------------------------------ the pieces, by lamp. q = 0: close to the camera, 1: one of the many
def foot(L, q):
    g = G(); n = (128, 24)[q]; r = L['foot_r']; h = L['foot_h']; b = 3 if q else 6; k = L.get('foot_form', 0)
    lathe(g, [(0, 0), (r - .004, 0), (r - .004, .0026)], n, FELT, None, 1)
    if k == 0: P = [(r - .006, .0024), (r - .0008, .0026, .0008), (r, .0060, .0022), (r, .0150, .0045), (r * .90, .0215, .010), (r * .52, h * .80, .020), (.0215, h * .93, .006), (.0200, h, .0015), (.012, h)]
    elif k == 1: P = [(r - .006, .0024), (r, .0030, .001), (r, .0110, .003), (r * .86, .0130, .002), (r * .84, .0200, .004), (r * .45, .0260, .012), (.0225, h * .95, .008), (.0200, h, .0015), (.012, h)]
    else: P = [(r - .006, .0024), (r, .0030, .001), (r, h * .55, .006), (r * .93, h * .80, .008), (.030, h * .93, .012), (.0200, h, .0015), (.012, h)]
    lathe(g, P, n, ENAMEL, None, b)
    a = math.radians(L.get('switch', 205)); at = T(math.cos(a) * r * .62, math.sin(a) * r * .62, h * .60) @ Rz(a) @ Ry(.42)                                     # the switch: a brass ring, a small lever
    lathe(g, [(.0098, -.006), (.0098, .0030, .0010), (.0076, .0044, .0006), (.0046, .0044, .0004), (.0040, .0020)], (48, 10)[q], BRASS, at, 2); lathe(g, [(.0042, .0024), (.0036, .0040, .0008), (.0016, .0085, .001), (.0018, .0150, .001), (.0030, .0168, .0014), (.0024, .0195, .0012), (0, .0200)], (24, 6)[q], BRASS, at @ Ry(-.38), 2)
    a = math.radians(L.get('exit', 97)); at = T(math.cos(a) * (r - .003), math.sin(a) * (r - .003), .0118) @ Rz(a) @ Ry(math.pi / 2); lathe(g, [(.0062, -.003), (.0062, .0030, .0008), (.0050, .0062, .0010), (.0031, .0066)], (32, 8)[q], DARK, at, 2)
    if q == 0:
        for i in range(3): a = i / 3 * TAU + .5; at = T(math.cos(a) * r * .40, math.sin(a) * r * .40, h * .815); lathe(g, [(0, .0016), (.0026, .0014, .0006), (.0034, 0)], 24, BRASS, at @ Ry(.10), 2)
    return g
def yoke(L, q):
    g = G(); h = L['foot_h']; hs = L['hs']; n = (72, 14)[q]; ribs = (lambda th: .0005 * np.cos(th * 44)) if q == 0 else None
    lathe(g, [(.0172, h - .0005), (.0172, h + .0040, .0008), (.0150, h + .0050, .0008), (.0150, h + .0060, .0004)], n, BRASS, None, 2); lathe(g, [(.0150, h + .0060), (.0188, h + .0064, .0008), (.0188, h + .0130, .0008), (.0150, h + .0136)], n * (3 if q == 0 else 1), BRASS, None, 2, ribs)
    lathe(g, [(.0130, h + .0130), (.0130, h + .0170, .001), (.0090, h + .0185, .001), (.0090, h + .022)], n, BRASS, None, 2); z = h + .0215; w, t, y = L.get('yoke_w', .013), .0032, .0165
    a = np.linspace(0, math.pi / 2, 7 if q == 0 else 3); R = .008; mid = [(-y, hs)] + [(-y + R - R * math.cos(k), z + R - R * math.sin(k)) for k in a] + [(y - R + R * math.sin(k), z + R - R * math.cos(k)) for k in a] + [(y, hs)]; M = np.array(mid); d = np.gradient(M, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; nn = np.stack([d[:, 1], -d[:, 0]], -1)
    b = .0006
    if q == 0:                                             # more points along the legs
        L2 = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(M, axis=0), axis=1))]); k = np.unique(np.concatenate([L2, np.arange(0, L2[-1], .005)])); M = np.stack([np.interp(k, L2, M[:, 0]), np.interp(k, L2, M[:, 1])], -1); d = np.gradient(M, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; nn = np.stack([d[:, 1], -d[:, 0]], -1)
    xs = [-w / 2 + b, w / 2 - b] if q else [-w / 2 + b, -w / 2 + b + .0014, -w / 2 + b + .0032, 0, w / 2 - b - .0032, w / 2 - b - .0014, w / 2 - b]; ce = lambda v: max(.0001, w / 2 - b - abs(v)); cs = [(v, -t / 2, ce(v)) for v in xs] + [(w / 2, -t / 2 + b, .0001), (w / 2, t / 2 - b, .0001)] + [(v, t / 2, ce(v)) for v in xs[::-1]] + [(-w / 2, t / 2 - b, .0001), (-w / 2, -t / 2 + b, .0001)]; c = len(cs)
    V = np.array([(cx, M[i, 0] + nn[i, 0] * ct, M[i, 1] + nn[i, 1] * ct) for i in range(len(M)) for cx, ct, _ in cs]); F = [(i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j) for i in range(len(M) - 1) for j in range(c)]
    g.add(V, F, L.get('yoke_mat', ENAMEL), np.tile([1.0 if k < .0002 else 0.0 for _, _, k in cs], len(M)), uv=np.stack([V[:, 0], V[:, 2]], -1), smooth=False, edge=np.tile([k for _, _, k in cs], len(M)))
    for s in (-1, 1): lathe(g, [(0, 0), (w * .62, 0, .0005), (w * .62, t, .0005), (0, t)], (40, 10)[q], L.get('yoke_mat', ENAMEL), T(0, s * y - t / 2, hs) @ ACROSS @ T(0, 0, 0), 2)
    lathe(g, [(.0030, -.0205), (.0030, .0205)], (20, 6)[q], STEEL, T(0, 0, hs) @ ACROSS, 1); knob(g, .0095, .0186, .0276, BRASS, (24, 10)[q], T(0, 0, hs), hero=q == 0); nut(g, .0062, -.0184, -.0050, BRASS, T(0, 0, hs));
    x, zz = L['spring_low']; lathe(g, [(.0020, -.0300), (.0020, .0300)], (16, 5)[q], STEEL, T(x, 0, zz) @ ACROSS, 1, cap=(True, True))                                       # the pin the springs hang on, on two ears
    for s in (-1, 1): slab(g, [(x - .005, zz - .005), (.002, zz - .006), (.002, zz + .006), (x - .005, zz + .005)], s * .0165 - .0014, s * .0165 + .0014, L.get('yoke_mat', ENAMEL))
    if q == 0:
        for s in (-1, 1): lathe(g, [(0, .0016), (.0030, .0014, .0005), (.0034, 0)], 16, BRASS, T(x, s * .0300, zz) @ (ACROSS if s > 0 else Rx(math.pi / 2)), 2)
    return g
def arm1(L, q):
    g = G(); l = L['l1']; m = L.get('arm_mat', ENAMEL); y, t, w = .0105, .0030, L.get('bar_w', .0090); sg = (8, 3)[q]
    if L.get('arm_form', 'bars') == 'bars':
        for s in (-1, 1): slab(g, bar(-.004, l + .003, w, sg), s * y - t / 2, s * y + t / 2, m, None, .0007)
        for z in (l * .36, l * .74): lathe(g, [(.0036, -y), (.0036, y)], (20, 6)[q], BRASS, T(0, 0, z) @ ACROSS, 1); [lathe(g, [(0, .0020), (.0032, .0016, .0006), (.0040, 0)], (20, 6)[q], BRASS, T(0, s * (y + t / 2), z) @ (ACROSS if s > 0 else Rx(math.pi / 2)), 2) for s in (-1, 1)]
    else:                                                 # one tube with cast ends
        lathe(g, [(L['tube_r'], .012), (L['tube_r'], l - .012)], (32, 8)[q], m, None, 1)
        for z, s in ((0, 1), (l, -1)): lathe(g, [(0, 0), (L['tube_r'] * 1.05, .004, .002), (L['tube_r'] * 1.28, .010, .002), (L['tube_r'] * 1.28, .020, .001), (L['tube_r'], .0225)][::1], (32, 8)[q], BRASS, T(0, 0, z) @ (np.eye(4) if s > 0 else Rx(math.pi)), 2)
    x, z = L['spring_up']                                  # two small levers for the springs of the foot
    for s in (-1, 1): slab(g, [(-.004, -.004), (.0042, .002), (.004, z + .010), (x + .003, z + .0055), (x - .0050, z + .003), (x - .0050, z - .005), (x + .002, z - .0065)], s * .0140 - .0012, s * .0140 + .0012, STEEL)
    lathe(g, [(.0020, -.0300), (.0020, .0300)], (16, 5)[q], STEEL, T(x, 0, z) @ ACROSS, 1, cap=(True, True))
    if q == 0:
        for s in (-1, 1): lathe(g, [(0, .0016), (.0030, .0014, .0005), (.0034, 0)], 16, BRASS, T(x, s * .0300, z) @ (ACROSS if s > 0 else Rx(math.pi / 2)), 2)
    lathe(g, [(.0018, -y), (.0018, y)], (12, 4)[q], STEEL, T(0, 0, l - L['spring2']) @ ACROSS, 1)
    for s in (-1, 1): lathe(g, [(0, 0), (.0128, 0, .0008), (.0128, .0034, .0008), (0, .0034)], (56, 12)[q], BRASS, T(0, s * .0122 - .0017 + s * .0017, l) @ ACROSS, 2)                      # the elbow: two brass discs, a hand screw, a nut
    lathe(g, [(.0030, -.0160), (.0030, .0160)], (20, 6)[q], STEEL, T(0, 0, l) @ ACROSS, 1); knob(g, .0115, .0158, .0262, BRASS, (28, 10)[q], T(0, 0, l), 42, hero=q == 0); nut(g, .0060, -.0156, -.0048, BRASS, T(0, 0, l)); return g
def arm2(L, q):
    g = G(); l = L['l2']; m = L.get('arm_mat', ENAMEL); r = L['tube_r']; n = (36, 8)[q]
    lathe(g, [(r, .016), (r, l - .030)], n, m, None, 1)
    if q == 0: z_ = g.V[-1][:, 2]; g.E[-1][:] = np.min([np.abs(z_ - c) for c in (.031, l * .30 - .0005, l * .30 + .0065, l * .74 - .0005, l * .74 + .0065, l - .0365)], 0) * .8 + .0003          # rubbed where the clips and the ends sit
    lathe(g, [(r * 1.0, .014), (r * 1.22, .015, .0006), (r * 1.22, .027, .0010), (r * 1.02, .030, .0006), (r * .99, .031)], n, BRASS, None, 2)
    lathe(g, [(0, 0), (.0105, 0, .0008), (.0105, .0170, .0008), (0, .0170)], (48, 10)[q], BRASS, T(0, -.0085, 0) @ ACROSS, 2); slab(g, [(-.0050, -.004), (.0050, -.004), (.0052, .018), (-.0052, .018)], -.0068, .0068, BRASS, None, .0010)
    lathe(g, [(.0036, -L['tail'] + .004), (.0036, -.004)], (20, 6)[q], BRASS, None, 1); lathe(g, [(0, -.0060), (.0056, -.0052, .0014), (.0062, 0, .0016), (.0048, .0056, .0010), (0, .006)], (28, 8)[q], BRASS, T(0, 0, -L['tail']), 2)
    lathe(g, [(r * .99, l - .036), (r * 1.22, l - .035, .0006), (r * 1.22, l - .022, .0012), (.0045, l - .016, .001), (.0045, l - .012)], n, BRASS, None, 2)
    for s in (-1, 1): slab(g, bar(-.0140, 0, .0105, (8, 3)[q]), s * .0068 - .0013, s * .0068 + .0013, BRASS, T(0, 0, l), .0005)                                             # the fork that holds the neck
    lathe(g, [(.0055, -.0080), (.0055, .0080)], (20, 6)[q], BRASS, T(0, 0, l - .0145) @ ACROSS, 1, cap=(True, True)); lathe(g, [(.0024, -.0100), (.0024, .0100)], (14, 5)[q], STEEL, T(0, 0, l) @ ACROSS, 1); knob(g, .0076, .0084, .0156, BRASS, (20, 8)[q], T(0, 0, l), 30, hero=q == 0); nut(g, .0048, -.0083, -.0040, BRASS, T(0, 0, l))
    if q == 0 and L.get('repair'):                         # somebody mended the cord: black cloth tape, wound three or four times, one end lifting; and an older mend with thread
        x = -(r + .0036); z = np.linspace(l * .455, l * .565, 46); w = .00485 + .00028 * ((z - z[0]) / .0105 % 1) + .0002 * np.sin(z * 900); w[0] = w[-1] = .0037; tube(g, np.stack([x + z * 0, z * 0, z], -1), w, 20, TAPE, None, 0)
        a = np.linspace(.3, 1.9, 12); V = np.array([(x + (.0049 + .0028 * k * k) * math.cos(t), (.0049 + .0028 * k * k) * math.sin(t), l * .553 + h + .003 * k) for k, t in zip(np.linspace(0, 1, 12), a) for h in (-.0052, .0052)]); g.add(V, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(11)], TAPE)
        coil(g, .0040, .00036, l * .635, l * .690, 30, CORD, 12, 5, .0012, T(x, 0, 0))
    if q == 0:                                             # two clips for the cord
        for z in (l * .30, l * .74): lathe(g, [(r + .0006, z), (r + .0012, z + .0004, .0003), (r + .0012, z + .0056, .0003), (r + .0006, z + .006)], n, BRASS, None, 1)
    return g
def neck(L, q):
    g = G(); s = L['neck']; n = (32, 8)[q]
    lathe(g, [(0, 0), (.0062, 0, .0006), (.0062, .0100, .0006), (0, .0100)], n, BRASS, T(0, -.0050, 0) @ ACROSS, 2); lathe(g, [(.0042, .004), (.0042, s - .017, .001), (.0088, s - .0125, .0012), (.0110, s - .0060, .0010), (.0110, s + .0010, .0008), (.0086, s + .0052, .0004), (.0074, s + .0052)], n, BRASS, None, 3)
    if q == 0: lathe(g, [(.0108, s - .0052), (.0118, s - .0050, .0005), (.0118, s - .0002, .0005), (.0108, s)], n * 4, BRASS, None, 2, lambda th: .00035 * np.cos(th * 32))
    return g
def head(L, q):
    g = G(); K = dict(SHADE, **L.get('shade', {})); n = (128, 24)[q]; z0 = K['z0']
    lathe(g, [(0, -.0090), (.0052, -.0074, .002), (.0089, -.0014, .003), (.0089, .0014, .003), (.0052, .0074, .002), (.0042, .0100), (.0042, .0160)], (40, 10)[q], BRASS, None, 3)                                              # the ball and its stem
    form = L.get('back', 0); cr = L.get('cap_r', .0250)
    lathe(g, [(.0040, .0135), (.0130, .0140, .0012), (.0150, .0175, .0015), (.0150, .0205)], (64, 12)[q], BRASS, None, 3)
    if form == 0: P = [(.0148, .0198), (cr - .002, .0205, .0040), (cr, .0265, .0060), (cr, .0470, .0045), (cr + .0040, .0498, .0020), (.0470, .0560, .0120), (.0700, .0690, .0140), (.0806, .0815, .0060), (.0812, z0 - .0006)]
    elif form == 1: P = [(.0148, .0198), (cr - .004, .0215, .0060), (cr, .0330, .0060), (.0330, .0430, .0080), (.0520, .0500, .0140), (.0730, .0650, .0160), (.0810, .0790, .0060), (.0812, z0 - .0006)]
    else: P = [(.0148, .0198), (cr, .0210, .0030), (cr + .001, .0440, .0020), (.0360, .0450, .0010), (.0375, .0500, .0020), (.0640, .0600, .0100), (.0790, .0740, .0100), (.0812, z0 - .0006)]
    lathe(g, P, n, ENAMEL, None, (6, 2)[q])
    for i in range(L.get('slots', 12)):                    # the slots through which the light gets out behind
        a = (i + .5) / L.get('slots', 12) * TAU; z1, z2 = (.0290, .0440) if form != 1 else (.0265, .0365); R = cr + .00025 if form != 1 else cr - .0008; o = [(-.0011 * c, z) for c, z in ((-1, z1 + .001), (0, z1), (1, z1 + .001), (1, z2 - .001), (0, z2), (-1, z2 - .001))]; at = Rz(a); V = np.array([(R, x, z) for x, z in o]); g.add(V, [(0, 1, 2, 3, 4, 5)], SLOT, 0, at, smooth=False, uv=[(x / .0011, (z - z1) / (z2 - z1) * 2 - 1) for x, z in o])
    edge = shade(g, K, q); r = K['rg']; z = K['zg']         # the brass ring that holds the glass, three small screws
    lathe(g, [(.0826, z0 - .0012), (.0826, z0 + .0016, .0010), (.0806, z0 + .0040, .0012), (r + .0016, z0 + .0040, .0012), (r - .0006, z0 + .0020, .0006), (r - .0010, z0)], n, BRASS, None, 3); g.L[-1][:] = .0
    if q == 0:
        for a in (90, 210, 330): a = math.radians(a); at = T(math.cos(a) * .0795, math.sin(a) * .0795, z0 + .0036); lathe(g, [(0, .0013), (.0016, .0012, .0006), (.0025, .0002, .0002), (.0025, -.0004)], 24, BRASS, at, 3); g.W[-1][:] = 1.0; [slab(g, [(-.0021, .0001 * s - .00022 * (s < 0)), (.0021, .0001 * s - .00022 * (s < 0)), (.0021, .0001 * s + .00022 * (s > 0)), (-.0021, .0001 * s + .00022 * (s > 0))], -.00128, -.0004, DARK, at @ Rz(a * 3.1) @ Rx(-math.pi / 2), .00004, 0) for s in (1,)]
    if L.get('gland', True): a = math.radians(L.get('gland_at', 90)); at = T(math.cos(a) * (cr - .004), math.sin(a) * (cr - .004), .0190) @ Rz(a) @ Ry(.70 + math.pi); lathe(g, [(.0058, -.006), (.0058, .0040, .0010), (.0046, .0075, .0010), (.0030, .0085)], (28, 7)[q], DARK, at, 2)
    return g
def glass(L, q):
    g = G(); K = dict(SHADE, **L.get('shade', {})); n, m = ((144, 24), (28, 3))[q]; r = np.linspace(0, 1, m) ** .85 * K['rg']; z = K['zg'] + K['rise'] * (1 - (r / K['rg']) ** 2) ** .92; V = [(0, 0, z[0])]; F = []
    for i in range(1, m): V += [(r[i] * math.cos(t), r[i] * math.sin(t), z[i]) for t in np.arange(n) / n * TAU]
    F += [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(1 + (i - 1) * n + j, 1 + i * n + j, 1 + i * n + (j + 1) % n, 1 + (i - 1) * n + (j + 1) % n) for i in range(1, m - 1) for j in range(n)]; V = np.array(V); return g.add(V, F, 0, uv=V[:, :2] / K['rg'] * .5 + .5)
def spring(L, q, which):
    """one metre-less spring: from z = 0 to z = 1 is stretched by the rig; built at its rest length and then divided by it"""
    r, w, turns, rest = L['spring_size'][which]; g = G()
    if q == 0: coil(g, r, w, 0, rest, turns, STEEL, 16, 7)
    else: lathe(g, [(.0008, 0), (.0012, .004), (r * .6, .006, .001), (r + w * .5, .010, .002), (r + w * .5, rest - .010, .002), (r * .6, rest - .006, .001), (.0012, rest - .004), (.0008, rest)], 7, STEEL, None, 1)
    for v in g.V: v[:, 2] /= rest
    return g

# ------------------------------------------------------------------ the lamps: 'one' and the five of the row
BASE = dict(foot_r=.0860, foot_h=.0440, foot_form=0, hs=.1440, l1=.300, l2=.330, neck=.0340, tail=.0460, tube_r=.0058, bar_w=.0090, spring_low=(-.0185, .0760), spring_up=(-.0240, .0290), spring2=.1350, spring_size=((.0052, .00085, 26, .092), (.0062, .0009, 30, .118)), color=(.80, .72, .56), shade={}, back=0, slots=12)
def _l(**k): return dict(BASE, **k)
LAMPS = {
    'one':   _l(color=(.83, .77, .635), repair=True, shade=dict(dents=((-.090, -.050, .020, -.0022), (.112, .028, .014, -.0016), (.030, .118, .016, .0012)))),
    'ochre': _l(color=(.62, .355, .075), foot_form=1, foot_r=.082, foot_h=.046, hs=.146, arm_form='tube', tube_r=.0064, l1=.290, l2=.315, back=1, shade=dict(lift=.046, bend=1.35, notch=.017, len=.050, round=2.0, cup=.007, ridge=.003, half=0)),
    'sage':  _l(color=(.30, .385, .275), foot_form=2, foot_r=.088, l1=.315, l2=.325, back=2, shade=dict(lift=.024, bend=1.6, notch=.0085, len=.058, round=3.0, ridge=.0055, cup=.003)),
    'grey':  _l(color=(.245, .315, .375), foot_form=0, foot_r=.084, l1=.300, l2=.345, back=1, cap_r=.023, slots=10, shade=dict(lift=.040, bend=1.45, notch=.021, len=.062, round=1.8, ridge=.002, cup=.009, half=1)),
    'brick': _l(color=(.47, .125, .070), foot_form=1, foot_r=.090, foot_h=.042, hs=.142, arm_form='tube', tube_r=.0068, l1=.285, l2=.330, back=2, shade=dict(lift=.030, bend=1.6, notch=.0125, len=.047, round=2.6, ridge=.0050, half=0)),
    'cream': _l(color=(.72, .645, .47), foot_form=2, foot_r=.080, l1=.310, l2=.310, back=0, cap_r=.0235, shade=dict(lift=.019, bend=1.4, notch=.015, len=.052, round=2.2, cup=.006, dip=.006)),
}
PIECES = ('foot', 'yoke', 'arm1', 'arm2', 'neck', 'head', 'glass')
def make(lamp, piece, q=0):
    L = LAMPS[lamp]; FAR[0] = q; g = spring(L, q, int(piece[-1])) if piece.startswith('spring') else globals()[piece](L, q); FAR[0] = 0; return g
def reach(L): return L['l1'] + L['l2']
if __name__ == '__main__':
    for n in LAMPS:
        for q in (0, 1): print(n, q, {p: make(n, p, q).tris() for p in PIECES + ('spring0', 'spring1')}, sum(make(n, p, q).tris() for p in PIECES + ('spring0', 'spring0', 'spring0', 'spring1')))
