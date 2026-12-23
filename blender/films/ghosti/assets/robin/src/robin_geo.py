"""THE ROBIN'S SHAPE, in millimetres (numpy only; no Blender here).

Axes: the bird faces -Y, Z up, +X is ITS left. The origin is the highest line of the rail its feet grip.
Every number was read off photographs of European robins (refs/photos): a side view for the profile, front views for
the widths. `Body` is one continuous skin lofted between the back's line and the belly's, bill to tail; `Wing` lays the
folded wing on the body's side; `rail_pt` is the section of the bench's crest rail.
"""
import numpy as np

TAU = 2 * np.pi


def sstep(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def nrm(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def lerp(a, b, t):
    return a + (b - a) * t


def dot(a, b):
    return (a * b).sum(-1)


class Spline:
    """a natural cubic through the rows of Y at x = 0, 1, 2, ..."""

    def __init__(s, Y):
        Y = np.asarray(Y, float); s.Y = Y if Y.ndim > 1 else Y[:, None]; n = len(Y)
        A = np.zeros((n, n)); R = np.zeros_like(s.Y)
        A[0, 0] = A[-1, -1] = 1
        for i in range(1, n - 1):
            A[i, i - 1:i + 2] = 1, 4, 1
            R[i] = 6 * (s.Y[i + 1] - 2 * s.Y[i] + s.Y[i - 1])
        s.M = np.linalg.solve(A, R); s.n = n

    def __call__(s, x):
        x = np.clip(np.asarray(x, float), 0, s.n - 1); i = np.minimum(x.astype(int), s.n - 2); t = (x - i)[..., None]; u = 1 - t
        return u * s.Y[i] + t * s.Y[i + 1] + ((u ** 3 - u) * s.M[i] + (t ** 3 - t) * s.M[i + 1]) / 6


def _hash(ix, iy, iz, seed):
    n = (ix * 73856093) ^ (iy * 19349663) ^ (iz * 83492791) ^ (seed * 2654435761 & 0x7fffffff)
    n = (n ^ (n >> 13)) * 1274126177 & 0x7fffffffffff
    n = n ^ (n >> 16)
    return (n & 0xffffff) / float(0xffffff) * 2 - 1


def vnoise(p, seed=0):
    """smooth value noise in [-1, 1] over (..., 3)"""
    p = np.asarray(p, float); i = np.floor(p).astype(np.int64); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                r = r + w * _hash(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz, seed)
    return r


# --------------------------------------------------------------------------------------------- the body's stations
# the OUTER surface of a bird fluffed up against the cold; each station is a chord from the back's line (D) to the
# belly's (V) in the side view (y, z), with the half width W and where along the chord (from V) the bird is widest
#        Dy     Dz      Vy     Vz     W     hf
ST = np.array([
    [-31.3, 60.75, -30.7, 57.1, 1.95, .50],   # 0 the bill's root
    [-29.5, 63.2, -29.5, 54.9, 4.3, .51],     # 1 forehead / chin
    [-26.3, 67.7, -28.4, 51.7, 7.7, .54],     # 2
    [-21.6, 71.9, -27.8, 47.8, 10.7, .57],    # 3 the eyes' front
    [-15.8, 74.2, -27.8, 43.2, 12.5, .56],    # 4 crown / throat
    [-8.8, 73.2, -28.8, 38.4, 14.8, .46],     # 5
    [-1.4, 70.4, -29.0, 33.0, 19.4, .43],     # 6 nape / breast
    [7.4, 67.2, -27.4, 27.0, 24.6, .44],      # 7
    [16.2, 62.4, -23.8, 20.6, 28.4, .46],     # 8 mantle
    [24.6, 55.4, -18.2, 14.6, 30.2, .48],     # 9
    [31.2, 46.6, -10.8, 9.4, 30.7, .49],      # 10 back / belly
    [35.8, 37.2, -2.4, 6.0, 29.6, .50],       # 11
    [38.4, 28.2, 6.8, 4.3, 26.2, .50],        # 12
    [40.2, 20.2, 17.6, 3.8, 20.8, .50],       # 13 rump / vent
    [41.8, 13.5, 27.8, 3.4, 14.4, .52],       # 14
    [44.2, 8.3, 36.8, 1.6, 9.0, .55],         # 15 the tail's coverts
    [47.4, 3.4, 43.2, -1.3, 6.1, .58],        # 16
    [51.0, -1.5, 48.0, -4.2, 4.2, .60],       # 17
])
K = len(ST) - 1
EYE_YZ = (-17.4, 61.6)                         # the eye's centre in the side view: 22.5 mm behind the bill's tip
TAIL_ROOT, TAIL_DIR = np.array([0, 30.0, 20.0]), nrm(np.array([0, 0.669, -0.743]))
EYE_R, EYE_OPEN = 3.75, 2.75                   # the eyeball's radius; the visible opening's


class Body:
    """the skin the plumage grows on: grid rows run bill -> tail (u), columns from the back's line round the bird's left
    side to the belly and up its right (v, closed). O outer surface, B the base under the feathers, N outward normal."""

    def __init__(s, nu=172, nv=136):
        s.nu, s.nv = nu, nv; s.sp = Spline(ST)
        # rows at an even step along the surface, finer on the head
        q = np.linspace(0, K, 1201); st = s.sp(q)
        d = np.linalg.norm(np.diff(st[:, :2], axis=0), axis=1) * .5 + np.linalg.norm(np.diff(st[:, 2:4], axis=0), axis=1) * .5
        d = d * lerp(1.75, 1.0, sstep(4.5, 7.5, q[1:])) + 0.004
        c = np.concatenate([[0], np.cumsum(d)]); s.q = np.interp(np.linspace(0, c[-1], nu), c, q)
        s.th = np.arange(nv) / nv * TAU
        s.O = s.outer(s.q[:, None], s.th[None, :]); s.No = s._normals(s.O)
        s._eye()
        s.reg = s.regions()
        s.B = s.O - s.No * s.reg['th'][..., None]
        s._socket()
        s.N = s._normals(s.B)
        s.Pu, s.Pv = np.gradient(s.B, axis=0), (np.roll(s.B, -1, 1) - np.roll(s.B, 1, 1)) * .5

    def outer(s, q, th):
        st = s.sp(np.broadcast_arrays(q, th)[0]); c, sn = np.cos(th), np.sin(th)
        D, V, W, hf = st[..., 0:2], st[..., 2:4], st[..., 4], st[..., 5]
        p = hf + np.where(c > 0, (1 - hf) * np.abs(c), -hf * np.abs(c))
        yz = V + (D - V) * p[..., None]
        P = np.stack([W * sn, yz[..., 0], yz[..., 1]], -1)
        # sculpting the ellipse sections into a bird: full cheeks, a brow over the eye, lores drawn in toward the bill
        sx = np.sign(P[..., 0])
        def bump(cx, cy, cz, r, h):
            d = np.sqrt((P[..., 0] - cx * sx) ** 2 + (P[..., 1] - cy) ** 2 + (P[..., 2] - cz) ** 2)
            return h * np.exp(-(d / r) ** 2)
        k = bump(11.8, -17.5, 54.5, 5.5, .8) + bump(8.4, -20.5, 67.0, 4.0, .7) - bump(7.2, -26.0, 59.5, 3.2, .7) - bump(9.5, -24.0, 53.5, 4.0, .35)
        P = P + k[..., None] * nrm(P - np.array([0, -15.0, 58.0]))
        return P

    def _normals(s, P):
        Pu = np.gradient(P, axis=0); Pv = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) * .5
        n = nrm(np.cross(Pv, Pu)); c = np.array([0, 2.0, 34.0])
        if (dot(n, P - c)).mean() < 0: n = -n
        return n

    def _eye(s):
        O = s.O; left = O[..., 0] > 3
        d = np.where(left & (s.q[:, None] < 7), np.hypot(O[..., 1] - EYE_YZ[0], O[..., 2] - EYE_YZ[1]), 1e9)
        i, j = np.unravel_index(d.argmin(), d.shape); p = O[i, j].copy(); p[1:] = EYE_YZ
        ax = nrm(nrm(np.array([1.0, -0.36, 0.03])) * .75 + s.No[i, j] * .25)
        s.eye_axis = ax                                      # the left eye looks along it
        s.eye_p = p                                          # where the plumage would be
        s.eye_c = p + ax * 0.18 - ax * EYE_R                 # the ball stands level with the plumage round it
        s.head_c = np.array([0, -15.5, 60.0])

    def eye_dist(s, P):
        """distance of points from the nearer eye's axis, and the vector away from it"""
        S = np.where(P[..., :1] >= 0, 1.0, -1.0); M = np.concatenate([S, np.ones_like(S), np.ones_like(S)], -1)
        q = P * M - s.eye_c; h = dot(q, s.eye_axis)[..., None]; r = q - h * s.eye_axis
        d = np.linalg.norm(r, axis=-1)
        d = np.where((P[..., 1] < -8) & (P[..., 1] > -28) & (P[..., 2] > 52) & (P[..., 2] < 72), d, 99.0)
        return d, nrm(r) * M

    def _socket(s):
        """under the ball the skin sinks out of the way; round it, it lies on the ball"""
        d, _ = s.eye_dist(s.B); S = np.where(s.B[..., :1] >= 0, 1.0, -1.0); M = np.concatenate([S, np.ones_like(S), np.ones_like(S)], -1)
        h = dot(s.B * M - s.eye_c, s.eye_axis); ball = lambda d: np.sqrt(np.maximum(EYE_R ** 2 - np.minimum(d, 3.4) ** 2, 0)); lip = ball(d) + .02
        want = np.where(d < 2.95, lip - 2.3 * (1 - sstep(2.45, 2.95, d)), lerp(lip, h, sstep(2.95, 5.8, d))); want = np.where(d < 90, want, h)
        s.B = s.B + (s.eye_axis * M) * (want - h)[..., None]; s.reg['th'] = s.reg['th'] * lerp(.30, 1.0, sstep(2.9, 6.2, np.minimum(d, 90)))

    # ---- regions, on the outer surface at rest
    def regions(s, P=None, q=None, th=None):
        if P is None:
            P, q, th = s.O, np.broadcast_to(s.q[:, None], s.O.shape[:2]), np.broadcast_to(s.th[None], s.O.shape[:2])
        x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
        chi = np.abs(((th + np.pi) % TAU) - np.pi)            # 0 at the back's line, pi at the belly's
        vent = sstep(1.35, 1.95, chi)                         # 1 on the under side
        face = 1 - sstep(1.6, 3.6, q)
        head = 1 - sstep(4.2, 6.6, q + 1.0 * (vent - .5))
        body = 1 - head
        rump = sstep(12.0, 14.0, q)
        r = dict(vent=vent, face=face, head=head, body=body, rump=rump, chi=chi)
        mid = vent * np.exp(-(x / 17.5) ** 2)                 # the belly's middle
        flank = vent * (1 - np.exp(-(x / 15.0) ** 2)) * sstep(6.5, 9, q)
        belly = sstep(7.5, 9.5, q) * vent * (1 - sstep(13.5, 15.5, q))
        breast = vent * sstep(3.8, 5.5, q) * (1 - sstep(7.4, 9.2, q))
        r.update(mid=mid, flank=flank, belly=belly, breast=breast)
        # how deep the plumage stands over the skin (mm)
        th_ = lerp(2.7, 1.35, head)                           # back; crown
        th_ = lerp(th_, 3.4, breast); th_ = lerp(th_, 4.9, belly); th_ = lerp(th_, 0.62, face)
        th_ = lerp(th_, 2.2, vent * head * sstep(3.2, 5.0, q)); th_ = lerp(th_, 2.4, rump)
        r['th'] = th_
        return r

    # ---- sampling the grid anywhere: u in rows, v in columns
    def at(s, A, u, v):
        u = np.clip(u, 0, s.nu - 1.0001); v = np.mod(v, s.nv); i = u.astype(int); j = v.astype(int); fu, fv = (u - i), (v - j); j1 = (j + 1) % s.nv
        if A.ndim == 3: fu, fv = fu[..., None], fv[..., None]
        return (A[i, j] * (1 - fv) + A[i, j1] * fv) * (1 - fu) + (A[i + 1, j] * (1 - fv) + A[i + 1, j1] * fv) * fu


# --------------------------------------------------------------------------------------------- the pattern of a robin
# where the orange ends, traced in the side view from photographs: forehead -> round the eye -> cheek -> breast's side
ORANGE = np.array([[-30.5, 67.2], [-27.4, 66.9], [-23.6, 66.6], [-19.8, 65.9], [-16.0, 65.0], [-12.9, 62.2], [-12.0, 57.6], [-12.8, 52.2],
                   [-15.4, 46.6], [-17.4, 41.8], [-19.8, 37.4], [-22.6, 33.8], [-25.6, 31.2], [-28.6, 29.4], [-32.5, 28.6]])


def poly_sd(y, z, C):
    """signed distance (mm) to an open boundary curve in the side view: positive on the bill's side"""
    p = np.stack([y, z], -1)[..., None, :]; a, b = C[:-1], C[1:]; ab = b - a
    t = np.clip(((p - a) * ab).sum(-1) / (ab ** 2).sum(-1), 0, 1); d = p - (a + t[..., None] * ab)
    L = np.linalg.norm(d, axis=-1); k = L.argmin(-1); dm = np.take_along_axis(L, k[..., None], -1)[..., 0]
    cr = np.take_along_axis(ab[:, 0] * d[..., 1] - ab[:, 1] * d[..., 0], k[..., None], -1)[..., 0]
    return np.where(cr < 0, dm, -dm)


def srgb(h):
    h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.0
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


COL = {k: srgb(v) for k, v in dict(
    orange='#dc6c33', orange_hi='#eb9257', orange_lo='#bc4f20', grey='#9b9c9e', crown='#6c6049', olive='#766850', olive_hi='#8c7d61',
    flank='#bb9f7a', white='#f1efea', vent='#ddd2bb', down='#4c4c50', ring='#d9b78c', pad='#776a53',
    quill='#4a3d2f', quill_edge='#a8946a', tail='#5c4c39', buff='#caa266').items()}


def colours(P, q, th, body, rnd):
    """the colour of a feather rooted under the outer point P. rnd (n, 4) in 0..1."""
    r = body.regions(P, q, th); x, y, z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    sd = poly_sd(y, z, ORANGE) + (rnd[..., 0] - .5) * 1.5 + 1.2 * vnoise(P / 4.6, 5)
    org = sstep(-.14, .14, sd)                             # a feather is orange or it is not: the edge is made of whole feathers
    n1 = vnoise(P / 7.0, 11)[..., None]; r2 = rnd[..., 1:2]
    up = 1 - r['vent'][..., None]
    upper = lerp(COL['olive'], COL['crown'], (r['head'] * sstep(0, 1.2, 1.75 - r['chi']))[..., None])
    upper = lerp(upper, COL['olive_hi'], np.clip(.30 + .35 * n1 + .5 * (r2 - .5), 0, 1))
    under = lerp(COL['flank'], COL['white'], np.clip(r['mid'] * 1.35 - .10 + .10 * n1[..., 0], 0, 1)[..., None])
    under = lerp(under, COL['vent'], (sstep(12.6, 14.4, q))[..., None] * .8); up = np.maximum(up, (sstep(13.8, 15.0, q) * (1 - sstep(2.25, 2.6, r['chi'])))[..., None])
    c = lerp(under, upper, up)
    # the blue-grey margin: a band outside the orange, strongest at the neck's and the breast's side, thin over the brow
    g = np.exp(-(np.maximum(-sd, 0) / 5.2) ** 2) * sstep(24, 34, z) * (1 - .68 * sstep(63.5, 67.5, z)); g = np.clip(g * 1.05, 0, .92)[..., None]
    c = lerp(c, COL['grey'] * (0.94 + .16 * r2), g)
    o = lerp(COL['orange'], COL['orange_hi'], np.clip(.25 + .5 * (r2 - .5) + .3 * n1 + .35 * sstep(40, 27, z)[..., None] + .35 * r['face'][..., None] * 0, 0, 1))
    o = lerp(o, COL['orange_lo'], np.clip(.9 * (rnd[..., 2:3] - .45), 0, .45))
    c = lerp(c, o, org[..., None])
    return c * (0.93 + .14 * rnd[..., 3:4]), org


# --------------------------------------------------------------------------------------------- the rail (the bench's crest)
RAIL_T, RAIL_R, RAIL_LEAN = 13.0, 11.2, np.radians(14.0)       # half thickness, the top edges' radius, how far it leans back


def rail_outline(n=720):
    """the crest rail's upper outline in (y, z), its highest point at (0, 0), as arc length -> point: u > 0 toward the
    front (-y), u < 0 toward the back"""
    c, s = np.cos(RAIL_LEAN), np.sin(RAIL_LEAN); nv, v = np.array([-c, s]), np.array([s, c]); H = 26.0
    f, b = (RAIL_T - RAIL_R) * nv + (H - RAIL_R) * v, -(RAIL_T - RAIL_R) * nv + (H - RAIL_R) * v
    g = np.linspace(0, np.pi / 2, n)
    pts = [f + RAIL_R * (np.cos(a) * nv + np.sin(a) * v) for a in g] + [b + RAIL_R * (-np.sin(a) * nv + np.cos(a) * v) for a in g]
    low_f, low_b = f + RAIL_R * nv - v * 24, b - RAIL_R * nv - v * 24
    P = np.array([low_f] + pts + [low_b]); i = P[:, 1].argmax(); P = P - P[i]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); return P, -(L - L[i])


_RP, _RU = rail_outline()


def rail_pt(u):
    """(y, z) on the rail and the outward normal there, at arc length u from the top (front positive)"""
    u = np.asarray(u, float); o = _RU[::-1]
    p = np.stack([np.interp(u, o, _RP[::-1, k]) for k in (0, 1)], -1); e = .4
    t = np.stack([np.interp(u + e, o, _RP[::-1, k]) - np.interp(u - e, o, _RP[::-1, k]) for k in (0, 1)], -1); t = nrm(t)
    return p, np.stack([t[..., 1], -t[..., 0]], -1) * np.where((t[..., 1] * p[..., 0] - t[..., 0] * (p[..., 1] + 14)) >= 0, 1, -1)[..., None], t


# --------------------------------------------------------------------------------------------- the folded wing's sheet
WRIST_YZ, WING_ANG = np.array([-9.5, 43.0]), np.radians(-35.0)
W_A, W_B = np.array([np.cos(WING_ANG), np.sin(WING_ANG)]), np.array([-np.sin(WING_ANG), np.cos(WING_ANG)])


def wing_yz(a, b):
    return WRIST_YZ + np.asarray(a, float)[..., None] * W_A + np.asarray(b, float)[..., None] * W_B


_SH = {}


def fit_sheet(body):
    """the folded wing's inner face: it lies on the plumage where there is body behind it, is tucked under the breast's
    feathers at the bend, and runs on smoothly past the rump to the tips (a thin plate fitted to the body)"""
    a, b = np.linspace(-12, 80, 47), np.linspace(-16, 20, 19); A, Bb = np.meshgrid(a, b, indexing='ij'); yz = wing_yz(A, Bb); n = A.size; idx = np.arange(n).reshape(A.shape)
    O = body.O.reshape(-1, 3); No = body.No.reshape(-1, 3); m = (O[:, 0] > 2) & (No[:, 0] > .50); O, No = O[m], No[m]; rows, rhs = [], []
    def put(ix, co, r, w):
        v = np.zeros(n); v[ix] = np.array(co, float) * w; rows.append(v); rhs.append(r * w)
    for i in range(len(a)):
        for j in range(len(b)):
            d = np.hypot(O[:, 1] - yz[i, j, 0], O[:, 2] - yz[i, j, 1]); k = d.argsort()[:4]
            if d[k[0]] < 1.6: x = (O[k, 0] / (d[k] + .05)).sum() / (1 / (d[k] + .05)).sum(); put([idx[i, j]], [1], x + lerp(-3.0, -.35, sstep(-3, 9, a[i])) - 1.2 * sstep(8, 14, b[j]), .35)
            if 0 < i < len(a) - 1: put([idx[i - 1, j], idx[i, j], idx[i + 1, j]], [1, -2, 1], 0, 3.0)
            if 0 < j < len(b) - 1: put([idx[i, j - 1], idx[i, j], idx[i, j + 1]], [1, -2, 1], 0, 2.0)
            if i < len(a) - 1 and j < len(b) - 1: put([idx[i, j], idx[i + 1, j], idx[i, j + 1], idx[i + 1, j + 1]], [1, -1, -1, 1], 0, 3.0)
    for q, x in (((72, -5), 7.4), ((60, -5), 12.6), ((60, 3), 10.5)): put([idx[np.abs(a - q[0]).argmin(), np.abs(b - q[1]).argmin()]], [1], x, 1.2)
    X = np.linalg.lstsq(np.array(rows), np.array(rhs), rcond=None)[0].reshape(A.shape); _SH.update(a=a, b=b, X=X); return X


def wing_x(y, z):
    q = np.stack([np.asarray(y, float), np.asarray(z, float)], -1) - WRIST_YZ; a, b = q @ W_A, q @ W_B; X = _SH['X']
    u, v = np.clip((a + 12) / 2.0, 0, 45.999), np.clip((b + 16) / 2.0, 0, 17.999); i, j = u.astype(int), v.astype(int); fu, fv = u - i, v - j; fu, fv = fu, fv
    def cr(p0, p1, p2, p3, t): return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))
    c = lambda k, m, l: np.clip(k + m, 0, l); G_ = [[X[c(i, m, 46), c(j, n, 18)] for n in (-1, 0, 1, 2)] for m in (-1, 0, 1, 2)]
    return cr(*[cr(*g, fv) for g in G_], fu)


def sheet(a, b, h=0.0):
    """the LEFT folded wing: a mm from the wrist toward its tip, b mm up across it, h mm out from the body's side"""
    a, b = np.broadcast_arrays(np.asarray(a, float), np.asarray(b, float))
    def P(a, b):
        yz = wing_yz(a, b); return np.stack([wing_x(yz[..., 0], yz[..., 1]), yz[..., 0], yz[..., 1]], -1)
    p = P(a, b); e = .25; ta, tb = P(a + e, b) - P(a - e, b), P(a, b + e) - P(a, b - e)
    n = nrm(np.cross(ta, tb)); n = np.where(n[..., :1] < 0, -n, n)
    return p + n * np.asarray(h, float)[..., None] if np.ndim(h) else p + n * h, n, nrm(ta)
