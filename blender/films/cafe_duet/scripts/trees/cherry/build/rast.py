"""System Python (numba): a small orthographic rasteriser and a sky-visibility solver. The card pages and the impostor sheets are both captured with it.
A soup: V (n,3) points, F (m,3) triangles, UV (n,2), M (m,) 0 = solid, 1 = cut out by the alpha page A (row 0 at the bottom, uint8)."""
import numpy as np, math
from numba import njit, prange, set_num_threads

@njit(fastmath=True, nogil=True, cache=True)
def _hash(i, j, t):
    h = (i * 374761393 + j * 668265263 + t * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1103515245) & 0xffffffff; return ((h ^ (h >> 16)) & 1023) / 1023.0

@njit(fastmath=True, nogil=True, cache=True)
def zraster(X, Y, Z, F, M, UV, A, W, H, zb, ib, ub, vb, dither, cull):
    """W x H picture; X Y in pixels, Z toward the viewer. The nearest triangle of every sample; cards are cut by their page (dither 1: a random cut, so that half cover stays half cover)
    cull (3,) direction toward the viewer: cards seen on edge fade as they do in the shader (0 0 0: off)"""
    ah, aw = A.shape
    for t in range(F.shape[0]):
        a, b, c = F[t, 0], F[t, 1], F[t, 2]; x0, y0, x1, y1, x2, y2 = X[a], Y[a], X[b], Y[b], X[c], Y[c]
        i0 = max(int(math.ceil(min(x0, x1, x2) - 0.5)), 0); i1 = min(int(math.floor(max(x0, x1, x2) - 0.5)), W - 1); j0 = max(int(math.ceil(min(y0, y1, y2) - 0.5)), 0); j1 = min(int(math.floor(max(y0, y1, y2) - 0.5)), H - 1)
        if i1 < i0 or j1 < j0: continue
        D = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(D) < 1e-12: continue
        k = 1.0 / D; z0, z1, z2 = Z[a], Z[b], Z[c]; leaf = M[t] == 1; dbx = (y2 - y0) * k; dcx = -(y1 - y0) * k; fade = 1.0
        if leaf and cull > 0:                                                    # |cos| between the card and the view, from the slope of its depth
            gx = (z1 - z0) * dbx + (z2 - z0) * dcx; gy = (z1 - z0) * (-(x2 - x0) * k) + (z2 - z0) * ((x1 - x0) * k); co = 1.0 / math.sqrt(1.0 + (gx * gx + gy * gy) * cull * cull); fade = min(max((co - 0.10) / 0.28, 0.0), 1.0); fade = fade * fade * (3 - 2 * fade)
            if fade <= 0.0: continue
        for j in range(j0, j1 + 1):
            py = j + 0.5 - y0; px = i0 + 0.5 - x0; u = (px * (y2 - y0) - (x2 - x0) * py) * k; v = ((x1 - x0) * py - px * (y1 - y0)) * k
            for i in range(i0, i1 + 1):
                if u >= 0.0 and v >= 0.0 and u + v <= 1.0:
                    z = z0 + (z1 - z0) * u + (z2 - z0) * v
                    if z > zb[j, i]:
                        ok = True
                        if leaf:
                            w = 1.0 - u - v; tu = UV[a, 0] * w + UV[b, 0] * u + UV[c, 0] * v; tv = UV[a, 1] * w + UV[b, 1] * u + UV[c, 1] * v; q = A[int(tv * ah) % ah, int(tu * aw) % aw] / 255.0 * fade
                            ok = q > (0.04 + 0.92 * _hash(i, j, t) if dither else 0.40)
                        if ok: zb[j, i] = z; ib[j, i] = t; ub[j, i] = u; vb[j, i] = v
                u += dbx; v += dcx

def frame(d):
    """a viewer in the direction d: his right, his up"""
    d = np.asarray(d, float); d = d / np.linalg.norm(d); r = np.array([-d[1], d[0], 0.0]); n = np.linalg.norm(r); r = r / n if n > 1e-9 else np.array([1.0, 0, 0]); return r, np.cross(d, r), d
def sphere(n, low=-1.0):
    """n even directions over the sphere (a spiral), down to z = low"""
    i = np.arange(n) + 0.5; z = 1 - i / n * (1 - low); a = math.pi * (1 + 5 ** 0.5) * i; r = np.sqrt(np.maximum(0, 1 - z * z)); return np.stack([r * np.cos(a), r * np.sin(a), z], 1)
def frames(D):
    R, U = np.empty_like(D), np.empty_like(D)
    for i, d in enumerate(D): R[i], U[i], _ = frame(d)
    return R, U

@njit(fastmath=True, nogil=True, cache=True, parallel=True)
def shadow_maps(V, F, M, UV, A, D, R, U, S, E, out):
    """depth as seen from each direction: S x S over +-E"""
    for k in prange(D.shape[0]):
        n = V.shape[0]; X = np.empty(n, np.float32); Y = np.empty(n, np.float32); Z = np.empty(n, np.float32); ib = np.empty((S, S), np.int32); ub = np.empty((S, S), np.float32); vb = np.empty((S, S), np.float32)
        for i in range(n):
            X[i] = (V[i, 0] * R[k, 0] + V[i, 1] * R[k, 1] + V[i, 2] * R[k, 2]) / E * 0.5 * S + 0.5 * S; Y[i] = (V[i, 0] * U[k, 0] + V[i, 1] * U[k, 1] + V[i, 2] * U[k, 2]) / E * 0.5 * S + 0.5 * S; Z[i] = V[i, 0] * D[k, 0] + V[i, 1] * D[k, 1] + V[i, 2] * D[k, 2]
        zraster(X, Y, Z, F, M, UV, A, S, S, out[k], ib, ub, vb, 0, 0.0)

@njit(fastmath=True, nogil=True, cache=True)
def _vis(px, py, pz, D, R, U, maps, E, bias, k):
    S = maps.shape[1]; x = (px * R[k, 0] + py * R[k, 1] + pz * R[k, 2]) / E * 0.5 * S + 0.5 * S - 0.5; y = (px * U[k, 0] + py * U[k, 1] + pz * U[k, 2]) / E * 0.5 * S + 0.5 * S - 0.5; z = px * D[k, 0] + py * D[k, 1] + pz * D[k, 2] + bias
    i0 = int(math.floor(x)); j0 = int(math.floor(y)); fx = x - i0; fy = y - j0; v = 0.0
    for dj in range(2):
        for di in range(2):
            ii = i0 + di; jj = j0 + dj; w = (fx if di else 1 - fx) * (fy if dj else 1 - fy)
            if ii < 0 or jj < 0 or ii >= S or jj >= S or maps[k, jj, ii] <= z: v += w
    return v

@njit(fastmath=True, nogil=True, cache=True, parallel=True)
def openness(P, D, R, U, maps, E, bias, out):
    """for every point: how much of the sphere it sees (mean), and the open side (vector). out (n,4)"""
    K = D.shape[0]
    for i in prange(P.shape[0]):
        a = bx = by = bz = 0.0
        for k in range(K): v = _vis(P[i, 0], P[i, 1], P[i, 2], D, R, U, maps, E, bias, k); a += v; bx += v * D[k, 0]; by += v * D[k, 1]; bz += v * D[k, 2]
        out[i, 0] = a / K; out[i, 1] = bx * 3 / K; out[i, 2] = by * 3 / K; out[i, 3] = bz * 3 / K

@njit(fastmath=True, nogil=True, cache=True)
def answer(P, N, T, D, R, U, maps, E, bias, step, out):
    """for every point: the light it gives back toward the viewer from every side of the sphere, its own slope and the boughs between counted, as ONE lobe: out[:3] = t with answer(L) ~ max(t.L, 0) (a free point: t = its normal);
    out[3] = the same for light that comes through it from behind"""
    K = D.shape[0]; g = 6.0 / K * step
    for i in range(P.shape[0]):
        n0, n1, n2 = N[i, 0], N[i, 1], N[i, 2]; a = b = c = q = 0.0
        for k in range(i % step, K, step):
            co = n0 * D[k, 0] + n1 * D[k, 1] + n2 * D[k, 2]
            if abs(co) < 0.02 or (co < 0 and T[i] <= 0): continue
            v = _vis(P[i, 0] + n0 * (bias if co > 0 else -bias), P[i, 1] + n1 * (bias if co > 0 else -bias), P[i, 2] + n2 * (bias if co > 0 else -bias), D, R, U, maps, E, bias * 0.5, k)
            if co > 0: v *= co; a += v * D[k, 0]; b += v * D[k, 1]; c += v * D[k, 2]
            else: q += (0.35 + 0.65 * v) * co * co                               # light from behind sifts through the boughs
        out[i, 0] = a * g; out[i, 1] = b * g; out[i, 2] = c * g; out[i, 3] = q * g * T[i]

class Soup:
    """one thing to look at: its triangles about its middle"""
    def __init__(s, V, F, UV=None, M=None, A=None, mid=None):
        s.V = np.asarray(V, np.float32); s.F = np.asarray(F, np.int32); s.UV = np.zeros((len(V), 2), np.float32) if UV is None else np.asarray(UV, np.float32); s.M = np.zeros(len(F), np.int8) if M is None else np.asarray(M, np.int8); s.A = np.full((2, 2), 255, np.uint8) if A is None else A
        u = s.V[np.unique(s.F)]; s.lo, s.hi = u.min(0), u.max(0); s.mid = ((s.lo + s.hi) / 2 if mid is None else np.asarray(mid)).astype(np.float32); s.Q = s.V - s.mid
    def light(s, n=96, S=512, low=-1.0):
        s.E3 = float(np.linalg.norm(s.V[np.unique(s.F)] - s.mid, axis=1).max()) * 1.02; D = sphere(n, low); R, U = frames(D); s.D, s.R, s.U = [q.astype(np.float32) for q in (D, R, U)]; s.maps = np.full((n, S, S), -1e9, np.float32); shadow_maps(s.Q.astype(np.float32), s.F, s.M, s.UV, s.A, s.D, s.R, s.U, S, s.E3, s.maps); return s
    def open_at(s, P, bias): o = np.empty((len(P), 4), np.float32); openness((np.asarray(P, np.float32) - s.mid).astype(np.float32), s.D, s.R, s.U, s.maps, s.E3, bias, o); return o
    def look(s, d, W, H, x0, x1, y0, y1, dither=1, cull=1, c=None, ru=None):
        """from the direction d (or the axes ru), the window x0..x1, y0..y1 about the middle -> depth, triangle, barycentrics, (r, u, d)"""
        r, u, d = frame(d) if ru is None else ru; P = s.Q if c is None else s.V - np.asarray(c, np.float32); sx, sy = W / (x1 - x0), H / (y1 - y0); X = ((P @ r - x0) * sx).astype(np.float32); Y = ((P @ u - y0) * sy).astype(np.float32); Z = (P @ d).astype(np.float32); zb = np.full((H, W), -1e9, np.float32); ib = np.full((H, W), -1, np.int32); ub = np.zeros((H, W), np.float32); vb = np.zeros((H, W), np.float32)
        zraster(X, Y, Z, s.F, s.M, s.UV, s.A, W, H, zb, ib, ub, vb, dither, float(sx) if cull else 0.0); return zb, ib, ub, vb, (r, u, d)
def at(s, C, t, a, b):
    """a per-vertex quantity at the samples"""
    f = s.F[t]; w = 1 - a - b; C = np.asarray(C); return C[f[:, 0]] * w[:, None] + C[f[:, 1]] * a[:, None] + C[f[:, 2]] * b[:, None] if C.ndim > 1 else C[f[:, 0]] * w + C[f[:, 1]] * a + C[f[:, 2]] * b
def srgb(v): v = np.clip(v, 0, 1); return np.where(v < 0.0031308, 12.92 * v, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - 0.055)
def linear(v): v = np.asarray(v, float); return np.where(v < 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
def fill(C, A, least=0.02):
    """colour past the edge of what is covered: holes take the mean of what lies about them, from near to far (any size)"""
    h, w = A.shape; n = 1 << int(math.ceil(math.log2(max(h, w)))); c = np.zeros((n, n, C.shape[2]), np.float32); a = np.zeros((n, n), np.float32); c[:h, :w] = C * A[..., None]; a[:h, :w] = A; P = [(c, a)]
    while P[-1][1].shape[0] > 1: c, a = P[-1]; q = a.shape[0] // 2; P.append((c.reshape(q, 2, q, 2, -1).sum((1, 3)), a.reshape(q, 2, q, 2).sum((1, 3))))
    c, a = P[-1]; g = c / np.maximum(a, 1e-6)[..., None]
    for c, a in P[-2::-1]: g = np.repeat(np.repeat(g, 2, 0), 2, 1); k = np.clip(a / least, 0, 1)[..., None]; g = g * (1 - k) + k * c / np.maximum(a, 1e-6)[..., None]
    return g[:h, :w]
