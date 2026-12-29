"""the word in the sand, as a finger draws it. word(text) -> strokes in metres on the patch: x to the right, y up the letter, origin under the first letter's left foot; letters .42 m tall.
A stroke: dict(letter, i, points [(x, y)...] evenly spaced about 6 mm apart, length). The hand and the sand both read this file."""
import json, math, os
H = .42
# one stroke a list of (x, y) in letter heights; curves go smoothly through the points. A little uneven, like a hand
SHAPES = {
    'A': (.74, [[(.02, .00), (.16, .36), (.29, .72), (.385, 1.00)], [(.385, 1.00), (.47, .70), (.59, .33), (.70, -.02)], [(.145, .335), (.33, .355), (.565, .34)]]),
    'W': (1.02, [[(.00, .99), (.09, .60), (.19, .22), (.265, .00)], [(.265, .00), (.35, .30), (.43, .56), (.495, .76)], [(.495, .76), (.57, .45), (.66, .18), (.735, .01)], [(.735, .01), (.82, .34), (.90, .68), (.985, 1.01)]]),
    'F': (.60, [[(.06, 1.00), (.055, .66), (.06, .32), (.05, -.01)], [(.06, .985), (.27, 1.00), (.52, .985)], [(.06, .545), (.24, .555), (.42, .54)]]),
    'U': (.72, [[(.05, 1.00), (.045, .62), (.07, .24), (.20, .03), (.36, -.01), (.51, .05), (.61, .27), (.625, .64), (.62, 1.01)]]),
    'L': (.58, [[(.06, 1.01), (.055, .64), (.05, .30), (.06, .015)], [(.06, .015), (.27, .00), (.50, .012)]]),
    'E': (.62, [[(.06, 1.00), (.05, .66), (.055, .33), (.06, .00)], [(.06, .99), (.28, 1.00), (.50, .985)], [(.06, .52), (.24, .53), (.43, .52)], [(.06, .005), (.29, -.005), (.53, .01)]]),
}
GAP = .17
def smooth(P, step=.006):
    """a curve through the points (centripetal enough for a hand), evenly spaced"""
    if len(P) < 3: P = [P[0], ((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2), P[1]]
    Q = [P[0]] + list(P) + [P[-1]]; out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for k in range(24):
            t = k / 24; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    out.append(P[-1]); L = [0.0]
    for p, q in zip(out, out[1:]): L.append(L[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    n = max(2, int(L[-1] / step)); res = []; j = 0
    for k in range(n + 1):
        s = L[-1] * k / n
        while j < len(L) - 2 and L[j + 1] < s: j += 1
        u = (s - L[j]) / max(1e-9, L[j + 1] - L[j]); res.append((out[j][0] + (out[j + 1][0] - out[j][0]) * u, out[j][1] + (out[j + 1][1] - out[j][1]) * u))
    return res
def left_edges(text):
    """where each letter begins (metres), and where the word ends"""
    x, out = 0.0, []
    for c in text: out.append(x * H); x += SHAPES[c][0] + GAP
    return out, (x - GAP) * H
def word(text, x0=0.0, first=0):
    """strokes of the letters text[first:], the earlier letters only take up their room"""
    out = []; E, _ = left_edges(text)
    for i, c in enumerate(text):
        if i < first: continue
        for s in SHAPES[c][1]:
            P = smooth([((x) * H + E[i] + x0, y * H) for x, y in s]); out.append(dict(letter=c, i=i, points=[(round(a, 4), round(b, 4)) for a, b in P], length=round(sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(P, P[1:])), 4)))
    return out
if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); D = dict(height=H, awful=word('AWFUL'), e_bar=word('AWE', first=2)[-1:], ful=word('AWEFUL', first=3), widths={t: round(left_edges(t)[1], 3) for t in ('AWFUL', 'AWE', 'AWEFUL')})
    json.dump(D, open(os.path.join(here, 'strokes.json'), 'w')); print(D['widths'], len(D['awful']), 'strokes', round(sum(s['length'] for s in D['awful']), 2), 'm')
    from PIL import Image, ImageDraw
    P = 420; im = Image.new('RGB', (int(2.6 * P), int(1.8 * P)), (150, 140, 122)); d = ImageDraw.Draw(im)
    for row, S in ((0, D['awful']), (1, word('AWE')), (2, word('AWEFUL'))):
        for s in S: d.line([((.12 + a) * P, (.50 + row * .56 - b) * P) for a, b in s['points']], fill=(70, 60, 48), width=9, joint='curve')
    im.save(os.path.join(here, 'strokes.png'))
