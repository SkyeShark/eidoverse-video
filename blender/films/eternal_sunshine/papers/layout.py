"""where every sheet hangs on the wall of letters -> papers/layout.json.   x, z = centre on the south wall (metres), w, h = size, rot = degrees, kind, hero = one that is read
The same file tells the wall where its paint stayed paler."""
import json, math, os, random
H = os.path.dirname(os.path.abspath(__file__)); r = random.Random(149)
X0, X1, Z0, Z1 = -2.46, .92, .93, 2.07
KINDS = [('letter', .148, .210, 22), ('note', .125, .176, 14), ('card', .148, .105, 16), ('page', .210, .297, 12), ('envelope', .162, .114, 9), ('slip', .105, .074, 12)]
HERO = [  # the ones that can be read: at the height of the eyes, along the way of the camera from west to east
    ('ask', 'letter', -1.92, 1.50), ('thankyou', 'note', -1.52, 1.62), ('notknow', 'page', -1.10, 1.47), ('daughter', 'card', -.70, 1.66), ('father', 'letter', -.42, 1.46), ('sentence', 'slip', -.12, 1.63), ('horses', 'card', .16, 1.47), ('someone', 'letter', .50, 1.58)]
size = {k: (w, h) for k, w, h, n in KINDS}; S = []
def clash(a, b, soft):
    return max(0, (a['w'] + b['w']) / 2 * soft - abs(a['x'] - b['x'])) * max(0, (a['h'] + b['h']) / 2 * soft - abs(a['z'] - b['z']))
for n, k, x, z in HERO: S.append(dict(id=n, kind=k, x=x, z=z, w=size[k][0], h=size[k][1], rot=round(r.uniform(-2.2, 2.2), 2), hero=True))
for k, w, h, n in sorted(KINDS, key=lambda q: -q[1] * q[2]):
    for i in range(n):
        best = None
        for t in range(260):                                                          # the freest of many places; a corner may lie over a corner, never over one that is read
            c = dict(id=f'{k}_{i}', kind=k, x=r.uniform(X0 + w / 2, X1 - w / 2), z=r.uniform(Z0 + h / 2, Z1 - h / 2), w=w, h=h, rot=round(r.gauss(0, 2.4), 2), hero=False)
            v = sum(clash(c, b, 1.06 if b['hero'] else .97) * (60 if b['hero'] else 1) for b in S) + 2e-4 * r.random()
            if best is None or v < best[0]: best = (v, c)
        if best[0] < .0045: S.append(best[1])
for i, s in enumerate(S): s['lift'] = round(.0012 + .0009 * sum(clash(s, b, 1.0) > 0 for b in S[:i]) + .0004 * r.random(), 5); s['pins'] = 1 if s['kind'] in ('slip', 'card', 'note') and r.random() < .7 else 2; s['x'], s['z'] = round(s['x'], 4), round(s['z'], 4)
json.dump(S, open(os.path.join(H, 'layout.json'), 'w'), indent=0); print(len(S), 'sheets', {k: sum(q['kind'] == k for q in S) for k in size})
try:
    from PIL import Image, ImageDraw
    P = 320; im = Image.new('RGB', (int((X1 - X0 + .3) * P), int((Z1 - Z0 + .3) * P)), (196, 190, 176)); d = ImageDraw.Draw(im)
    for s in S:
        c, q = math.cos(math.radians(s['rot'])), math.sin(math.radians(s['rot'])); pts = [((s['x'] + a * s['w'] / 2 * c - b * s['h'] / 2 * q - X0 + .15) * P, (Z1 + .15 - s['z'] - a * s['w'] / 2 * q - b * s['h'] / 2 * c) * P) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        d.polygon(pts, fill=(246, 238, 214) if s['hero'] else (232, 228, 216), outline=(120, 112, 100)); d.text(pts[3], s['id'], fill=(150, 60, 40) if s['hero'] else (120, 120, 120))
    im.save(os.path.join(H, 'layout.png'))
except ImportError: pass
