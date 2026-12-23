"""quick pictures without Blender: posed arrays -> the film's little z-buffer (film/flat.py)"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import os, sys, numpy as np, cv2
sys.path.append(GH + '/film')                         # (behind this folder: it has a cams.py of its own)
import flat
_go = None
def look(pos, at, up=(0, 0, 1)):
    f = np.array(at, float) - pos; f /= np.linalg.norm(f); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f); M = np.eye(4); M[0, :3], M[1, :3], M[2, :3] = r, u, -f; M[:3, 3] = -M[:3, :3] @ np.array(pos, float); return M
def grid_tris(n):
    i, j = np.meshgrid(np.arange(n - 1), np.arange(n - 1), indexing='ij'); a = (i * n + j).ravel(); return np.concatenate([np.stack([a, a + n, a + n + 1], 1), np.stack([a, a + n + 1, a + 1], 1)]).astype(np.int32)
def shot(parts, M, fov_mm=85, W=960, H=540, label=None, L=(-.55, -.45, .70)):
    """parts: [(verts, tris, colour or (m, 3) colours, glow)]"""
    global _go
    _go = _go or flat._raster(); V, T, C, off = [], [], [], 0
    for p in parts:
        v, t, c = p[:3]; g = p[3] if len(p) > 3 else 0.
        c = np.asarray(c, np.float32); c = np.repeat(c[None], len(t), 0) if c.ndim == 1 else c
        V.append(np.asarray(v, np.float32)); T.append(np.asarray(t, np.int32) + off); C.append(np.concatenate([c, np.full((len(t), 1), g, np.float32)], 1)); off += len(v)
    v, t, c = np.concatenate(V), np.concatenate(T).astype(np.int32), np.concatenate(C).astype(np.float32); fx = fov_mm / 36 * W; q = (v @ M[:3, :3].T + M[:3, 3]) * 10; z = -q[:, 2]; zz = np.maximum(z, 1e-3); P = np.stack([W / 2 + fx * q[:, 0] / zz, H / 2 - fx * q[:, 1] / zz], 1).astype(np.float32)
    a, b, d = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, d - a); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-15; eye = np.linalg.inv(M)[:3, 3]; f = ((eye - a) * n).sum(1) < 0; n[f] *= -1; L = np.array(L, np.float32); L /= np.linalg.norm(L)
    im = _go(P, z.astype(np.float32), t, c, n.astype(np.float32), W, H, L); u = (np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1].copy()
    if label: cv2.putText(u, str(label), (8, H - 10), 0, .6, (90, 200, 255), 1, cv2.LINE_AA)
    return u
def sheet(ims, path, cols=6, w=400):
    h = int(w * ims[0].shape[0] / ims[0].shape[1]); ims = [cv2.resize(i, (w, h), interpolation=cv2.INTER_AREA) for i in ims]; ims += [np.zeros_like(ims[0])] * (-len(ims) % cols); cv2.imwrite(path, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]), [cv2.IMWRITE_JPEG_QUALITY, 90]); print(path)
def ground(s=.5, z=0): return (np.array([(-s, -s, z), (s, -s, z), (s, s, z), (-s, s, z)]), np.array([(0, 1, 2), (0, 2, 3)]), (.30, .17, .08))
