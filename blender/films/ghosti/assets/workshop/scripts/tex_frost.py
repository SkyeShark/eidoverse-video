"""frost ferns for six window panes (3 x 2 cells): tex/frost_mask.png (R how much, G how thick), tex/frost_normal.png.
Grown as they grow: from the corners and the bottom edge, each frond a curling stem with barbs, each barb with its own,
stopping where another frond already stands. Seen beside refs/frost_ov3.jpg."""
import math, os
import cv2
import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'tex')
CW, CH = 1365, 2048                     # a cell: 0.208 x 0.306 m, 6.6 px a millimetre
PX = CW / 208.0


def fbm(h, w, s, g, oct=5):
    out = np.zeros((h, w), np.float32); a = 1.0; t = 0
    for o in range(oct):
        n = g.normal(size=(max(2, int(h / s) + 3), max(2, int(w / s) + 3))).astype(np.float32)
        out += a * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC); t += a * a; a *= 0.55; s = max(2.0, s / 2)
    return out / math.sqrt(t)


def frond(img, occ, x, y, ang, L, curl, g, w0, lev=0):
    """one stem in mm steps; barbs left and right, longest a quarter of the way up; returns where it ended"""
    step = 0.9 if lev == 0 else 0.7
    n = int(L / step)
    side = g.uniform(0.85, 1.05)
    barb = g.uniform(math.radians(48), math.radians(62))
    asym = g.uniform(0.45, 1.0), g.uniform(0.45, 1.0)
    px, py = x, y
    todo = []
    for i in range(n):
        t = i / n
        ang += curl * step * (0.4 + 1.6 * t)
        nx, ny = px + math.cos(ang) * step, py + math.sin(ang) * step
        ix, iy = int(nx * PX), int(ny * PX)
        if not (0 <= ix < CW and 0 <= iy < CH):
            break
        if lev == 0 and i > 6 and occ[iy, ix] > 120 and g.random() < .5:
            break
        cv2.line(img, (int(px * PX * 16), int(py * PX * 16)), (int(nx * PX * 16), int(ny * PX * 16)), int(255 * (1 - 0.35 * t)), max(1, int(round(w0 * (1 - 0.75 * t) * PX))), cv2.LINE_AA, 4)
        env = min(1.0, (t + 0.04) * 7) * (1 - t) ** 0.85 if t < 0.98 else 0
        ln = L * (0.40 if lev == 0 else 0.34) * env * side
        if ln > 0.6 and i % (3 if lev == 0 else 2) == 0:
            for k, s in enumerate((-1, 1)):
                if lev < 2:
                    todo.append((nx, ny, ang + s * barb * g.uniform(0.93, 1.07), ln * asym[k] * g.uniform(0.75, 1.1), -s * 0.012 / max(0.35, ln / 14) * 0.6 + curl * 0.8))
        px, py = nx, ny
    for (bx, by, ba, bl, bc) in todo:
        if lev < 2 and bl > (3.0 if lev == 0 else 5.0):
            frond(img, occ, bx, by, ba, bl, bc, g, w0 * 0.6, lev + 1)
        else:
            m = max(2, int(bl / 0.8)); ax, ay = bx, by; a = ba
            for q in range(m):
                a += bc * 0.8
                cx, cy = ax + math.cos(a) * bl / m, ay + math.sin(a) * bl / m
                cv2.line(img, (int(ax * PX * 16), int(ay * PX * 16)), (int(cx * PX * 16), int(cy * PX * 16)), int(230 * (1 - 0.6 * q / m)), 1, cv2.LINE_AA, 4)
                ax, ay = cx, cy
    return px, py


def cell(seed, amount):
    g = np.random.default_rng(seed)
    img = np.zeros((CH, CW), np.uint8)
    W, H = 208.0, CH / PX
    # where fronds start: the corners most, the bottom edge, a few up the sides
    starts = []
    for q_ in range(int(118 * amount)):
        r = g.random()
        small = q_ > 26 * amount
        if r < (0.40 if small else 0.80):
            cx, cy = g.choice((0.0, W)), g.choice((0.0, H), p=(0.30, 0.70))
            d = abs(g.normal(0, 34))
            if g.random() < 0.5:
                x, y = abs(cx - d), cy
            else:
                x, y = cx, abs(cy - d)
        elif r < (0.70 if small else 0.93):
            x, y = g.uniform(0, W), H
        else:
            x, y = g.choice((0.0, W)), g.uniform(0, H)
        inx, iny = (W / 2 - x), (H / 2 - y)
        starts.append((x, y, math.atan2(iny, inx) + g.normal(0, 0.75 if small else 0.5), (g.gamma(3.0, 5.0) + 5) if small else (g.gamma(5.0, 11.0) * (0.6 + 0.5 * amount) + 14)))
    starts.sort(key=lambda s: -s[3])
    occ = np.zeros((CH, CW), np.uint8)
    for (x, y, a, L) in starts:
        lay = np.zeros_like(img)
        frond(lay, occ, min(max(x, 0.3), W - 0.3), min(max(y, 0.3), H - 0.3), a, min(L, 125), g.normal(0, 0.026 if L < 45 else 0.013), g, g.uniform(0.28, 0.5))
        occ = np.maximum(occ, cv2.dilate(lay, np.ones((5, 5), np.uint8)))
        img = np.maximum(img, lay)
    # the granular rim: thick where glass meets wood, ragged inside
    yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
    dl, dr, dt, db = xx / PX, (CW - xx) / PX, yy / PX, (CH - yy) / PX
    n1 = fbm(CH, CW, 260, g); n2 = fbm(CH, CW, 34, g); n3 = fbm(CH, CW, 7, g, 3)
    lim = (4.5 + 3.5 * n1 + 2.5 * n2) * (0.65 + 0.6 * amount)
    corner = np.exp(-np.hypot(np.minimum(dl, dr), db) / 24) * 30 * amount + np.exp(-np.hypot(np.minimum(dl, dr), dt) / 18) * 12 * amount
    lim = np.maximum(0.5, lim + corner)
    d = np.minimum(np.minimum(dl, dr), np.minimum(dt * 1.25, db * 0.62))
    rim = np.clip((lim - d) / (0.35 * lim + 0.6), 0, 1)
    rim = np.clip(rim * (0.72 + 0.34 * n3), 0, 1) ** 0.8
    fern = img.astype(np.float32) / 255
    mist = np.clip(gaussian_filter(fern, 9) * 0.35, 0, 0.25)
    a = np.clip(np.maximum(np.maximum(fern * 0.86, rim * 0.93), mist * np.clip(.6 + .5 * n2, 0, 1)), 0, 1)
    hgt = np.clip(fern * 0.8 + rim * (0.55 + 0.22 * n3 + 0.1 * n2), 0, 1.4)
    return a, hgt


def main():
    A = np.zeros((CH * 2, CW * 3), np.float32); Hh = np.zeros_like(A)
    for k, (s, am) in enumerate(((3, 0.95), (14, 0.60), (25, 0.75), (36, 1.25), (47, 0.50), (58, 0.85))):
        a, h = cell(s, am)
        r, c = 1 - k // 3, k % 3                                   # (cell row 0 is the picture's bottom: v runs up)
        A[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW] = a
        Hh[r * CH:(r + 1) * CH, c * CW:(c + 1) * CW] = h
        print('cell', k, round(float(a.mean()), 3), flush=True)
    rgb = np.stack([np.zeros_like(A), np.clip(Hh / 1.4, 0, 1), A], -1)          # cv2 writes BGR
    cv2.imwrite(os.path.join(OUT, 'frost_mask.png'), (rgb * 255).astype(np.uint8))
    hs = gaussian_filter(Hh, 0.9)
    gx, gy = cv2.Sobel(hs, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(hs, cv2.CV_32F, 0, 1, ksize=3) / 8
    k = 5.5
    n = np.stack([-gx * k, gy * k, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    nb = ((n * 0.5 + 0.5) * 255).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, 'frost_normal.png'), nb[..., ::-1])
    pv = np.full((*A.shape, 3), (38, 24, 14), np.float32)
    lit = np.clip(0.55 + 0.9 * (n[..., 1] * 0.6 - n[..., 0] * 0.4), 0.2, 1.3)[..., None]
    pv = pv * (1 - A[..., None]) + np.array((245, 228, 210)) * lit * A[..., None]
    cv2.imwrite(os.path.join(OUT, '_frost_preview.jpg'), cv2.resize(np.clip(pv, 0, 255).astype(np.uint8), None, fx=0.4, fy=0.4, interpolation=cv2.INTER_AREA))


main()
