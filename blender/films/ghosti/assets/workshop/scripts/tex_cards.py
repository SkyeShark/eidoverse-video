"""the library's OUT cards: three on one sheet, 120 x 180 mm each at 10 px/mm -> tex/card_out_{diff,normal}.jpg"""
import os, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tex_books as TB
WS, OUT = TB.WS, TB.OUT
FONT = os.path.join(WS, '..', '..', '..', '..', '..', 'eidoverse', 'assets', 'fonts')
S, W, H = 10, 1200, 1800
D = np.zeros((H, 3 * W, 3), np.float32); Z = np.zeros((H, 3 * W), np.float32)
TB.load()
for k in range(3):
    g = np.random.default_rng(50 + k)
    dl, rl = TB.crop('paper', W, H, S, g); big, mid, fine = TB.fbm(H, W, 420, g), TB.fbm(H, W, 70, g), TB.fbm(H, W, 6, g, 3)
    col = np.array((.515, .385, .215), np.float32) * (1 + .035 * dl + .03 * mid + .05 * big + .02 * fine)[..., None]
    fib = np.zeros((H, W), np.uint8)
    for _ in range(900):                                            # the board's coarse fibres
        x, y, a, l = g.uniform(0, W), g.uniform(0, H), g.uniform(0, 3.14), g.gamma(2, 9); cv2.line(fib, (int(x), int(y)), (int(x + l * np.cos(a)), int(y + l * np.sin(a))), int(g.uniform(60, 220)), 1, cv2.LINE_AA)
    f = cv2.GaussianBlur(fib, (0, 0), .7).astype(np.float32) / 255; col *= (1 - .22 * f)[..., None]
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    ft = ImageFont.truetype(os.path.join(FONT, 'OldStandard-Bold.ttf'), 430)
    b = d.textbbox((0, 0), 'OUT', font=ft); tw, th = b[2] - b[0], b[3] - b[1]
    q = Image.new('L', (tw + 40, th + 40), 0); ImageDraw.Draw(q).text((20 - b[0], 20 - b[1]), 'OUT', font=ft, fill=255)
    q = q.resize((int(q.width * 860 / q.width), 330), Image.LANCZOS); im.paste(q, ((W - q.width) // 2, 130))
    d.rectangle((110, 510, W - 110, 519), fill=255); d.rectangle((110, 531, W - 110, 534), fill=255)
    ink = np.asarray(im, np.float32) / 255
    ink = TB.sst(cv2.GaussianBlur(ink, (0, 0), 1.6) + .05 * fine + .03 * mid, .42, .60) * np.clip(.90 + .06 * mid - .10 * (fine > 1.5), 0, 1)
    ln = Image.new('L', (W, H), 0); e = ImageDraw.Draw(ln)
    for j in range(9): e.rectangle((110, 660 + j * 118, W - 110, 662 + j * 118), fill=210)
    e.rectangle((760, 545, 762, 660 + 8 * 118), fill=180)
    rl2 = cv2.GaussianBlur(np.asarray(ln, np.float32) / 255, (0, 0), .8) * np.clip(.8 + .25 * mid, 0, 1)
    pc = np.zeros((H, W), np.float32)
    for j in range((3, 1, 5)[k]):                                      # who had it, in pencil, no word
        TB.paste(pc, TB.script(g, 430, 60), 400 + g.uniform(-60, 40), 622 + j * 118, 11, S, 560, v=.75); TB.paste(pc, TB.script(g, 160, 60), 930, 622 + j * 118, 10, S, 240, v=.7)
    pc *= np.clip(.75 + .5 * TB.fbm(H, W, 3, g, 2), 0, 1)
    col = col * (1 - .60 * rl2[..., None]) + np.array((.075, .095, .15), np.float32) * .60 * rl2[..., None]
    col = col * (1 - .62 * pc[..., None]) + np.array((.06, .055, .055), np.float32) * .62 * pc[..., None]
    col = col * (1 - .94 * ink[..., None]) + np.array((.016, .013, .012), np.float32) * .94 * ink[..., None]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); ed = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)) / S; cn = np.minimum(np.hypot(np.minimum(xx, W - xx), np.minimum(yy, H - yy)), 9e9) / S
    wr = np.clip(np.exp(-ed / (2.2 + .8 * mid)) * .8 + np.exp(-cn / 6) * .7, 0, 1) * np.clip(.6 + .5 * mid + .3 * fine, 0, 1)
    col = col * (1 - .45 * wr[..., None]) + np.array((.22, .15, .085), np.float32) * .45 * wr[..., None]
    th_ = np.exp(-(((xx / S - 100) / 13) ** 2 + ((yy / S - 14) / 17) ** 2)) * np.clip(.5 + .5 * mid, 0, 1); col *= (1 - .22 * th_)[..., None]      # where thumbs take it
    D[:, k * W:(k + 1) * W] = np.clip(col, .004, .9); Z[:, k * W:(k + 1) * W] = .012 * rl + .02 * f - .05 * ink + .10 * big - .02 * pc
gx, gy = cv2.Sobel(Z, cv2.CV_32F, 1, 0, ksize=3) / 8 * S, cv2.Sobel(Z, cv2.CV_32F, 0, 1, ksize=3) / 8 * S
n = np.stack([-gx, gy, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
cv2.imwrite(os.path.join(OUT, 'card_out_diff.jpg'), (TB.srgb(D)[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 94])
cv2.imwrite(os.path.join(OUT, 'card_out_normal.jpg'), ((n * .5 + .5) * 255).astype(np.uint8)[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 94])
cv2.imwrite(os.path.join(OUT, '_card_preview.jpg'), cv2.resize((TB.srgb(D)[..., ::-1] * 255).astype(np.uint8), None, fx=.4, fy=.4, interpolation=cv2.INTER_AREA))
print('cards')
