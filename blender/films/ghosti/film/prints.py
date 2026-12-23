"""THE PRINTED SEQUENCES, drawn on the film's clock, one pull every eighth of a second (three frames).

    python prints.py preview chip            flat little pictures and a contact sheet, to judge the movement
    python prints.py pull chip [k0 k1]       the real prints: art/chip/0001.jpg + _h.png ...
    python prints.py card wall|news|poster   single sheets

chip      machines are asked to improve a chip; its wires turn into lines of verse; the verses make a daughter; a wedding; it stops
benches   a machine no ghost would want to haunt folds itself into a bench nobody can sit on, and a ghost, unprinted paper, tries
family    the word: 's' and 't' never move. guest, host, hostile grow out of it, and its last letter, a small person, walks among them
title     the ghost sits down on my bench"""
import os, sys, json
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from press import *  # noqa: F401,F403
import press as PR, clock as C
ART = os.path.join(os.path.dirname(HERE), 'art'); STEP = 1 / 8
sm = lambda x: x * x * (3 - 2 * x)
def K(t, *kv, e=sm):
    """a value through keys (time, value), eased between them"""
    if t <= kv[0][0]: return kv[0][1]
    for (a, u), (b, v) in zip(kv, kv[1:]):
        if t <= b: q = e((t - a) / (b - a)) if b > a else 1; return u + (v - u) * q
    return kv[-1][1]
def back(x, s=1.9): x = x - 1; return x * x * ((s + 1) * x + s) + 1
lin = lambda x: x
def hop(t, a, b, h): return h * 4 * ((t - a) / (b - a)) * (1 - (t - a) / (b - a)) if a < t < b else 0.0
def on(t, a): return t >= a - 1e-6

# ================================================================================================ chip (47.0 - 62.6)
POEM = ['the shortest wire', 'between two gates', 'is still a way', 'of reaching']
PX, PY, PS = (-.22, .55, -.22, 1.55), (1.42, .40, -.62, -1.64), 1.04
def _spiral(x, y, s, turns, w):
    p = [(x, y)]; L = s; d = 0
    for k in range(int(turns * 4)): dx, dy = ((1, 0), (0, -1), (-1, 0), (0, 1))[d % 4]; p.append((p[-1][0] + dx * L, p[-1][1] + dy * L)); d += 1; L += s * (k % 2)
    return path(p, w)
def _chip_parts():
    """(appears at, ink, shape) in the order the machine lays them down"""
    q = []; x0, y0, x1, y1 = -6.55, -3.35, -.75, 2.45; w = .10
    for k, s in enumerate((line((x0, y1), (x1, y1), w), line((x1, y1 + w / 2), (x1, y0 - w / 2), w), line((x1, y0), (x0, y0), w), line((x0, y0 - w / 2), (x0, y1 + w / 2), w))): q.append((49.5 + .125 * k, 'black', s))
    pads = [-6.05 + .80 * k for k in range(7)]
    q.append((50.0, 'black', sum((line((p, 3.1), (p, 2.45), .075) for p in pads), [])))
    q.append((50.0, 'black', sum((rect(-6.98, y - .09, -6.55, y + .09) for y in np.linspace(-2.9, 2.0, 9)), []))); q.append((50.125, 'black', sum((rect(x - .09, -3.78, x + .09, -3.35) for x in np.linspace(-6.05, -1.25, 9)), [])))
    for r in range(5): q.append((50.125 + .125 * r, 'black', sum((rect(-6.2 + .27 * c, 1.95 - .27 * r - .17, -6.2 + .27 * c + .17, 1.95 - .27 * r) for c in range(6)), [])))
    q.append((50.5, 'black', rect(-4.05, .55, -2.35, 2.12))); q.append((50.75, 'red', rect(-2.10, 1.42, -1.40, 2.12))); q.append((50.875, 'black', sum((rect(-2.10 + .24 * k, .55, -2.10 + .24 * k + .12, 1.2) for k in range(4)), [])))
    for k in range(6): q.append((50.875 + .0625 * k, 'black', path([(-6.2 + .16 * k, .52), (-6.2 + .16 * k, -.55 + .13 * k), (-4.15 - .0 * k, -.55 + .13 * k), (-4.0 + .16 * k, -.55 + .13 * k), (-4.0 + .16 * k, .55)], .055)))
    for n in (1.0, 1.75, 2.5, 3.25): q.append((51.125 + .125 * (n - 1) / .75, 'black', None if n > 9 else ('spiral', _spiral(-5.35, -1.98, .20, n, .085))))
    q.append((51.375, 'black', sum((rect(-3.75 + .30 * k, -3.05, -3.75 + .30 * k + .11, -1.35) for k in range(5)), []) + [])); q.append((51.5, 'black', rect(-3.75, -1.40, -2.44, -1.22) + rect(-3.60, -3.05, -2.28, -2.90)))
    for r in range(4): q.append((51.5 + .125 * r, 'black', sum((circle(-1.92 + .27 * c, -.75 - .27 * (2 * r) - .27 * j, .083, 20) for c in range(4) for j in range(2)), [])))
    q.append((51.75, 'blue', rect(-3.75, -.92, -2.30, -.30))); q.append((51.875, 'black', sum((ring(x, y, .13, .07, 28) for x, y in ((-4.6, -1.0), (-4.2, -2.1), (-4.2, -2.75), (-2.0, .2), (-1.45, .2))), [])))
    return q
CP = _chip_parts(); rc = np.random.default_rng(4); DRIFT = [(rc.uniform(-1.7, -.2), rc.uniform(-.9, 1.5), rc.uniform(-34, 34), rc.uniform(0, .5)) for _ in CP]
def _glyphs(s, size):
    """each letter of a line as (contours about its own middle on the baseline, middle x)"""
    out = []; x = 0
    for ch in s:
        c = text(ch, 'fell_italic', size); w = text.width
        if ch != ' ': out.append(([k - [w / 2, 0] for k in c], x + w / 2))
        x += w
    return out, x
LINES = [_glyphs(s, PS) for s in POEM]; ARC = {3: 1.25, 2: 1.86, 1: 2.47, 0: 3.08}                              # which verse becomes which hoop of the skirt
def verse(t, i, cx=0, cy=0, sc=1.0, turn=0.0, squeeze=1.0):
    """line i of the poem, straight on the page (u 0) or bent into a hoop of the skirt (u 1)"""
    G, wd = LINES[i]; u = K(t, (54.35 + .08 * i, 0), (55.15 + .08 * i, 1)); R = ARC[i]; span = np.radians(148); k = R * span / wd; out = []
    for g, x in G:
        a = -np.pi / 2 + (x / wd - .5) * span + turn; ax, ay, ar, as_ = cx + R * np.cos(a) * squeeze, cy + .95 + R * np.sin(a), np.degrees(a) + 90, min(.72, k * 1.0)
        sx, sy = PX[i] + x, PY[i]; w = u * u * (3 - 2 * u); lift = .5 * np.sin(np.pi * u) * (1 if i % 2 else -.6); out += xf(g, sx + (ax - sx) * w, sy + (ay - sy) * w + lift, (1 + (as_ - 1) * w) * sc, ar * w, sx=1 + (squeeze - 1) * w)
    return out
def daughter(t, x=0, y=0, s=1.0, arms=(40, 40), look=(0, 0), step=0.0, turn=0.0, squeeze=1.0, grown=1.0):
    """hoops of verse for a skirt. returns {ink: shapes}. origin: the middle of the hoops' floor"""
    T = lambda q: xf(q, x, y, s); k = {i: [] for i in ('black', 'ochre', 'rose', 'sky')}
    k['rose'] = [T(arc(0, .95, .72, 3.34, -168, -12))]
    k['ochre'] = [T(circle(0, 2.66, .62 * grown))]
    b = [T(poly((-.40, .98), (.40, .98), (.15, 1.98), (-.15, 1.98)))]
    for sd, a in ((-1, arms[0]), (1, arms[1])):
        a = np.radians(a); p = (sd * .14, 1.86); e = (p[0] + sd * .55 * np.cos(a), p[1] + .55 * np.sin(a)); h = (e[0] + sd * .5 * np.cos(a + .5), e[1] + .5 * np.sin(a + .5)); b += [T(path([p, e, h], .10, 'round', 'round')), T(circle(*h, .10, 24))]
    for sd in (-1, 1): f = (sd * .42 + .16 * step * sd, -3.55 + max(0, step * sd) * .34); b += [T(path([(sd * .36, -2.2), f], .12)), T(xf(arc(0, 0, 0, .28, 0, 180), f[0] + sd * .08, f[1] - .07))]
    k['black'] = b; k['eyes'] = [T(circle(-.20 + look[0] * .12, 2.72 + look[1] * .11, .072, 20)), T(circle(.20 + look[0] * .12, 2.72 + look[1] * .11, .072, 20))]; return k
def dancer(x, y, s=1, lean=0, arms=((150, 20), (30, -20)), legs=(0, 0), squash=1.0, flower='rose', turn=1.0):
    """one tall bar of a person: (body, face holes, flower)"""
    T = lambda q: xf(q, x, y, s, lean, sx=turn, sy=squash); H0 = 1.15; b = [T(rect(-.40, H0, .40, H0 + 3.0)), T(circle(0, H0 + 3.56, .47))]
    for sd, (a, bend) in ((-1, arms[0]), (1, arms[1])):
        a0, a1 = np.radians(a), np.radians(a + bend); p = (sd * .34, H0 + 2.72); e = (p[0] + .86 * np.cos(a0), p[1] + .86 * np.sin(a0)); h = (e[0] + .78 * np.cos(a1), e[1] + .78 * np.sin(a1)); b += [T(path([p, e, h], .17, 'round', 'round')), T(circle(*h, .16, 28))]
    for sd, a in ((-1, legs[0]), (1, legs[1])):
        a = np.radians(a); p = (sd * .22, H0 + .05); f = (p[0] + 1.02 * np.sin(a), p[1] - 1.02 * np.cos(a)); b += [T(line(p, f, .20)), T(xf(rect(-.08, -.08, .34, .08), f[0], f[1], r=np.degrees(a) * .8, sx=sd))]
    eye = [T(circle(-.16, H0 + 3.60, .062, 20)), T(circle(.16, H0 + 3.60, .062, 20)), T(arc(0, H0 + 3.46, .13, .18, 200, 340, 18))]; fl = T(star12(.40, H0 + 3.95, .30)); return b, eye, fl
CONF = [(rc.uniform(-7.8, 7.8), rc.uniform(1.6, 6.6), rc.uniform(-.25, .25), rc.uniform(1.0, 1.9), rc.uniform(0, 360), rc.uniform(-300, 300), k % 5, ('red', 'blue', 'ochre', 'black', 'rose')[int(rc.integers(5))], rc.uniform(.09, .17)) for k in range(120)]
def chip(t):
    if t > 58.875: t = 58.875                                                                                 # paused: nothing on the sheet moves again
    F = {i: Form(i, load=1.0) for i in ('sky', 'ash', 'rose', 'ochre', 'blue', 'red', 'black')}; bk, rd = F['black'], F['red']
    # seven words, seven days; the last one is me
    out = K(t, (53.6, 0), (55.1, 1), e=lambda x: x * x)
    for k, w in enumerate((47.6, 47.83, 47.93, 48.09, 48.35, 48.67, 48.91)):
        if on(t, w + .02) and out < 1:
            u = K(t, (49.3 + .02 * k, 0), (49.66 + .02 * k, 1)); x, y = (-6.3 + 2.1 * k) * (1 - u) + (-6.05 + .80 * k) * u, 3.38 * u + .9 * np.sin(np.pi * u) * (k - 3) * .12 + 2.2 * out; z = .74 * (1 - u) + .27 * u; new = t < w + .14
            if k < 6: bk.add(xf(rect(-z, -z, z, z), x, y, 1.08 if new else 1, r=(1 - u) * (-3, 2, -1.5, 3, 1, -2.5)[k] - 20 * out * (k - 2)))
            else: rd.add(star12(x, y, (1.12 * (1 - u) + .43 * u) * (1.12 if new else 1), rot=K(t, (48.93, -24), (49.3, 0), (52.6, 0), (55, 90))))
    for (a, i, s), (dx, dy, rot, dl) in zip(CP, DRIFT):
        if not on(t, a) or s is None: continue
        if s[0] == 'spiral' if isinstance(s, tuple) else False:
            nxt = [q[0] for q in CP if isinstance(q[2], tuple) and q[0] > a]
            if nxt and on(t, nxt[0]): continue
            s = s[1]
        g = max(0, t - 52.55 - dl); g = .55 * g ** 2.1
        if g > 0: c = np.concatenate(s).mean(0); s = xf([k - c for k in s], c[0] + dx * g * 2.2, c[1] + dy * g * 2.2, 1, rot * min(2.5, g))
        if g < 5: F[i].add(s)
    # four wires leave the chip, go slack, and turn out to be lines of verse
    for i in range(4):
        a = 51.70 + .125 * i
        if on(t, a) and t < 54.0:
            x1 = K(t, (a, .2), (a + .375, 7.35), e=lin); fr = K(t, (52.62 + .16 * i, -.75), (53.28 + .16 * i, 7.4), e=lin); amp = K(t, (52.38, 0), (53.2, .13)); xs = np.linspace(max(-.75, fr), max(max(-.75, fr) + .01, x1), 60)
            if x1 > fr + .05: bk.add(path(np.stack([xs, PY[i] + .16 + amp * np.sin(xs * 3.4 + 7 * t + i) * np.clip((xs + .75) / 1.5, 0, 1)], 1), .115))
            if t >= 52.62: bk.add(*[xf(g, PX[i] + x, PY[i]) for g, x in LINES[i][0] if PX[i] + x < fr - .05])
        elif t >= 54.0 and t < 56.6: tw = K(t, (55.5, 0), (56.5, 1)); bk.add(verse(t, i, turn=.10 * np.sin(2 * np.pi * tw) * (1 if i % 2 else -1), cy=.25 + hop(t, 55.55, 55.95, .22) + hop(t, 56.0, 56.4, .22)))
    if 54.9 <= t < 56.6:                                                                                       # she stands up in it
        up = .25 + hop(t, 55.55, 55.95, .22) + hop(t, 56.0, 56.4, .22); g = K(t, (54.95, .2), (55.3, 1), e=back); d = daughter(t, 0, up, arms=(K(t, (55.2, -60), (55.5, 18), (55.9, 30), (56.4, -8), e=back), K(t, (55.3, -60), (55.6, 18), (56.0, -8), (56.4, 30), e=back)), look=(K(t, (55.3, -1), (55.6, -1), (55.8, 1), (56.2, 1), (56.35, 0)), K(t, (55.2, -.6), (56, .5))), step=np.sin((t - 55.5) * 9) if t > 55.5 else 0, grown=g)
        F['rose'].add(*d['rose']); F['ochre'].add(*d['ochre']); (t >= 55.12) and bk.add(*d['black']); (t >= 55.24) and bk.add(*d['eyes']); F['sky'].add(ring(0, .1, 4.0 * K(t, (54.9, .3), (55.6, 1), e=back), .15)); t > 55.4 and F['sky'].add(ring(0, .1, 4.36, .06))
    if t >= 56.6:                                                                                              # the wedding, in quick six
        w = t - 56.6; bar, ph = int(w / .5 + 1e-6), (w % .5) / .5; beat = abs(np.sin(np.pi * w / .25)); rot = 26 * w / .125 * .55
        cols = ('ochre', 'sky', 'rose', 'ash')
        for r, (r0, r1) in enumerate(((.0, 1.1), (1.1, 2.0), (2.0, 2.9), (2.9, 3.75))):
            for q in range(8): n_ = 8; F[cols[(q + r) % 4]].add(arc(0, .35, r0, r1, rot * (1 if r % 2 else -1) + q * 360 / n_, rot * (1 if r % 2 else -1) + (q + 1) * 360 / n_))
        for k in range(17): x = -8.1 + 1.02 * k; sag = .55 * np.sin(np.pi * ((x + 8.1) % 8.2) / 8.2); F[('red', 'blue', 'ochre')[k % 3]].add(xf(poly((-.36, 0), (.36, 0), (0, -.72)), x + .2, 4.42 - sag, r=7 * np.sin(9 * w + k)))
        bk.add(path([(x, 4.44 - .55 * np.sin(np.pi * ((x + 8.1) % 8.2) / 8.2)) for x in np.linspace(-8.3, 8.3, 90)], .05)); bk.add(rect(-8.4, -4.05, 8.4, -3.86))
        for x, y, vx, vy, a, va, kind, ink, z in CONF:
            yy = y + 1.2 - vy * w * 1.35
            if -3.6 < yy < 4.7: F[ink].add(xf((rect(-1, -1, 1, 1), poly((-1, -.8), (1, -.8), (0, 1)), circle(0, 0, 1, 20), rect(-1.5, -.35, 1.5, .35), text('aeiou'[int(a) % 5], 'fell_italic', 5.5, -1.2, -1))[kind], x + vx * w + .25 * np.sin(6 * w + a), yy, z, a + va * w))
        X = [K(t, (56.6, 7.6), (57.05, 2.7), (57.6, 2.7), (58.05, -2.7), (58.6, -2.7), (58.85, -1.08)), K(t, (56.6, 7.6), (57.05, 2.7), (57.6, 2.7), (58.05, -2.7), (58.6, -2.7), (58.85, -1.08))]
        J = .30 * beat if bar < 3 else hop(t, 58.1, 58.6, 1.25) + (.22 * beat if t > 58.6 else 0); sq = 1 - .10 * (1 - beat) if bar < 3 else 1; swing = np.sin(np.pi * w / .25 + .6)
        A = {0: ((205, -30), (-25, 30)), 1: ((120 + 25 * swing, -20), (60 + 25 * swing, 20)), 2: ((185, 30), (-5, -30)), 3: ((118, -14), (62, 14)), 4: ((128, -26), (52, 26))}[min(bar, 4)]; L = {0: (-18 * swing, 18 * swing), 1: (-42 * max(0, swing), 42 * max(0, -swing)), 2: (-24 * swing, 24 * swing), 3: (-34, 34), 4: (-6, 38)}[min(bar, 4)]; tn = K(t, (57.6, 1), (57.8, .15), (58.0, 1)) if bar == 2 else 1
        for sgn, ink, fl in ((1, bk, 'rose'), (-1, rd, 'ochre')):
            ll = L if sgn > 0 else (-L[1], -L[0]); b, eye, flo = dancer(-X[0] * sgn, -3.86 + J, 1.0, lean=(-6 * swing if bar < 4 else 0) * sgn, arms=A, legs=ll, squash=sq, turn=tn)
            for i in F.values(): i.cut(*b).cut([flo[0]] if False else circle(*np.concatenate(flo).mean(0), .27, 40))
            ink.add(*b).cut(*eye); F['ochre' if sgn > 0 else 'rose'].add(flo)
        dx = K(t, (56.6, 0), (57.6, 0), (58.0, .0)); dj = .35 * abs(np.sin(np.pi * w / .25 + 1.2)) if bar < 4 else .12; d = daughter(60, dx, -2.62 + dj, .36, arms=(18 + 16 * swing, 18 - 16 * swing) if bar < 4 else (26, 26), look=(0, .5), step=swing); sk = sum((xf(arc(0, .95, R - .10, R + .10, -164, -16), dx, -2.62 + dj, .36) for R in ARC.values()), [])
        hole = [xf(arc(0, .95, 0, 3.46, -172, -8), dx, -2.62 + dj, .36), xf(circle(0, 2.66, .74), dx, -2.62 + dj, .36)] + d['black']
        for i in F.values(): i.cut(*hole)
        F['rose'].add(*d['rose']); F['ochre'].add(*d['ochre']); bk.add(sk, *d['black']).add(*d['eyes'])
    return [F[i] for i in ('ash', 'sky', 'rose', 'ochre', 'blue', 'red', 'black')]

# ================================================================================================ the ghost: a hole in the ink
def ghost(x, y, h=1.75, w=1.28, lean=0.0, ph=0.0, look=(0, 0), arms=(0, 0), r=0, blink=False, s=1.0, sit=0.0):
    """unprinted paper: (its outline to cut from every ink, its eyes). origin: the middle of its hem"""
    a, n = w / 2, 4; pts = []
    for k in range(n * 2 + 1): u = k / (n * 2); pts.append((a * 1.08 - 2 * a * 1.08 * u, (.13 if k % 2 else -.05) + .06 * np.sin(ph + 2.3 * k) + (.10 * sit if k in (0, 2 * n) else 0)))
    L = [(-a * 1.02, .30 * h)] + ([(-a * 1.0, .44 * h), (-a * (1.35 + .3 * arms[0]), (.50 + .22 * arms[0]) * h), (-a * (1.28 + .3 * arms[0]), (.62 + .24 * arms[0]) * h), (-a * .93, .62 * h)] if arms[0] else [(-a * .96, .55 * h)])
    R = [(a * .93, .62 * h), (a * (1.28 + .3 * arms[1]), (.62 + .24 * arms[1]) * h), (a * (1.35 + .3 * arms[1]), (.50 + .22 * arms[1]) * h), (a * 1.0, .44 * h)] if arms[1] else [(a * .96, .55 * h)]
    top = [(-a * .80, .80 * h), (-a * .45, .95 * h), (0, h), (a * .45, .95 * h), (a * .80, .80 * h)]; o = spline(pts + L + top + R + [(a * 1.02, .30 * h)], 8)[0]; o[:, 0] += lean * (np.clip(o[:, 1] / h, 0, 1)) ** 1.6
    q = lambda c: xf(c, x, y, s, r); ex, ey = look[0] * .13 * w + lean * .55, .68 * h + look[1] * .09; e = [ellipse(ex + k * .17 * w, ey, .075, .018 if blink else .125, n=28) for k in (-1, 1)]; return q([o]), [q(k) for k in e]

# ================================================================================================ benches (68.2 - 76.0)
FL = -2.85                                                                                                    # the floor
def benches(t):
    g, bk, rd = Form('sky', grain=.30, load=.93), Form('black'), Form('red'); e = K(t, (68.2, -8.6), (68.85, 8.9), e=lin); r = np.random.default_rng(int(t * 8)); edge = [(-8.6, 4.8)] + [(e + .35 * np.sin(1.7 * y) + r.uniform(-.12, .12), y) for y in np.linspace(4.8, -4.8, 26)] + [(-8.6, -4.8)]; g.add([np.array(edge)])
    if t >= 68.75: bk.add(rect(-8.6, FL - .16, 8.6, FL))
    f = K(t, (72.0, 0), (72.55, 1), e=back); tilt = -7.5 * max(0, min(1, f)); X0, X1 = 1.7, 4.5
    if t >= 68.95:                                                                                             # the machine: a tower, then (f) a bench
        k = t - 68.95; hgt = (1.1 if k < .15 else 2.3 if k < .3 else 3.5 if k < .45 else 4.5)
        if f <= .02:
            sh = .05 * np.sin(40 * t) if t < 72.0 else 0; bk.add(rect(X0 + sh, FL, X1 + sh, FL + hgt))
            if k > .3: bk.cut(rect(X0 + .45, FL + .0, X0 + 1.25, FL + 1.25)); bk.add(*[rect(X0 + .52 + .19 * j, FL, X0 + .60 + .19 * j, FL + 1.25) for j in range(4)])
            if k > .5: bk.cut(*[rect(X0 + .45 + .52 * j, FL + 3.35, X0 + .75 + .52 * j, FL + 3.75) for j in range(4)]); bk.add(rect(X1 - .9, FL + 4.4, X1 - .45, FL + 5.6)); rd.add(circle(X1 - .68, FL + 2.45, .42)); bk.cut(circle(X1 - .68, FL + 2.45, .47))
            if k > .75:
                th = K(t, (69.7, .12), (69.85, .45), (70.62, .45), (70.75, 1.75), (71.4, 1.45), (71.95, .6), e=back)
                for j in range(6): y = FL + .35 + .66 * j; rd.add(poly((X0 + .02, y), (X0 + .02, y + .52), (X0 - th, y + .26)))
        else:
            f1 = max(.03, min(1.12, f)); xa, xb = X0 + (-3.6 - X0) * f1, X1 + (4.6 - X1) * f1; ya = FL + 1.42 * f1; hh = 4.5 + (.44 - 4.5) * f1; seat = xf(rect(xa - .5, -hh / 2, xb - .5, hh / 2), .5, ya + hh / 2, r=tilt); bk.add(seat)
            if f > .5: bk.add(*[poly((x - .16, FL), (x + .16, FL), (x + .10, FL + 1.42 - .13 * (x - .5)), (x - .10, FL + 1.42 - .13 * (x - .5))) for x in (-2.9, 3.9)])
            for j, x in enumerate((-1.75, .5, 2.75)): u = K(t, (72.1 + .06 * j, 0), (72.5 + .06 * j, 1), e=back); rd.add(xf(poly((-.34, 0), (.34, 0), (0, 1.35 * u)), x, ya + hh - .06 - .1316 * (x - .5), r=tilt))
    if 69.5 <= t < 72.0:                                                                                       # it smokes
        for j in range(4): u = ((t - 69.5) * .55 + j / 4) % 1; g.cut(circle(X1 - .68 + .9 * u + .1 * np.sin(5 * t + j), FL + 5.75 + 1.9 * u, .16 + .42 * u, 40))
    # the ghost
    if t >= 69.35:
        S = lambda x: FL + 1.42 + .44 - .1316 * (x - .5); ph = 9 * t; kw = {}; x, y, h, w, lean, rot = -8.6, FL, 1.75, 1.28, 0, 0
        if t < 70.75: x = K(t, (69.35, -8.8), (70.35, -1.7), (70.7, -.85)); y = FL + .16 * abs(np.sin(8 * t)); lean = .25 if t > 70.3 else .12; kw = dict(look=(1, .5 if t > 70.2 else 0), arms=(0, .5 if t > 70.45 else 0))
        elif t < 71.3: u = (t - 70.75) / .44; x = K(t, (70.75, -1.1), (71.19, -4.9), e=lin); y = FL + max(0, hop(t, 70.75, 71.19, 1.5)); rot = 40 * min(1, u); lean = -.35; kw = dict(look=(.6, .4), arms=(1, 1));
        elif t < 72.0: x = -4.9; y = FL; h = K(t, (71.25, 1.05), (71.55, 1.8), (71.8, 1.75), e=back); w = K(t, (71.25, 1.75), (71.55, 1.22), (71.8, 1.28), e=back); kw = dict(look=(1, .5), blink=71.6 <= t < 71.72)
        elif t < 73.05:                                                                                        # up onto the high end
            x = K(t, (72.2, -4.9), (72.55, -4.6), (72.92, -2.75)); y = K(t, (72.55, FL), (72.92, S(-2.75))) + hop(t, 72.55, 72.92, .9); kw = dict(look=(1, 0 if t < 72.6 else -.6), arms=(.4, .4) if 72.55 < t < 72.9 else (0, 0)); sq = K(t, (72.9, .75), (73.04, 1), e=back) if t > 72.9 else 1; h, w = 1.6 * sq, 1.28 / max(.6, sq) ** .7
        elif t < 73.55: u = (t - 73.05) / .44; x = K(t, (73.05, -2.6), (73.49, 5.9), e=lin); y = (S(min(x, 4.6)) + .75 * abs(np.sin(np.pi * 3.6 * u)) + .85 if x < 4.7 else FL + .3); rot = -28 - 40 * u; lean = -.5; h = 1.5; kw = dict(look=(.8, -.6), arms=(1, 1))
        elif t < 74.25: x = 6.1; y = FL; h = K(t, (73.6, 1.0), (73.9, 1.8), (74.1, 1.75), e=back); w = K(t, (73.6, 1.8), (73.9, 1.2), (74.1, 1.28), e=back); kw = dict(look=(-1, .4), blink=73.95 <= t < 74.08)
        elif t < 75.10:                                                                                        # once more, between two of them
            x = K(t, (74.25, 6.1), (74.65, 1.62)); y = K(t, (74.25, FL), (74.65, S(1.62) - .05)) + hop(t, 74.25, 74.65, 1.5); u = K(t, (74.65, 0), (74.95, 1)); h, w = 1.6 + 1.25 * u, 1.28 - .60 * u; kw = dict(look=(0, .9 * u), arms=(0, 0))
        elif t < 75.6: u = (t - 75.10) / .44; x = K(t, (75.1, 1.62), (75.54, 6.0), e=lin); y = K(t, (75.1, S(1.62)), (75.54, FL)) + hop(t, 75.1, 75.54, 1.7); rot = -300 * min(1, u); kw = dict(look=(0, 0), arms=(1, 1)); y += .5 * np.sin(np.pi * min(1, u))
        else: x = 6.0; y = FL; h = K(t, (75.6, .95), (75.8, 1.45), e=back); w = K(t, (75.6, 1.85), (75.8, 1.42), e=back); kw = dict(look=(-.3, -.2), sit=1)
        o, eye = ghost(x, y, h, w, lean, ph, r=rot, **kw)
        for q in (g, bk, rd): q.cut(o)
        bk.add(*eye)
    g.ops += [(0, q) for v, q in rd.ops if v] + ([(0, o)] if t >= 69.35 else [])                               # red prints on bare paper, so it stays red
    zoom = lambda f: setattr(f, 'ops', [(v, xf(q, -.55, .62, 1.30)) for v, q in f.ops]); [zoom(f) for f in (g, bk, rd)]; g.ops = [(255, rect(-9, -5, 9, 5))] * (t >= 68.85) + g.ops; return [g, rd, bk]

# ================================================================================================ family (125.0 - 136.0)
SZ, XS = 1.62, -.35                                                                                            # x-height; where the s always stands
def _place(w): s = setting(w, SZ, 0, 0, 'l'); o = [x for c, x in s if c == 's'][0]; return {c: x - o + XS for c, x in s}
WORDS = {w: _place(w) for w in ('ghosti', 'guest', 'host', 'hostile')}; BY = -.55
def family(t):
    F = {i: Form(i) for i in ('ash', 'ochre', 'blue', 'red', 'black')}; bk = F['black']; Z = {}                  # letter -> (x, y, turn)
    seqs = [(124.0, 'ghosti'), (127.55, 'guest'), (129.45, 'host'), (131.05, 'hostile'), (132.95, 'ghosti')]; r = np.random.default_rng(int(round(t * 8)))
    for c in 'ghostuel':
        keys = []
        for j, (a, w) in enumerate(seqs):
            P = WORDS[w].get(c); prev = keys[-1] if keys else None; k = sum(map(ord, c)) % 3 * .07
            if P is not None: q = (P, BY)
            else: q = (prev[1][0] if prev and prev[1][1] == BY else (WORDS['guest'].get(c) or WORDS['hostile'].get(c) or 0), BY + (7.2 if c in 'gul' else -7.6))
            keys.append((a + k, q))
        x, y = keys[0][1]; turn = 0
        for (a, p), (b, q) in zip(keys, keys[1:]):
            if t >= b: u = back(min(1, (t - b) / .42), 1.1) if q[1] == BY else sm(min(1, (t - b) / .42)); x, y = p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u; turn = 14 * (1 - min(1, (t - b) / .42)) * (1 if c in 'gul' else -1) * (abs(q[1] - p[1]) > 1)
        if abs(y - BY) < 6.5: Z[c] = (x, y, turn)
    # its last letter is a small person
    home = WORDS['ghosti']['i']; inn = WORDS['hostile']['i']; xi = K(t, (126.2, home), (126.95, 5.9), (127.9, 5.9), (128.6, 4.05), (129.5, 4.05), (130.15, 3.35), (131.05, 3.35), (131.45, inn), (132.95, inn), (133.35, home)); yi = BY; walk = 126.2 < t < 126.95 or 127.9 < t < 128.6 or 129.5 < t < 130.15
    ti = 9 * np.sin(2 * np.pi * (t - 126.2) * 4) if walk else (K(t, (128.6, 0), (128.85, -13), (129.2, 0)) if 128.6 < t < 129.25 else 0); yi += .13 * abs(np.sin(2 * np.pi * (t - 126.2) * 4)) if walk else 0; big = 1.0
    up = K(t, (133.75, 0), (134.15, .85), e=back)
    # what stands behind the word
    d = K(t, (128.05, 0), (128.55, 1), e=back) * K(t, (131.0, 1), (131.3, 0)); d2 = K(t, (133.9, 0), (134.6, 1), e=back)
    if d > .02: F['ochre'].add(circle(-2.55, .55, 3.0 * d))
    a = K(t, (129.65, 0), (130.2, 1), e=back) * K(t, (131.0, 1), (131.35, 0))
    if a > .02: x0 = 2.95; F['blue'].add(rect(x0, -2.45, x0 + 2.35, -2.45 + 3.3 * a) + []).add(arc(x0 + 1.175, -2.45 + 3.3 * a, 0, 1.175, 0, 180)); F['blue'].cut(rect(x0 + .32, -2.45, x0 + 2.03, -2.45 + 3.3 * a)).cut(arc(x0 + 1.175, -2.45 + 3.3 * a, 0, .855, 0, 180)); F['ochre'].add(rect(x0 + .32, -2.45, x0 + 2.03, -2.45 + 3.3 * a)).add(arc(x0 + 1.175, -2.45 + 3.3 * a, 0, .855, 0, 180))
    h = K(t, (131.45, 0), (131.95, 1), e=back) * K(t, (132.95, 1), (133.3, 0))
    if h > .02:
        jx = r.normal(0, .035); F['red'].add(poly((8.6, 3.9), (8.6, -3.4), (8.6 - 7.4 * h + jx, .55)), poly((-8.6, 4.8), (-3.4, 4.8), (-8.6 + 6.0 * h, 4.8 - 4.0 * h + jx)), poly((-8.6, -4.8), (-8.6, -1.4), (-8.6 + 5.4 * h + jx, -3.4))); bk.add(poly((8.6, -3.7), (8.6, -4.8), (2.4 - jx, -4.8)))
    if d2 > .02:                                                                                               # weighed, and never settling
        th = 3.1 * np.sin(1.9 * (t - 134.1)) * d2; T = lambda q: xf(q, -.55, -2.62, r=th); L = 5.6 * min(1, d2); bk.add(T(rect(-L, -.065, L, .065))).add(poly((-.95, -3.62), (-.15, -3.62), (-.55, -2.66))); F['ochre'].add(T(circle(-4.75, .065 + .78 * d2, .78 * d2))); F['red'].add(T(poly((3.95, .065), (5.45, .065), (4.70, .065 + 1.42 * d2))))
    night = 132.0 <= t < 132.95; L = [letter(c, SZ, x + (r.normal(0, .02) if night else 0), y + up, tn + (r.normal(0, 1.2) if night else 0)) for c, (x, y, tn) in Z.items()] + [letter('i', SZ, xi, yi + up, ti)]
    if night: F['black'] = bk = Form('black', grain=.22, load=.97); bk.add(rect(-9, -5, 9, 5)).cut(*[q for v, q in F['red'].ops if v]).cut(*L); F['red'].cut(*L)                       # the sheet goes black
    else: bk.add(*L)
    s = K(t, (127.4, 1), (127.7, 0)) + K(t, (133.35, 0), (133.75, 1), e=back)
    if s > .02: F['red' if d2 <= .02 or True else 'black'].add(star12(WORDS['ghosti']['g'] - .78, BY + 1.98 + up, .74 * s, rot=K(t, (125, 0), (127.4, 12)) if t < 128 else K(t, (133.35, -30), (133.8, 0), (136.0, 30), e=lin)))
    return [F[i] for i in ('ash', 'ochre', 'blue', 'red', 'black')]

# ================================================================================================ title (256.0 - 265.0)
def bench_cut(x, y, s=1.0):
    """my bench, cut in wood: nine spindles, a crest, a plank with a living edge, four splayed legs. origin: under its middle, on the ground; 1 unit = the seat's height"""
    T = lambda q: xf(q, x, y, s); b = [T(spline([(-1.72, 1.0), (-1.70, .885), (-1.1, .875), (-.3, .893), (.5, .872), (1.2, .89), (1.70, .88), (1.73, 1.0), (1.0, 1.012), (0, 1.0), (-1.0, 1.012)], 10))]
    b += [T(spline([(-1.60, 1.86), (-1.63, 1.93), (-1.56, 1.985), (-.8, 2.035), (0, 2.05), (.8, 2.035), (1.56, 1.985), (1.63, 1.93), (1.60, 1.86), (.8, 1.905), (0, 1.92), (-.8, 1.905)], 10))]
    for k in range(9): u = (k - 4) / 4; x0, x1 = 1.36 * u, 1.47 * u; b.append(T([np.array([(x0 - .020, .99), (x0 + (x1 - x0) * .4 - .031, 1.35), (x1 - .018, 1.95), (x1 + .018, 1.95), (x0 + (x1 - x0) * .4 + .031, 1.35), (x0 + .020, .99)])]))
    for sx, top, foot, z in ((-1, 1.30, 1.62, 0), (1, 1.30, 1.62, 0), (-1, 1.22, 1.36, .11), (1, 1.22, 1.36, .11)): b.append(T([np.array([(sx * (top - .050), .90), (sx * (top + (foot - top) * .45 - .070), .52), (sx * (foot - .036), z), (sx * (foot + .036), z), (sx * (top + (foot - top) * .45 + .070), .52), (sx * (top + .050), .90)])]))
    b.append(T(rect(-1.42, .36, 1.42, .425))); return b
def robin_cut(x, y, s=1.0):
    """black back, red breast"""
    T = lambda q: xf(q, x, y, s); return [T(spline([(-.30, .18), (-.34, .42), (-.25, .66), (-.06, .80), (.12, .74), (.22, .58), (.36, .36), (.56, .12), (.80, -.06), (.76, -.13), (.42, .02), (.20, .03), (-.08, .02)], 10)), T(poly((-.24, .66), (-.42, .60), (-.24, .56))), T(line((-.02, .05), (-.05, -.12), .035)), T(line((.12, .05), (.09, -.12), .035))], [T(spline([(-.31, .20), (-.35, .42), (-.27, .62), (-.12, .66), (-.02, .48), (-.04, .22), (-.16, .08)], 10))], [T(circle(-.11, .655, .035, 16))]
def title(t):
    F = {i: Form(i) for i in ('ochre', 'sky', 'red', 'black')}; bk, sk = F['black'], F['sky']; gy, s = -3.72, 1.92; seat = gy + 1.0 * s; T1 = 261.95
    hill = spline([(-8.8, gy + .95), (-6, gy + .62), (-2.5, gy + .42), (2, gy + .46), (5.5, gy + .70), (8.8, gy + 1.15)], 14, closed=False)[0]; snow = [np.concatenate([hill, [(8.8, -5), (-8.8, -5)]])]
    if t < T1: sk.grain = .26; sk.add(rect(-9, -5, 9, 5)).cut(snow)
    else: sun = K(t, (T1 - .02, .55), (T1 + .28, 1), e=back); F['ochre'].add(circle(.1, -1.15, 3.72 * sun)).cut(snow); far = spline([(-8.8, gy + 1.45), (-7.2, gy + 1.9), (-5.8, gy + 1.35), (-4.4, gy + 1.62), (-3.2, gy + 1.0), (3.4, gy + 1.0), (4.6, gy + 1.75), (6.0, gy + 1.45), (7.4, gy + 2.1), (8.8, gy + 1.7)], 12, closed=False)[0]; sk.add([np.concatenate([far, [(8.8, -5), (-8.8, -5)]])]).cut(circle(.1, -1.15, 3.72)).cut(snow)
    for k in range(7): sk.add(path(np.stack([np.linspace(-7.6 + 2.3 * k, -6.4 + 2.3 * k + .5 * (k % 3), 12), gy - .10 - .22 * (k % 3) + .05 * np.sin(np.linspace(0, 3, 12) + k)], 1), .035))                       # the wind has drawn on the snow
    bk.add(*bench_cut(0, gy, s))
    gx = K(t, (256.9, -9.0), (258.5, -6.1)); y = gy + .13 * abs(np.sin(7 * t)); kw = dict(look=(1, 0)); h, w = 1.95, 1.42; ph = 7 * t; seatx = -1.78
    for a, x0, x1 in ((258.60, -6.1, -5.2), (259.27, -5.2, -4.25)):
        if t >= a: u = min(1, (t - a) / .42); gx = x0 + (x1 - x0) * sm(u); y = gy + hop(t, a, a + .42, .60); sq = K(t, (a + .42, .82), (a + .6, 1), e=back) if t > a + .4 else 1; h, w = 1.95 * sq, 1.42 / sq ** .7
    if t >= 259.94: u = min(1, (t - 259.94) / .5); gx = -4.25 + (seatx + 4.25) * sm(u); y = gy + (seat - gy) * sm(u) + hop(t, 259.94, 260.44, 1.1); kw = dict(look=(.6, -.6), arms=(.5, .5) if u < 1 else (0, 0)); sq = K(t, (260.44, .70), (260.68, 1), e=back) if t > 260.4 else 1; h, w = 1.80 * sq, 1.46 / sq ** .7
    if t >= 260.9: kw = dict(look=(K(t, (260.9, .6), (261.1, 1)), -.5), arms=(0, .6 if (261.05 <= t < 261.2 or 261.35 <= t < 261.5) else 0), sit=1)                  # it pats the place beside it
    if t >= T1: kw = dict(look=(0, .15), sit=1, blink=263.3 <= t < 263.45)
    o, eye = ghost(gx, y - .04, h, w, 0, ph if t < 260.6 else 1.0, **kw)
    for f in F.values(): f.cut(o)
    bk.add(*eye)
    if t < 260.4: ol = shp(o); low = ol.buffer(.045).difference(ol).intersection(shp(snow)); bk.add(geo(low))                                                                                          # over the snow it needs a line
    if t >= T1:
        b, rb, ey = robin_cut(2.45, gy + 1.985 * s + .13, .95); [f.cut(*b, *rb) for f in F.values()]; bk.add(*b).cut(*rb).cut(*ey); F['red'].add(*rb)
        bk.add(word('ghosti', 1.28, .45, 1.72)); lx = setting('ghosti', 1.28, .45, 1.72)[0][1]; F['red'].add(star12(lx - .62, 1.72 + 1.62, .62, rot=K(t, (T1, -30), (T1 + .5, 0), e=back)))
    return [F[i] for i in ('ochre', 'sky', 'red', 'black')]

SEQ = dict(chip=(47.0, 62.6, chip), benches=(68.2, 76.0, benches), family=(125.0, 136.0, family), title=(256.0, 265.0, title))
def times(name): a, b, _ = SEQ[name]; return [a + k * STEP for k in range(int(round((b - a) / STEP + .3)))]
def held(name, k):
    """pulls that are the same sheet as before (nothing moves any more): index of the sheet to show"""
    t = times(name)[k]
    if name == 'chip' and t > 58.875: return int(round((58.875 - 47.0) / STEP))
    return k
if __name__ == '__main__':
    mode, name = sys.argv[1:3]
    if mode == 'preview':
        T = times(name); out = os.path.join(ART, '_preview', name); os.makedirs(out, exist_ok=True); [os.remove(os.path.join(out, f)) for f in os.listdir(out)]; PR.UP, PR.W, PR.H = 60, 960, 540; tiles = []
        for k, t in enumerate(T):
            im = np.ones((540, 960, 3), np.float32) * np.array((.915, .872, .785), np.float32)
            for f in SEQ[name][2](t): f.shift = (0, 0, 0); m = f.mask(np.random.default_rng(0))[..., None]; im *= 1 - m + m * np.array(INK[f.ink], np.float32)
            u = (im * 255).astype(np.uint8)[..., ::-1]; cv2.imwrite(os.path.join(out, f'{k:04d}.jpg'), u); s = cv2.resize(u, (384, 216), interpolation=cv2.INTER_AREA).copy(); cv2.putText(s, f'{t:.3f}', (6, 208), 0, .45, (60, 60, 200), 1, cv2.LINE_AA); tiles.append(s)
        a, b = (int(q) for q in sys.argv[3:5]) if len(sys.argv) > 4 else (0, len(tiles)); every = int(sys.argv[5]) if len(sys.argv) > 5 else 1; tiles = tiles[a:b:every]; n = 5; tiles += [np.zeros_like(tiles[0])] * (-len(tiles) % n); cv2.imwrite(os.path.join(ART, '_preview', name + '.jpg'), np.vstack([np.hstack(tiles[i:i + n]) for i in range(0, len(tiles), n)])); print(name, len(T), 'pulls')
    elif mode == 'pull':
        T = times(name); a, b, st = (int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]) if len(sys.argv) > 5 else 1) if len(sys.argv) > 4 else (0, len(T), 1); out = os.path.join(ART, name); os.makedirs(out, exist_ok=True)
        for k in range(a, min(b, len(T)), st):
            if held(name, k) != k: continue
            rgb, h = pull(SEQ[name][2](T[k]), seed=k + 1000 * list(SEQ).index(name), sheet=1 + list(SEQ).index(name)); save(os.path.join(out, f'{k:04d}'), rgb, h)
        print(name, 'pulled')
