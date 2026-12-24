"""_hull.py: the lines of the old sampan in its own frame: x to the bow, y to port, z up from the water (metres). One place for boat.py, cherry.py and the grower of the tree (trees/cherry/build/grow.py): plain Python, no Blender.
Flat bottom with a little rocker, two broad planks and a wale a side that lean out, blunt bow transom, the stern swept up into two horns."""
import math
def curve(P):
    """a smooth line through (x, value) points, no overshoot (monotone cubic)"""
    X, Y = [p[0] for p in P], [p[1] for p in P]; n = len(P); d = [(Y[i + 1] - Y[i]) / (X[i + 1] - X[i]) for i in range(n - 1)]; m = [d[0]] + [0. if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1]]
    def f(x):
        if x <= X[0]: return Y[0] + m[0] * (x - X[0])
        if x >= X[-1]: return Y[-1] + m[-1] * (x - X[-1])
        i = next(k for k in range(n - 1) if x <= X[k + 1]); h = X[i + 1] - X[i]; t = (x - X[i]) / h; return (2 * t ** 3 - 3 * t * t + 1) * Y[i] + (t ** 3 - 2 * t * t + t) * h * m[i] + (3 * t * t - 2 * t ** 3) * Y[i + 1] + (t ** 3 - t * t) * h * m[i + 1]
    return f
STERN, BOW = -2.70, 2.86                                                                  # the foot lines of the two transoms at deck height
sheer = curve([(-3.30, 1.16), (-2.95, .92), (-2.60, .715), (-2.10, .505), (-1.45, .345), (-.6, .262), (.3, .245), (1.2, .275), (2.0, .345), (2.6, .43), (3.05, .505)])      # top edge of the side
keel = curve([(-2.95, .16), (-2.60, .02), (-2.15, -.165), (-1.55, -.305), (-.8, -.362), (.2, -.370), (1.1, -.345), (1.8, -.245), (2.35, -.075), (2.75, .085), (3.0, .185)])      # the flat bottom
wide = curve([(-3.30, .52), (-2.70, .555), (-2.1, .665), (-1.3, .800), (-.4, .862), (.5, .868), (1.4, .800), (2.1, .672), (2.6, .520), (2.95, .395)])      # half breadth at the sheer
foot = curve([(-3.30, .36), (-2.70, .395), (-2.1, .475), (-1.3, .585), (-.4, .640), (.5, .645), (1.4, .585), (2.1, .470), (2.6, .350), (2.95, .265)])      # half breadth of the bottom
def side(x, t, out=0.):
    """a point of the port side: t 0 at the bottom's edge .. 1 at the sheer; out: metres off the skin"""
    y0, y1, z0, z1 = foot(x), wide(x), keel(x), sheer(x); y = y0 + (y1 - y0) * t + .034 * math.sin(math.pi * t); z = z0 + (z1 - z0) * t
    if out: l = math.hypot(z1 - z0, y1 - y0) or 1.; y += out * (z1 - z0) / l; z -= out * (y1 - y0) / l
    return (x, y, z)
AFT, FORE = -1.46, 1.40                                                                   # the two bulkheads: between them the boards are taken out, the earth lies there
BEAM = -.80                                                                              # a cross beam that stayed; a root lies over it
TREE = (.20, .02)                                                                         # where the trunk stands
def inner(x, z, wall=.036):
    """half breadth inside the planks at height z"""
    z0, z1 = keel(x), sheer(x); t = min(1., max(0., (z - z0) / (z1 - z0))); return foot(x) + (wide(x) - foot(x)) * t + .034 * math.sin(math.pi * t) - wall
def earth(x, y):
    """top of the soil"""
    r2 = (x - TREE[0]) ** 2 + 1.6 * (y - TREE[1]) ** 2; q = .5 * math.sin(3.1 * x + 1.3) * math.sin(4.3 * y + .4) + .3 * math.sin(7.7 * x - 2.1 * y) + .2 * math.sin(11.3 * y + 5.1 * x + 2.); e = max(0., abs(y) / inner(x, .15) - .75) / .25
    return .155 + .150 * math.exp(-r2 / .42) + .018 * q - .022 * e * e
LIST, TRIM = 1.7, -.35                                                                    # degrees: heeled a little to the side of the long arms, a little down by the stern
