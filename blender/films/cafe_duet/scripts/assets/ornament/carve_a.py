"""carve_a.py <size> <samples> <out>: the pavilion's carved and painted ornaments, drawn with the pen (inkpen.py) after the agents' own: beam with comma swirls, railing panel with a
flowering vine, cloud border, crane roundel, four-petalled flower. One metre square, millimetres, y runs down. Then paint and forty years: wear from edges, dirt from hollows, fading from above."""
import os, sys, site, time
try: import numpy as np
except ImportError: site.ENABLE_USER_SITE = True; site.main(); import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'pages'))
from inkpen import Sheet, path, rect, curve
from scipy import ndimage
from PIL import Image
lin = lambda h: tuple((np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255) ** 2.2)
s = Sheet(1000, 1000); r = np.random.default_rng(22)
RED, GRN, BLU, CRM, GLD, TEAL, DEEP = (s.material(lin(c), q, m) for c, q, m in (('9c2415', .42, 0), ('1f5a46', .5, 0), ('1f3f63', .5, 0), ('e6d6b4', .55, 0), ('c8963c', .34, .9), ('3f8f7c', .5, 0), ('6d160e', .45, 0)))
def stroke(P, w, step=1.2):
    """a brush stroke: a smooth line through P, as wide as w (values along it), as an outline"""
    c = curve(P, step); t = np.gradient(c, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.c_[-t[:, 1], t[:, 0]]; k = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(w)), w)[:, None] / 2; V = np.r_[c + n * k, (c - n * k)[::-1]]
    return V if np.sum(V[:, 0] * np.roll(V[:, 1], -1) - np.roll(V[:, 0], -1) * V[:, 1]) > 0 else V[::-1]
def leafy(V, h, mat, lip=1.6, draft=34, wear=1.): s.sink(V, -h, lip, .8, draft, wear, mat)
def spiral(x, y, r0, r1, a0, turns, k=40): a = np.linspace(0, 1, k); q = r0 + (r1 - r0) * a; t = a0 + turns * 2 * np.pi * a; return np.c_[x + q * np.cos(t), y + q * np.sin(t)]
def lobes(x, y, R, n, deep, turn=0.): t = np.linspace(0, 2 * np.pi, 181)[:-1]; q = R * (1 - deep + deep * np.abs(np.cos(n * (t - turn) / 2)) ** .7); return np.c_[x + q * np.cos(t), y + q * np.sin(t)]
def bar(y, h, up, mat, lip=1.5): s.sink(rect(-60, y, 1120, h), -up, lip, .6, 12, 1., mat)

# A: the beam, 0 to 230, repeats every 1000 mm
s.paint(rect(-60, -20, 1120, 260), GRN); bar(4, 16, 5, GLD); bar(210, 16, 5, GLD); bar(26, 7, 2.5, CRM, .8); bar(197, 7, 2.5, CRM, .8)
for i in range(-1, 5):
    x = 125 + 250 * i; s.sink(('disc', x, 115, 58), 5, 2.5, 2, 20, .8, BLU); s.sink(('ring', x, 115, 60, 7), -5, 1.6, .8, 15, 1., GLD)
    for q in range(3): a = q * 2 * np.pi / 3 + .4 * i; leafy(stroke(spiral(x, 115, 15, 47, a, .55), [12, 24, 21, 13, 3]), 6, (CRM, RED, TEAL)[q])
    s.dome(('disc', x, 115, 14), 14, 8, GLD)
    for sg in (-1, 1):      # clouds between the swirls
        cx = x + 125
        for q, w, m in ((0, 15, TEAL), (15, 8, CRM)): leafy(stroke([(cx - sg * 52, 115 + sg * (30 - q)), (cx - sg * 22, 115 + sg * (44 - q)), (cx + sg * 12, 115 + sg * (36 - q)), (cx + sg * 30, 115 + sg * (18 - q * .4)), (cx + sg * 20, 115 + sg * (4 + q * .2)), (cx + sg * 8, 115 + sg * (12 + q * .1))], [2, w, w * 1.1, w, w * .8, w * .5]), 4.5 if q == 0 else 3, m)

# B: the railing panel, 250 to 480: a vine with flowers, repeats every 1000 mm
s.paint(rect(-60, 240, 1120, 249), DEEP); bar(252, 15, 6, RED); bar(463, 15, 6, RED); bar(272, 5, 2.5, GLD, .8); bar(453, 5, 2.5, GLD, .8)
wave = lambda x: 365 + 38 * np.sin(2 * np.pi * x / 500)
leafy(stroke([(x, wave(x)) for x in range(-60, 1061, 20)], [11, 11]), 6, TEAL, 2.2)
for i in range(-1, 9):
    x = 125 * i + 62.5; y = wave(x); up = 1 if (i % 4) in (0, 1) else -1; b = up * (1 if i % 2 else 1.15)
    for d, L, w in ((-1, 62, 25), (1, 54, 22), (-.3, 44, 17)): V = stroke([(x, y), (x + d * L * .45, y - b * L * .42), (x + d * L * .95, y - b * L * .5), (x + d * L * 1.25, y - b * L * .28)], [4, w, w * .8, 2]); leafy(V, 5, TEAL); s.groove(curve([(x + d * L * .2, y - b * L * .2), (x + d * L * .6, y - b * L * .46), (x + d * L * 1.05, y - b * L * .42)], 1.5), 1.7, 1.8, .5, .4, wear=0, closed=False)
for i in range(-1, 5):
    x = 125 + 250 * i; y = wave(x)
    for R, n, d, h, m, t in ((56, 8, .2, 7, RED, 0), (42, 8, .22, 5, CRM, np.pi / 8), (29, 6, .25, 5, RED, 0)): leafy(lobes(x, y, R, n, d, t), h, m, 2.4, 40)
    for q in range(8): a = q * np.pi / 4; s.groove(np.array([(x + k * np.cos(a), y + k * np.sin(a)) for k in np.linspace(43, 51, 10)]), 2, 2.2, .8, .5, wear=0, closed=False)
    s.dome(('disc', x, y, 13), 13, 8, GLD); [s.dome(('disc', x + 18 * np.cos(q * np.pi / 5), y + 18 * np.sin(q * np.pi / 5), 3), 3, 3, GLD) for q in range(10)]

# C: a row of cloud heads, 500 to 580, repeats every 125 mm
s.paint(rect(-60, 489, 1120, 102), BLU); bar(499, 8, 4, GLD); bar(573, 8, 4, GLD)
for i in range(-1, 9):
    x = 62.5 + 125 * i
    for w, h, m in ((13, 5, CRM), (5, 3, RED)): [leafy(stroke([(x, 519), (x + g * 24, 520), (x + g * 44, 534), (x + g * 43, 553), (x + g * 28, 558), (x + g * 21, 547), (x + g * 28, 541)], [w, w, w, w, w * .9, w * .7, w * .4]), h, m, 1.4) for g in (-1, 1)]
    leafy(stroke([(x, 562), (x, 549), (x, 534)], [13, 11, 2]), 5, TEAL)

# D: the crane roundel, centre (250, 770); its tail hangs out over the rim
X, Y, R = 215, 775, 165; s.paint(rect(-60, 591, 1120, 440), GRN); s.sink(('disc', X, Y, R), 7, 3, 2, 20, .8, RED); s.sink(('ring', X, Y, R + 7, 15), -8, 4, 1, 14, 1., GLD); s.sink(('ring', X, Y, R - 16, 3.5), -2.5, 1, .5, 14, 1., GLD)
with s.lying(2.):      # solid things: the tail covers the rim
    for q in range(7): leafy(stroke([(X + 40 + 4 * q, Y + 30 - 4 * q), (X + 92 + 14 * q, Y + 60 - 6 * q), (X + 130 + 17 * q, Y + 118 + 3 * q), (X + 120 + 27 * q, Y + 186 - 6 * q)], [12, 21, 18, 2]), 7 + .5 * q, CRM, 2.4, 38)
    for q in range(3): leafy(stroke([(X + 52, Y + 22 + 7 * q), (X + 84 + 6 * q, Y + 40 + 6 * q), (X + 100 + 8 * q, Y + 74 + 8 * q)], [12, 17, 2]), 12 + q, CRM, 2.2, 38)
with s.lying(-7.):
    for q in range(10): a = np.radians(198 + 13 * q); L = 128 - 3.4 * abs(q - 4); leafy(stroke([(X + 20, Y + 26), (X + 20 + .55 * L * np.cos(a + .14), Y + 26 + .55 * L * np.sin(a + .14)), (X + 20 + L * np.cos(a), Y + 26 + L * np.sin(a))], [10, 25, 2]), 7 + .55 * q, CRM, 2.4, 38)      # the lifted wing
    for q in range(10): a = np.radians(200 + 12.6 * q); leafy(stroke([(X + 20, Y + 26), (X + 20 + 42 * np.cos(a + .1), Y + 26 + 42 * np.sin(a + .1)), (X + 20 + 80 * np.cos(a), Y + 26 + 80 * np.sin(a))], [9, 19, 4]), 13 + .3 * q, CRM, 2.2, 38)      # its coverts
    leafy(stroke([(X - 40, Y + 20), (X - 10, Y + 34), (X + 30, Y + 36), (X + 66, Y + 28), (X + 92, Y + 40)], [26, 54, 56, 34, 3]), 18, CRM, 8, 48)      # body
    leafy(stroke([(X - 20, Y + 26), (X - 62, Y + 18), (X - 88, Y - 14), (X - 74, Y - 48), (X - 82, Y - 76), (X - 104, Y - 82)], [40, 26, 18, 15, 17, 14]), 17, CRM, 5, 44)      # neck and head
    leafy(stroke([(X - 106, Y - 82), (X - 126, Y - 77), (X - 145, Y - 66)], [10, 6, 1.5]), 11, GLD, 1.4)
s.paint(stroke([(X - 70, Y + 14), (X - 87, Y - 12), (X - 76, Y - 44), (X - 80, Y - 66)], [2, 12, 12, 3]), BLU); s.paint(('oval', X - 95, Y - 87, 9, 4.5, 15), RED); s.dome(('disc', X - 101, Y - 81, 2.4), 2.4, 2, BLU)
for q in range(6):      # rows of small feathers on the flank
    for v in range(2): x0, y0 = X - 20 + 13 * q + 6 * v, Y + 22 + 12 * v; s.groove(curve([(x0, y0), (x0 + 8, y0 + 5), (x0 + 6, y0 + 13)], 1.2), 1.3, 1.3, .5, .4, wear=0, closed=False)

# E: the four-petalled flower and a big cloud, for corners and beam ends
x, y = 560, 720
for q in range(4): a = q * np.pi / 2; c, z = np.cos(a), np.sin(a); f = lambda u, v: (x + u * c - v * z, y + u * z + v * c); leafy(np.array([f(8, 0), f(34, -30), f(62, -24), f(88, 0), f(62, 24), f(34, 30)]) if False else path([f(6, 0), f(40, -34), f(92, 0), f(40, 34)], [2, 16, 3, 16]), 7, RED, 4, 42); leafy(path([f(20, 0), f(41, -17), f(70, 0), f(41, 17)], [2, 8, 2, 8]), 4, CRM, 2.4, 40); b = a + np.pi / 4; leafy(stroke([(x + 20 * np.cos(b), y + 20 * np.sin(b)), (x + 45 * np.cos(b), y + 45 * np.sin(b)), (x + 74 * np.cos(b), y + 74 * np.sin(b))], [6, 20, 2]), 5, TEAL)
s.dome(('disc', x, y, 15), 15, 9, GLD); s.sink(('ring', x, y, 20, 4), -3, 1, .5, 12, 1., GLD)
for g in (-1, 1):
    for w, h, m in ((30, 8, TEAL), (13, 5, CRM), (4, 2.5, GLD)): leafy(stroke([(820, 925), (820 + g * 14, 850), (820 + g * 30, 770), (820 + g * 92, 730), (820 + g * 118, 676), (820 + g * 84, 640), (820 + g * 46, 662), (820 + g * 52, 694), (820 + g * 76, 690)], [w * .4, w, w, w * 1.1, w, w, w * .9, w * .7, w * .35]), h, m, 2.4 if w > 5 else 1)

def main():
    size, n, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; t = time.time(); m = s.page(size, n, ao_reach=26., skin=0.); os.makedirs(out, exist_ok=True); H, W = m['ao'].shape; k = W / 2048; q = np.random.default_rng(5)
    def f(l, stretch=1): a = ndimage.gaussian_filter(q.standard_normal((H, W)), (l * k, l * k * stretch), mode='wrap'); return (a - a.mean()) / a.std()
    big, mid, small, fine = f(90), f(26), f(7), f(2.); grain = f(1.1, 24) * .7 + f(2.6, 40) * .5; brush = f(1.6, 14)
    cut = np.abs(m['albedo'] - np.array(lin('1f5a46'))).sum(-1) > .03; cut |= np.abs(m['height']) > .4; a, ro, me, N = m['albedo'].copy(), m['rough'].copy(), m['metal'].copy(), m['normal'].copy(); e = m['edge']; hollow = np.clip((1 - m['ao']) * 2.2, 0, 1); mix = lambda A, B, w: A * (1 - w[..., None]) + np.asarray(B) * w[..., None]
    paint = me < .5; a *= (1 + .10 * brush + .10 * mid + .08 * big)[..., None]; a = mix(a, a.mean(-1, keepdims=True) * 1.25 + .02, np.clip(.16 + .09 * big, 0, .4))      # brush marks, uneven fading
    wood, gesso = np.array(lin('8a6444')), np.array(lin('d9cbb0')); hit = 1.5 * small + .7 * fine + .8 * mid + .7 * big + 3.4 * e + .5 * np.clip(-grain, 0, 2); bare = np.clip((hit - 4.6) * 1.6, 0, 1); rim = np.clip((hit - 4.1) * 1.8, 0, 1) - bare
    a = mix(a, gesso, rim * .8); a = mix(a, wood * (1 + .22 * grain)[..., None], bare); ro = ro * (1 - bare) + .72 * bare + .07 * mid * (1 - bare); me = me * (1 - np.clip(bare + rim, 0, 1))      # paint, chalk ground, wood: worn from the edges in
    dirt = np.clip(hollow * (.75 + .3 * mid) + .1 * np.clip(big, 0, 1), 0, .85); a = mix(a, lin('2a1d14'), dirt * .72); ro = np.clip(ro + .28 * dirt, .2, .95); me = me * (1 - .6 * dirt)
    h = .10 * brush + .16 * grain * (.35 + bare) - .55 * bare - .2 * rim; gy, gx = np.gradient(h * k * 1.2); N[..., 0] -= gx; N[..., 1] += gy; N /= np.linalg.norm(N, axis=-1, keepdims=True)
    np.savez(out + '/page.npz', albedo=m['albedo'], height=m['height'], edge=m['edge'], metal=m['metal'])
    enc = lambda z: Image.fromarray((np.clip(z, 0, 1) * 255 + .5).astype(np.uint8)); srgb = lambda z: np.clip(z, 0, 1) ** (1 / 2.2)
    enc(srgb(a)).save(out + '/ornament_a_colour.png'); enc(N * .5 + .5).save(out + '/ornament_a_normal.png'); enc(np.stack([m['ao'], ro, me], -1)).save(out + '/ornament_a_orm.png'); enc(ndimage.gaussian_filter(cut.astype(np.float32), .8 * k)).save(out + '/ornament_a_mask.png'); z = m['height']; Image.fromarray(((z - z.min()) / np.ptp(z) * 65535).astype(np.uint16)).save(out + '/ornament_a_height.png')
    L = np.array([-.55, .6, .58]); L /= np.linalg.norm(L); hv = L + [0, 0, 1]; hv /= np.linalg.norm(hv); d = np.clip(N @ L, 0, 1); sp = np.clip(N @ hv, 0, 1) ** (2 / np.clip(ro, .15, 1) ** 4); c = a * (1 - .7 * me[..., None]) * (1.9 * d + .34 * m['ao'])[..., None] + (.04 + (a - .04) * me[..., None]) * (sp * 1.2 + .25 * m['ao'])[..., None]; enc(srgb(c)).save(out + '/look.png')
    g = .5 * np.clip(m['normal'] @ L, 0, 1) + .12 * m['ao']; enc(srgb(np.repeat(g[..., None], 3, -1))).save(out + '/look_clay.png'); print(len(s.K), 'strokes', round(time.time() - t, 1), 's; height', z.min().round(1), z.max().round(1), 'mm')
main()
