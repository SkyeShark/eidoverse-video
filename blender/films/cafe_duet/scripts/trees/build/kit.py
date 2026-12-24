"""What every kind of tree is built with: drawn stems, bark tubes, root flare, cards set on twigs, the light that reaches each place. Metres, z up; the tree's valley side is -Y (a slope of about 40 degrees falls that way), its foot at the origin."""
import sys, os, json, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); DATA = os.path.join(ROOT, 'data'); TEX = os.path.join(ROOT, 'textures'); sys.path.insert(0, HERE)
from seedthree.core.weber_penn import generate_skeleton
from seedthree.core.rng import tree_rng
from scipy.spatial import cKDTree
from PIL import Image
import rast
from rast import Soup
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); st = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1); bl = lambda p: np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); SLOPE = math.tan(math.radians(40))
def spline(P, step):
    """a smooth line through hand-set points, evenly stepped -> points, place along (0..1)"""
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2): a, b, c, d = Q[i - 1:i + 3]; t = np.linspace(0, 1, 24, endpoint=False)[:, None]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.vstack(o + [P[-1:]]); return even(o, step)
def even(P, step): d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(3, int(round(d[-1] / step)) + 1); x = np.linspace(0, d[-1], n); return np.stack([np.interp(x, d, P[:, i]) for i in range(3)], 1)
def rough(n, R, wave): """a soft random line of n steps, mean 0, about +-1"""; k = max(2, int(n / wave) + 3); x = np.linspace(0, k - 1.001, n) ; c = R.normal(size=k + 1); i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f); return c[i] * (1 - f) + c[i + 1] * f
def heading(az, el): az, el = np.radians(az), np.radians(el); return np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)           # az 0 = the valley (-Y), 90 = +X
def limb(p0, L, az, el, R, bend=0.0, kink=10.0, step=0.14, wave=3.2):
    """a main limb: its slope el at the start, half way, at the end (degrees), its turn, its knees"""
    n = max(5, int(L / step)); s = np.linspace(0, 1, n); e = np.interp(s, np.linspace(0, 1, len(el)), el) + kink * 0.75 * rough(n, R, wave) * ss(0, 0.2, s); a = az + bend * s + kink * 1.15 * rough(n, R, wave) * ss(0, 0.2, s); d = heading(a, e); return np.vstack([p0, p0 + np.cumsum((d[1:] + d[:-1]) * 0.5 * L / (n - 1), 0)])
def point_on(P, t): d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; x = t * d[-1]; return np.array([np.interp(x, d, P[:, i]) for i in range(3)])

class Bark:
    """tubes along stems, sewn into one mesh: points, triangles, normals, uvs; `size` the radius there, `wood` 0 live bark .. 1 bare dead wood"""
    def __init__(s, tile, step=None): s.tile = tile; s.o = {k: [] for k in ('V', 'F', 'N', 'UV', 'size', 'wood', 'stem')}; s.n = 0; s.R = np.random.RandomState(1); s.k = 0
    def tube(s, P, r, sides, wood=0.0, shape=None, cap=False, sink=0.0, vscale=1.0, whole=False):
        """shape(theta, i) -> factor on the radius (flutes, knots); sink pushes the first ring back along the stem into its parent"""
        P = np.asarray(P, float).copy(); r = np.asarray(r, float); n = len(P); T = nrm(np.gradient(P, axis=0))
        if sink: P[0] = P[0] - T[0] * sink
        a = np.array([0, 0, 1.0]) if abs(T[0, 2]) < 0.9 else np.array([0, 1.0, 0]); X = np.empty_like(P); X[0] = nrm(np.cross(a, T[0]))
        for i in range(1, n): X[i] = nrm(X[i - 1] - T[i] * (X[i - 1] @ T[i]))
        Y = np.cross(T, X); m = sides; th = np.arange(m + 1) / m * 2 * math.pi; k = np.ones((n, m + 1)) if shape is None else shape(P, X, Y, th); k[:, -1] = k[:, 0]; D = X[:, None] * np.cos(th)[None, :, None] + Y[:, None] * np.sin(th)[None, :, None]; V = P[:, None] + D * (r[:, None] * k)[..., None]
        du = np.empty_like(V); du[:, 1:-1] = V[:, 2:] - V[:, :-2]; du[:, 0] = du[:, -1] = V[:, 1] - V[:, -2]; dv = np.gradient(V, axis=0); N = nrm(np.cross(du, dv)); N = np.where((N * D).sum(-1, keepdims=True) < 0, -N, N)
        ref = r[min(n - 1, n // 4)]; c = 2 * math.pi * ref; w = c / s.tile; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        if w >= 0.20 or whole: w = max(1, round(w)); u = th / (2 * math.pi) * w; tv = c / w                                      # whole turns of the scan round thick wood (whole: also round a root: finer bark)
        else: q = th / (2 * math.pi); u = np.where(q < 0.5, q, 1 - q) * w; tv = s.tile                                   # thin wood: the scan laid round from both sides, true to size, no seam
        o = s.R.rand(2) if s.k else np.zeros(2); UV = np.stack(np.broadcast_arrays(u[None] + o[0], (d / tv / vscale)[:, None] + o[1]), -1); i, j = np.meshgrid(np.arange(n - 1), np.arange(m), indexing='ij'); q = i * (m + 1) + j; F = np.stack([np.stack([q, q + 1, q + m + 2], -1), np.stack([q, q + m + 2, q + m + 1], -1)], 2).reshape(-1, 3); nv = n * (m + 1); V, N, UV = V.reshape(-1, 3), N.reshape(-1, 3), UV.reshape(-1, 2); size = np.repeat(r, m + 1); wd = np.broadcast_to(np.asarray(wood, float).reshape(-1, 1) if np.ndim(wood) else float(wood), (n, m + 1)).reshape(-1)
        if cap:
            e = np.arange(m + 1) + nv; cv = V[nv - m - 1:nv]; mid = cv[:-1].mean(0) + T[-1] * r[-1] * 0.25; V = np.vstack([V, cv, mid]); N = np.vstack([N, np.tile(T[-1], (m + 2, 1))]); UV = np.vstack([UV, UV[nv - m - 1:nv], UV[nv - m - 1] + [0.02, 0.05]]); F = np.vstack([F, np.stack([e[:-1], e[1:], np.full(m, nv + m + 1)], 1)]); size = np.r_[size, np.full(m + 2, r[-1])]; wd = np.r_[wd, np.ones(m + 2)]; nv = len(V)
        for key, q in (('V', V), ('F', F + s.n), ('N', N), ('UV', UV), ('size', size), ('wood', wd), ('stem', np.full(nv, s.k))): s.o[key].append(q)
        s.n += nv; s.k += 1; return s.k - 1
    def done(s): return {k: np.concatenate(v).astype(np.int32 if k in 'F' or k == 'stem' else np.float32) for k, v in s.o.items()}
def weld(b, child, V0, N0, reach):
    """where a limb or a root leaves the wood it sits on, its normals run over into that wood's normals: the seam does not show"""
    t = cKDTree(V0); m = np.isin(b['stem'], child); i = np.nonzero(m)[0]; d, j = t.query(b['V'][i]); k = 1 - ss(0.0, reach, d); k = k[:, None] * 0.92; b['N'][i] = nrm(b['N'][i] * (1 - k) + N0[j] * k)
def root(az, L, r0, step, R, wave=5.0):
    """one root that suits every ground from flat to a wall that drops at the foot of the tree: toward the valley a toe that grips over the edge, sideways a runner along the edge; then down, and back INTO the hill (+Y). Nothing of it can hang free. From the middle of the trunk"""
    a = math.radians(az); c = math.cos(a); o = np.array([math.sin(a), -c, 0]); k = r0 * float(np.clip(L / 1.3, .7, 1.35)); far = 2.0 + 1.3 * (1 - abs(c)); z = -(.12 + 1.15 * max(c, 0)); hill = lambda y, z: np.array([0, y, z])
    P = spline(np.array([hill(0, 1.1 * r0), o * 1.15 * k + hill(0, .22 * k), o * far * k + hill(0, z * k), o * far * .96 * k + hill(.12 * k, (z - 1.6) * k), o * far * .55 * k + hill(1.5 * k, (z - 3.0) * k), o * far * .15 * k + hill(3.4 * k, (z - 4.0) * k)]), step)
    q = np.linspace(0, 1, len(P)); s = np.array([-o[1], o[0], 0]); w = ss(.10, .45, q)[:, None]; return P + s * (.46 * k * rough(len(P), R, wave))[:, None] * w + np.array([0, 0, 1.0]) * (.10 * k * rough(len(P), R, wave * .8))[:, None] * w
def rooted(b, roots, base, r0, step, sides, thick=(.50, .12), thin_=True):
    """the roots of a tree as tubes, thin ones beside the thick; the same at every level. -> their numbers, for weld()"""
    R = np.random.RandomState(int(r0 * 1000) + len(roots)); kids = []; A = [(az, k, L, 0) for az, k, L in roots]
    for az, k, L in roots:
        for e in (-1, 1):
            if R.rand() < .72 and thin_: A.append((az + e * R.uniform(15, 30), k * R.uniform(.28, .5), L * R.uniform(.72, 1.05), 1))
    for az, k, L, fine in A:
        P = root(az, L, r0, .07, R); q = np.linspace(0, 1, len(P)); r = (r0 * (thick[0] * k + thick[1] * (1 - .55 * fine))) * (.12 + .88 * (1 - q) ** 1.25) * (1 + .10 * rough(len(P), R, 4.0)); Q = even(P, step * (.80 if not fine else 1.15)); x = np.linspace(0, 1, len(Q))
        if fine and sides < 5: continue                                                                                # the light level keeps the thick ones
        kids.append(b.tube(base * [1, 1, 0] + Q, np.interp(x, q, r), sides if not fine else max(4, sides - 3), whole=True))
    return kids
def under(s, foot): """the trunk below the ground thins out"""; return .32 + .68 * ss(0, 1, s / max(foot, 1e-6))
def flare(roots, r0, h=0.55, fat=1.0):
    """the foot of a trunk: it swells toward each root that leaves it. roots [(azimuth degrees, strength)]"""
    A = [(math.radians(a), k) for a, k in roots]
    def f(P, X, Y, th):
        D = X[:, None] * np.cos(th)[None, :, None] + Y[:, None] * np.sin(th)[None, :, None]; a = np.arctan2(D[..., 0], -D[..., 1]); z = P[:, 2] - r0 * 0.2; g = (np.exp(-np.maximum(z, 0) / h * 2.2) * np.exp(np.minimum(P[:, 2] + .5 * r0, 0) / (1.3 * r0)))[:, None]; k = np.ones(D.shape[:2]) + 0.24 * fat * g
        for q, w in A: e = np.angle(np.exp(1j * (a - q))); k = k + w * g * np.exp(-(e / 0.34) ** 2)
        return k
    return f

class Page:
    """a baked card page: where each part's cards lie, and their alpha for the light solver"""
    def __init__(s, name):
        s.name = name; J = json.load(open(os.path.join(DATA, name + '.json'))); s.parts, s.size = J['parts'], J['size']; im = np.array(Image.open(os.path.join(TEX, name + '_a.png')))[::-1].astype(np.float32); s.mips = [im]
        for _ in range(5): a = s.mips[-1]; h = a.shape[0] // 2; q = a.reshape(h, 2, h, 2, 4); w = q[..., 3:]; s.mips.append(np.concatenate([(q[..., :3] * (w + 1)).sum((1, 3)) / (w + 1).sum((1, 3)), w.mean((1, 3))], -1))
    def alpha(s, mip): return s.mips[mip][..., 3].astype(np.uint8)
    def card(s, part, view, K=None):
        """one card in the part's own frame: points along its outline, uvs, triangles"""
        c = s.parts[part][view]; r, u, d = [np.array(q) for q in c['axes']]; x, y, w, h = c['at']; x0, x1, y0, y1 = c['win']; V, T = [], []; O = c['outline']
        for a, lo, hi in O:
            for b in (lo, hi): p, q = (a, b) if c['along'] == 'x' else (b, a); V.append(r * p + u * q); T.append(((x + (p - x0) / (x1 - x0) * w) / s.size, (y + (q - y0) / (y1 - y0) * h) / s.size))
        F = []
        for i in range(len(O) - 1): a = 2 * i; F += [(a, a + 2, a + 3), (a, a + 3, a + 1)] if c['along'] == 'x' else [(a, a + 3, a + 2), (a, a + 1, a + 3)]
        return np.array(V), np.array(T), np.array(F), d
class Leaves:
    """cards of many sprays in one mesh. `own`: which spray a point belongs to; tone: a number of its own for each spray"""
    def __init__(s, page): s.page = page; s.o = {k: [] for k in ('V', 'F', 'UV', 'N', 'own', 'tone')}; s.n = 0; s.k = 0; s.cache = {}
    def put(s, part, views, p, f, up, scale=1.0, mirror=False, shift={}, turn={}, shape=None, tone=0.5):
        """a part set at p, growing along f, its up toward `up`"""
        f = nrm(np.asarray(f, float)); y = nrm(np.cross(up, f)); z = np.cross(f, y); M = np.stack([f, y * (-1 if mirror else 1), z])
        for v in views:
            if (part, v) not in s.cache: s.cache[(part, v)] = s.page.card(part, v)
            V, T, F, d = s.cache[(part, v)]; V = V.copy()
            if v in turn: a = turn[v]; c, q = math.cos(a), math.sin(a); o = V[:, 0].max() * 0.5; x = V[:, 0] - o; V = np.stack([o + x * c - V[:, 1] * q, x * q + V[:, 1] * c, V[:, 2]], 1); d = np.array([d[0] * c - d[1] * q, d[0] * q + d[1] * c, d[2]])
            if v in shift: V = V + np.asarray(shift[v])
            if shape: V = shape(v, V)
            W = p + (V * scale) @ M; n = nrm(np.asarray(d) @ M); s.o['V'].append(W); s.o['F'].append((F[:, ::-1] if mirror else F) + s.n); s.o['UV'].append(T); s.o['N'].append(np.tile(n, (len(V), 1))); s.o['own'].append(np.full(len(V), s.k)); s.o['tone'].append(np.full(len(V), tone)); s.n += len(V)
        s.k += 1
    def done(s): return {k: np.concatenate(v).astype(np.int32 if k in ('F', 'own') else np.float32) for k, v in s.o.items()}
def thin(P, least, order=None):
    """leave out what stands closer than `least` to one kept before it: even boughs, no bunches"""
    t = cKDTree(P); keep = np.ones(len(P), bool)
    for i in (range(len(P)) if order is None else order):
        if keep[i]:
            for j in t.query_ball_point(P[i], least):
                if j != i: keep[j] = False
    return keep
def lit(bark, leaf, page, mid, n=112, S=640, bias=0.10, dome=None, reach=0.16):
    """for every point of the mesh: how open it lies (0..1, a free leaf = 1) and the side the light comes from"""
    V = np.concatenate([bark['V'], leaf['V']]); F = np.concatenate([bark['F'], leaf['F'] + len(bark['V'])]); M = np.r_[np.zeros(len(bark['F'])), np.ones(len(leaf['F']))]; UV = np.concatenate([bark['UV'] * 0, leaf['UV']]); s = Soup(V, F, UV, M, page.alpha(3), mid=mid).light(n, S)
    nb = len(bark['V']); o = s.open_at(bark['V'] + bark['N'] * (0.015 + bark['size'][:, None] * 0.2), 0.03); bark['ao'] = np.clip(o[:, 0] / 0.5, 0, 1).astype(np.float32)
    P = leaf['V']; k = leaf['own']; q = s.open_at(P, bias); C = np.stack([np.bincount(k, q[:, i]) for i in range(4)], 1) / np.maximum(np.bincount(k), 1)[:, None]; c0 = np.stack([np.bincount(k, P[:, i]) for i in range(3)], 1) / np.maximum(np.bincount(k), 1)[:, None]; t = cKDTree(c0); j = t.query(c0, 4)[1]; j = np.minimum(j, len(c0) - 1); C = C[j].mean(1)                                                 # shared with the nearest neighbours: a bough is lit as one
    q = 0.5 * q + 0.5 * C[k]; leaf['ao'] = np.clip(q[:, 0] / 0.62, 0, 1).astype(np.float32); B = nrm(q[:, 1:] + np.array([0, 0, 0.12])); leaf['B'] = B.astype(np.float32); return s
def save(name, i, level, b_, l_, page, **info):
    p = os.path.join(DATA, 'tree_%s_%d_%d.npz' % (name, i, level)); np.savez(p, **{'b_' + k: v for k, v in b_.items()}, **{'l_' + k: v for k, v in l_.items()}, page=page.name, **info); t = len(b_['F']), len(l_['F']); V = np.concatenate([b_['V'], l_['V']]); print('%s %d level %d: %d + %d = %d triangles, %d sprays, high %.1f, wide %.1f x %.1f' % (name, i, level, *t, sum(t), l_['own'].max() + 1, V[:, 2].max(), np.ptp(V[:, 0]), np.ptp(V[:, 1])), flush=True); return sum(t)
