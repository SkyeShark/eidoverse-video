"""a printed gold band for the lanterns' silk: key fret between two lines, small lotus tips outside; one repeat = 2 ribs wide, 64 mm high at a lantern of one metre"""
import sys
from PIL import Image, ImageDraw
W, H = 1024, 512; S = 2; im = Image.new('L', (W * S, H * S)); d = ImageDraw.Draw(im); u = 512 * S / 16; ln = int(u * .62)
def line(P): d.line([(x * u, y * u) for x, y in P], fill=255, width=ln, joint='curve'); [d.ellipse([(x * u - ln / 2, y * u - ln / 2), (x * u + ln / 2, y * u + ln / 2)], fill=255) for x, y in P]
for y in (2.2, 13.8): d.rectangle([0, (y - .30) * u, W * S, (y + .30) * u], fill=255)
for k in range(-1, 5):
    x = k * 8; line([(x + .8, 11.6), (x + .8, 4.4), (x + 6.4, 4.4), (x + 6.4, 9.6), (x + 2.8, 9.6), (x + 2.8, 6.6), (x + 4.6, 6.6)]); line([(x + .8, 11.6), (x + 8.8, 11.6)])
for k in range(16):
    x = k * 2 + 1
    for a, b in ((.9, 0.1), (15.1, 15.9)): d.polygon([((x - .8) * u, a * u), ((x + .8) * u, a * u), (x * u, b * u)], fill=255)
im.resize((W, H), Image.LANCZOS).save(sys.argv[1]); print('band')
