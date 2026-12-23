"""tex_slate.py: the board's face, drawn in layers at real size (264 mm = 3072 px): honed slate, its pale veins and mica, slate-pencil scratches,
chalk that has been wiped many times, and the crisp chalk setting-out lines of whoever laid out the chip. plain Python: numpy, cv2"""
import os, cv2, numpy as np
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); N, S = 3072, 264.; K = N / S; g = np.random.default_rng(12)
def cloud(size, seed, oct=5, gain=.55, st=(1, 1)):
    """tiling-free noise, features about `size` mm, 0..1"""
    r = np.random.default_rng(seed); out = np.zeros((N, N), np.float32); a = 1.; t = 0
    for o in range(oct):
        w, h = max(3, int(S / size * 2 ** o * st[0]) + 3), max(3, int(S / size * 2 ** o * st[1]) + 3); w, h = min(w, N), min(h, N); out += a * cv2.resize(r.random((h, w), np.float32), (N, N), interpolation=cv2.INTER_CUBIC); t += a; a *= gain
    return out / t
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
base = np.array([.0080, .0205, .0660], np.float32)                                                            # blue enough to stay slate under a 3200 K lamp                                                            # r g b, linear
big, mid, fine, tiny = cloud(90, 1), cloud(14, 2), cloud(2.2, 3), cloud(.35, 4, 3, .7); drift = cloud(40, 5, 5, .55, (1, .22))
v = 1 + .55 * (big - .5) + .50 * (mid - .5) + .35 * (fine - .5) + .55 * (tiny - .5); col = base * v[..., None]; col = col * (1 + .30 * (drift[..., None] - .5) * np.array([-.6, 0., .9], np.float32)); h = .5 + .30 * (mid - .5) + .22 * (fine - .5) + .16 * (tiny - .5); rough = .56 + .22 * (fine - .5) + .18 * (mid - .5)
mica = (g.random((N, N)) > .99985).astype(np.float32); mica = cv2.GaussianBlur(mica, (0, 0), .8) * 3; col += mica[..., None] * .10; rough -= mica * .25
def scratches(n, L, w, seed, ang=None):
    r = np.random.default_rng(seed); im = np.zeros((N, N), np.uint8)
    for _ in range(n):
        x, y = r.uniform(0, N, 2); a = r.uniform(0, 6.28) if ang is None else r.normal(ang, .25); l = r.gamma(2., L / 2) * K; m = int(max(6, l / 12)); t = np.linspace(0, 1, m); c = r.normal(0, .06); p = np.stack([x + np.cos(a) * l * t - np.sin(a) * c * l * t * t, y + np.sin(a) * l * t + np.cos(a) * c * l * t * t], 1); cv2.polylines(im, [np.round(p * 16).astype(np.int32)], False, int(r.uniform(60, 255)), w, cv2.LINE_AA, 4)
    return im.astype(np.float32) / 255
sc = scratches(900, 14, 1, 6) * .8 + scratches(140, 40, 1, 7, .4); col += (sc * (.55 + .9 * (fine - .5)))[..., None] * .052; h -= sc * .16; rough += sc * .1
# years of chalk wiped away: broad swipes, faint
wipe = np.zeros((N, N), np.float32)
for k in range(26):
    a, x, y, l, w = g.normal(.2, .5), g.uniform(-20, 280), g.uniform(-10, 270), g.uniform(60, 190), g.uniform(16, 34); t = np.linspace(-.5, .5, 40); p = np.stack([(x + np.cos(a) * l * t - 14 * t * t * 4) * K, (y + np.sin(a) * l * t + 9 * np.sin(3 * t)) * K], 1); im = np.zeros((N, N), np.uint8); cv2.polylines(im, [np.round(p * 16).astype(np.int32)], False, 255, int(w * K), cv2.LINE_AA, 4); wipe += cv2.GaussianBlur(im.astype(np.float32) / 255, (0, 0), 2.2 * K) * g.uniform(.15, .8)
streak = cloud(3, 8, 5, .7, (.12, 1)); film = np.clip(wipe / 3.2, 0, 1) * (.35 + .9 * streak) * (.6 + .8 * tiny); chalk = np.array([.50, .56, .64], np.float32); f = np.clip(film * .070, 0, .22); col = col * (1 - f[..., None]) + chalk * f[..., None]; rough += .25 * f / .3
# the setting-out: chalk lines ruled past their corners, pencil-thin, broken where the stone is low
line = np.zeros((N, N), np.uint8); L = S / 5.8; X = lambda u: (u + 6.55) * L; Y = lambda u: (2.45 - u) * L                                                                  # the drawing's units -> mm from the top left
def rule(x0, y0, x1, y1, w=.42, over=7.):
    d = np.array([x1 - x0, y1 - y0], float); l = np.hypot(*d); d /= l; p, q = np.array([x0, y0]) - d * over, np.array([x1, y1]) + d * over; m = 60; t = np.linspace(0, 1, m)[:, None]; e = np.cumsum(g.normal(0, .010, (m, 2)), 0); P = p + (q - p) * t + e; cv2.polylines(line, [np.round(P * K * 16).astype(np.int32)], False, 255, max(1, int(round(w * K))), cv2.LINE_AA, 4)
for u in (-6.32, -4.05, -2.35, -2.10, -1.40): rule(X(u), Y(2.3), X(u), Y(-3.2), .32)
for u in (2.12, .55, -.92, -1.22, -3.05): rule(X(-6.4), Y(u), X(-.9), Y(u), .32)
rule(X(-6.55), Y(2.45), X(-.75), Y(-3.35), .26, 0)
for c, r_ in (((-1.55, -1.72), 1.05), ((-5.2, -2.1), .95)): cv2.circle(line, (int(X(c[0]) * K), int(Y(c[1]) * K)), int(r_ * L * K), 255, max(1, int(.30 * K)), cv2.LINE_AA)
ln = line.astype(np.float32) / 255 * sm(.55 * fine + .45 * tiny + .10 * mid, .30, .54); halo = cv2.GaussianBlur(ln, (0, 0), .5 * K) * .16; ln = np.clip(ln * .50 + halo, 0, 1); col = col * (1 - ln[..., None]) + chalk * .92 * ln[..., None]; h += ln * .10; rough = np.clip(rough + ln * .25, .2, 1)
srgb = lambda c: np.where(c <= .0031308, 12.92 * c, 1.055 * np.clip(c, 1e-6, None) ** (1 / 2.4) - .055)
os.makedirs(os.path.join(HERE, 'tex'), exist_ok=True); cv2.imwrite(os.path.join(HERE, 'tex', 'slate_diff.png'), (np.clip(srgb(np.clip(col, 0, 1)), 0, 1)[..., ::-1] * 255 + g.random((N, N, 1))).astype(np.uint8)); cv2.imwrite(os.path.join(HERE, 'tex', 'slate_rough.png'), (np.clip(rough, 0, 1) * 255).astype(np.uint8)); cv2.imwrite(os.path.join(HERE, 'tex', 'slate_height.png'), (np.clip(h, 0, 1) * 255).astype(np.uint8)); cv2.imwrite(os.path.join(HERE, 'tmp', 'slate_preview.jpg'), cv2.resize((np.clip(srgb(np.clip(col, 0, 1)), 0, 1)[..., ::-1] * 255).astype(np.uint8), (1000, 1000), interpolation=cv2.INTER_AREA)); print('slate', col.mean((0, 1)), rough.mean())
