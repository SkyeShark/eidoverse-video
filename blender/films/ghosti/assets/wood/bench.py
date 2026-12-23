"""bench.py: A SEAT FOR TWO. Builds bench.blend (collections BENCH and PLANKS).

  bash run_blender.sh blender/films/ghosti/assets/wood/bench.py
Metres, Z up; the origin on the floor under the middle of the seat; a sitter faces -Y; the back is on the +Y side.
"""
import math, os, sys, time
import bpy
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import woodlib as W
from woodlib import n1, n3, sstep

t00 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
BENCH = bpy.data.collections.new('BENCH'); sc.collection.children.link(BENCH)
PLANKS = bpy.data.collections.new('PLANKS'); sc.collection.children.link(PLANKS)

# ------------------------------------------------------------------------------------------------ the measures
XE, ZTOP, THICK = 0.75, 0.445, 0.042
B0 = ZTOP - THICK
YJ = 0.004                                                       # the joint between the two trees
SPIN_X = np.linspace(-0.584, 0.584, 9)                           # the spindles at the seat
SPIN_Y = lambda x: 0.1765 - 0.010 * (x / 0.584) ** 2
KEY_X, KEY_L, KEY_W, KEY_N, KEY_D = (-0.36, 0.0, 0.36), 0.100, 0.046, 0.019, 0.014
LEGS = [((-0.590, -0.112), (-0.690, -0.203)), ((0.590, -0.112), (0.690, -0.203)),
        ((0.590, 0.104), (0.690, 0.214)), ((-0.590, 0.104), (-0.690, 0.214))]          # top (seat), foot (floor)
R_TEN, R_TEN_LOW = 0.0170, 0.0188                                # the tenon at the seat's top and underside


def T(x, y):
    """the seat's face: two shallow hollows, one for each of us"""
    d = 0.0
    for cx in (-0.355, 0.355):
        d = d + 0.0090 * np.exp(-(np.abs((x - cx) / 0.285) ** 2.6 + np.abs((y - 0.002) / 0.150) ** 2.8))
    return ZTOP - d


def Tn(x, y):
    e = 1e-4
    n = np.stack([-(T(x + e, y) - T(x - e, y)) / (2 * e), -(T(x, y + e) - T(x, y - e)) / (2 * e), np.ones(np.shape(x + y))], -1)
    return n / np.linalg.norm(n, axis=-1, keepdims=True)


# where each board sat in its tree
AY, AZ, ASY, ASZ, AR = -0.080, B0 - 0.0507, 0.010, 0.0105, 0.1423
def log_ash(p):
    return np.stack([p[:, 0] + 0.92, p[:, 1] - AY - ASY * p[:, 0], p[:, 2] - AZ - ASZ * p[:, 0]], 1)
def log_wal(p):
    return np.stack([p[:, 0] + 3.31, p[:, 1] - 0.100 + 0.016 * p[:, 0], p[:, 2] - B0 + 0.118 - 0.017 * p[:, 0]], 1)


def wane(x, z):
    """the living edge: the ring that lay under the bark, with the tree's own swellings"""
    zz = z - AZ - ASZ * x
    y = AY + ASY * x - np.sqrt(np.maximum(AR ** 2 - zz ** 2, 1e-6))
    p = np.stack(np.broadcast_arrays(x / 0.050, z / 0.030, 0.3), -1)
    y = y + 0.0052 * n1(x / 0.30 + 4.2, 3, 2) + 0.0014 * n1(x / 0.075, 5, 2) + 0.0008 * n3(p, 9, 2)
    y = y - 0.0085 * np.exp(-((x - 0.405) / 0.062) ** 2) * (0.75 + 0.25 * np.cos((z - B0) / THICK * 2.2))    # an old branch
    return y + 0.0035 * np.exp(-((x - 0.300) / 0.045) ** 2)


def cham(d, w, h):
    t = (w - d) / w
    return h * 0.5 * (t + np.sqrt(t * t + 0.012))


# ------------------------------------------------------------------------------------------------ a board
def conic(P0, C, P2, n, w=0.72):
    t = (np.arange(n) + 1.0) / (n + 1.0)
    a, b, c = (1 - t) ** 2, 2 * w * t * (1 - t), t ** 2
    s = a + b + c
    return (P0[..., None, :] * a[:, None] + C[..., None, :] * b[:, None] + P2[..., None, :] * c[:, None]) / s[:, None]


def stations(lo, hi, base, feats):
    """x stations: `base` apart, finer near each (x, half-width, spacing)"""
    xs = [lo]
    while xs[-1] < hi:
        x = xs[-1]; s = base
        for c, w, f in feats:
            d = max(abs(x + f - c) - w, 0.0); s = min(s, f + d * 0.35)
        xs.append(x + s)
    xs = np.array(xs)
    return lo + (xs - lo) * (hi - lo) / (xs[-1] - lo)


def board(name, xe, Tf, Bf, outer, side, yfix, a_out=0.0055, a_low=0.006, a_in=0.00035, Rc=0.012, Re=0.0045, feats=(), base=0.006, wane_mask=False,
          n_str=14, y_in=YJ):
    """side -1: the outer edge looks to -y (ash); +1: to +y (walnut)"""
    a = np.radians(np.linspace(0, 90, 15))[1:]
    ends = (xe - Rc) + Rc * np.sin(a)
    if Re < Rc:
        ends = np.unique(np.concatenate([ends, (xe - Re) + Re * np.sin(np.radians(np.linspace(0, 90, 7))[1:])]))
    x = np.concatenate([-ends[::-1], stations(-(xe - Rc), xe - Rc, base, feats), ends])[:, None]
    ax = np.abs(x)
    de = Re - np.sqrt(np.maximum(Re ** 2 - np.maximum(ax - (xe - Re), 0) ** 2, 0))
    rc = Rc - np.sqrt(np.maximum(Rc ** 2 - np.maximum(ax - (xe - Rc), 0) ** 2, 0)) + de
    out = lambda z: outer(x, z) - side * rc
    yc = out(Tf(x, side * 0.19))                                                # the arris between face and edge
    yc = out(Tf(x, yc) - de)
    u = np.linspace(0, 1, n_str + 1)[1:]
    yfix = np.asarray(yfix)
    yt = np.concatenate([np.broadcast_to(yfix, (len(x), len(yfix))), yfix[-1] + (yc - side * a_out - yfix[-1]) * u], 1)
    zt = Tf(x, yt) - de
    top = np.stack([yt, zt], -1)
    zc = Tf(x, yc) - de
    C = np.concatenate([yc, zc], 1)
    z2 = zc - a_out * 0.85
    P2 = np.concatenate([out(z2), z2], 1)
    f1 = conic(top[:, -1], C, P2, 6)
    yb = out(Bf(x, outer(x, B0 if Tf is T else 0.0)) + de)
    zb = Bf(x, yb) + de
    yb = out(zb); zb = Bf(x, yb) + de
    z3 = zb + a_low * 0.85
    zz = z2 + (z3 - z2) * np.linspace(0, 1, 14)
    edge = np.stack([out(zz), zz], -1)
    yl = np.concatenate([yb - side * a_low + (yfix[-1] - yb + side * a_low) * np.linspace(0, 1, n_str + 1), np.broadcast_to(yfix[::-1][2::2], (len(x), len(yfix[::-1][2::2])))], 1)
    zl = Bf(x, yl) + de
    low = np.stack([yl, zl], -1)
    f2 = conic(edge[:, -1], np.concatenate([yb, zb], 1), low[:, 0], 6)
    yi = np.full_like(x, y_in)
    zi0, zi1 = Bf(x, yi) + de, Tf(x, yi) - de
    ins = zi0 + a_in + (zi1 - zi0 - 2 * a_in) * np.linspace(0, 1, 6)
    inner = np.stack([np.broadcast_to(yi, ins.shape), ins], -1)
    f3 = conic(low[:, -1], np.concatenate([yi, zi0], 1), inner[:, 0], 2)
    f4 = conic(inner[:, -1], np.concatenate([yi, zi1], 1), top[:, 0], 2)
    sec = np.concatenate([top, f1, edge, f2, low, f3, inner, f4], 1)
    N0 = np.cumsum([0] + [s.shape[1] for s in (top, f1, edge, f2, low, f3, inner, f4)])
    # masks: eased edges, the living edge
    k = sec.shape[1]
    seg = np.zeros((len(x), k)); wn = np.zeros((len(x), k))
    L = np.concatenate([np.zeros((len(x), 1)), np.cumsum(np.linalg.norm(np.diff(sec, axis=1), axis=2), 1)], 1)
    for i0, i1 in ((N0[1], N0[2]), (N0[3], N0[4])):
        mid = L[:, (i0 + i1) // 2][:, None]
        seg = np.maximum(seg, np.exp(-((L - mid) / 0.0065) ** 2))
    seg = np.maximum(seg, np.exp(-((xe - ax) / 0.0060) ** 2) * (np.arange(k)[None] < N0[5]))
    if wane_mask:
        a0, a1 = L[:, N0[1] + 1][:, None], L[:, N0[4]][:, None]
        wn = sstep(L, a0 - 0.002, a0 + 0.005) * (1 - sstep(L, a1 - 0.004, a1 + 0.002))
    X = np.broadcast_to(x, (len(x), k))
    P = np.concatenate([X[..., None], sec], -1)
    kind = np.zeros(k, int); kind[N0[4]:N0[5]] = 1                               # 1: the underside
    if side > 0:
        P, seg, wn, kind = P[:, ::-1], seg[:, ::-1], wn[:, ::-1], kind[::-1]
    nu, nv = P.shape[:2]
    V = P.reshape(-1, 3)
    # the end faces are flat: triangulated in their own plane
    from mathutils.geometry import tessellate_polygon
    from mathutils import Vector
    caps = []
    for i, rev in ((0, False), (nu - 1, True)):
        tri = np.array(tessellate_polygon([[Vector((q[1], q[2], 0)) for q in P[i]]]))
        q = P[i][tri]; ar = np.cross(q[:, 1, 1:] - q[:, 0, 1:], q[:, 2, 1:] - q[:, 0, 1:])
        want = 1.0 if rev else -1.0                                              # +x end: ccw seen from +x
        tri = np.where((ar * want > 0)[:, None], tri, tri[:, ::-1])
        caps.append(tri[np.abs(ar) > 1e-14] + i * nv)
    faces = [W.grid_faces(nu, nv), np.concatenate(caps)]
    me = W.make_mesh(name, V, faces)
    nq = len(faces[0]); flat = np.zeros(len(me.polygons), bool); flat[nq:] = True
    W.store_normals(me, flat)
    mk = np.zeros((len(V), 4)); mk[:, 0], mk[:, 2] = seg.ravel(), wn.ravel()
    W.put_attr(me, 'mask', mk[W.loops(me)], 'CORNER')
    return me


def plan_uv(o, xspan=0.80, sign_patch=None):
    """UV `plan`: tool-mark atlas (face 0..0.48, underside 0.49..0.97, flat strip above); UV `signature`: the 300 x 100 mm patch"""
    me = o.data; p = W.coords(me)[W.loops(me)]
    n = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', n); n = n.reshape(-1, 3)
    tot = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', tot); nz = np.repeat(n[:, 2], tot)
    u = (p[:, 0] + xspan) / (2 * xspan); v = 0.48 * (p[:, 1] + 0.235) / 0.47
    v = np.where(nz > 0.7, v, np.where(nz < -0.7, v + 0.49, 0.985 + 0.01 * (p[:, 1] + p[:, 2])))
    me.uv_layers.new(name='plan').data.foreach_set('uv', np.stack([u, v], 1).astype(np.float32).ravel())
    if sign_patch:
        x0, y0 = sign_patch
        s = np.stack([(p[:, 0] - x0) / 0.300 + 0.5, (y0 - p[:, 1]) / 0.100 + 0.5], 1); s[nz > -0.9] = -5
        me.uv_layers.new(name='signature').data.foreach_set('uv', s.astype(np.float32).ravel())


def set_origin(o, at, axis=None):
    at = np.asarray(at, float); me = o.data
    c = W.coords(me) - at; me.vertices.foreach_set('co', c.astype(np.float32).ravel())
    o.location = at
    if axis is not None:
        o['axis'] = [float(v) for v in np.asarray(axis, float)]
    me.update()


# ------------------------------------------------------------------------------------------------ the marks of the plane
def tool_marks():
    """a 16-bit-float normal atlas of the hand-planed face (0..0.48) and the rougher underside (0.49..0.97)"""
    w, h = 2048, 1280
    xs = (np.arange(w) + 0.5) / w * 1600 - 800                                    # mm
    rng = np.random.default_rng(11)
    img = np.zeros((h, w, 4), np.float32); img[..., :3] = (0.5, 0.5, 1.0); img[..., 3] = 1
    for v0, kind in ((0.0, 'face'), (0.49, 'under')):
        r0, r1 = int(v0 * h), int((v0 + 0.48) * h)
        ys = ((np.arange(r0, r1) + 0.5) / h - v0) / 0.48 * 470 - 235
        X, Y = np.meshgrid(xs, ys)
        H = np.full(X.shape, -9.0)
        strokes = []
        if kind == 'face':
            y = -235.0
            while y < 235:
                x = -820 + rng.uniform(-200, 0)
                while x < 820:
                    L = rng.uniform(380, 760); strokes.append((x, y + rng.uniform(-4, 4), L, rng.uniform(-0.6, 0.6), rng.uniform(140, 200), rng.uniform(-0.14, 0.14)))
                    x += L * 0.72
                y += rng.uniform(26, 34)
            for cx in (-355, 355):                                                # the hollows: a travisher's shorter scoops
                for _ in range(150):
                    a, b = rng.uniform(-1, 1) * 255, rng.uniform(-1, 1) * 140
                    if (abs(a) / 265) ** 2.4 + (abs(b) / 145) ** 2.4 > 1:
                        continue
                    strokes.append((cx + a - 90, b + rng.uniform(-3, 3), rng.uniform(120, 230), rng.uniform(-9, 9), rng.uniform(95, 140), rng.uniform(0.00, 0.20)))
        else:
            y = -235.0
            while y < 235:
                x = -820 + rng.uniform(-300, 0)
                while x < 820:
                    L = rng.uniform(260, 620); strokes.append((x, y + rng.uniform(-6, 6), L, rng.uniform(-2.5, 2.5), rng.uniform(330, 460), rng.uniform(-0.12, 0.12)))
                    x += L * 0.66
                y += rng.uniform(30, 40)
        for x0, yc, L, ang, R, dep in strokes:
            ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
            U = (X - x0) * ca + (Y - yc) * sa; Vv = -(X - x0) * sa + (Y - yc) * ca
            t = U / L
            end = np.where((t > 0) & (t < 1), 0.0, 9.0) + 0.30 * (1 - np.clip(np.minimum(t, 1 - t) * L / 60.0, 0, 1)) ** 2
            H = np.maximum(H, dep - Vv ** 2 / (2 * R) - end)
        H = -np.maximum(H, -0.8)                                                  # mm, up positive (troughs low)
        P = np.stack([X / 90.0, Y / 1.6, np.zeros_like(X)], -1)
        H = H + 0.004 * n3(P, 5, 2)                                               # the edge's own fine scratches, along the stroke
        for _ in range(2):
            H = 0.25 * np.roll(H, 1, 0) + 0.5 * H + 0.25 * np.roll(H, -1, 0); H = 0.25 * np.roll(H, 1, 1) + 0.5 * H + 0.25 * np.roll(H, -1, 1)
        gy, gx = np.gradient(H, ys[1] - ys[0], xs[1] - xs[0])
        n = np.stack([-gx, -gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        img[r0:r1, :, :3] = n * 0.5 + 0.5
    im = bpy.data.images.new('tool_marks', w, h, alpha=False, float_buffer=True, is_data=True)
    im.pixels.foreach_set(img.ravel()); im.update(); im.pack()
    return im


# ------------------------------------------------------------------------------------------------ materials
MARKS = tool_marks()
SIG = bpy.data.images.new('SIGNATURE', 1536, 512, alpha=True)                     # the lead's picture goes here (alpha = ink)
SIG.pixels.foreach_set(np.zeros(1536 * 512 * 4, np.float32)); SIG.update(); SIG.pack()


def sign_here(nb, w, c):
    uv = nb.new('ShaderNodeUVMap', uv_map='signature')
    im = nb.new('ShaderNodeTexImage', image=SIG, extension='CLIP', interpolation='Cubic'); im.name = im.label = 'SIGNATURE'
    nb.L.new(uv.outputs[0], im.inputs[0])
    a = nb.mul(im.outputs['Alpha'], nb.mad(w['fibre'], 0.5, 0.68))
    c['col'] = nb.mixc(nb.sat(a), c['col'], im.outputs['Color'])
    c['height'] = nb.sub(c['height'], nb.mul(im.outputs['Alpha'], 0.00012))
    c['rough'] = nb.mad(im.outputs['Alpha'], 0.12, c['rough'])


M_ASH = W.wood_material('wood_ash', 'ash')
M_WAL = W.wood_material('wood_walnut', 'walnut')
M_SASH = W.wood_material('wood_ash_seat', 'ash', plan_normal=MARKS, extra=sign_here, rough=(0.60, 0.42), coat=0.15)
M_SWAL = W.wood_material('wood_walnut_seat', 'walnut', plan_normal=MARKS, rough=(0.60, 0.42), coat=0.15)


# ------------------------------------------------------------------------------------------------ the legs' lines
class Leg:
    def __init__(s, i):
        (tx, ty), (fx, fy) = LEGS[i]
        s.top = np.array([tx, ty, float(T(np.array(tx), np.array(ty)))]); s.foot = np.array([fx, fy, 0.0])
        d = s.top - s.foot; s.L = np.linalg.norm(d); s.e = d / s.L
        s.F = W.frame_from(s.e, (0, 1, 0)); s.under = (B0 - 0.0) / s.e[2]              # where the axis meets the underside
        s.phi0 = [0.21, 0.94, 0.55, 0.05][i]                                          # how the star sits
        rng = np.random.default_rng(40 + i)
        s.phi = s.phi0 + np.arange(6) * np.pi / 3 + rng.uniform(-0.022, 0.022, 6)
        s.hr = 0.00138 * rng.uniform(0.90, 1.12, 6); s.hc = 0.00082 * rng.uniform(0.93, 1.07)
    def at(s, z):
        return s.foot + s.e * (z / s.e[2])
    def ray(s, p):
        """(distance from the axis, along it)"""
        q = p - s.foot; t = q @ s.e
        return np.linalg.norm(q - t[..., None] * s.e, axis=-1), t


LEG = [Leg(i) for i in range(4)]
Z_STR = 0.168
S_ENDS = {'stretcher_left': (LEG[0].at(Z_STR), LEG[3].at(Z_STR)), 'stretcher_right': (LEG[1].at(Z_STR), LEG[2].at(Z_STR))}
S_ENDS['stretcher_mid'] = (np.mean(S_ENDS['stretcher_left'], 0), np.mean(S_ENDS['stretcher_right'], 0))

# the back
Z_CREST = 0.834                                                                    # the crest's middle height
CREST_X = 0.722
def crest_c(x):
    return np.stack([x, 0.2745 - 0.044 * (x / 0.70) ** 2 + 0.006 * (x / 0.70) ** 4, Z_CREST - 0.0035 * (x / 0.7) ** 2 + 0 * x], -1)
RECL = math.radians(14.0)
UPV = np.array([0.0, math.sin(RECL), math.cos(RECL)])
def crest_frame(x):
    e = 1e-3; t = crest_c(x + e) - crest_c(x - e); t /= np.linalg.norm(t, axis=-1, keepdims=True)
    v = UPV - (t @ UPV)[..., None] * t; v /= np.linalg.norm(v, axis=-1, keepdims=True)
    return t, np.cross(t, v), v                                                    # along, back-to-front thickness, up
SP = []
for i, x in enumerate(SPIN_X):
    a = np.array([x, float(SPIN_Y(x)), 0.0]); a[2] = float(T(a[0:1], a[1:2])[0])
    b = crest_c(np.array(x * 1.095)); f = crest_frame(np.array(x * 1.095)); b = b - f[2] * 0.026
    e = (b - a) / np.linalg.norm(b - a); SP.append((a, b, e))


# ------------------------------------------------------------------------------------------------ the seat
def key_poly(kx, grow=0.0, jit=0):
    r = np.random.default_rng(70 + jit); L, w, n = KEY_L / 2 + grow, KEY_W / 2 + grow, KEY_N / 2 + grow
    q = np.array([[-n, 0], [-w, -L], [w, -L], [n, 0], [w, L], [-w, L]]); q[:, 0] += r.uniform(-0.0006, 0.0006, 6)
    return q[:, 0] + kx, q[:, 1] + YJ


KEYS = [key_poly(kx, 0.0, i) for i, kx in enumerate(KEY_X)]


def seat_joint(p):
    """darkening where parts meet, on the seat's face and underside"""
    d = 1.0 * np.abs(p[:, 1] - YJ)
    m = 0.75 * np.exp(-d / 0.0011) + 0.16 * np.exp(-d / 0.006)
    for l in LEG:
        r, t = l.ray(p); rr = np.interp(t, [l.under, l.L], [R_TEN_LOW, R_TEN]); q = np.abs(r - rr)
        m = np.maximum(m, 0.95 * np.exp(-q / 0.0007) + 0.28 * np.exp(-q / 0.0045))
    for (kx, ky) in KEYS:
        q = np.abs(W.poly2(p[:, 0], p[:, 1], np.stack([kx, ky], 1))) + 3 * np.maximum(T(p[:, 0], p[:, 1]) - p[:, 2] - 0.002, 0)
        m = np.maximum(m, 0.85 * np.exp(-q / 0.0008) + 0.22 * np.exp(-q / 0.0045))
    for a, b, e in SP:
        q = p - a; t = q @ e; r = np.linalg.norm(q - t[:, None] * e, axis=1); q = np.abs(r - 0.0070)
        m = np.maximum(m, 0.95 * np.exp(-q / 0.0009) + 0.38 * np.exp(-q / 0.006))
    return m


def bottom(side):
    def f(x, y):
        ends = cham(XE - np.abs(x), 0.050, 0.0135)
        if side < 0:
            o = cham(y - wane(x, B0), 0.030, 0.0065)
        else:
            o = cham(0.210 - y, 0.050, 0.0140)
        return B0 + np.maximum(ends, o)
    return f


rear = lambda x, z: 0.2105 - 0.0045 * (x / XE) ** 2 + 0.0008 * n1(x / 0.21, 8) - 0.10 * (ZTOP - z)
fx = [(-0.59, 0.021, 0.0011), (0.59, 0.021, 0.0011)]
kf = [(k, 0.026, 0.0022) for k in KEY_X]
sf = [(x, 0.009, 0.0022) for x in SPIN_X]


def ylines(a, b, base, feats):
    s = stations(min(a, b), max(a, b), base, feats)
    return s if a < b else s[::-1]


t0 = time.time()
me = board('seat_ash', XE, T, bottom(-1), wane, -1, ylines(YJ - 0.0004, -0.143, 0.0048, [(-0.112, 0.020, 0.0011), (YJ, 0.003, 0.0016)]), feats=fx + kf, wane_mask=True)
seat_a = W.obj('seat_ash', me, BENCH, [M_SASH])
me = board('seat_walnut', XE, T, bottom(+1), rear, +1, ylines(YJ + 0.0004, 0.163, 0.0048, [(0.104, 0.020, 0.0011), (YJ, 0.003, 0.0016)]), a_out=0.0048, Rc=0.021,
           feats=fx + kf + sf, n_str=20)
seat_w = W.obj('seat_walnut', me, BENCH, [M_SWAL])


def mortise(l, name):
    g = -0.00003                                                                 # driven home: no daylight round it
    return W.cone(name, l.foot + l.e * (l.under - 0.030), l.top + l.e * 0.02, R_TEN_LOW + 0.0011 + g, R_TEN - 0.0008 + g, 128)


def pocket(i):
    kx, ky = KEYS[i]; q = np.stack([kx, ky], 1)
    return W.prism('cut', q, float(T(np.array(KEY_X[i]), np.array(YJ))) - KEY_D, ZTOP + 0.01)


W.boolean(seat_a, [mortise(LEG[0], 'c1'), mortise(LEG[1], 'c2')] + [pocket(i) for i in range(3)])
W.boolean(seat_w, [mortise(LEG[2], 'c1'), mortise(LEG[3], 'c2')] + [pocket(i) for i in range(3)]
          + [W.cone('c', a - e * 0.026, a + e * 0.010, 0.0062, 0.00695, 48) for a, b, e in SP])
W.finish(seat_a, log_ash, (1, 0, 0), seat_joint); W.finish(seat_w, log_wal, (1, 0, 0), seat_joint)
plan_uv(seat_a, sign_patch=(0.0, -0.095)); plan_uv(seat_w)
set_origin(seat_a, (0, 0, B0), (0, -1, 0)); set_origin(seat_w, (0, 0, B0), (0, 1, 0))
print('SEAT', len(seat_a.data.polygons), len(seat_w.data.polygons), round(time.time() - t0, 1), 's')


# ------------------------------------------------------------------------------------------------ the butterfly keys
def loft(name, P, cap_flat=True):
    """(stations, ring, 3), rings counter-clockwise seen from the far end; flat caps"""
    nu, nv = P.shape[:2]
    me = W.make_mesh(name, P.reshape(-1, 3), [W.grid_faces(nu, nv), [np.arange(nv)[::-1], np.arange(nv) + (nu - 1) * nv]])
    flat = np.zeros(len(me.polygons), bool); flat[-2:] = cap_flat
    W.store_normals(me, flat)
    return me


for i, kx in enumerate(KEY_X):
    g = -0.00008
    X, Y = KEYS[i]
    ys = np.concatenate([[-KEY_L / 2 + g, -KEY_L / 2 + g + 0.00025], np.linspace(-KEY_L / 2 + 0.003, -0.0012, 16), [0.0], np.linspace(0.0012, KEY_L / 2 - 0.003, 16), [KEY_L / 2 - g - 0.00025, KEY_L / 2 - g]])
    lx = np.interp(ys, [-KEY_L / 2, 0, KEY_L / 2], [X[1], X[0], X[5]]) + g; rx = np.interp(ys, [-KEY_L / 2, 0, KEY_L / 2], [X[2], X[3], X[4]]) - g
    lx = lx + 0.00006 * n1(ys / 0.012, 3 + i); rx = rx + 0.00006 * n1(ys / 0.011, 23 + i)
    u = np.linspace(0, 1, 9); dz = np.where((np.arange(len(ys)) == 0) | (np.arange(len(ys)) == len(ys) - 1), 0.00016, 0.0)
    ring = []
    zf = float(T(np.array(kx), np.array(YJ))) - KEY_D + 0.0004
    c = 0.00016
    for j, y in enumerate(ys):
        xx = np.concatenate([[lx[j]], lx[j] + c + (rx[j] - lx[j] - 2 * c) * u, [rx[j]]])
        zz = T(xx, y + YJ) + 0.00004 - dz[j]; zz[0] -= c; zz[-1] -= c
        up = np.stack([xx, np.full(len(xx), y + YJ), zz], 1)
        dn = np.array([[rx[j], y + YJ, zf + 0.004], [rx[j] - 0.0003, y + YJ, zf], [lx[j] + 0.0003, y + YJ, zf], [lx[j], y + YJ, zf + 0.004]])
        ring.append(np.concatenate([up, dn]))
    P = np.array(ring)
    o = W.obj(f'key_{i + 1}', loft(f'key_{i + 1}', P), BENCH, [M_WAL if i != 1 else M_ASH])
    W.put_attr(o.data, 'mask', np.zeros((len(o.data.loops), 4)), 'CORNER')
    off = [(0.31, 0.012, 0.071), (1.7, -0.030, 0.092), (2.3, -0.010, 0.066)][i]
    W.finish(o, lambda p: np.stack([p[:, 1] + off[0], p[:, 0] - kx + off[1], p[:, 2] - ZTOP + off[2]], 1), (0, 1, 0),
             lambda p: 0.8 * np.exp(-np.abs(W.poly2(p[:, 0], p[:, 1], np.stack([X, Y], 1))) / 0.0006))
    set_origin(o, (kx, YJ, float(T(np.array(kx), np.array(YJ)))), (0, 0, 1))


# ------------------------------------------------------------------------------------------------ the legs and their stars
def leg_r(t, L):
    """the turned swell, by distance from the foot"""
    k = [0.0, 0.05, 0.11, 0.17, 0.23, 0.29, 0.34, 0.375, 0.40]
    v = [13.6, 15.1, 17.5, 20.2, 22.0, 22.3, 21.1, 19.8, 19.05]
    tt = np.asarray(t, float); k = np.array(k) * L / 0.468
    # monotone-ish cubic through the turner's marks
    m = np.gradient(v, k); i = np.clip(np.searchsorted(k, tt) - 1, 0, len(k) - 2); h = k[i + 1] - k[i]; s = np.clip((tt - k[i]) / h, 0, 1)
    v = np.array(v)
    r = (1 + 2 * s) * (1 - s) ** 2 * v[i] + s * (1 - s) ** 2 * h * m[i] + s * s * (3 - 2 * s) * v[i + 1] + s * s * (s - 1) * h * m[i + 1]
    return r * 0.001


def star_poly(l, rout, grow=0.0, thin=1.0, off=(0.0, 0.0)):
    """the six-rayed slot (or, ray by ray, the wedges), in the leg's cross-section"""
    hr, hc = l.hr * thin + grow, l.hc * thin + grow
    pts = []
    for k in range(6):
        d = np.array([math.cos(l.phi[k]), math.sin(l.phi[k])]); s = np.array([-d[1], d[0]])
        h = hr[k] * rout / R_TEN if rout > R_TEN else hr[k]
        a2 = 0.5 * (l.phi[k] + l.phi[(k + 1) % 6] + (2 * np.pi if k == 5 else 0)); v = hc / math.sin(0.5 * ((l.phi[(k + 1) % 6] - l.phi[k]) % (2 * np.pi)))
        pts += [d * rout - s * h, d * rout + s * h, np.array([math.cos(a2), math.sin(a2)]) * v]
    return np.array(pts) + np.asarray(off)


SLOT = 0.030
NT = 120
for i, l in enumerate(LEG):
    F = l.F
    th = np.linspace(0, 2 * np.pi, NT, endpoint=False) + l.phi[0]
    dirs = np.cos(th)[:, None] * F[0] + np.sin(th)[:, None] * F[1]
    ts = np.concatenate([[0.0], np.linspace(0.0026, l.under, 128), np.linspace(l.under, l.L, 26)[1:]])
    r = np.where(ts <= l.under, leg_r(ts, l.L), R_TEN_LOW + (R_TEN - R_TEN_LOW) * (ts - l.under) / (l.L - l.under))
    r = np.where(ts < 0.0026, r - 0.0022, r)
    for g in (0.352, 0.356, 0.118):                                                # the turner's scribed lines
        r = r - 0.00045 * np.exp(-((ts / l.L * 0.468 - g) / 0.00055) ** 2) * (ts < l.under)
    ringv = r[:, None] * (1 + 0.006 * np.cos(2 * th + i)[None])
    ringv = np.where((ts > l.under - 0.004)[:, None], r[:, None], ringv)
    # each line up the tenon ends on the seat's own face
    tt = np.full(NT, l.L)
    for _ in range(8):
        q = l.foot + tt[:, None] * l.e + R_TEN * dirs; tt += (T(q[:, 0], q[:, 1]) - q[:, 2]) / l.e[2]
    tth = np.where((ts > l.under)[:, None], l.under + (tt[None] - l.under) * ((ts - l.under) / (l.L - l.under))[:, None], ts[:, None])
    P = l.foot + tth[..., None] * l.e + ringv[..., None] * dirs
    # the foot stands flat on the floor
    dz = P[:, :, 2] - ts[:, None] * l.e[2]
    P = P - (dz * np.clip(1 - ts[:, None] / 0.045, 0, 1))[..., None] * l.e / l.e[2]
    # the tenon is finished flush with the hollow of the seat
    for _ in range(6):
        P[-1] += ((T(P[-1, :, 0], P[-1, :, 1]) - P[-1, :, 2]) / l.e[2])[:, None] * l.e
    k = len(ts)
    rho = R_TEN * np.array([0.965, 0.90, 0.82, 0.74, 0.66, 0.58, 0.50, 0.42, 0.34, 0.26, 0.18, 0.10])
    cap = l.top + rho[:, None, None] * dirs[None]
    ctr = l.top[None].copy()
    for _ in range(6):
        cap += ((T(cap[..., 0], cap[..., 1]) - cap[..., 2]) / l.e[2])[..., None] * l.e
    V = np.concatenate([P.reshape(-1, 3), cap.reshape(-1, 3), ctr, l.foot[None]])
    nr = k + len(rho); ic, ifo = nr * NT, nr * NT + 1
    fan = np.stack([np.arange(NT) + (nr - 1) * NT, (np.arange(NT) + 1) % NT + (nr - 1) * NT, np.full(NT, ic)], 1)
    ff = np.stack([(np.arange(NT) + 1) % NT, np.arange(NT), np.full(NT, ifo)], 1)
    me = W.make_mesh(f'leg_{i + 1}', V, [W.grid_faces(nr, NT), fan, ff])
    nside = (k - 1) * NT
    vn = W.vertex_normals(me)
    # side normals from the turned form only (the cap must not bend them), cap normals from the seat's face, a hair off per sector
    c = vn[W.loops(me)]
    side = l.foot + 0 * V
    rim = np.arange(NT) + (k - 1) * NT; slope = (R_TEN_LOW - R_TEN) / (l.L - l.under); sn = dirs + slope * l.e; sn /= np.linalg.norm(sn, axis=1, keepdims=True)
    lv = W.loops(me); face_of = np.repeat(np.arange(len(me.polygons)), [4] * ((nr - 1) * NT) + [3] * (2 * NT))
    onrim = (face_of < nside) & (lv >= (k - 1) * NT) & (lv < k * NT); c[onrim] = sn[lv[onrim] % NT]
    capf = (face_of >= nside) & (face_of < (nr - 1) * NT + NT)
    fth = (face_of % NT + 0.5) * 2 * np.pi / NT; sec = np.floor(fth / (np.pi / 3)).astype(int) % 6
    rg = np.random.default_rng(90 + i); tl = rg.uniform(-0.010, 0.010, (6, 2))
    q = Tn(V[lv, 0], V[lv, 1]); q[:, 0] += tl[sec, 0]; q[:, 1] += tl[sec, 1]; c[capf] = q[capf]
    c[face_of >= (nr - 1) * NT + NT] = (0, 0, -1)
    W.put_attr(me, 'nrm', c / np.linalg.norm(c, axis=1, keepdims=True), 'CORNER')
    mk = np.zeros((len(V), 4)); tv = np.concatenate([np.repeat(ts, NT), np.full(len(rho) * NT + 1, l.L), [0]])
    mk[:, 0] = np.where(tv < 0.012, np.exp(-(tv / 0.005) ** 2), 0)
    W.put_attr(me, 'mask', mk[lv], 'CORNER')
    o = W.obj(f'leg_{i + 1}', me, BENCH, [M_ASH])
    # the star: one six-rayed slot, narrower at its foot
    top, low = star_poly(l, R_TEN + 0.004), star_poly(l, R_TEN + 0.004, thin=0.30)
    to3 = lambda q, t: l.foot + t * l.e + q[:, :1] * F[0] + q[:, 1:] * F[1]
    n = len(top)
    sv = np.concatenate([to3(low, l.L - SLOT), to3(top, l.L + 0.004)])
    sm = W.make_mesh('slot', sv, [W.grid_faces(2, n), [np.arange(n)[::-1], np.arange(n) + n]]); W.store_normals(sm, np.ones(len(sm.polygons), bool), flip=True)
    cuts = [W.obj('slot', sm)]
    sname = 'stretcher_left' if i in (0, 3) else 'stretcher_right'
    a, b = S_ENDS[sname]; d = (b - a) / np.linalg.norm(b - a); d = d if i in (0, 1) else -d; c0 = a if i in (0, 1) else b
    cuts.append(W.cone('sock', c0 - d * 0.004, c0 + d * 0.05, 0.0081, 0.0081, 48))
    W.boolean(o, cuts)
    DY, DZ = [(0.020, 0.074), (-0.034, 0.081), (0.028, 0.092), (-0.012, 0.066)][i]
    a_, d_ = c0.copy(), d.copy()
    def leg_log(p, l=l, F=F, DY=DY, DZ=DZ, i=i):
        q = p - l.foot
        return np.stack([q @ l.e + 0.7 * i + 5.0, q @ F[0] + DY, q @ F[1] + DZ], 1)
    starl = star_poly(l, R_TEN)
    def leg_joint(p, l=l, F=F, a_=a_, d_=d_, starl=starl):
        q = p - l.foot; t = q @ l.e; r_ = np.linalg.norm(q - t[:, None] * l.e, axis=1)
        s = p - a_; s = np.abs(np.linalg.norm(s - (s @ d_)[:, None] * d_, axis=1) - 0.0083)
        m = np.where((p - a_) @ d_ > 0, 0.9 * np.exp(-s / 0.0010) + 0.42 * np.exp(-s / 0.007), 0)
        m = np.maximum(m, 0.55 * np.exp(-np.abs(t - l.under + 0.002) / 0.005))
        capz = t > l.L - 0.006
        sd = np.abs(W.poly2(q @ F[0], q @ F[1], starl)); rim_ = np.abs(r_ - R_TEN)
        cm = np.maximum(0.95 * np.exp(-sd / 0.00045), 0.95 * np.exp(-rim_ / 0.0007)) + 0.20 * np.exp(-np.minimum(sd, rim_) / 0.0022)
        return np.where(capz, cm, np.where(t > l.under + 0.001, 0.5, m))
    W.finish(o, leg_log, l.e, leg_joint)
    # `proud`: before it is planed flush, the tenon stands 7 mm above the seat
    pv = W.coords(o.data); near = np.abs(pv[:, 2] - T(pv[:, 0], pv[:, 1])) < 0.0004
    o.shape_key_add(name='Basis'); sk = o.shape_key_add(name='proud'); q = pv + np.where(near[:, None], l.e * 0.007, 0)
    set_origin(o, l.at(B0), -l.e)
    for kb, dat in (('Basis', pv), ('proud', q)):
        o.data.shape_keys.key_blocks[kb].data.foreach_set('co', (dat - l.at(B0)).astype(np.float32).ravel())
    sk.value = 0.0
    # the wedges: three, crossing at the middle, each a pair of rays mitred at the centre
    for w in range(3):
        vv, ff_, nn, top_v = [], [], [], []
        base = 0
        for k in (w, w + 3):
            g = -0.000060; rg = np.random.default_rng(300 + 40 * i + k)
            d = np.array([math.cos(l.phi[k]), math.sin(l.phi[k])]); s = np.array([-d[1], d[0]])
            vR = l.hc / math.sin(0.5 * ((l.phi[k] - l.phi[k - 1]) % (2 * np.pi))); vL = l.hc / math.sin(0.5 * ((l.phi[(k + 1) % 6] - l.phi[k]) % (2 * np.pi)))
            rr = np.linspace(0, 1, 15)
            mitre = math.tan(0.5 * min((l.phi[k] - l.phi[k - 1]) % (2 * np.pi), (l.phi[(k + 1) % 6] - l.phi[k]) % (2 * np.pi)))
            def half(thin, gg):
                st = 0.97 * (l.hc * thin - gg) / mitre                                 # the rays meet along their mitres
                rho_ = st + (R_TEN - 0.00006 - st) * rr
                h = (l.hc + (l.hr[k] - l.hc) * rho_ / R_TEN) * thin - gg
                return rho_, h
            rho_, h = half(1.0, g); wob = 0.00005 * np.stack([n1(rho_ / 0.004, 7 * k + i), n1(rho_ / 0.0035, 7 * k + i + 50)]) * sstep(rho_, 0.0016, 0.004)
            R_ = np.stack([rho_, -(h + wob[0])], 1); L_ = np.stack([rho_, h + wob[1]], 1)
            arc = np.array([[R_TEN * 1.0004, 0.0]])
            loop2 = np.concatenate([[[0.00005, 0]], R_, arc, L_[::-1]]); m = len(loop2)
            rl, hl = half(0.30, 0.00002)
            low2 = np.concatenate([[[0.00005, 0]], np.stack([rl, -hl], 1), arc, np.stack([rl, hl], 1)[::-1]])
            two = lambda q, t: l.foot + t * l.e + (q[:, :1] * d[0] + q[:, 1:] * s[0]) * F[0] + (q[:, :1] * d[1] + q[:, 1:] * s[1]) * F[1]
            A = two(low2, l.L - SLOT + 0.001); B = two(loop2, l.L)
            for _ in range(6):
                B += ((T(B[:, 0], B[:, 1]) + 0.00003 - B[:, 2]) / l.e[2])[:, None] * l.e
            vv += [A, B]
            side_f = W.grid_faces(2, m, base=base)
            cap_t = [[0, 1, m - 1]] + [[j, j + 1, m - 1 - j, m - j] for j in range(1, (m - 1) // 2)] + [[(m - 1) // 2, (m - 1) // 2 + 1, (m - 1) // 2 + 2]]
            ff_ += [side_f, [np.array(f) + base + m for f in cap_t], [np.arange(m)[::-1] + base]]
            base += 2 * m
        me = W.make_mesh(f'wedge_{i + 1}_{w + 1}', np.concatenate(vv), ff_)
        W.store_normals(me, np.ones(len(me.polygons), bool)); W.put_attr(me, 'mask', np.zeros((len(me.loops), 4)), 'CORNER')
        o = W.obj(f'wedge_{i + 1}_{w + 1}', me, BENCH, [M_WAL])
        oy, oz = [(0.03, 0.11), (-0.05, 0.13), (0.01, 0.09)][w]
        W.finish(o, lambda p: np.stack([(p - l.foot) @ l.e + 9.1 + w, (p - l.foot) @ F[0] + oy, (p - l.foot) @ F[1] + oz], 1), l.e,
                 lambda p: 0.55 * np.exp(-np.abs(W.poly2((p - l.foot) @ F[0], (p - l.foot) @ F[1], starl)) / 0.00018))
        pv = W.coords(o.data); near = np.abs(pv[:, 2] - T(pv[:, 0], pv[:, 1])) < 0.0004
        o.shape_key_add(name='Basis'); sk = o.shape_key_add(name='proud'); q = pv + np.where(near[:, None], l.e * 0.010, 0)
        set_origin(o, l.top, l.e)
        for kb, dat in (('Basis', pv), ('proud', q)):
            o.data.shape_keys.key_blocks[kb].data.foreach_set('co', (dat - l.top).astype(np.float32).ravel())
        sk.value = 0.0


# ------------------------------------------------------------------------------------------------ the stretchers
def turned(name, a, b, prof, mat, col, off, seg=72, n=150, socks=(), dark=()):
    a, b = np.asarray(a), np.asarray(b); e = (b - a) / np.linalg.norm(b - a); L = np.linalg.norm(b - a)
    F = W.frame_from(e, (0, 0, 1)); t = np.linspace(0, L, n); r = prof(t / L, L); th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    dirs = np.cos(th)[:, None] * F[0] + np.sin(th)[:, None] * F[1]
    P = a + t[:, None, None] * e + (r[:, None] * (1 + 0.006 * np.cos(2 * th + 1)[None]))[..., None] * dirs
    me = loft(name, P); W.put_attr(me, 'mask', np.zeros((len(me.loops), 4)), 'CORNER')
    o = W.obj(name, me, col, [mat])
    if socks:
        W.boolean(o, list(socks))
    def jt(p):
        m = np.zeros(len(p))
        for c, d, rr, s in dark:
            q = p - c; h = q @ d; q = np.abs(np.linalg.norm(q - h[:, None] * d, axis=1) - rr); m = np.maximum(m, np.where(h * s > 0, 0.85 * np.exp(-q / 0.0010) + 0.40 * np.exp(-q / 0.006), 0))
        for l in LEG:
            q = l.ray(p)[0] - leg_r(np.array([Z_STR / l.e[2]]), l.L)[0]; m = np.maximum(m, 0.85 * np.exp(-np.abs(q) / 0.0012) + 0.4 * np.exp(-np.abs(q) / 0.006))
        return m
    W.finish(o, lambda p: np.stack([(p - a) @ e + off[0], (p - a) @ F[0] + off[1], (p - a) @ F[1] + off[2]], 1), e, jt)
    return o, e


def bulge(end, mid, p=1.7):
    return lambda u, L: end + (mid - end) * np.sin(np.pi * np.clip(u, 0, 1)) ** p


for name, off in (('stretcher_left', (12.0, 0.03, 0.085)), ('stretcher_right', (13.3, -0.02, 0.071))):
    a, b = S_ENDS[name]; e = (b - a) / np.linalg.norm(b - a)
    m, d = S_ENDS['stretcher_mid'][0 if name.endswith('left') else 1], (S_ENDS['stretcher_mid'][1] - S_ENDS['stretcher_mid'][0])
    d = d / np.linalg.norm(d) * (1 if name.endswith('left') else -1)
    sk = W.cone('s', m + d * 0.001, m + d * 0.05, 0.0081, 0.0081, 48)
    o, ax = turned(name, a + e * 0.002, b - e * 0.002, bulge(0.0082, 0.0150), M_ASH, BENCH, off, socks=[sk], dark=[(m, d, 0.0084, 1)])
    set_origin(o, m, (0, 0, -1))
a, b = S_ENDS['stretcher_mid']; e = (b - a) / np.linalg.norm(b - a)
o, ax = turned('stretcher_mid', a + e * 0.003, b - e * 0.003, lambda u, L: 0.0083 + (0.0168 - 0.0083) * np.sin(np.pi * u) ** 0.9 * (0.72 + 0.28 * np.exp(-((u - 0.5) / 0.13) ** 2)),
               M_ASH, BENCH, (14.9, 0.015, 0.095), n=300,
               dark=[])
pv = W.coords(o.data); mk = W.get_attr(o.data, 'mask', 4); lv = W.loops(o.data)
dd = np.minimum(np.linalg.norm(pv - a, axis=1), np.linalg.norm(pv - b, axis=1)) - 0.0150; mk[:, 1] = np.clip(0.9 * np.exp(-np.maximum(dd, 0) / 0.0045), 0, 1)[lv]
W.put_attr(o.data, 'mask', mk, 'CORNER'); set_origin(o, (a + b) / 2, (0, 0, -1))


# ------------------------------------------------------------------------------------------------ the spindles, whittled
for i, (a, b, e) in enumerate(SP):
    rg = np.random.default_rng(500 + i); F = W.frame_from(e, (0, 1, 0))
    A, Bp = a - e * 0.024, b + e * 0.022; L = np.linalg.norm(Bp - A); n = 170
    t = np.linspace(0, L, n); u = t / L
    fat = 1.13 if i in (0, 8) else 1.0
    R = np.interp(u, [0, 0.055, 0.16, 0.34, 0.60, 0.86, 1.0], np.array([6.85, 7.0, 7.7, 8.3, 7.2, 5.9, 5.55]) * [1, 1, fat, fat, fat, 1, 1]) * 0.001
    R = np.convolve(np.pad(R, 12, mode='edge'), np.ones(25) / 25, 'valid')
    K = rg.integers(8, 11); ph = np.arange(K) * 2 * np.pi / K + rg.uniform(-0.16, 0.16, K); ph = ph[:, None] + 0.10 * np.stack([n1(t / 0.13 + 9 * k, 40 + i) for k in range(K)])
    free = np.clip(np.minimum(t - 0.030, L - 0.030 - t) / 0.02, 0, 1)                # round where it is a tenon
    D = R[None] * (1 + free[None] * (-0.030 + 0.050 * np.stack([n1(t / 0.052 + 5 * k, 60 + i, 2) for k in range(K)])))
    th = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    cs = np.maximum(np.cos(th[None, None] - ph[..., None]), 1e-3); pw = 34.0
    fac = (((cs / D[..., None]) ** pw).sum(0)) ** (-1 / pw)
    r = R[:, None] * (1 - free[:, None]) + fac * free[:, None]
    bow = free[:, None] * 0.0016 * np.stack([n1(t / 0.17 + 3 * i, 7), n1(t / 0.17 + 3 * i, 8)], 1)
    dirs = np.cos(th)[:, None] * F[0] + np.sin(th)[:, None] * F[1]
    P = A + t[:, None, None] * e + r[..., None] * dirs + (bow[:, :1] * F[0] + bow[:, 1:] * F[1])[:, None]
    me = loft(f'spindle_{i + 1}', P); W.put_attr(me, 'mask', np.zeros((len(me.loops), 4)), 'CORNER')
    o = W.obj(f'spindle_{i + 1}', me, BENCH, [M_ASH])
    # arrises take a little polish; dark at both joints
    crest_ = np.clip((r / fac.min(1, keepdims=True) - 1.018) / 0.05, 0, 1) * free[:, None]
    mk = np.zeros((n * 72, 4)); mk[:, 0] = crest_.ravel(); W.put_attr(me, 'mask', mk[W.loops(me)], 'CORNER')
    oy, oz = rg.uniform(-0.05, 0.05), rg.uniform(0.06, 0.12)
    W.finish(o, lambda p: np.stack([(p - A) @ e + 20 + 0.6 * i, (p - A) @ F[0] + oy, (p - A) @ F[1] + oz], 1), e,
             lambda p: np.maximum(0.7 * np.exp(-np.abs((p - a) @ e - 0.000) / 0.004), 0.7 * np.exp(-np.abs((p - b) @ e) / 0.004)))
    set_origin(o, a, e)


# ------------------------------------------------------------------------------------------------ the crest rail
def crest():
    th = np.linspace(0, 2 * np.pi, 88, endpoint=False)
    s = np.concatenate([CREST_X - 0.020 + 0.020 * np.sin(np.radians(np.linspace(0, 90, 13)))[1:]])
    core = np.linspace(-(CREST_X - 0.020), CREST_X - 0.020, 260); x = np.concatenate([-s[::-1], core, s])
    C = crest_c(x); t, nv, v = crest_frame(x)
    rings = []
    hh = 0.026 * (1 - 0.15 * sstep(np.abs(x), 0.38, 0.70)); tt = 0.013 * (1 - 0.10 * sstep(np.abs(x), 0.45, 0.70))
    nose = np.sqrt(np.maximum(1 - (np.maximum(np.abs(x) - (CREST_X - 0.020), 0) / 0.020) ** 2, 0))
    for j in range(len(x)):
        a, b = tt[j] * (1 + 0.020 * n1(x[j] / 0.11, 31)), hh[j]
        r1, r2 = 0.0112 * tt[j] / 0.013, 0.0046
        # a rounded section: walk its outline by angle, corner by corner
        q = []
        for (cx, cy, r, a0) in ((a - r1, b - r1, r1, 0), (-(a - r1), b - r1, r1, 90), (-(a - r2), -(b - r2), r2, 180), (a - r2, -(b - r2), r2, 270)):
            for g in np.radians(a0 + np.linspace(0, 90, 9)):
                q.append((cx + r * math.cos(g), cy + r * math.sin(g)))
            q.append(None)
        pts = []
        for k in range(len(q)):
            if q[k] is None:
                p0, p1 = np.array(q[k - 1]), np.array(q[(k + 1) % len(q)])
                L = np.linalg.norm(p1 - p0); nn = np.array([(p1 - p0)[1], -(p1 - p0)[0]]) / L
                for f in np.linspace(0, 1, 13)[1:-1]:
                    pts.append(p0 + (p1 - p0) * f + nn * 0.0007 * 4 * f * (1 - f) * (L / 0.05))       # shaved faces are never quite flat
            else:
                pts.append(np.array(q[k]))
        q = np.array(pts); m = len(q)
        k_ = max(nose[j], 0.03); q = q * np.array([k_ ** 0.8, k_ ** 0.8])
        q = q + 0.00030 * n3(np.column_stack([np.full(m, x[j] / 0.045), q / 0.016]), 77, 2)[:, None] * q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-6)
        rings.append(C[j] + q[:, :1] * nv[j] + q[:, 1:] * v[j])
    P = np.array(rings)[:, ::-1]
    me = loft('crest', P, cap_flat=False)
    mk = np.zeros((P.shape[0] * P.shape[1], 4))
    loc = np.einsum('ijk,ik->ij', P - C[:, None], nv), np.einsum('ijk,ik->ij', P - C[:, None], v)
    e_ = np.exp(-((np.hypot(np.abs(loc[0]) - tt[:, None], loc[1] - hh[:, None])) / 0.010) ** 2) + np.exp(-((np.hypot(np.abs(loc[0]) - tt[:, None], loc[1] + hh[:, None])) / 0.0045) ** 2)
    mk[:, 0] = np.clip(e_, 0, 1).ravel(); mk[:, 3] = (0.55 * sstep(loc[1], 0.010, 0.024) * (0.5 + 0.5 * n1(x / 0.13, 5))[:, None]).ravel()
    W.put_attr(me, 'mask', mk[W.loops(me)], 'CORNER')
    o = W.obj('crest', me, BENCH, [M_WAL])
    W.boolean(o, [W.cone('c', b - e * 0.012, b + e * 0.024, 0.00560, 0.00545, 48) for a, b, e in SP])
    def cl(p):
        c = crest_c(p[:, 0]); t, nv, v = crest_frame(p[:, 0]); q = p - c
        return np.stack([p[:, 0] + 30, (q * nv).sum(1) + 0.088 + 0.006 * p[:, 0], (q * v).sum(1) + 0.046 - 0.012 * p[:, 0]], 1)
    def jt(p):
        m = np.zeros(len(p))
        for a, b, e in SP:
            q = p - b; h = q @ e; q = np.abs(np.linalg.norm(q - h[:, None] * e, axis=1) - 0.0057); m = np.maximum(m, np.where(np.abs(h) < 0.02, 0.9 * np.exp(-q / 0.0010) + 0.40 * np.exp(-q / 0.006), 0))
        return m
    W.finish(o, cl, lambda p: crest_frame(p[:, 0])[0], jt)
    set_origin(o, crest_c(np.array(0.0)), UPV)
    return o


crest()

# ------------------------------------------------------------------------------------------------ the ash board, before
def rough_sawn(nb, w, c):
    """the sawmill's face: the band saw's marks across it, fuzz, a winter's grey"""
    ox, oy, oz = c['ob']
    up = nb.sm(nb.sep(c['N'])[2], 0.55, 0.9)
    # the band saw wandered a little: strokes of uneven depth and spacing, leaning, never a grid
    wan = nb.noise(nb.comb(nb.mul(ox, 7.0), nb.mul(oy, 6.0), 0.9), 3.0, 0.6)
    bow = nb.add(nb.mad(nb.mul(oy, oy), 0.45, nb.mad(oy, 0.13, ox)), nb.mul(nb.sub(wan, 0.5), 0.020))
    saw = nb.noise1(nb.mul(bow, 1 / 0.0088), 4.0, 0.62)
    deep = nb.noise(nb.comb(nb.mul(ox, 4.0), nb.mul(oy, 11.0), 0.4), 3.0, 0.55)
    fuzz = nb.noise(nb.comb(nb.mul(ox, 42.0), nb.mul(oy, 1100.0), 0.7), 4.0, 0.7); tuft = nb.noise(nb.comb(nb.mul(ox, 120.0), nb.mul(oy, 420.0), 2.7), 3.0, 0.65)
    h = nb.add(nb.mul(nb.sub(saw, 0.5), nb.mul(nb.sm(deep, 0.30, 0.72), 0.00062)), nb.add(nb.mul(nb.sub(fuzz, 0.5), 0.00016), nb.mul(nb.sub(tuft, 0.5), 0.00020)))
    c['height'] = nb.add(c['height'], nb.mul(h, up))
    stick = nb.mx(nb.inv(nb.sm(nb.m('ABSOLUTE', nb.sub(nb.add(ox, nb.mul(oy, 0.05)), -0.41)), 0.010, 0.017)), nb.inv(nb.sm(nb.m('ABSOLUTE', nb.sub(nb.mad(oy, -0.04, ox), 0.38)), 0.009, 0.016)))   # where the sticks lay in the stack
    gray = nb.mixc(nb.mul(up, nb.sm(deep, 0.20, 0.80, 0.50, 0.82)), c['col'], W.lin('#a08c72'))
    dirt = nb.mad(nb.sub(fuzz, 0.5), 0.46, nb.mad(nb.sub(tuft, 0.5), 0.40, nb.mad(nb.sub(saw, 0.5), 0.07, 0.88)))
    dirt = nb.mul(dirt, nb.mad(nb.mul(stick, tuft), -0.34, 1.0))
    c['col'] = nb.scalec(gray, nb.mix(up, 1.0, dirt))
    # the living edge, bark just off: pale sapwood still wearing long brown fibres of the bast
    bast = nb.noise(nb.comb(nb.mul(ox, 9.0), nb.mul(oy, 260.0), nb.mul(oz, 260.0)), 4.0, 0.62); patch = nb.noise(nb.comb(nb.mul(ox, 5.0), nb.mul(oy, 30.0), nb.mul(oz, 30.0)), 3.0, 0.6)
    brown = nb.mul(nb.sm(nb.mad(patch, 0.75, nb.mul(bast, 0.55)), 0.58, 0.78), 0.86); side_ = nb.mul(c['wane'], nb.inv(up))
    c['col'] = nb.mixc(side_, c['col'], nb.mixc(brown, nb.scalec(W.lin('#c9a67a'), nb.mad(nb.sub(bast, 0.5), 0.45, 1.0)), nb.scalec(W.lin('#6d4a2e'), nb.mad(nb.sub(bast, 0.5), 0.9, 1.0))))
    c['height'] = nb.add(c['height'], nb.mul(side_, nb.mad(nb.sub(bast, 0.5), 0.0006, nb.mul(brown, 0.0004))))
    c['rough'] = nb.mix(nb.mx(up, side_), c['rough'], 0.88)
    # LANES: where the plane has been, the rough skin is gone (object properties lane_1..8 = y0, y1, x of the cutting edge)
    keep = 1.0
    for k in range(1, 9):
        a = nb.attr(f'lane_{k}', 'OBJECT'); y0, y1, xf = nb.sep(a.outputs['Vector'])
        inside = nb.mul(nb.m('GREATER_THAN', oy, y0), nb.m('LESS_THAN', oy, y1))
        gone = nb.mul(inside, nb.m('LESS_THAN', ox, xf))
        keep = nb.mul(keep, nb.inv(gone))
    low = nb.m('LESS_THAN', oz, PLANED - 0.00002)
    c['alpha'] = nb.mx(keep, low)


RAW, PLANED = 0.0450, 0.0444
M_PLANED = W.wood_material('wood_ash_planed', 'ash', oil=0.0, plan_normal=MARKS, coat=0.0, rough=(0.52, 0.40))
M_RAW = W.wood_material('wood_ash_raw', 'ash', oil=0.0, coat=0.0, extra=rough_sawn)
p_wane = lambda x, z: wane(x, z + B0)
yl = ylines(YJ - 0.0004, -0.143, 0.0055, [])
for name, top, mat, ain in (('plank_raw', RAW, M_RAW, 0.0008), ('plank_planed', PLANED, M_PLANED, 0.0008)):
    tf = lambda x, y, top=top: top + 0 * x + 0 * y
    ins = 0.00012 if name == 'plank_planed' else 0.0
    me = board(name, 0.775 - ins, tf, lambda x, y: 0.0 * x + 0 * y + ins, lambda x, z: p_wane(x, z) + ins, -1, np.concatenate([[YJ + 0.0066 - ins], yl]), a_out=0.0016 if name == 'plank_raw' else 0.0020, a_low=0.0018, a_in=ain, Rc=0.0012, Re=0.0010, wane_mask=True,
               base=0.010, y_in=YJ + 0.0070 - ins)
    o = W.obj(name, me, PLANKS, [mat]); W.finish(o, lambda p: log_ash(p + (0, 0, B0)), (1, 0, 0)); plan_uv(o)
    if name == 'plank_raw':
        for k in range(1, 9):
            o[f'lane_{k}'] = [0.0, 0.0, -9.0]
    o.location = (0, 0, 0)
    o['log_m'] = [1.0, 0.0, 0.0, 0.92, -ASY, 1.0, 0.0, -AY, -ASZ, 0.0, 1.0, B0 - AZ]             # its place in the tree: rows of log = A p + b

for o in BENCH.objects:
    o['dry'], o['wipe'] = 0.0, -9.0
for o in list(BENCH.objects) + list(PLANKS.objects):
    if o.data.users > 1:
        print('SHARED', o.name)
tri = {c.name: sum(len(o.data.loop_triangles) or (o.data.calc_loop_triangles() or len(o.data.loop_triangles)) for o in c.objects) for c in (BENCH, PLANKS)}
print('BENCH objects', len(BENCH.objects), 'triangles', tri)
lo = np.min([np.min(W.coords(o.data) + np.array(o.location), 0) for o in BENCH.objects], 0); hi = np.max([np.max(W.coords(o.data) + np.array(o.location), 0) for o in BENCH.objects], 0)
print('BOUNDS', lo.round(4), hi.round(4))
for i in bpy.data.images:
    if i.users == 0 and i.name not in ('tool_marks', 'SIGNATURE'):
        bpy.data.images.remove(i)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'bench.blend'), compress=True)
print('BENCH OK', round(time.time() - t00, 1), 's')
