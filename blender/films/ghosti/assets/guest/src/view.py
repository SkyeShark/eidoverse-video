"""view.py: look at geometry without Blender: view([(V, T, C)], eye, at, lens, path)"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import sys, os, numpy as np
sys.path.insert(0, GH + '/film')
from flat import _raster
_go = None
def tri(F, S=None):
    """faces (lists) -> triangles, and the face each came from"""
    T, I = [], []
    for i, f in enumerate(F):
        f = [q for k, q in enumerate(f) if q != f[k - 1]]
        for k in range(1, len(f) - 1): T.append((f[0], f[k], f[k + 1])); I.append(i)
    return np.array(T, np.int64), np.array(I)
def view(ms, eye, at, lens=50, res=(960, 720), path=None, light=(-.35, -.55, .76), up=(0, 0, 1), near=.05):
    global _go; _go = _go or _raster(); import cv2
    V = np.concatenate([m[0] for m in ms]).astype(np.float32); off = np.cumsum([0] + [len(m[0]) for m in ms[:-1]]); T = np.concatenate([m[1] + o for m, o in zip(ms, off)]); C = np.concatenate([np.broadcast_to(np.asarray(m[2], np.float32), (len(m[1]), np.shape(m[2])[-1])) for m in ms]).astype(np.float32)
    if C.shape[1] == 3: C = np.concatenate([C, np.zeros((len(C), 1), np.float32)], 1)
    eye, at, up = (np.asarray(q, float) for q in (eye, at, up)); f = at - eye; f /= np.linalg.norm(f); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f); q = V - eye; s = max(np.linalg.norm(at - eye), 1e-6)
    x, y, z = q @ r, q @ u, q @ f; fx = lens / 36 * res[0]; zz = np.maximum(z, 1e-6); P = np.stack([res[0] / 2 + fx * x / zz, res[1] / 2 - fx * y / zz], 1).astype(np.float32); Z = (z / s).astype(np.float32)
    a, b, d = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b - a, d - a); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; g = ((eye - a) * n).sum(1) < 0; n[g] *= -1; L = np.asarray(light, np.float32); L = L / np.linalg.norm(L)
    im = _go(P, Z, T, C, n.astype(np.float32), res[0], res[1], L.astype(np.float32)); im = (np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)
    if path: cv2.imwrite(path, im[..., ::-1])
    return im
def sheet(ims, path, cols=3):
    import cv2; ims = list(ims) + [np.zeros_like(ims[0])] * (-len(ims) % cols); cv2.imwrite(path, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)])[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
def capsule_mesh(c, n=20, m=7):
    a, b, ra, rb = c[:3], c[3:6], c[6], c[7]; d = b - a; L = np.linalg.norm(d) + 1e-9; d = d / L; u = np.cross(d, (1, 0, 0) if abs(d[0]) < .9 else (0, 1, 0)); u /= np.linalg.norm(u); v = np.cross(d, u); R = []
    for q in np.linspace(-np.pi / 2, 0, m): R.append((a + d * np.sin(q) * ra, np.cos(q) * ra))
    for q in np.linspace(0, np.pi / 2, m): R.append((b + d * np.sin(q) * rb, np.cos(q) * rb))
    t = np.linspace(0, 2 * np.pi, n, endpoint=False); V = np.concatenate([c0 + r * (np.cos(t)[:, None] * u + np.sin(t)[:, None] * v) for c0, r in R]); T = []
    for i in range(len(R) - 1):
        for j in range(n): p, q = i * n + j, i * n + (j + 1) % n; T += [(p, q, q + n), (p, q + n, p + n)]
    return V, np.array(T)
