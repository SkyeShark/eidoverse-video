"""tex_trestle.py (plain Python): the trestles' wood -> tex/
   pine_col.jpg pine_h.jpg    twelve photographed pine boards (Poly Haven raw_wooden_floor_01, CC0; 2 m square, boards run along u), gone grey-brown; their relief
   pine_new.jpg pine_new_h.jpg the clean board of the mended foot (Poly Haven raw_plank_wall, CC0)
   pine_end.jpg               four sawn ends, 160 mm each: rings, checks, saw marks
   beam_1.png beam_2.png      what happened to each beam, wrapped round it (430 mm along, 75 side + 100 top + 75 side): white paint, coloured paint, glue;  beam_*h.png dents and scores"""
import os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tex_floppy import noise, blur, ss, save8, save16, TEX, HERE
SRC = os.path.join(os.path.dirname(HERE), 'workshop', 'cc0', 'tex'); lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055)
rd = lambda p, f: cv2.imread(os.path.join(SRC, p, f), cv2.IMREAD_COLOR if 'diff' in f else cv2.IMREAD_GRAYSCALE)
jpg = lambda n, a, q=92: (cv2.imwrite(os.path.join(TEX, n), (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1] if a.ndim == 3 else (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), [1, q]), print(n, a.shape))
def pine():
    a = lin(rd('raw_wooden_floor_01_4k', 'raw_wooden_floor_01_diff.jpg')[..., ::-1].astype(np.float32) / 255).astype(np.float32); L = a @ np.array((.2126, .7152, .0722), np.float32); d = cv2.resize(rd('raw_wooden_floor_01_4k', 'raw_wooden_floor_01_disp.jpg'), (4096, 4096), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255; print('mean', a.mean((0, 1)), 'lum', L.mean())
    r = np.random.default_rng(2); grey = L[..., None] * np.array((1.08, .985, .86), np.float32); k = np.clip(.62 + .16 * noise(4096, 4096, 420, r, 90), .3, .9)[..., None]; c = a * (1 - k) + grey * k; paint = ss(L, .62, .80)[..., None]                                  # years and hands: the red goes first
    c = c * .60; c = c * (1 - paint) + c * np.array((.97, .93, .85), np.float32) * paint; jpg('pine_col.jpg', srgb(c)); h = .5 + .55 * (srgb(L) - blur(srgb(L).astype(np.float32), 14)) + .55 * (d - blur(d, 60)); jpg('pine_h.jpg', h, 94)
    b = rd('raw_plank_wall_4k', 'raw_plank_wall_diff.jpg')[..., ::-1]; q = lin(b[2495:2670, 200:1224].astype(np.float32) / 255).astype(np.float32); q = cv2.resize(q, (1024, 175)); q = q * .62 + (q @ np.array((.2126, .7152, .0722), np.float32))[..., None] * .38 * np.array((1.06, .99, .84), np.float32); q *= .40 / q.mean(); jpg('pine_new.jpg', srgb(q));                     # planed last winter: pale, already warming l = srgb(q @ np.array((.2126, .7152, .0722), np.float32)).astype(np.float32); jpg('pine_new_h.jpg', .5 + .8 * (l - blur(l, 10)))
def ends():
    N = 1024; k = 512 / 160.; out = np.zeros((N, N, 3), np.float32); h = np.zeros((N, N), np.float32)
    for t, (px, py) in enumerate(((80, 236), (18, 128), (150, 60), (74, 150))):                                     # where each tree's heart was
        r = np.random.default_rng(40 + t); n = 512; yy, xx = np.mgrid[0:n, 0:n].astype(np.float32) / k; w = noise(n, n, 60, r) * 1.7 + noise(n, n, 16, r) * .35; R = np.hypot(xx - px, yy - py) + w; ring = 3.3; q = R / ring + .55 * np.interp(R / ring, np.arange(120), np.cumsum(r.normal(0, .16, 120))); f = q % 1; late = ss(f, .52, .93) * (1 - ss(f, .965, 1.)); an = np.arctan2(yy - py, xx - px)
        c = np.array((.175, .130, .088), np.float32) * (1 - .58 * late[..., None]) * (1 + .10 * noise(n, n, 3, r)[..., None] + .12 * noise(n, n, 90, r)[..., None]); ray = noise(n, n, 1.0, r); saw = noise(n, n, 200, r, 1.1); chk = np.zeros((n, n), np.float32)
        for _ in range(16): a = r.uniform(-np.pi, np.pi); R0, L = r.uniform(0, 1) ** 2 * 100, r.uniform(16, 70); m = ss(np.cos(an - a - .010 * np.sin(R * .19 + a * 7) - .004 * w), 1 - (.36 * (1 - np.clip((R - R0) / (L + 6), 0, .9)) / np.maximum(R, 4)) ** 1.62, 1.) * ss(R, R0, R0 + 6) * (1 - ss(R, R0 + L, R0 + L + 9)); chk = np.maximum(chk, m)
        c = c * (1 - .85 * chk[..., None]) * (.93 + .05 * saw[..., None] + .03 * ray[..., None]); hh = .5 + .10 * late + .05 * saw + .02 * ray - .45 * chk; i, j = divmod(t, 2); out[i * n:(i + 1) * n, j * n:(j + 1) * n] = c; h[i * n:(i + 1) * n, j * n:(j + 1) * n] = hh
    jpg('pine_end.jpg', srgb(out)); jpg('pine_end_h.jpg', h)
def beam(w):
    k = 5; W, H = 430 * k, 250 * k; r = np.random.default_rng(60 + w); g = np.random.default_rng(70 + w); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / k; n1, n2, n3, n4 = noise(H, W, 90, r), noise(H, W, 22, r), noise(H, W, 6, r), noise(H, W, 2, r, 1); top = ss(yy, 70, 78) * (1 - ss(yy, 172, 180)); P = [np.zeros((H, W), np.float32) for _ in range(3)]; Ht = np.zeros((H, W), np.float32)
    def blob(x, y, R, asp=1.0): return ss(1 - np.hypot((xx - x) / asp, yy - y) / R + .16 * n2 + .09 * n3, .0, .10)
    def run(c, x, side, L, wd):                                                                                      # a run over the edge and down the side: thin, then a bead
        s = -1 if side < 0 else 1; e = 75 if side < 0 else 175; t = (yy - e) * s; cx = x + 1.2 * np.sin(t * .09 + x) + .4 * n1; ww = wd * (.62 + .25 * np.exp(-((t - L) / 5) ** 2) * 2.0 + .3 * np.exp(-np.maximum(t, 0) / 7)); m = (1 - ss(np.abs(xx - cx), ww - .5, ww + .4)) * ss(t, -14, -9) * (1 - ss(t + .35 * ((xx - cx) / wd) ** 2 * 6, L - .6, L + .6)); P[c] = np.maximum(P[c], m)
    for c, n in ((0, 8), (1, 6), (2, 7)):
        for _ in range(n): blob_ = blob(g.uniform(15, 415), g.uniform(72, 178), g.gamma(2, 2.6) + 2, g.uniform(.8, 2.0)); P[c] = np.maximum(P[c], blob_ * (1 if c != 2 else .9))
        for _ in range(3 + (c == 2)): run(c, g.uniform(20, 410), g.choice([-1, 1]), g.uniform(9, 52), g.uniform(1.5, 3.2))
        for _ in range(24): x, y, R = g.uniform(5, 425), g.uniform(2, 248), abs(g.normal(0, .55)) + .25; i0, i1, j0, j1 = int(max(0, (y - 4) * k)), int((y + 4) * k), int(max(0, (x - 4) * k)), int((x + 4) * k); q = 1 - ss(np.hypot(xx[i0:i1, j0:j1] - x, yy[i0:i1, j0:j1] - y), R, R + .3); P[c][i0:i1, j0:j1] = np.maximum(P[c][i0:i1, j0:j1], q)
    y0 = g.uniform(95, 150); P[0] = np.maximum(P[0], .85 * ss(n4 + 1.4 * n3 - np.abs(yy - y0 - .1 * (xx - 200)) / 5 + 1.6 * np.exp(-((xx - g.uniform(120, 300)) / 60) ** 2), .6, 1.8))                                                       # where a brush was wiped
    worn = ss(n1 * .5 + n2 * .5 + .55 * n3, .55, 1.25) * top; P[0], P[1] = P[0] * (1 - .8 * worn), P[1] * (1 - .8 * worn)
    def score(x0, y0, x1, y1, w_, d): m = np.zeros((H, W), np.float32); cv2.line(m, (int(x0 * k * 8), int(y0 * k * 8)), (int(x1 * k * 8), int(y1 * k * 8)), 1.0, max(1, int(round(w_ * k))), cv2.LINE_AA, 3); return m * d
    for _ in range(26): x, a = g.uniform(5, 425), g.normal(0, .10); y0, y1 = (75, 75 + g.uniform(8, 70)) if g.random() < .5 else (175 - g.uniform(8, 70), 175); Ht -= score(x, y0, x + (y1 - y0) * a, y1, g.uniform(.25, .7), g.uniform(.12, .5))
    for _ in range(30): x, y, a, L = g.uniform(5, 425), g.uniform(72, 178), g.uniform(0, 3.1), g.gamma(2, 9); Ht -= score(x, y, x + L * np.cos(a), y + L * np.sin(a), .22, g.uniform(.06, .25))
    for _ in range(14): x, y, R, a = g.uniform(10, 420), g.uniform(74, 176), g.uniform(5, 13), g.uniform(0, 6.3); q = np.hypot(xx - x, yy - y); Ht -= g.uniform(.12, .4) * ss(q, R - 1.4, R) * (1 - ss(q, R, R + .15)) * ss(np.cos(np.arctan2(yy - y, xx - x) - a), .3, .9)                      # the half moon of a hammer that missed
    for _ in range(24): x, y, R = g.uniform(5, 425), g.uniform(5, 245), g.uniform(.8, 3.6); Ht -= g.uniform(.10, .45) * np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (R * R))
    P[2] = P[2] * (1 - .5 * P[0]); save8(f'beam_{w}.png', np.stack(P, -1)); save16(f'beam_{w}h.png', .72 + .40 * Ht + .055 * np.maximum(P[0], P[1]) + .085 * P[2])
if __name__ == '__main__':
    for w in sys.argv[1:] or ('pine', 'ends', 'b1', 'b2'): dict(pine=pine, ends=ends, b1=lambda: beam(1), b2=lambda: beam(2))[w]()
