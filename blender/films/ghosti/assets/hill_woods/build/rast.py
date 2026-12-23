"""System Python (numba): a small orthographic rasteriser for one tree. Triangles in, plain channels out: what the impostors are captured with.
A tree is one soup: V (n,3), F (m,3), N (n,3) smooth normals, M (m,) material (0 bark 1 needles 2 snow), T (m,3,2) uvs, A (h,w) uint8 cut-out of the needles, B (n,) how white a bark vertex is"""
import numpy as np, math, os
from numba import njit, prange, set_num_threads
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); DATA = os.path.join(ROOT, 'data'); TEX = os.path.join(ROOT, 'textures')

@njit(fastmath=True, nogil=True, cache=True)
def _zraster(X, Y, Z, F, M, T, A, S, zb, ib, ub, vb):
    """S x S picture; X Y in pixels, Z toward the viewer. The nearest triangle of every sample, needles cut out by their picture"""
    ah, aw = A.shape
    for t in range(F.shape[0]):
        a, b, c = F[t, 0], F[t, 1], F[t, 2]; x0, y0, x1, y1, x2, y2 = X[a], Y[a], X[b], Y[b], X[c], Y[c]
        lx = min(x0, x1, x2); hx = max(x0, x1, x2); ly = min(y0, y1, y2); hy = max(y0, y1, y2)
        i0 = int(math.ceil(lx - 0.5)); i1 = int(math.floor(hx - 0.5)); j0 = int(math.ceil(ly - 0.5)); j1 = int(math.floor(hy - 0.5))
        if i0 < 0: i0 = 0
        if j0 < 0: j0 = 0
        if i1 > S - 1: i1 = S - 1
        if j1 > S - 1: j1 = S - 1
        if i1 < i0 or j1 < j0: continue
        D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(D) < 1e-12: continue
        k = 1.0 / D; z0, z1, z2 = Z[a], Z[b], Z[c]; leaf = M[t] == 1; dbx = (y2 - y0) * k; dcx = -(y1 - y0) * k
        for j in range(j0, j1 + 1):
            py = j + 0.5 - y0; px = i0 + 0.5 - x0; u = (px * (y2 - y0) - (x2 - x0) * py) * k; v = ((x1 - x0) * py - px * (y1 - y0)) * k
            for i in range(i0, i1 + 1):
                if u >= 0.0 and v >= 0.0 and u + v <= 1.0:
                    z = z0 + (z1 - z0) * u + (z2 - z0) * v
                    if z > zb[j, i]:
                        ok = True
                        if leaf:
                            w = 1.0 - u - v; tu = T[t, 0, 0] * w + T[t, 1, 0] * u + T[t, 2, 0] * v; tv = T[t, 0, 1] * w + T[t, 1, 1] * u + T[t, 2, 1] * v; ok = A[int(tv * ah) % ah, int(tu * aw) % aw] > 97
                        if ok: zb[j, i] = z; ib[j, i] = t; ub[j, i] = u; vb[j, i] = v
                u += dbx; v += dcx

@njit(fastmath=True, nogil=True, cache=True)
def _depth_only(X, Y, Z, F, M, T, A, S, zb):
    ah, aw = A.shape
    for t in range(F.shape[0]):
        a, b, c = F[t, 0], F[t, 1], F[t, 2]; x0, y0, x1, y1, x2, y2 = X[a], Y[a], X[b], Y[b], X[c], Y[c]
        i0 = int(math.ceil(min(x0, x1, x2) - 0.5)); i1 = int(math.floor(max(x0, x1, x2) - 0.5)); j0 = int(math.ceil(min(y0, y1, y2) - 0.5)); j1 = int(math.floor(max(y0, y1, y2) - 0.5))
        if i0 < 0: i0 = 0
        if j0 < 0: j0 = 0
        if i1 > S - 1: i1 = S - 1
        if j1 > S - 1: j1 = S - 1
        if i1 < i0 or j1 < j0: continue
        D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(D) < 1e-12: continue
        k = 1.0 / D; z0, z1, z2 = Z[a], Z[b], Z[c]; leaf = M[t] == 1; dbx = (y2 - y0) * k; dcx = -(y1 - y0) * k
        for j in range(j0, j1 + 1):
            py = j + 0.5 - y0; px = i0 + 0.5 - x0; u = (px * (y2 - y0) - (x2 - x0) * py) * k; v = ((x1 - x0) * py - px * (y1 - y0)) * k
            for i in range(i0, i1 + 1):
                if u >= 0.0 and v >= 0.0 and u + v <= 1.0:
                    z = z0 + (z1 - z0) * u + (z2 - z0) * v
                    if z > zb[j, i]:
                        ok = True
                        if leaf: w = 1.0 - u - v; tu = T[t, 0, 0] * w + T[t, 1, 0] * u + T[t, 2, 0] * v; tv = T[t, 0, 1] * w + T[t, 1, 1] * u + T[t, 2, 1] * v; ok = A[int(tv * ah) % ah, int(tu * aw) % aw] > 97
                        if ok: zb[j, i] = z
                u += dbx; v += dcx

def frame(d):
    """a viewer in the direction d: his right, his up"""
    d = np.asarray(d, float); d = d / np.linalg.norm(d); r = np.array([-d[1], d[0], 0.0]); n = np.linalg.norm(r); r = r / n if n > 1e-9 else np.array([1.0, 0, 0]); return r, np.cross(d, r), d

@njit(fastmath=True, nogil=True, cache=True, parallel=True)
def shadow_maps(V, F, M, T, A, dirs, R, U, S, E, out):
    """the tree's depth as seen from each direction: S x S over +-E"""
    for k in prange(dirs.shape[0]):
        n = V.shape[0]; X = np.empty(n, np.float32); Y = np.empty(n, np.float32); Z = np.empty(n, np.float32)
        for i in range(n):
            X[i] = (V[i, 0] * R[k, 0] + V[i, 1] * R[k, 1] + V[i, 2] * R[k, 2]) / E * 0.5 * S + 0.5 * S; Y[i] = (V[i, 0] * U[k, 0] + V[i, 1] * U[k, 1] + V[i, 2] * U[k, 2]) / E * 0.5 * S + 0.5 * S; Z[i] = V[i, 0] * dirs[k, 0] + V[i, 1] * dirs[k, 1] + V[i, 2] * dirs[k, 2]
        _depth_only(X, Y, Z, F, M, T, A, S, out[k])

@njit(fastmath=True, nogil=True, cache=True, parallel=True)
def visible(P, dirs, R, U, maps, E, bias, B, out):
    """for every point: the least-squares light it can see, as c0 + c1.L, from the depth maps. B (k,4): the fit's rows. out (n,4)"""
    S = maps.shape[1]; K = dirs.shape[0]
    for i in prange(P.shape[0]):
        a0 = a1 = a2 = a3 = 0.0
        for k in range(K):
            x = (P[i, 0] * R[k, 0] + P[i, 1] * R[k, 1] + P[i, 2] * R[k, 2]) / E * 0.5 * S + 0.5 * S; y = (P[i, 0] * U[k, 0] + P[i, 1] * U[k, 1] + P[i, 2] * U[k, 2]) / E * 0.5 * S + 0.5 * S; z = P[i, 0] * dirs[k, 0] + P[i, 1] * dirs[k, 1] + P[i, 2] * dirs[k, 2] + bias; x -= 0.5; y -= 0.5
            i0 = int(math.floor(x)); j0 = int(math.floor(y)); fx = x - i0; fy = y - j0; v = 0.0
            for dj in range(2):
                for di in range(2):
                    ii = i0 + di; jj = j0 + dj; w = (fx if di else 1 - fx) * (fy if dj else 1 - fy)
                    if ii < 0 or jj < 0 or ii >= S or jj >= S or maps[k, jj, ii] <= z: v += w
            a0 += B[k, 0] * v; a1 += B[k, 1] * v; a2 += B[k, 2] * v; a3 += B[k, 3] * v
        out[i, 0] = a0; out[i, 1] = a1; out[i, 2] = a2; out[i, 3] = a3

@njit(fastmath=True, nogil=True, cache=True)
def visible1(P, dirs, R, U, maps, E, bias, B, out):
    """for every point: the least-squares light it can see, as c0 + c1.L, from the depth maps. B (k,4): the fit's rows. out (n,4)"""
    S = maps.shape[1]; K = dirs.shape[0]
    for i in range(P.shape[0]):
        a0 = a1 = a2 = a3 = 0.0
        for k in range(K):
            x = (P[i, 0] * R[k, 0] + P[i, 1] * R[k, 1] + P[i, 2] * R[k, 2]) / E * 0.5 * S + 0.5 * S; y = (P[i, 0] * U[k, 0] + P[i, 1] * U[k, 1] + P[i, 2] * U[k, 2]) / E * 0.5 * S + 0.5 * S; z = P[i, 0] * dirs[k, 0] + P[i, 1] * dirs[k, 1] + P[i, 2] * dirs[k, 2] + bias; x -= 0.5; y -= 0.5
            i0 = int(math.floor(x)); j0 = int(math.floor(y)); fx = x - i0; fy = y - j0; v = 0.0
            for dj in range(2):
                for di in range(2):
                    ii = i0 + di; jj = j0 + dj; w = (fx if di else 1 - fx) * (fy if dj else 1 - fy)
                    if ii < 0 or jj < 0 or ii >= S or jj >= S or maps[k, jj, ii] <= z: v += w
            a0 += B[k, 0] * v; a1 += B[k, 1] * v; a2 += B[k, 2] * v; a3 += B[k, 3] * v
        out[i, 0] = a0; out[i, 1] = a1; out[i, 2] = a2; out[i, 3] = a3

def hemisphere(n):
    """n even directions over the upper half (a spiral), a little below the horizon too"""
    i = np.arange(n) + 0.5; z = 1 - i / n * 1.04; a = math.pi * (1 + 5 ** 0.5) * i; r = np.sqrt(np.maximum(0, 1 - z * z)); return np.stack([r * np.cos(a), r * np.sin(a), z], 1)
def frames(D):
    R, U = np.empty_like(D), np.empty_like(D)
    for i, d in enumerate(D): R[i], U[i], _ = frame(d)
    return R, U
def fit_rows(D): X = np.column_stack([np.ones(len(D)), D]); return np.linalg.pinv(X).T

class Tree:
    """one captured thing: its triangles about the middle of its height"""
    def __init__(s, V, F, N, M, T, W, A): s.V, s.F, s.N, s.M, s.T, s.W, s.A = V.astype(np.float32), F.astype(np.int32), N.astype(np.float32), M.astype(np.int8), T.astype(np.float32), W.astype(np.float32), A; s.lo, s.hi = s.V.min(0), s.V.max(0)
    def light(s, n=96, S=512, bias=0.06):
        """depth maps from all round, once; then how much light any point gets from anywhere"""
        s.E3 = float(np.linalg.norm(np.abs(s.V - s.mid).max(0))) * 1.02; s.D = hemisphere(n); s.Rk, s.Uk = frames(s.D); s.maps = np.full((n, S, S), -1e9, np.float32); s.S3, s.bias = S, bias
        shadow_maps((s.V - s.mid).astype(np.float32), s.F, s.M, s.T, s.A, s.D.astype(np.float32), s.Rk.astype(np.float32), s.Uk.astype(np.float32), S, s.E3, s.maps); s.B = fit_rows(s.D); s.D32, s.R32, s.U32, s.B32 = [q.astype(np.float32) for q in (s.D, s.Rk, s.Uk, s.B)]
    def see(s, P): o = np.empty((len(P), 4), np.float32); visible(P.astype(np.float32), s.D.astype(np.float32), s.Rk.astype(np.float32), s.Uk.astype(np.float32), s.maps, s.E3, s.bias, s.B.astype(np.float32), o); return o
    def see1(s, P): o = np.empty((len(P), 4), np.float32); visible1(P.astype(np.float32), s.D32, s.R32, s.U32, s.maps, s.E3, s.bias, s.B32, o); return o
    def look(s, d, S, E):
        """from the direction d over +-E about the middle: depth, triangle, barycentrics"""
        r, u, d = frame(d); P = s.V - s.mid; X = (P @ r / E * 0.5 * S + 0.5 * S).astype(np.float32); Y = (P @ u / E * 0.5 * S + 0.5 * S).astype(np.float32); Z = (P @ d).astype(np.float32); zb = np.full((S, S), -1e9, np.float32); ib = np.full((S, S), -1, np.int32); ub = np.zeros((S, S), np.float32); vb = np.zeros((S, S), np.float32); _zraster(X, Y, Z, s.F, s.M, s.T, s.A, S, zb, ib, ub, vb); return zb, ib, ub, vb, (r, u, d)
    def surface(s, d, S, E):
        """the visible points: mask, position about the middle, normal turned to the viewer, whiteness"""
        zb, ib, ub, vb, (r, u, d) = s.look(d, S, E); ok = ib >= 0; t = ib[ok]; f = s.F[t]; a, b = ub[ok][:, None], vb[ok][:, None]; c = 1 - a - b; P = s.V[f[:, 0]] * c + s.V[f[:, 1]] * a + s.V[f[:, 2]] * b - s.mid; N = s.N[f[:, 0]] * c + s.N[f[:, 1]] * a + s.N[f[:, 2]] * b; N /= np.linalg.norm(N, axis=1)[:, None] + 1e-9; m = s.M[t]; W = (s.W[f[:, 0]][:, None] * c + s.W[f[:, 1]][:, None] * a + s.W[f[:, 2]][:, None] * b)[:, 0]
        fn = np.cross(s.V[f[:, 1]] - s.V[f[:, 0]], s.V[f[:, 2]] - s.V[f[:, 0]]); fn /= np.linalg.norm(fn, axis=1)[:, None] + 1e-12; lf = m == 1; g = fn[lf]; g *= np.where(g @ d < 0, -1.0, 1.0)[:, None]; q = P[lf] + s.mid; h = s.hi[2]; dome = np.stack([q[:, 0], q[:, 1], (q[:, 2] - h * 0.35) * 0.35 + 0.4], 1); dome /= np.linalg.norm(dome, axis=1)[:, None] + 1e-9; g = g * 0.34 + dome * 0.66; N[lf] = g / (np.linalg.norm(g, axis=1)[:, None] + 1e-9)
        k = N @ d; low = k < 0.02; N[low] += d * (0.02 - k[low])[:, None]; N[low] /= np.linalg.norm(N[low], axis=1)[:, None]; return ok, P, N.astype(np.float32), W, m, zb

def smooth_normals(V, F):
    k = np.round(V * 1e4).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); n = inv.max() + 1; N = np.stack([np.bincount(inv[F].ravel(), np.repeat(fn[:, i], 3), n) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-12; return N[inv].astype(np.float32)

def load(name, mid=None):
    """data/src_<name>.npz -> Tree. Whiteness: snow 1; needles a little rime; bark what lies on its upper side"""
    d = np.load(os.path.join(DATA, 'src_%s.npz' % name)); V, F, N, M, T, W, n = [], [], [], [], [], [], 0; A = np.full((4, 4), 255, np.uint8); R = np.random.RandomState(5)
    for k, m in (('bark', 0), ('leaf', 1), ('snow', 2)):
        if k + '_v' not in d.files: continue
        v, f = d[k + '_v'], d[k + '_f']; nr = d[k + '_n'] if k + '_n' in d.files else smooth_normals(v, f); V.append(v); F.append(f + n); N.append(nr); M.append(np.full(len(f), m)); T.append(d[k + '_uv'] if k + '_uv' in d.files else np.zeros((len(f), 3, 2), np.float32)); n += len(v)
        if m == 1: A = np.load(os.path.join(DATA, str(d['leaf_pic'])))[:, :, 3]; W.append(np.clip(0.07 + 0.05 * R.normal(size=len(v)), 0, 1))
        elif m == 0: W.append(d['bark_w'] if 'bark_w' in d.files else np.clip((nr[:, 2] - 0.30) / 0.5, 0, 1) * 0.55)
        else: W.append(np.full(len(v), 1.0))
    t = Tree(np.concatenate(V), np.concatenate(F), np.concatenate(N), np.concatenate(M), np.concatenate(T), np.concatenate(W), A); keep = t.V[t.F][..., 2].min(1) > -0.25; t.F, t.M, t.T = t.F[keep], t.M[keep], t.T[keep]; lo = max(t.V[t.F].min((0, 1))[2], float(d['ground']) if 'ground' in d.files else 0.0); t.ground = lo; t.mid = np.array([0.0, 0.0, (lo + t.V[:, 2].max()) / 2]) if mid is None else np.asarray(mid, float); t.name = name; return t
def rime(t):
    """once its light is known: the needles that lie open to the sky carry a dusting too"""
    lf = np.unique(t.F[t.M == 1])
    if not len(lf): return
    R = np.random.RandomState(6); P = t.V[lf] - t.mid; c = t.see(P + np.array([0, 0, 0.05], np.float32)); up = c[:, 0] + 0.8 * c[:, 3]; q = t.V[lf]; n = np.sin(q[:, 0] * 7.3 + 2 * np.sin(q[:, 2] * 5.1)) * np.sin(q[:, 1] * 6.7 + q[:, 2] * 3) ; k = np.clip((up + 0.18 * n + 0.10 * R.normal(size=len(lf)) - 0.42) / 0.5, 0, 1); t.W[lf] = 0.05 + 0.46 * k * k * (3 - 2 * k)
def srgb(v): v = np.clip(v, 0, 1); return np.where(v < 0.0031308, 12.92 * v, 1.055 * v ** (1 / 2.4) - 0.055)
@njit(fastmath=True, nogil=True, cache=True)
def resolve(V, F, N, M, W, FN, mid, top, r, u, d, zb, ib, ub, vb, ss, a, c, st, Pp, Np, Pt):
    """the samples of one view gathered into its tile: a coverage, c (whiteness, normal right, normal up); every st-th sample kept as a point (Pp, Np, its place Pt). -> how many points"""
    S = zb.shape[0]; n = 0; k2 = 1.0 / (ss * ss)
    for j in range(S):
        for i in range(S):
            t = ib[j, i]
            if t < 0: continue
            p, q = ub[j, i], vb[j, i]; o = 1.0 - p - q; A, B, C = F[t, 0], F[t, 1], F[t, 2]; w = W[A] * o + W[B] * p + W[C] * q; x = V[A, 0] * o + V[B, 0] * p + V[C, 0] * q; y = V[A, 1] * o + V[B, 1] * p + V[C, 1] * q; z = V[A, 2] * o + V[B, 2] * p + V[C, 2] * q
            if M[t] == 1:
                gx, gy, gz = FN[t, 0], FN[t, 1], FN[t, 2]; s = 1.0 if gx * d[0] + gy * d[1] + gz * d[2] >= 0 else -1.0; hz = (z - top * 0.35) * 0.35 + 0.4; hl = 1.0 / math.sqrt(x * x + y * y + hz * hz + 1e-9); nx = gx * s * 0.34 + x * hl * 0.66; ny = gy * s * 0.34 + y * hl * 0.66; nz = gz * s * 0.34 + hz * hl * 0.66
            else: nx = N[A, 0] * o + N[B, 0] * p + N[C, 0] * q; ny = N[A, 1] * o + N[B, 1] * p + N[C, 1] * q; nz = N[A, 2] * o + N[B, 2] * p + N[C, 2] * q
            l = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz + 1e-12); nx *= l; ny *= l; nz *= l; k = nx * d[0] + ny * d[1] + nz * d[2]
            if k < 0.02: k = 0.02 - k; nx += d[0] * k; ny += d[1] * k; nz += d[2] * k; l = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz + 1e-12); nx *= l; ny *= l; nz *= l
            J, I = j // ss, i // ss; a[J, I] += k2; c[J, I, 0] += w * k2; c[J, I, 1] += (nx * r[0] + ny * r[1] + nz * r[2]) * k2; c[J, I, 2] += (nx * u[0] + ny * u[1] + nz * u[2]) * k2
            if j % st == st // 2 and i % st == st // 2: Pp[n, 0] = x - mid[0]; Pp[n, 1] = y - mid[1]; Pp[n, 2] = z - mid[2]; Np[n, 0] = nx; Np[n, 1] = ny; Np[n, 2] = nz; Pt[n, 0] = j // st; Pt[n, 1] = i // st; n += 1
    return n
def face_normals(V, F): n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return (n / (np.linalg.norm(n, axis=1)[:, None] + 1e-12)).astype(np.float32)
@njit(fastmath=True, nogil=True, cache=True, parallel=True)
def answer(P, Nn, W, thru, dirs, R, U, maps, E, bias, B, out):
    """for every point: what it gives back of a light from any side of the sky (its own slope, the boughs between, a little through the snow), least squares, as t0 + t1.L.  out (n,8): the white part (whiteness x answer) and the whole answer"""
    S = maps.shape[1]; K = dirs.shape[0]
    for i in prange(P.shape[0]):
        a0 = a1 = a2 = a3 = 0.0; x0, y0, z0 = P[i, 0], P[i, 1], P[i, 2]; n0, n1, n2 = Nn[i, 0], Nn[i, 1], Nn[i, 2]; g = thru * W[i]
        for k in range(K):
            c = n0 * dirs[k, 0] + n1 * dirs[k, 1] + n2 * dirs[k, 2]; c = c if c > 0 else -c * g
            if c < 0.01: continue
            x = (x0 * R[k, 0] + y0 * R[k, 1] + z0 * R[k, 2]) / E * 0.5 * S + 0.5 * S; y = (x0 * U[k, 0] + y0 * U[k, 1] + z0 * U[k, 2]) / E * 0.5 * S + 0.5 * S; z = x0 * dirs[k, 0] + y0 * dirs[k, 1] + z0 * dirs[k, 2] + bias; x -= 0.5; y -= 0.5
            i0 = int(math.floor(x)); j0 = int(math.floor(y)); fx = x - i0; fy = y - j0; v = 0.0
            for dj in range(2):
                for di in range(2):
                    ii = i0 + di; jj = j0 + dj; w = (fx if di else 1 - fx) * (fy if dj else 1 - fy)
                    if ii < 0 or jj < 0 or ii >= S or jj >= S or maps[k, jj, ii] <= z: v += w
            v *= c; a0 += B[k, 0] * v; a1 += B[k, 1] * v; a2 += B[k, 2] * v; a3 += B[k, 3] * v
        w = W[i]; out[i, 0] = a0 * w; out[i, 1] = a1 * w; out[i, 2] = a2 * w; out[i, 3] = a3 * w; out[i, 4] = a0; out[i, 5] = a1; out[i, 6] = a2; out[i, 7] = a3
