"""books_plan.py: the west wall's books as a plan, one dict a book, shared by the painter (tex_books.py) and the builder
(books.py). Plain Python. Metres in the plan, y runs left to right as one faces the shelves.

The case: x -2.70 (its back) to -2.42 (its boards' front edges), y -1.30..1.30, three bays, seven rows; the spines stand at
x -2.45. GAPS: gap_I (y 0.1, 34 mm wide, no card) and nine with an OUT card."""
import json
import math
import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), 'tex', 'books_plan.json')
XB, XF, XS = -2.70, -2.42, -2.45
YA, YB, UP = -1.30, 1.30, 0.026
BAY = (YB - YA - 4 * UP) / 3
BAYS = [(YA + UP + i * (BAY + UP), YA + UP + i * (BAY + UP) + BAY) for i in range(3)]
BT = 0.024
ROWS = [('A', 0.070, 0.355), ('B', 0.449, 0.300), ('C', 0.773, 0.245), ('D', 1.042, 0.234), ('E', 1.300, 0.246), ('F', 1.570, 0.236), ('G', 1.830, 0.246)]
IGAP = dict(name='gap_I', row='E', bay=1, y=0.1, w=0.034)
GAPS = [dict(name='gap_1', row='F', bay=0, y=-0.93, w=0.150), dict(name='gap_2', row='E', bay=0, y=-0.640, w=0.136), dict(name='gap_3', row='D', bay=0, y=-1.02, w=0.205),
        dict(name='gap_4', row='D', bay=1, y=-0.17, w=0.142), dict(name='gap_5', row='E', bay=2, y=0.905, w=0.168), dict(name='gap_6', row='C', bay=1, y=0.205, w=0.140),
        dict(name='gap_7', row='F', bay=2, y=0.665, w=0.134), dict(name='gap_8', row='C', bay=2, y=1.030, w=0.225), dict(name='gap_9', row='G', bay=1, y=0.02, w=0.140)]
g = np.random.default_rng(2112)

# colours of old bindings, linear rgb: nothing in the film's own terracotta
LEATHER = {'tan': (.235, .125, .058), 'calf': (.165, .083, .037), 'brown': (.085, .042, .021), 'umber': (.050, .027, .015), 'black': (.018, .016, .015), 'oxblood': (.075, .018, .014), 'green': (.020, .040, .026), 'navy': (.014, .022, .046)}
CLOTH = {'green': (.022, .055, .034), 'bottle': (.012, .030, .021), 'navy': (.013, .024, .058), 'slate': (.050, .066, .082), 'brown': (.075, .040, .021), 'plum': (.050, .018, .027), 'maroon': (.080, .018, .017), 'ochre': (.165, .108, .046),
         'olive': (.085, .076, .030), 'grey': (.150, .140, .120), 'black': (.018, .017, .017), 'teal': (.018, .052, .060), 'buff': (.360, .275, .165), 'drab': (.170, .118, .068)}
FAM = {   # kind: (weight, heights mm, thicknesses mm, depth/height, palette, run lengths)
    'calf': (2.2, (168, 228), (22, 46), 0.62, 'L', (1, 4)), 'half': (2.0, (172, 232), (22, 48), 0.64, 'L', (1, 4)), 'victorian': (2.4, (178, 222), (22, 42), 0.66, 'C', (1, 3)),
    'cloth': (3.0, (174, 232), (14, 40), 0.67, 'C', (1, 3)), 'vellum': (0.6, (178, 226), (24, 50), 0.66, 'V', (1, 2)), 'label': (1.2, (180, 230), (12, 32), 0.64, 'P', (1, 3)), 'wrap': (0.9, (176, 226), (5, 13), 0.66, 'W', (2, 6))}


def colour(kind, pal):
    if pal == 'L':
        k = g.choice(list(LEATHER), p=np.array([2.2, 2.6, 2.6, 1.8, 1.6, 1.3, 2.0, 1.9]) / 16.0)
        c = LEATHER[k]
    elif pal == 'C':
        k = g.choice(list(CLOTH), p=np.array([2.6, 1.8, 2.8, 1.7, 1.2, 1.3, 1.1, .8, 1.1, 1.0, 1.0, 1.6, .7, .8]) / 19.5)
        c = CLOTH[k]
    elif pal == 'V':
        c = (.52, .42, .275)
    elif pal == 'P':
        c = [(.30, .265, .205), (.115, .145, .170), (.20, .155, .105), (.38, .32, .225)][int(g.integers(4))]
    else:
        c = [(.44, .37, .25), (.36, .27, .16), (.17, .20, .21), (.30, .24, .17)][int(g.integers(4))]
    return [float(max(.004, v * g.uniform(.82, 1.2))) for v in c]


def design(kind, hmax, folio=False):
    """one edition: what every volume of a run shares"""
    w, hr, tr, dr, pal, runs = FAM[kind]
    h = g.uniform(hr[0], hr[1]) if not folio else g.uniform(hmax * 0.80, hmax * 0.965)
    h = min(h, hmax - 5)
    t = g.uniform(*tr) * (1.0 if not folio else 1.35)
    d = dict(kind=kind, h=float(h), t=float(t), depth=float(min(h * dr * g.uniform(.94, 1.06), 232)), col=colour(kind, pal), seed=int(g.integers(1 << 30)), bands=0,
             rnd=float(g.uniform(.13, .24)), gilt=float(g.uniform(.35, 1.0)), wear=float(g.uniform(.25, 1.0)), fade=float(g.uniform(.1, .8)), motif=int(g.integers(12)))
    if kind == 'calf' or (kind == 'half' and g.random() < .85):
        d['bands'] = int(g.choice((4, 5, 5, 5, 6)))
    if kind == 'vellum':
        d['bands'], d['rnd'] = int(g.choice((0, 0, 4))), float(g.uniform(.08, .16))
    if kind in ('label', 'wrap'):
        d['rnd'] = float(g.uniform(.02, .10))
    if kind == 'cloth' and g.random() < .35:
        d['rnd'] = float(g.uniform(.02, .06))
    lab = {'calf': (.075, .017, .013), 'half': (.012, .012, .012)}.get(kind)
    if lab is not None:
        d['label'] = [float(x) for x in ((.080, .018, .014), (.012, .012, .012), (.014, .030, .020), (.10, .050, .022))[int(g.integers(4))]]
        d['label2'] = bool(g.random() < .5)
    return d


def pick(hmax, folio):
    ks = [k for k in FAM if not (folio and k in ('wrap', 'label'))]
    p = np.array([FAM[k][0] for k in ks])
    return str(g.choice(ks, p=p / p.sum()))


def fill(row, bay, ya, yb, zt, clear, books, lean_end=None, first=None):
    """a stretch of shelf from ya to yb filled with runs; lean_end: 'R' lets the last book lean against what stands before it"""
    hm = clear * 1000
    folio = hm > 280
    y = ya
    prev = None
    while True:
        kind = pick(hm, folio)
        if prev == kind and g.random() < .6:
            continue
        prev = kind
        ds = design(kind, hm, folio)
        n = int(g.integers(FAM[kind][5][0], FAM[kind][5][1] + 1))
        for v in range(n):
            t = ds['t'] * g.uniform(.86, 1.14) if n > 1 else ds['t']
            if y + t / 1000 > yb - .0008:
                rest = (yb - y) * 1000
                if rest > 9:                                   # the last one is as thick as what is left
                    k2 = 'cloth' if rest > 16 else 'wrap'
                    if rest > 62:
                        t = rest / 2 - .4
                        for _ in range(2):
                            dd = design(k2, hm, folio)
                            books.append(dict(dd, t=t, y=y + t / 2000, row=row, bay=bay, z=zt, vol=0))
                            y += t / 1000 + .0004
                        return y
                    dd = design(k2, hm, folio)
                    dd['t'] = rest - .6
                    books.append(dict(dd, y=y + dd['t'] / 2000, row=row, bay=bay, z=zt, vol=0))
                return yb
            books.append(dict(ds, t=float(t), h=float(ds['h'] + g.uniform(-.6, .6)), y=y + t / 2000, row=row, bay=bay, z=zt, vol=v))
            y += t / 1000 + g.uniform(.0002, .0011)


def bandz(q):
    """raised bands' heights from the tail, mm (painter and builder read the same ones)"""
    n = q['bands']
    if not n:
        return []
    h = q['h']
    tail, head = (.175 if n >= 5 else .21), .125
    return [h * (tail + (1 - tail - head) * i / (n - 1)) for i in range(n)]


def plan():
    books = []
    stacks = []
    for ri, (rn, zt, clear) in enumerate(ROWS):
        for b, (ya, yb) in enumerate(BAYS):
            cuts = sorted([(q['y'] - q['w'] / 2, q['y'] + q['w'] / 2, q['name']) for q in GAPS if q['row'] == rn and q['bay'] == b])
            if rn == 'E' and b == 1:
                # the middle of the wall: the pale pair either side of the missing one, dark books beyond them
                i0, i1 = IGAP['y'] - IGAP['w'] / 2, IGAP['y'] + IGAP['w'] / 2
                hero = [dict(kind='vellum', h=240.0, t=47.0, depth=162.0, col=[.560, .455, .300], seed=11, bands=0, rnd=.13, gilt=.85, wear=.35, fade=.2, motif=2, hero='L'),
                        dict(kind='vellum', h=240.5, t=44.0, depth=160.0, col=[.600, .500, .345], seed=12, bands=5, rnd=.14, gilt=.9, wear=.30, fade=.2, motif=5, hero='R')]
                l2 = [dict(design('half', 246), h=226.0, t=41.0, col=[.016, .026, .050], seed=21, bands=5, gilt=.9, wear=.6, rnd=.17, motif=7, label=[.075, .040, .018], label2=True, hero='L2'),
                      dict(design('calf', 246), h=219.0, t=36.0, col=[.072, .036, .018], seed=22, bands=5, gilt=.8, wear=.75, rnd=.18, motif=1, label=[.012, .012, .012], label2=False, hero='L3')]
                r2 = [dict(design('calf', 246), h=230.0, t=43.0, col=[.050, .027, .015], seed=31, bands=5, gilt=.85, wear=.6, rnd=.18, motif=9, label=[.020, .036, .025], label2=True, hero='R2'),
                      dict(design('victorian', 246), h=214.0, t=33.0, col=[.014, .034, .025], seed=32, gilt=.95, wear=.5, rnd=.15, motif=4, hero='R3')]
                y = i0
                for bk in [hero[0]] + l2:
                    books.append(dict(bk, y=y - bk['t'] / 2000 - .0002, row=rn, bay=b, z=zt, vol=0))
                    y -= bk['t'] / 1000 + .0006
                left_end = y
                y = i1
                for bk in [hero[1]] + r2:
                    books.append(dict(bk, y=y + bk['t'] / 2000 + .0002, row=rn, bay=b, z=zt, vol=0))
                    y += bk['t'] / 1000 + .0006
                fill(rn, b, ya + .001, left_end, zt, clear, books)
                fill(rn, b, y, yb - .001, zt, clear, books)
                continue
            y = ya + .001
            for c0, c1, nm in cuts:
                fill(rn, b, y, c0, zt, clear, books)
                y = c1
            # here and there a run ends in a book that leans, or a few lying flat with one more on top
            r = g.random()
            if not cuts and r < .42 and rn not in ('E',):
                w = float(g.uniform(.20, .235)) if clear < .28 else float(g.uniform(.26, .30))
                n = int(g.integers(3, 6))
                zz = 0.0
                ds0 = design(str(g.choice(('cloth', 'victorian', 'calf'))), 240, False)
                for k in range(n):
                    ds = design(str(g.choice(('cloth', 'victorian', 'calf', 'half'))), 240, False)
                    ds['h'] = float(min(w * 1000 - 6, max(150, w * 1000 - 8 - k * g.uniform(3, 14))))
                    ds['t'] = float(g.uniform(20, 40))
                    if zz + ds['t'] / 1000 > clear - .03:
                        break
                    books.append(dict(ds, y=yb - .004 - w / 2 + g.uniform(-.004, .004), row=rn, bay=b, z=zt + zz, vol=0, flat=True))
                    zz += ds['t'] / 1000 + .0003
                fill(rn, b, y, yb - w - .006, zt, clear, books)
            elif not cuts and r < .75 and rn not in ('E', 'A'):
                # one leaning against the run, its foot out
                ds = design('cloth', clear * 1000, False)
                ds['h'] = float(min(ds['h'], clear * 1000 - 12))
                ang = float(g.uniform(9, 15))
                foot = ds['h'] / 1000 * math.sin(math.radians(ang)) + ds['t'] / 1000 / math.cos(math.radians(ang)) + .002
                free = float(g.uniform(.0, .03))
                fill(rn, b, y, yb - foot - free, zt, clear, books)
                last = max((q for q in books if q['row'] == rn and q['bay'] == b), key=lambda q: q['y'])
                books.append(dict(ds, y=last['y'] + last['t'] / 2000 + .0004, row=rn, bay=b, z=zt, vol=0, lean=ang))
            else:
                fill(rn, b, y, yb - .001, zt, clear, books)
    # where a level run leaves room above it, somebody has laid a book or two across
    for (rn, zt, clear) in ROWS:
        for b in range(3):
            if rn in 'AE' or g.random() < .25:
                continue
            row = sorted([q for q in books if q['row'] == rn and q['bay'] == b and not q.get('flat') and not q.get('lean')], key=lambda q: q['y'])
            best = None
            for i in range(len(row)):
                j, hi, lo = i, row[i]['h'], row[i]['h']
                while j + 1 < len(row) and row[j + 1]['y'] - row[j]['y'] < (row[j + 1]['t'] + row[j]['t']) / 2000 + .004 and max(hi, row[j + 1]['h']) - min(lo, row[j + 1]['h']) < 9:
                    j += 1
                    hi, lo = max(hi, row[j]['h']), min(lo, row[j]['h'])
                w = row[j]['y'] + row[j]['t'] / 2000 - row[i]['y'] + row[i]['t'] / 2000
                room = clear * 1000 - hi
                if w > .165 and room > 30 and (best is None or w > best[0]):
                    best = (w, row[i]['y'] - row[i]['t'] / 2000, hi, room)
            if best:
                w, y0, hi, room = best
                zz = 0.0
                for k in range(int(g.integers(1, 3))):
                    ds = design(str(g.choice(('cloth', 'victorian', 'calf', 'half'))), 240, False)
                    ds['h'], ds['t'] = float(min(w * 1000 - 4, g.uniform(165, 215))), float(min(room - 6 - zz, g.uniform(16, 34)))
                    if ds['t'] < 14:
                        break
                    books.append(dict(ds, y=y0 + ds['h'] / 2000 + g.uniform(0, max(0, w - ds['h'] / 1000)), row=rn, bay=b, z=zt + (hi + .4 + zz) / 1000, vol=0, flat=True))
                    zz += ds['t'] + .4
    # each spine's place in the pictures: hero books at 10 px/mm in one, the rest at 4 (rows C..F) or 3 px/mm
    for i, q in enumerate(books):
        q['i'] = i
        s = q['rnd'] * q['t']
        a = q['t'] / 2
        th = np.linspace(-math.pi / 2, math.pi / 2, 49)
        p = np.stack([a * np.sin(th), s * (1 - np.cos(th))], -1)
        q['arc'] = float(np.linalg.norm(np.diff(p, axis=0), axis=1).sum())
        q['wrap'] = 7.5
        q['bandz'] = bandz(q)
        q['x'] = float(XS + (0.0 if q.get('hero') else g.normal(0, .0022) + (g.uniform(-.012, .006) if g.random() < .16 else 0.0)))
        q['px'] = 10.0 if q.get('hero') else (4.0 if q['row'] in 'CDEF' else 3.0)
    pages = {'hero': (4096, 2560)}
    order = sorted([q for q in books if not q.get('hero')], key=lambda q: (-q['px'], -q['h']))
    x = y = 0
    for q in [q for q in books if q.get('hero')]:
        w = int((q['arc'] + 2 * q['wrap']) * q['px']) + 1
        q['atlas'], q['rect'] = 'hero', [x + 4, 4, w, int(q['h'] * q['px'])]
        x += w + 10
    assert x < 4096, x
    n, x, y, rh = 0, 0, 0, 0
    P = 4096
    for q in order:
        w, h = int((q['arc'] + 2 * q['wrap']) * q['px']) + 1, int(q['h'] * q['px'])
        if x + w + 8 > P:
            x, y, rh = 0, y + rh + 8, 0
        if y + h + 8 > P:
            n, x, y, rh = n + 1, 0, 0, 0
        q['atlas'], q['rect'] = f'a{n}', [x + 4, y + 4, w, h]
        x += w + 8
        rh = max(rh, h)
        pages[f'a{n}'] = (P, P)
    return dict(books=books, pages=pages, rows=ROWS, bays=BAYS, gaps=GAPS, igap=IGAP)


if __name__ == '__main__':
    p = plan()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(p, open(OUT, 'w'), indent=0)
    from collections import Counter
    print(len(p['books']), 'books', dict(Counter(q['kind'] for q in p['books'])), p['pages'])
    for q in p['books']:
        if q.get('hero'):
            print(q['hero'], q['kind'], round(q['y'], 4), q['t'], q['rect'])
