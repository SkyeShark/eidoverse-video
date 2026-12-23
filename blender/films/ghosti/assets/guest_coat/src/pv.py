"""pv.py: look at geometry without Blender or the GPU: smooth shaded, one low key light with a cast shadow, a cool fill. shot([(V, T, colour)], eye, at, lens, res) -> uint8 picture; sheet(pictures, path, cols)"""
import numpy as np, numba as nb
@nb.njit(fastmath=True, cache=True)
def _ras(P, Z, T, W, H, zb, ib, wb):
    for i in range(T.shape[0]):
        a, b, c = T[i]; za, z2, zc = Z[a], Z[b], Z[c]
        if za < .02 or z2 < .02 or zc < .02: continue
        ax, ay, bx, by, cx, cy = P[a, 0], P[a, 1], P[b, 0], P[b, 1], P[c, 0], P[c, 1]; ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(ar) < 1e-9: continue
        x0, x1, y0, y1 = max(0, int(min(ax, bx, cx))), min(W - 1, int(max(ax, bx, cx)) + 1), max(0, int(min(ay, by, cy))), min(H - 1, int(max(ay, by, cy)) + 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5; w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / ar; w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / ar; w2 = 1 - w0 - w1
                if w0 < 0 or w1 < 0 or w2 < 0: continue
                z = 1. / (w0 / za + w1 / z2 + w2 / zc)
                if z < zb[y, x]: zb[y, x] = z; ib[y, x] = i; wb[y, x, 0] = w0 * z / za; wb[y, x, 1] = w1 * z / z2; wb[y, x, 2] = w2 * z / zc
def cam(eye, at, up=(0, 0, 1)): eye, at, up = (np.asarray(q, float) for q in (eye, at, up)); f = at - eye; f /= np.linalg.norm(f); r = np.cross(f, up); r /= np.linalg.norm(r); return eye, np.stack([r, np.cross(r, f), f])
def _proj(V, eye, R, fx, res, ortho=False):
    q = (V - eye) @ R.T; z = q[:, 2]; k = fx if ortho else fx / np.maximum(z, 1e-6); return np.stack([res[0] / 2 + q[:, 0] * k, res[1] / 2 - q[:, 1] * k], 1), z
def shot(ms, eye, at, lens=50, res=(960, 540), up=(0, 0, 1), sun=(-.75, -.35, .32), key=(1.05, .92, .74), fill=(.42, .50, .66), R=None, ss=2, shadow=True, span=None):
    W, H = res[0] * ss, res[1] * ss; V = np.concatenate([np.asarray(m[0], float) for m in ms]); o = np.cumsum([0] + [len(m[0]) for m in ms[:-1]]); T = np.concatenate([np.asarray(m[1], np.int64) + k for m, k in zip(ms, o)]); C = np.concatenate([np.broadcast_to(np.asarray(m[2], float), (len(m[0]), 3)) for m in ms]); fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V); [np.add.at(N, T[:, i], fn) for i in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-15
    if R is None: eye, R = cam(eye, at, up)
    else: eye = np.asarray(eye, float)
    fx = lens / 36 * W; P, z = _proj(V, eye, R, fx, (W, H)); zb = np.full((H, W), 1e9); ib = np.full((H, W), -1, np.int64); wb = np.zeros((H, W, 3)); _ras(P, z, T, W, H, zb, ib, wb); hit = ib >= 0; t = T[ib[hit]]; w = wb[hit][:, :, None]; n = (N[t] * w).sum(1); p = (V[t] * w).sum(1); c = (C[t] * w).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; v = eye - p; v /= np.linalg.norm(v, axis=1, keepdims=True); s = (n * v).sum(1) < 0; n[s] *= -1; L = np.asarray(sun, float); L /= np.linalg.norm(L); d = np.clip((n @ L + .06) / 1.06, 0, 1); sh = np.ones(len(p))
    if shadow:
        ctr = np.asarray(at, float) if at is not None else p.mean(0); se, SR = cam(ctr + L * 3, ctr); B = 1400; sp = span or max(.25, 1.3 * np.linalg.norm(p - ctr, axis=1).max() if len(p) else .5); sp = min(sp, 1.2); k = B / (2 * sp); Q, sz = _proj(V, se, SR, k, (B, B), True); szb = np.full((B, B), 1e9); si = np.full((B, B), -1, np.int64); sw = np.zeros((B, B, 3)); _ras(Q, sz, T, B, B, szb, si, sw); q, qz = _proj(p + n * .0015, se, SR, k, (B, B), True); sh = np.zeros(len(p))
        for dx, dy in ((0, 0), (2, 1), (-1, 2), (-2, -1), (1, -2)): i, j = np.clip((q[:, 1] + dy).astype(int), 0, B - 1), np.clip((q[:, 0] + dx).astype(int), 0, B - 1); sh += (szb[i, j] > qz - .0025) / 5
    amb = .55 + .45 * n[:, 2]; rim = (1 - np.abs((n * v).sum(1))) ** 3 * .35; col = c * (np.asarray(key) * (d * sh * 2.3)[:, None] + np.asarray(fill) * (amb * .75 + rim)[:, None]); im = np.zeros((H, W, 3)) + np.array([.20, .23, .30]); im[hit] = col; im = im.reshape(res[1], ss, res[0], ss, 3).mean((1, 3)); im = im / (1 + im * .35) * 1.2; return (np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)
def label(im, t):
    import cv2; im = np.ascontiguousarray(im); cv2.putText(im, str(t), (8, 20), 0, .55, (255, 214, 90), 1, cv2.LINE_AA); return im
def sheet(ims, path, cols=3):
    import cv2; ims = list(ims) + [np.zeros_like(ims[0])] * (-len(ims) % cols); cv2.imwrite(path, np.vstack([np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)])[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
def fan(F):
    """polygons padded with -1 -> triangles, and the polygon each came from"""
    out, src = [], []
    for i, f in enumerate(F): f = [q for q in f if q >= 0]; f = [q for k, q in enumerate(f) if q != f[k - 1]]; [(out.append((f[0], f[k], f[k + 1])), src.append(i)) for k in range(1, len(f) - 1)]
    return np.array(out, np.int64), np.array(src)
