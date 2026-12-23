"""placeholders for the pictures the film will draw: tex/LETTER_TEXT.png (148 x 105 mm: 1776 x 1260), PAGE_LEFT.png and
PAGE_RIGHT.png (1536 x 2176), NEWS_FRONT.png (372 x 298 mm: 2046 x 1639). Set in the alphabet nobody reads, black on
transparent-as-white: the paper under them is the material's own, the picture multiplies it."""
import os, sys
import cv2
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_books as TB
OUT = TB.OUT


def textblock(M, g, x0, y0, x1, y1, lh, S=1.0, last=.6, v=.88, para=.12):
    """lines of small letters filling a box (px)"""
    y = y0 + lh / 2; ind = True
    while y < y1:
        x = x0 + (lh * 1.4 if ind else 0); ind = False; end = x1
        if g.random() < para:
            end = x0 + (x1 - x0) * g.uniform(.25, .9); ind = True
        while x < end - lh:
            n = int(g.integers(2, 9)); w = TB.words(g, n, 40); hh = lh * .46; ww = w.shape[1] * hh / 40
            if x + ww > end: break
            TB.paste(M, w, x + ww / 2, y, hh, 1.0, None, v=v); x += ww + lh * .30
        y += lh


def save(name, M):
    a = 1 - np.clip(M, 0, 1)[..., None] * (1 - np.array((.045, .040, .038)))
    cv2.imwrite(os.path.join(OUT, name), (TB.srgb(a)[..., ::-1] * 255).astype(np.uint8)); print(name, M.shape[::-1])


g = np.random.default_rng(149)
for side in ('LEFT', 'RIGHT'):
    W, H = 1536, 2176; M = np.zeros((H, W), np.float32); a, b = (250, 1330) if side == 'RIGHT' else (206, 1286)
    if side == 'RIGHT': TB.paste(M, TB.words(g, 9), (a + b) / 2, 330, 54, 1.0, None, v=.92); M[392:395, 600:980] = .8; textblock(M, g, a, 470, b, 1900, 47)
    else: textblock(M, g, a, 260, b, 1900, 47)
    TB.paste(M, TB.words(g, 3), (a + b) / 2, 2010, 24, 1.0, None, v=.85); save(f'PAGE_{side}.png', cv2.GaussianBlur(M, (0, 0), .6))
W, H = 1776, 1260; M = np.zeros((H, W), np.float32)
for i, L in enumerate((560, 1240, 1330, 1290, 1180, 1300, 820, 520)):
    TB.paste(M, TB.script(g, L * .62, 34), 230 + L / 2 + (640 if i == 7 else 0), 190 + i * 118 + (40 if i == 7 else 0), 96, 1.0, L, v=.86)
save('LETTER_TEXT.png', M)
W, H = 2046, 1639; M = np.zeros((H, W), np.float32)
TB.paste(M, TB.words(g, 11), W / 2, 150, 150, 1.0, W * .86, v=.94); M[262:266, 60:W - 60] = .8; M[318:321, 60:W - 60] = .8
for k in range(5): TB.paste(M, TB.words(g, 6), 200 + k * 410, 292, 22, 1.0, None, v=.8)
cw = (W - 120 - 5 * 26) / 6
for k in range(6):
    x = 60 + k * (cw + 26); y = 350
    if k in (2, 3): y = 1010
    if k in (0, 5): TB.paste(M, TB.words(g, 8), x + cw / 2, 385, 40, 1.0, cw, v=.92); TB.paste(M, TB.words(g, 6), x + cw / 2, 440, 34, 1.0, cw, v=.9); y = 480
    textblock(M, g, x, y, x + cw, H + 20, 23, v=.82); M[350:H, int(x + cw + 12):int(x + cw + 14)] = np.maximum(M[350:H, int(x + cw + 12):int(x + cw + 14)], .55 if k < 5 else 0)
x0, x1 = int(60 + 2 * (cw + 26)), int(60 + 4 * (cw + 26) - 26); M[340:1000, x0 - 14:x1 + 13] = 0
TB.paste(M, TB.words(g, 10), (x0 + x1) / 2, 392, 62, 1.0, x1 - x0, v=.93)
yy, xx = np.mgrid[0:500, 0:x1 - x0].astype(np.float32); q = np.random.default_rng(3); pic = .45 + .22 * TB.fbm(500, x1 - x0, 130, q) + .25 * (yy / 500 > .55 + .08 * np.sin(xx / 90)) ; hx, hy = xx * .707 + yy * .707, -xx * .707 + yy * .707
M[460:960, x0:x1] = np.clip((np.sin(hx * 1.05) * np.sin(hy * 1.05) * .5 + .5) * .7 + np.clip(pic, .05, .95) - .55 > .25, 0, 1) * .85
save('NEWS_FRONT.png', cv2.GaussianBlur(M, (0, 0), .7))
