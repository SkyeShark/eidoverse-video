"""floppy_shape.py: the measured outlines of a 3.5-inch disk (mm), read off the two square-on photographs refs/floppy_0 and floppy_1.
Written in the photograph's frame, seen from the label side with the shutter UP (that is how every label is written: refs 3, 4, 6, 7): px to
the right, py down from the leading edge. F() turns them into the object's frame: X right, Y up the label toward the shutter, z 0 .. 3.3.
Shared by the modeller (floppy.py, in Blender) and the painter (tex_floppy.py, plain Python)."""
import math

W, H, T = 90.0, 94.0, 3.3
F = lambda px, py: (px - W / 2, H / 2 - py)
B = lambda bx, by: F(W - bx, by)                       # a point read off the photograph of the back


def fil(pts, n=6):
    """a polygon [(x, y, r)] with its corners turned to arcs"""
    out = []; m = len(pts)
    for i in range(m):
        (ax, ay, _), (bx, by, r), (cx, cy, _) = pts[i - 1], pts[i], pts[(i + 1) % m]
        ux, uy, vx, vy = ax - bx, ay - by, cx - bx, cy - by; lu, lv = math.hypot(ux, uy), math.hypot(vx, vy); ux, uy, vx, vy = ux / lu, uy / lu, vx / lv, vy / lv
        co = max(-1, min(1, ux * vx + uy * vy)); a = math.acos(co)
        if r <= 0 or a > math.pi - .02: out.append((bx, by)); continue
        t = min(r / math.tan(a / 2), .49 * lu, .49 * lv); rr = t * math.tan(a / 2); mx, my = ux + vx, uy + vy; lm = math.hypot(mx, my); d = rr / math.sin(a / 2); ox, oy = bx + mx / lm * d, by + my / lm * d
        a0 = math.atan2(by + uy * t - oy, bx + ux * t - ox); a1 = math.atan2(by + vy * t - oy, bx + vx * t - ox); da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi; k = max(1, int(round(n * abs(da) / (math.pi / 2))))
        out += [(ox + rr * math.cos(a0 + da * j / k), oy + rr * math.sin(a0 + da * j / k)) for j in range(k + 1)]
    return out


def rect(x0, y0, x1, y1, r=0.0, n=6):
    rs = r if isinstance(r, (tuple, list)) else (r,) * 4
    return fil([(x0, y0, rs[0]), (x1, y0, rs[1]), (x1, y1, rs[2]), (x0, y1, rs[3])], n)


def circ(x, y, r, n=48, sx=1.0):
    return [(x + sx * r * math.cos(2 * math.pi * k / n), y + r * math.sin(2 * math.pi * k / n)) for k in range(n)]


OUT = fil([(0, 0, 2.0), (8.9, 0, .42), (8.9, 1.7, .15), (11.7, 1.7, .2), (11.7, .9, .30), (66, .9, .30), (66, 1.7, .2), (71.3, 1.7, .5), (73.0, 0, .6), (85.2, 0, .8),
           (90, 4.8, .8), (90, 94, 2.0), (0, 94, 2.0)], 8)        # no corner tighter than the round that runs along it
TRACK = rect(8.9, -2, 69.8, 31.5, (0, 0, 2.3, 2.3), 8)         # where the shutter slides, both faces
LABEL_F = rect(8.4, 37.7, 81.6, 97, (2.0, 2.0, 0, 0), 8)       # the label's bed, front
LABEL_B = rect(8.4, 79.6, 81.6, 97, (2.0, 2.0, 0, 0), 8)       # and round the edge on the back
ARROW = [(4.4, 6.4), (6.35, 10.65), (5.4, 10.65), (5.4, 13.2), (3.4, 13.2), (3.4, 10.65), (2.45, 10.65)]
WP = rect(2.65, 82.6, 7.3, 86.5, .25, 3)                       # the write-protect window
HD = rect(82.7, 82.6, 87.35, 86.5, .25, 3)                     # the high-density hole
CELL = rect(1.75, 81.6, 7.75, 92.35, .3, 3)                    # the slider's bed (back half only)
TAB = (1.9, 87.05, 7.6, 92.2)                                  # the slider, drawn back: the window stands open, nobody can write on her
TAB_SLIDE = -5.3                                               # py: what it moves to cover the window
HUB = (45.0, 47.0); HUB_R = 13.4; PLATE_R = 12.2
MOONS = [circ(.6, 9.7, 2.5), circ(89.4, 9.5, 2.5)]             # the grips of the changer, cut in the back half
PINS = [circ(5.0, 16.8, 2.0, 40), circ(85.3, 17.0, 1.86, 40, 1.27)]
SHUT = (22.0, 69.55); SHUT_L = 31.05                           # the steel: its two sides, its length down each face
SLOT = rect(49.9, 4.2, 62.3, 29.0, .7, 5)                      # the window in the steel
GAP = (26.4, 29.7)                                             # the gap in its spine
BACK_NOTCH = (54.2, 58.2, 2.7); BACK_HOLE = (25.2, 29.3, 3.9, 6.1)  # on the underside: the window's little neck, and the hole of the spring's tab
LABEL = (70.0, 52.0)                                           # the paper
Z_TRACK, Z_LABEL, Z_ARROW = 2.87, 3.05, 3.13                   # floors on the front; the back is their mirror (T - z)
