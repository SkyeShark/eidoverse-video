"""tex_graphite.py (plain Python): the face that was stamped, 64 x 16 mm at 48 px/mm -> tex/graphite_top.png (r height, g wear and rubbed dust, b fingerprints);
tex/graphite_flat.png the rubbed face: streaks across it, the way it goes over the paper"""
import os; GH = os.path.abspath(__file__ + '/..' * 4).replace(os.sep, '/')                  # the film's folder
import os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tex_floppy import noise, blur, ss, save8, TEX, FONTS
k = 48; W, H = 64 * k, 16 * k; r = np.random.default_rng(12); FP = GH + '/../../../eidoverse/assets/cache/textures/Fingerprints008_2k/Fingerprints008_Roughness.jpg'
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im); cy = H * .50; f = ImageFont.truetype(os.path.join(FONTS, 'oldstd_bold.ttf'), int(8.6 * k)); d.text((W * .235, cy), '6B', 255, f, anchor='mm')
for a in np.arange(12) * np.pi / 6:                                                                        # and the maker's star, twelve strokes
    x, y = W * .375, cy; R0, R1 = .55 * k, 2.35 * k; p = np.array([[x + R0 * np.cos(a) - .10 * k * np.sin(a), y + R0 * np.sin(a) + .10 * k * np.cos(a)], [x + .8 * R1 * np.cos(a) - .30 * k * np.sin(a), y + .8 * R1 * np.sin(a) + .30 * k * np.cos(a)], [x + R1 * np.cos(a), y + R1 * np.sin(a)], [x + .8 * R1 * np.cos(a) + .30 * k * np.sin(a), y + .8 * R1 * np.sin(a) - .30 * k * np.cos(a)], [x + R0 * np.cos(a) + .10 * k * np.sin(a), y + R0 * np.sin(a) - .10 * k * np.cos(a)]]); d.polygon([tuple(q) for q in p], fill=255)
m = np.asarray(im, np.float32) / 255; ext = noise(H, W, 420, r, 2.6); ext2 = noise(H, W, 900, r, 5); n1, n2, n3 = noise(H, W, 260, r), noise(H, W, 40, r), noise(H, W, 6, r); worn = ss(n1 + .5 * n2 + 1.1 * (np.linspace(0, 1, W)[None] - .42) * 4, -.2, 2.2); st = blur(m, .07 * k) * (1 - .80 * worn)      # half of the stamp has gone into other people's drawings
g = np.random.default_rng(5); scr = np.zeros((H, W), np.float32)
for _ in range(160):
    x, y, a, L = g.uniform(0, W), g.uniform(0, H), g.normal(0, .5) if g.random() < .6 else g.uniform(0, np.pi), g.gamma(2, 1.6) * k; cv2.line(scr, (int(x * 16), int(y * 16)), (int((x + L * np.cos(a)) * 16), int((y + L * np.sin(a)) * 16)), float(g.uniform(.15, .8)), 1 if g.random() < .85 else 2, cv2.LINE_AA, 4)
pit = ss(noise(H, W, 5, r), 2.2, 3.0) + .8 * ss(noise(H, W, 14, r), 2.4, 3.0); h = .62 - .30 * st + .0050 * ext + .010 * ext2 + .008 * n3 - .10 * scr * .6 - .22 * pit
pr = np.zeros((H, W), np.float32); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32) / k
def print_(x, y, a, seed, v):
    """the end of a finger, left in powder: ridges half a millimetre apart round a whorl, broken where the skin was dry"""
    q = np.random.default_rng(seed); c, s_ = np.cos(np.radians(a)), np.sin(np.radians(a)); u, w = (xx - x) * c + (yy - y) * s_, -(xx - x) * s_ + (yy - y) * c; n = noise(H, W, 130, q); n2_ = noise(H, W, 26, q); R = np.hypot(u * 1.25, np.where(w > -1.5, (w + 1.5) * .62, (w + 1.5) * 1.05)) + .55 * n + .045 * n2_ + .10 * u * ss(w, 0, 7); rid = ss(np.cos(2 * np.pi * R / .47) + .55 * noise(H, W, 7, q) + .30 * n2_, -.25, .55); return v * rid * np.exp(-((u / 6.6) ** 2 + (w / 9.0) ** 2) ** 2.2) * np.clip(.72 + .30 * n - .12 * n2_, 0, 1)
for q in ((43.5, 6.6, 58, 3, 1.), (54.0, 9.8, 74, 4, .75), (12.0, 10.5, -66, 6, .55)): pr = np.maximum(pr, print_(*q))
dust = np.clip(.75 * blur(m, .10 * k) * (.55 + .45 * n2) * (1 - worn * .6) + .35 * pit + .25 * ss(n1 - .4 * n2, .7, 2.0), 0, 1); save8('graphite_top.png', np.stack([h, dust, np.clip(pr, 0, 1)], -1))
S = noise(H, W, .8, r, 260); S2 = noise(H, W, 2.6, r, 500); S3 = noise(H, W, 34, r, 380); sm = noise(H, W, 300, r); save8('graphite_flat.png', np.stack([np.clip(.5 + .12 * S + .10 * S2 + .07 * S3, 0, 1), np.clip(.5 + .16 * S3 + .14 * sm, 0, 1), np.clip(ss(noise(H, W, 9, r), 2.0, 2.8), 0, 1)], -1))
