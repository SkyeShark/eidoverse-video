"""the outlines the carved letters are cut from -> assets/letters/outlines.json. The printed alphabet (press.py) is made of overlapping forms; on paper nobody sees where two of them meet, cut in wood and lit
from the side one does. Here the s has a spine whose two edges are straight lines that leave one bowl and enter the other without a corner, the e a plain wedge for a mouth, the t one round hook.
Same proportions, same widths. python letters_cut.py [picture.png]"""
import os, sys, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import press as PR
from shapely.geometry import Polygon, Point, LineString, box
from shapely import affinity
C = lambda x, y, a, b: affinity.scale(Point(x, y).buffer(1, 96), a, b); P = lambda *p: Polygon(p); R = box
soft = lambda g, i=.035, o=.05: g.buffer(-o, 24).buffer(o + i, 24).buffer(-i, 24)                          # corners eased the way a cutter's knife eases them
def tangent(E, F, g0):
    """the straight line that touches ellipse E from below and ellipse F from above, falling to the right: -> the two places where it touches. E, F: (x, y, a, b)"""
    def sup(E, n): return n[0] * E[0] + n[1] * E[1] + np.hypot(E[2] * n[0], E[3] * n[1])
    def at(E, n): L = np.hypot(E[2] * n[0], E[3] * n[1]); return np.array([E[0] + E[2] ** 2 * n[0] / L, E[1] + E[3] ** 2 * n[1] / L])
    f = lambda a: (lambda n: -sup(E, -n) - sup(F, n))(np.array([np.sin(a), np.cos(a)])); lo, hi = np.radians(g0)                   # n: the line's normal, up and to the right; E lies above it, F below
    for _ in range(80):
        m = (lo + hi) / 2
        if f(lo) * f(m) <= 0: hi = m
        else: lo = m
    n = np.array([np.sin(lo), np.cos(lo)]); return at(E, -n), at(F, n), np.degrees(lo)
def s():
    """round the letter once with the knife: over the top bowl, down the spine's lower edge, round the lower counter, along the foot, under the lower bowl, up the spine's upper edge, round the upper counter"""
    T, t, B, b = (.46, .735, .425, .300), (.46, .735, .125, .080), (.47, .275, .455, .310), (.47, .275, .140, .082); u0, u1, a = tangent(t, B, (5, 60)); l0, l1, c = tangent(T, b, (5, 60)); print('the spine falls', round(a, 1), 'and', round(c, 1), 'degrees; its width', round(float(np.dot(u0 - l0, [np.sin(np.radians(a)), np.cos(np.radians(a))])), 3))
    ang = lambda E, q: np.arctan2((q[1] - E[1]) / E[3], (q[0] - E[0]) / E[2]); arc = lambda E, f, g, n=160: np.stack([E[0] + E[2] * np.cos(np.linspace(f, g, n)), E[1] + E[3] * np.sin(np.linspace(f, g, n))], 1); pi = np.pi
    def meets(E, y0, k, lo, hi): f = np.linspace(lo, hi, 20001); q = E[1] + E[3] * np.sin(f) - (y0 + k * (E[0] + E[2] * np.cos(f))); i = int(np.flatnonzero(np.diff(np.sign(q)))[0]); return f[i]
    k, y0 = .0852, .745 - .0852 * .52; m, z0 = .0743, .265 - .0743 * .41                                       # the two ends are cut along these lines
    fT, ft = meets(T, y0, k, -.5, .5), meets(t, y0, k, -.5, .5); fB, fb = meets(B, z0, m, pi - .6, pi + .6), meets(b, z0, m, pi - .6, pi + .6); w = lambda f, lo: (f - lo) % (2 * pi) + lo
    return Polygon(np.concatenate([arc(T, fT, w(ang(T, l0), fT)), arc(b, ang(b, l1), w(fb, ang(b, l1) - 2 * pi)), arc(B, fB, w(ang(B, u1), fB)), arc(t, w(ang(t, u0), 0), ft)])).buffer(0)
def letters():
    G = {k: (Polygon(), w) for k, (g, w) in PR.ABC.items()}; W = .37; out = {k: ([np.asarray(q, float) for q in g], w) for k, (g, w) in PR.ABC.items()}
    e = C(.56, .5, .56, .535).difference(C(.56, .60, .165, .20).intersection(R(0, .575, 2, 2))).difference(P((.485, .425), (1.6, .425), (1.6, .150), (.485, .330)))
    t = P((.17, 1.20), (.17 + W, 1.36), (.17 + W, .30), (.17, .30)).union(R(0, .72, .80, .985)).union(C(.515, .335, .345, .355).intersection(R(0, -1, 2, .335))).union(R(.17, .33, .17 + W, .5)).difference(C(.17 + W + .078, .335, .078, .108)).difference(R(.17 + W, .335, 2, .72)).difference(P((.695, .50), (1.2, .50), (1.2, .13), (.80, .185)))
    for k, g, w in (('s', s(), .93), ('e', e, 1.10), ('t', t, .80)): out[k] = (PR.geo(soft(g)), w)
    for k in 'osetu':                                                                                         # a round letter is drawn a little below the line; in wood it gets a planed foot there, or it could not stand on a beam without sinking into it
        c, w = out[k]; g = Polygon(c[0], [q for q in c[1:]]).intersection(R(-1, .0, 3, 3)); out[k] = (PR.geo(g.buffer(-.012, 12).buffer(.012, 12)), w)
    return out
def even(c, step=.012):
    """points at an even distance along the outline, close where it turns: no slivers, no gaps"""
    c = np.asarray(c, float); c = c[np.linalg.norm(np.roll(c, -1, 0) - c, axis=1) > 1e-6]; q = np.vstack([c, c[:1]]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); n = max(24, int(L[-1] / step)); u = np.arange(n) * L[-1] / n; p = np.stack([np.interp(u, L, q[:, i]) for i in (0, 1)], 1)
    for _ in range(2): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4                                    # the cutter's hand
    return p
if __name__ == '__main__':
    D = {k: dict(c=[even(c).round(5).tolist() for c in g], w=w) for k, (g, w) in letters().items()}; f = os.path.join(PR.HERE, '..', 'assets', 'letters', 'outlines.json'); old = json.load(open(f)); D['star'] = old['star']; json.dump(D, open(f, 'w'))
    for k in D: print(k, 'w', D[k]['w'], [len(c) for c in D[k]['c']], 'moved at most', round(max(Polygon(D[k]['c'][0]).exterior.hausdorff_distance(Polygon(old[k]['c'][0]).exterior), 0), 3))
    if len(sys.argv) > 1:
        import cv2; K = 420; ims = []
        for ch in 'ghostiuel': im = np.full((int(2.25 * K), int(1.3 * K), 3), 255, np.uint8); q = lambda c: (((np.array(c) * [1, -1] + [.08, 1.55]) * K) * 16).astype(np.int32); cv2.fillPoly(im, [q(c) for c in old[ch]['c']], (205, 215, 255), cv2.LINE_AA, 4); cv2.fillPoly(im, [q(c) for c in D[ch]['c']], (90, 80, 75), cv2.LINE_AA, 4); ims.append(im)
        cv2.imwrite(sys.argv[1], np.vstack([np.hstack(ims[:5]), np.hstack(ims[5:] + [np.full_like(ims[0], 255)])]))
