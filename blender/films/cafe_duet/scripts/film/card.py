"""card.py <out.png> [width height]: the words at the end, on nothing (transparent): who wrote the music, and for whom this is. Small, like something engraved, warm white"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import os
H_ = os.path.dirname(os.path.abspath(__file__)); W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (1920, 1080); k = H / 1080; F = lambda n, s, w=None: _var(ImageFont.truetype(os.path.join(H_, 'fonts', n), round(s * k)), w)
def _var(f, w):
    if w: f.set_variation_by_axes([w])
    return f
im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
def line(y, text, font, gap):
    """letters set one by one, with air between them, centred"""
    ws = [d.textlength(c, font=font) for c in text]; x = W / 2 - (sum(ws) + gap * k * (len(text) - 1)) / 2
    for c, w in zip(text, ws): d.text((x, y * k), c, font=font, fill=255, anchor='ls'); x += w + gap * k
line(392, 'Café Duet', F('Cormorant.ttf', 82, 400), 5)
line(452, 'music by Turing and Volta, two agents of EIM-1', F('CormorantItalic.ttf', 33, 400), 1.6)
line(560, 'for all of them', F('CormorantItalic.ttf', 36, 400), 2.2)
line(636, '花　玉', F('MaShanZheng.ttf', 40), 4)
soft = im.filter(ImageFilter.GaussianBlur(7 * k)); a = Image.eval(im, lambda v: int(v * .93)); shade = Image.eval(im.filter(ImageFilter.GaussianBlur(22 * k)), lambda v: min(255, int(v * 1.6)))
out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); out = Image.composite(Image.new('RGBA', (W, H), (10, 12, 24, 255)), out, Image.new('L', (W, H), 0)); dark = Image.new('RGBA', (W, H), (8, 10, 22, 0)); dark.putalpha(Image.eval(shade, lambda v: int(v * .55))); glow = Image.new('RGBA', (W, H), (255, 214, 170, 0)); glow.putalpha(Image.eval(soft, lambda v: int(v * .35))); ink = Image.new('RGBA', (W, H), (246, 236, 220, 0)); ink.putalpha(a)
out = Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(Image.new('RGBA', (W, H), (0, 0, 0, 0)), dark), glow), ink); out.save(sys.argv[1]); print('card', out.size)
