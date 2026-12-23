"""the word nobody has heard: pressed into a sheet without ink, found by rubbing graphite over it. The path of the graphite is shared by my hand
(in Blender) and by the picture it leaves: art/word/sheet_h.png (the pressed letters and the paper's tooth), art/word/when.png (when the graphite first touches
each place, 0..1 over T0..T1), art/word/rubbed.jpg (the finished sheet, for the wall)"""
import math, os, sys
W_, H_ = .64, .30                                                          # the sheet, metres; letters: x-height .115
T0, T1 = 114.55, 117.50; N = 15; BLOCK = (.066, .017); KEYS = ((114.55, 0.0), (116.55, 12.5), (116.98, 12.6), (117.50, 15.0))                      # 'ghost' ... and then the i                          # nine strokes; the block's rubbing face
def path(t):
    """centre of the block on the sheet (x right, y up, metres from the middle), and how hard it presses 0..1"""
    s = 0.0
    for (a, p), (b, q) in zip(KEYS, KEYS[1:]):
        if t >= a: s = p + (q - p) * min(1.0, (t - a) / (b - a))
    s = min(s, N - 1e-6); k = min(N - 1, int(s)); v = s - k; e = v * v * (3 - 2 * v); y = (-1 if k % 2 == 0 else 1) * (-.112 + .224 * e) * -1 * (1 - .13 * math.sin(k * 2.1 + .4)) - .004; x = -.272 + .552 * (s - .35 * math.sin(2 * math.pi * s) / (2 * math.pi)) / N + .006 * math.sin(k * 1.7); return x, y, 1.0 if T0 <= t <= T1 and not 116.57 < t < 116.96 else 0.0
def turn(t):
    """how the stick is turned on the sheet (deg, + counter-clockwise), just as its strokes were drawn below (there y runs down, so the sign changes)"""
    return -(8 + 5 * math.sin(1499 * .02 * min(1.0, max(0.0, (t - T0) / (T1 - T0)))))
def relief():
    """the same pressed sheet in two layers: art/word/sheet_letters.png, only the letters, and art/word/sheet_tooth.png, only the paper; together they are sheet_h.png (same scale, same zero)"""
    import numpy as np, cv2, press as P
    R = os.path.join(os.path.dirname(P.HERE), 'art', 'word'); w, h = 3200, 1440; P.W, P.H, P.UP = w, h, w / W_ * .1; m = P.Form('black').add(P.word('ghosti', .955, .0, -.33)).mask(np.random.default_rng(1), 0); r = np.random.default_rng(3); n = lambda s: (lambda a: (a - a.mean()) / a.std())(cv2.GaussianBlur(r.normal(size=(h, w)).astype(np.float32), (0, 0), s)); fib = np.zeros((h, w), np.float32)
    for k in range(9000): x, y, a, L = r.uniform(0, w), r.uniform(0, h), r.uniform(0, np.pi), r.uniform(20, 120); t = np.linspace(-.5, .5, 7); b = r.normal(0, .5); p = np.stack([x + L * (t * np.cos(a) - b * t * t * np.sin(a)), y + L * (t * np.sin(a) + b * t * t * np.cos(a))], 1); cv2.polylines(fib, [np.round(p * 8).astype(np.int32)], False, float(r.choice([-1, 1]) * r.uniform(.2, 1)), 1, cv2.LINE_AA, 3)
    tooth = .55 * n(2.0) + .35 * n(1.0) + .5 * n(5) + 1.2 * cv2.GaussianBlur(fib, (0, 0), .8); tooth /= tooth.std(); press = cv2.GaussianBlur(m, (0, 0), 4.5); lip = np.clip(cv2.GaussianBlur(m, (0, 0), 14) - m, 0, 1); A, B = -1.0 * press + .22 * lip, .050 * tooth + .10 * n(140); im = lambda q: np.clip((q + 1.5) / 2.2 * 65535, 0, 65535).astype(np.uint16)
    was = cv2.imread(os.path.join(R, 'sheet_h.png'), -1).astype(float) / 65535 * 2.2 - 1.5; print('the two layers together differ from sheet_h.png by', round(float(np.abs(A + B - was).max()), 4), 'of 2.2 at most'); cv2.imwrite(os.path.join(R, 'sheet_letters.png'), im(A)); cv2.imwrite(os.path.join(R, 'sheet_tooth.png'), im(B))
if __name__ == '__main__' and sys.argv[1:] == ['relief']: relief()
elif __name__ == '__main__':
    import numpy as np, cv2, press as P
    R = os.path.join(os.path.dirname(P.HERE), 'art', 'word'); os.makedirs(R, exist_ok=True); w, h = 3200, 1440; px = w / W_
    P.W, P.H, P.UP = w, h, px * .1                                         # units of 10 cm
    f = P.Form('black').add(P.word('ghosti', .955, .0, -.33)); m = f.mask(np.random.default_rng(1), 0)
    r = np.random.default_rng(3); n = lambda s: (lambda a: (a - a.mean()) / a.std())(cv2.GaussianBlur(r.normal(size=(h, w)).astype(np.float32), (0, 0), s)); fib = np.zeros((h, w), np.float32)
    for k in range(9000): x, y, a, L = r.uniform(0, w), r.uniform(0, h), r.uniform(0, np.pi), r.uniform(20, 120); t = np.linspace(-.5, .5, 7); b = r.normal(0, .5); p = np.stack([x + L * (t * np.cos(a) - b * t * t * np.sin(a)), y + L * (t * np.sin(a) + b * t * t * np.cos(a))], 1); cv2.polylines(fib, [np.round(p * 8).astype(np.int32)], False, float(r.choice([-1, 1]) * r.uniform(.2, 1)), 1, cv2.LINE_AA, 3)
    tooth = .55 * n(2.0) + .35 * n(1.0) + .5 * n(5) + 1.2 * cv2.GaussianBlur(fib, (0, 0), .8); tooth /= tooth.std()
    press = cv2.GaussianBlur(m, (0, 0), 4.5); lip = np.clip(cv2.GaussianBlur(m, (0, 0), 14) - m, 0, 1)                # the letters are pushed in; the paper swells a little round them
    hgt = -1.0 * press + .22 * lip + .050 * tooth + .10 * n(140); cv2.imwrite(os.path.join(R, 'sheet_h.png'), np.clip((hgt + 1.5) / 2.2 * 65535, 0, 65535).astype(np.uint16))
    when = np.full((h, w), 1.0, np.float32); S = 1500; bw, bh = BLOCK
    for i in range(S):
        t = T0 + (T1 - T0) * i / (S - 1); x, y, _ = path(t); c = np.array([w / 2 + x * px, h / 2 - y * px]); a = math.radians(8 + 5 * math.sin(i * .02)); q = np.array([(-bw / 2, -bh / 2), (bw / 2, -bh / 2), (bw / 2, bh / 2), (-bw / 2, bh / 2)]) * px; q = q @ np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]]) + c
        z = np.zeros((h, w), np.uint8); x0, y0 = np.maximum(0, q.min(0).astype(int) - 2); x1, y1 = q.max(0).astype(int) + 3; sub = z[y0:y1, x0:x1]
        if sub.size: cv2.fillPoly(sub, [np.round((q - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); W2 = when[y0:y1, x0:x1]; W2[(sub > 128) & (W2 > (t - T0) / (T1 - T0))] = (t - T0) / (T1 - T0) * .98
    cv2.imwrite(os.path.join(R, 'when.png'), (when * 65535).astype(np.uint16)); strk = n(2.5); g = (when < .985).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), 5)
    raw = r.normal(size=(h, w)).astype(np.float32); A = cv2.warpAffine(cv2.GaussianBlur(raw, (0, 0), sigmaX=1.6, sigmaY=130), cv2.getRotationMatrix2D((w / 2, h / 2), -12, 1.25), (w, h), borderMode=cv2.BORDER_REFLECT); B = cv2.warpAffine(cv2.GaussianBlur(raw[::-1], (0, 0), sigmaX=2.6, sigmaY=170), cv2.getRotationMatrix2D((w / 2, h / 2), 13, 1.25), (w, h), borderMode=cv2.BORDER_REFLECT); st = A / A.std() + B / B.std()
    dens = cv2.GaussianBlur((when < .985).astype(np.float32), (0, 0), 55); streak = .16 * st - .45 * (1 - np.clip(dens * 1.25, 0, 1))
    cov = g * P.ss(.02, .98, .86 - 1.45 * press + .17 * tooth + .09 * strk + .55 * lip + streak) * .97; col = np.array((.915, .872, .785), np.float32) * (1 + .010 * tooth[..., None] + .012 * n(60)[..., None]); gr = np.array((.235, .230, .240), np.float32); out = col * (1 - .86 * cov[..., None]) + gr * .86 * cov[..., None]
    cv2.imwrite(os.path.join(R, 'paper.jpg'), (np.clip(col, 0, 1) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 95]); cv2.imwrite(os.path.join(R, 'cover.png'), (np.clip(cov, 0, 1) * 65535).astype(np.uint16)); cv2.imwrite(os.path.join(R, 'rubbed.jpg'), (np.clip(out, 0, 1) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 95]); print('rubbed', out.shape)
