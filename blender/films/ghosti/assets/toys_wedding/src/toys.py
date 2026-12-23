"""toys.py: every piece, modelled. Lengths in millimetres; each builder returns objects standing at their own pivots, unposed.
The layout of the chip is the drawing's (prints.py: chip), U() takes its units to the stage."""
import math, os
import bpy
import numpy as np
from mathutils import Matrix, Vector
import geo as G, mats as T
from geo import Shape, block, softbar, turned, ball, wire, ribbon, plate, strip, screw, sstep, fbm, spline, even
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 45.5; CX, CY = -172., -20.; BOARD = 264.; TOP = 6.0                                                       # mm a unit of the drawing; the chip's middle on the stage; the slate's face
U = lambda x, y: np.array([(x + 3.65) * S + CX, (y + .45) * S + CY])
g = np.random.default_rng(5)

class Mats:
    """made once, asked for by name"""
    def __init__(s): s.c = {}
    def __getattr__(s, n):
        c = s.__dict__['c']
        if n not in c: c[n] = getattr(s, '_' + n)()
        return c[n]
    def _ebony(s): return T.ebonised('toy.ebony', 2)
    def _ebony_x(s): return T.ebonised('toy.ebony_x', 0, wear=.45)
    def _ebony_y(s): return T.ebonised('toy.ebony_y', 1, wear=.55)
    def _enamel(s): return T.enamel()
    def _slate(s): return T.slate(size=BOARD)
    def _brass(s): return T.metal('toy.brass', (.80, .55, .225), (.23, .125, .045), .27, .55, 0)
    def _brass_y(s): return T.metal('toy.brass_y', (.80, .55, .225), (.23, .125, .045), .27, .55, 1)
    def _copper(s): return T.metal('toy.copper', (.86, .405, .235), (.25, .085, .045), .25, .6, 0)
    def _copper_wire(s): return T.metal('toy.copper_wire', (.90, .43, .25), (.34, .125, .065), .20, .45, uv=True)
    def _tin(s): return T.metal('toy.tin', (.70, .69, .66), (.26, .25, .235), .30, .5, 2, brushed=.1)
    def _solder(s): return T.metal('toy.solder', (.74, .72, .68), (.33, .31, .28), .24, .4, 2, brushed=.05)
    def _blue(s): return T.painted('toy.paint_blue', (.022, .110, .330), 0, wear=.55, rough=.55, under=(.42, .37, .28))
    def _ochre_head(s): return T.painted('toy.milkpaint_ochre', (.640, .425, .070), 2, stroke=1, wear=.22, rough=.70, crackle=.7, wood=(.42, .26, .13), k=.35)
    def _red(s): return T.painted('toy.paint_vermilion', T.RED, 2, wear=.50, rough=.42, coat=.18, under=(.50, .42, .30), wood=(.36, .205, .10), k=.7)
    def _black(s): return T.ebonised('toy.ebony_dancer', 2, wear=.62, rough=.36, k=.8)
    def _ivory(s): return T.ivory()
    def _eye(s): return T.black_glass()
    def _iron(s): return T.lacquer_wire('toy.wire_black', (.016, .015, .016), (.20, .17, .15), .35, .36)
    def _redwire(s): return T.lacquer_wire('toy.wire_red', (.320, .0170, .0050), (.80, .38, .21), .45, .32)
    def _wood(s): return T.bare_wood()
    def _thread(s): return T.thread()
    def _crepe_rose(s): return T.paper('toy.crepe_rose', (.70, .225, .235), .50, True)
    def _crepe_cream(s): return T.paper('toy.crepe_cream', (.78, .70, .58), .50, True)
    def _crepe_rose2(s): return T.paper('toy.crepe_rose_flower', (.72, .25, .27), .40, True)
    def _crepe_ochre(s): return T.paper('toy.crepe_ochre_flower', (.74, .50, .10), .40, True)
    def wheel(s, n): return s.c.setdefault('wheel_' + n, T.painted('toy.wheel_' + n, dict(ochre=T.OCHRE, sky=T.SKY, rose=T.ROSE, ash=T.ASH)[n], 0, stroke=0, wear=.46, rough=.60, wood=(.40, .25, .13), k=.8, uv=True))
    def _sheet(s): return T.laid_paper()
    def paper(s, n): return s.c.setdefault('paper_' + n, T.paper('toy.paper_' + n, dict(red=(.390, .0215, .0062), blue=(.018, .080, .280), ochre=(.70, .45, .070), black=(.018, .017, .018), rose=(.66, .215, .215), cream=(.80, .74, .62))[n], .16 if n == 'black' else .30))

# ================================================================================================ the seven days
def cube(M, c, i, name):
    r = np.random.default_rng(40 + i); s = block(*(22 + r.uniform(-.45, .45, 3)), r=r.uniform(.8, 1.35), step=.8, arc=4); u = s.V[:, 2] / 22; s.V[:, 0] += (u - .5) * r.uniform(-.35, .35) + s.V[:, 1] * r.uniform(-.012, .012); s.V[:, 1] += (u - .5) * r.uniform(-.35, .35); s.wobble(.16, 9., i, 3).worn(1.1).knocks(16, 50 + i, (.5, 1.9), .42); s.wobble(.05, 1.6, i + 9, 2)
    s.V[:, 2] -= s.V[:, 2].min(); return s.make(name, M.ebony if i % 2 else M.ebony_x, c)
def star(M, c, name='star', R=15.):
    """the seventh day: twelve petals of vermilion enamel in copper cells, on a dished back that lets it rock"""
    a15 = math.pi / 12; R0 = R / (1 + math.sin(a15)); a = R0 * math.sin(a15); nt, nr = 12 * 26, 74; th = np.arange(nt) * 2 * math.pi / nt; ph = (th + a15) % (2 * a15) - a15; out = R0 * np.cos(ph) + np.sqrt(np.maximum(0, a * a - (R0 * np.sin(ph)) ** 2)); u = (np.linspace(0, 1, nr + 1)[1:]) ** .85
    r = u[:, None] * out[None]; p = np.repeat(ph[None], nr, 0); x, y = r * np.cos(p), r * np.sin(np.abs(p)); along = x * math.cos(a15) + y * math.sin(a15); sd = np.where(along < R0 * math.cos(a15), y * math.cos(a15) - x * math.sin(a15), np.hypot(x - R0, y) - a); q = np.maximum(0, -sd); rr = r / R
    top = 2.0 + .55 * (1 - rr ** 2) + .26 * np.exp(-(q / .20) ** 2) + .80 * (1 - np.exp(-np.maximum(0, q - .12) / .55)) * sstep(r, 2.2, 4.); boss = np.sqrt(np.maximum(0, 2.15 ** 2 - r ** 2)); top = np.maximum(top, 2.0 + .55 + boss * .72); glass = sstep(q, .16, .34) * sstep(r, 2.35, 2.6); X, Y = r * np.cos(th), r * np.sin(th)
    V = [np.stack([X, Y, top], -1)]; gl = [glass]; ed = [np.clip(1.2 - q / .75, 0, 1) * .85 * (r > 2.3) + (r <= 2.3) * .4]; cav = [np.exp(-((q - .06) / .10) ** 2) * .0 + sstep(r, 2.1, 2.3) * (1 - sstep(r, 2.5, 3.)) * .7]
    for k_, (sc, z) in enumerate(((1.012, 1.75), (1.016, 1.35), (1.0, .95), (.965, .72))): V.append(np.stack([out * sc * np.cos(th), out * sc * np.sin(th), np.full(nt, z)], -1)[None]); gl.append(np.zeros((1, nt))); ed.append(np.full((1, nt), .8)); cav.append(np.zeros((1, nt)))
    for sc in (.75, .5, .25): V.append(np.stack([out * sc * np.cos(th), out * sc * np.sin(th), np.full(nt, .72 * sc ** 2)], -1)[None]); gl.append(np.zeros((1, nt))); ed.append(np.zeros((1, nt))); cav.append(np.full((1, nt), .3))
    V, gl, ed, cav = [np.concatenate(q_) for q_ in (V, gl, ed, cav)]; m = len(V); ix = np.arange(m * nt).reshape(m, nt); F = np.stack([ix[:-1], ix[1:], np.roll(ix, -1, 1)[1:], np.roll(ix, -1, 1)[:-1]], -1).reshape(-1, 4); n = m * nt; tri = np.concatenate([np.stack([ix[0], np.roll(ix[0], -1), np.full(nt, n)], 1), np.stack([np.roll(ix[-1], -1), ix[-1], np.full(nt, n + 1)], 1)]); P = np.concatenate([V.reshape(-1, 3), [(0, 0, 2.55 + 2.15 * .72), (0, 0, 0)]]); s = Shape(P, [F, tri], glass=np.append(gl.ravel(), [0, 0]), edge=np.append(ed.ravel(), [.4, 0]), cav=np.append(cav.ravel(), [0, .3])); s.V[:, 2] += .10 * fbm(s.V / 5., 3, 3) * s.at['glass']; return s.make(name, M.enamel, c)

# ================================================================================================ the chip
def chip(M, c):
    """-> {name: (object, home (x, y, z) mm, appears at, how)}"""
    P = {}; add = lambda n, o, x, y, z, t, how='pop': P.__setitem__(n, (o, (x, y, z), t, how))
    s = block(BOARD, BOARD, TOP, r=.7, step=3.2, arc=3).worn(.6, 1); r = np.random.default_rng(3); rim = np.maximum(np.abs(s.V[:, 0]), np.abs(s.V[:, 1])) > BOARD / 2 - 1.2; s.at['edge'] = s.at['edge'] * 1.
    for i in r.choice(np.flatnonzero(rim), 46, False): q = np.linalg.norm(s.V - s.V[i], axis=1) / r.uniform(2.5, 7.); d = np.clip(1 - q * q, 0, 1) * r.uniform(.2, .9); s.V[:, :2] -= np.sign(s.V[:, :2]) * (np.abs(s.V[:, :2]) > BOARD / 2 - 3.) * d[:, None]; s.at['edge'] = np.maximum(s.at['edge'], d)
    add('slate', s.make('slate', M.slate, c), CX, CY, 0, 49.5, 'slide')
    L, w, h = BOARD + 11., 6.2, 8.6
    for k, (n, x, y, turn, ln) in enumerate((('N', 0, 1, 0, L), ('E', 1, 0, 90, BOARD - 1.4), ('S', 0, -1, 0, L), ('W', -1, 0, 90, BOARD - 1.4))):
        s = block(ln, w, h, r=.62, step=2.4, arc=3).wobble(.05, 14., k, 2).worn(.6).knocks(7, 70 + k, (.6, 1.6), .28); sc = [screw(2.0, .55, turn=g.uniform(0, 180)).move(q, 0, h - .12) for q in ((-.36 * ln, 0., .36 * ln) if k % 2 else (-.46 * ln, -.16 * ln, .16 * ln, .46 * ln))]
        for q in sc: s = s + q
        add('frame_' + n, s.turn(turn).make('frame_' + n, M.brass_y if turn else M.brass, c), CX + x * (BOARD / 2 + w / 2 - .4), CY + y * (BOARD / 2 + w / 2 - .4), 0, 49.75 + .125 * k)
    # its legs: brass, bent like a gull's wing
    leg = lambda L_=15.: spline([(-5, 0, 4.4), (2, 0, 4.4), (5.6, 0, 4.0), (7.6, 0, 2.2), (9.4, 0, .75), (12, 0, .55), (L_, 0, .55)], 5)
    for k, y in enumerate(np.linspace(-2.9, 2.0, 9)): s = strip(leg(16.), 5.4, 1.05, (0, 1, 0)).wobble(.05, 5., k).worn(.35, 1).turn(180); add(f'pin_W{k}', s.make(f'pin_W{k}', M.brass, c), CX - BOARD / 2 - w, U(0, y)[1], 0, 50.25 + .125 * (k // 3))
    for k, x in enumerate(np.linspace(-6.05, -1.25, 9)): s = strip(leg(16.), 5.4, 1.05, (0, 1, 0)).wobble(.05, 5., 20 + k).worn(.35, 1).turn(-90); add(f'pin_S{k}', s.make(f'pin_S{k}', M.brass_y, c), U(x, 0)[0], CY - BOARD / 2 - w, 0, 50.625 + .125 * (k // 3))
    for k in range(7): s = strip(spline([(-5, 0, 4.4), (3, 0, 4.4), (7, 0, 3.2), (10, 0, 1.2), (14, 0, .55), (27., 0, .55)], 5), 3.3, 1.05, (0, 1, 0)).wobble(.05, 5., 40 + k).worn(.35, 1).turn(90); add(f'pin_N{k}', s.make(f'pin_N{k}', M.brass_y, c), U(-6.05 + .80 * k, 0)[0], CY + BOARD / 2 + w, 0, 50.125)
    # the field of copper studs
    me = []
    for v in range(5): s = block(7.9, 7.9, 3.4, r=.9, step=.8); s.V[:, 2] += (s.V[:, 2] > 2.) * .75 * (1 - np.clip(np.hypot(s.V[:, 0], s.V[:, 1]) / 5.4, 0, 1) ** 2); s.wobble(.16, 2.6, 60 + v, 2).worn(.9); me.append(s.me(f'stud_{v}', M.copper))
    for r_ in range(5):
        for q in range(6): x, y = U(-6.2 + .27 * q + .085, 1.95 - .27 * r_ - .085); add(f'stud_{r_}{q}', G.obj(f'stud_{r_}{q}', me[(r_ * 3 + q) % 5], c), x, y, TOP, 50.25 + .125 * r_)
    # the big black block with its brass dot, the red square, the four bars
    s = block(77, 71, 15, r=1.1, step=1.7, arc=4).wobble(.22, 26., 7, 3).worn(1.).knocks(34, 80, (.7, 2.6), .5); d = turned([(0, 0), (3.1, 0), (3.1, .1), (2.9, .32), (0, .42)], 40, .35).mat(1).set(edge=.3).move(-30, 27, 14.95); s = s + d; add('block', s.make('block', [M.ebony_x, M.brass], c), *U(-3.20, 1.335), TOP, 50.5, 'heavy')
    s = block(32, 32, 5.2, r=1.0, step=.8, arc=4); q = 16 - np.maximum(np.abs(s.V[:, 0]), np.abs(s.V[:, 1])); s.V[:, 2] += np.where(s.V[:, 2] > 3.5, .55 * (1 - np.exp(-np.maximum(q, 0) / 1.6)) + .3 * np.exp(-(q / .35) ** 2) * 0, 0); s.wobble(.09, 6., 5); s.worn(.9); s.set(glass=sstep(s.V[:, 2] + .35 * fbm(s.V / 1.1, 4), 1.0, 1.5), edge=np.clip(s.at['edge'] * .9 + .5 * np.exp(-np.maximum(q, 0) / 1.0), 0, 1)); add('square', s.make('square', M.enamel, c), *U(-1.75, 1.77), TOP, 50.75)
    for k in range(4): s = block(5.6, 29.8, 5.4, r=.7, step=.8, arc=3).wobble(.10, 7., k, 2).worn(.6).knocks(7, 90 + k, (.4, 1.2), .3); add(f'bar_{k}', s.make(f'bar_{k}', M.ebony_y, c), *U(-2.04 + .24 * k, .875), TOP, 50.875 + .125 * (k // 2))
    # the bus: six copper tracks, one inside the other
    for k in range(6): a, b, y0 = -6.2 + .16 * k, -3.20 - .16 * k, -.55 + .13 * k; pth = [U(a, .50), U(a, y0), U(b, y0), U(b, .53)]; s = ribbon(pth, 2.7, 1.25, .22).wobble(.05, 9., k, 2).worn(.4, 1); m = s.V.mean(0) * (1, 1, 0); s.move(*(-m)); add(f'track_{k}', s.make(f'track_{k}', M.copper, c), m[0], m[1], TOP, 50.75 + .125 * k)
    # the square spiral, wound a turn at a time
    p = [np.array([-5.35, -1.98])]; L_, d_ = .20, 0
    for k in range(13): p.append(p[-1] + L_ * np.array(((1, 0), (0, -1), (-1, 0), (0, 1))[d_ % 4])); d_ += 1; L_ += .20 * (k % 2)
    q = np.array([U(*a) for a in p]); full = even(G.rounded_outline(np.concatenate([q[:1] - (q[1] - q[0]) * .01, q]), 1.7, 6)[3:-3], .8); full = np.concatenate([full, np.zeros((len(full), 1))], 1); sl = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(full, axis=0), axis=1))]); cuts = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]); mid = np.array([*U(-5.30, -2.05), 0]); full = full + np.stack([np.zeros(len(full)), np.zeros(len(full)), .25 * np.sin(sl / 17.)], 1)
    for j, (a, b) in enumerate(((0, 4), (4, 7), (7, 10), (10, 13))): w_ = (sl >= cuts[a] - .9) & (sl <= cuts[b] + .1); s = wire(full[w_] - mid + (0, 0, .95), .95, 12).worn(1., 1); s.uv[:, 0] += sl[w_][0]; s.set(edge=.2, cav=0.); add(f'spiral_{j}', s.make(f'spiral_{j}', M.copper_wire, c), mid[0], mid[1], TOP, 51.125 + .125 * j)
    # two combs that slide into each other
    w2 = 5.4; cmb = lambda xs, L1, rail: [(-33, 0), (33, 0), (33, -rail)] + sum([[(x + w2 / 2, -rail), (x + w2 / 2, -L1), (x - w2 / 2, -L1), (x - w2 / 2, -rail)] for x in sorted(xs, reverse=True)], []) + [(-33, -rail)]
    s = plate([G.rounded_outline(cmb((-30.3, -2.9, 24.5), 70, 8.5), .5, 3)], 6., .55, 3).move(0, 38, 3.).worn(.5, 1); add('comb_a', s.make('comb_a', M.ebony_y, c), *U(-3.03, -2.14), TOP, 51.375)
    s = plate([G.rounded_outline(cmb((-24.5, 2.9, 30.3), 66, 7.5), .5, 3)], 4.4, .5, 3).move(0, 38, 2.2).turn(180).worn(.5, 1); add('comb_b', s.make('comb_b', M.brass_y, c), *U(-2.90, -2.14), TOP, 51.5, 'interlock')
    # tin balls in a field
    me = []
    for v in range(4): s = turned([(0, 0), (1.9, 0), (2.7, .5)] + G.arc_pts(0, 2.6, 3.5, -30, 90, 12), 32); s.scale(1 + .03 * g.normal(), 1, 1 + .05 * g.normal()).wobble(.13, 2.8, 30 + v, 2).worn(3.); s.set(cav=(1 - sstep(s.V[:, 2], .2, 1.2)) * .7); me.append(s.me(f'dot_{v}', M.tin))
    for r_ in range(8):
        for q in range(4): add(f'dot_{r_}{q}', G.obj(f'dot_{r_}{q}', me[(r_ * 5 + q * 3) % 4], c), *U(-1.92 + .27 * q, -.75 - .27 * r_), TOP, 51.5 + .125 * (r_ // 2))
    s = block(66, 28.2, 9, r=1.0, step=1.3, arc=4).wobble(.16, 16., 3).worn(.9).knocks(22, 95, (.6, 2.2), .45); add('blue', s.make('blue', M.blue, c), *U(-2.30, -.29), TOP, 51.75)
    s0 = [wire(np.concatenate([5.6 * np.stack([np.cos(t), np.sin(t), 0 * t], 1) for t in (np.linspace(0, 2 * math.pi, 65),)]) + (0, 0, 1.15), 1.15, 12, False).worn(1.2, 1).set(edge=.25, cav=0.)]
    for k, (x, y) in enumerate(((-4.6, -1.0), (-4.2, -2.1), (-4.2, -2.75), (-2.0, .2), (-1.45, .2))): add(f'ring_{k}', s0[0].copy().turn(70 * k).make(f'ring_{k}', M.brass, c), *U(x, y), TOP, 51.875 + .125 * (k > 2))
    return P

# ================================================================================================ the verse
UNIT = 16.0; WR = .70; PX, PY = (-30., -8., -28., 28.), (1.42, .40, -.62, -1.64)                                 # the x-height; the wire's radius; where each line starts and stands (mm; drawing's units)
def _settle(P, D, k=.050):
    """a wire laid on itself: where it comes by again it passes over with its real thickness -> z of every point (mm)"""
    n = len(P); s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))]); cell = D; H = {}; I = np.floor(P / cell).astype(int)
    for i, (a, b) in enumerate(I.tolist()): H.setdefault((a, b), []).append(i)
    pi, pj = [], []
    for (a, b), L in H.items():
        N = np.array([j for x in (-1, 0, 1) for y in (-1, 0, 1) for j in H.get((a + x, b + y), [])]); L = np.array(L); A, B = np.repeat(L, len(N)), np.tile(N, len(L)); w = s[B] - s[A] > 2.6 * D; pi.append(A[w]); pj.append(B[w])
    pi, pj = np.concatenate(pi), np.concatenate(pj); d2 = ((P[pi] - P[pj]) ** 2).sum(1); w = d2 < D * D * .98; pi, pj, need = pi[w], pj[w], np.sqrt(np.maximum(0, D * D * 1.02 - d2[w])); z = np.zeros(n); R = int(9. / (s[-1] / n)); off = np.arange(-R, R + 1); par = -k * (off * s[-1] / n) ** 2
    for _ in range(7):
        b = np.zeros(n); np.maximum.at(b, pj, z[pi] + need); q = np.full(n, 0.)
        for o, c_ in zip(off[::4], par[::4]):
            lo, hi = max(0, o), min(n, n + o); q[lo:hi] = np.maximum(q[lo:hi], np.where(b[lo - o:hi - o] > 1e-6, b[lo - o:hi - o] + c_, 0))
        q = np.maximum(q, b); w_ = np.hanning(2 * int(1.6 / (s[-1] / n)) + 3); w_ /= w_.sum(); q = np.maximum(np.convolve(np.pad(q, len(w_) // 2, 'edge'), w_, 'valid')[:n], b)
        if np.abs(q - z).max() < .01: z = q; break
        z = q
    return z
class Verse:
    """one line of the poem: the wire's points on the page (mm; x along the line, y above it, z its thickness over itself), its bars and dots"""
    def __init__(s, i, step=.70):
        D = np.load(os.path.join(HERE, 'tex', 'verse.npz')); W = D[f'wire{i}'] * UNIT; W = even(W, .22); z = _settle(W, 2 * WR); d = np.hypot(*np.diff(W, axis=0).T); sl = np.concatenate([[0], np.cumsum(d)]); r = np.random.default_rng(20 + i); lift = np.interp(sl, np.arange(0, sl[-1] + 40, 23.), np.abs(r.normal(0, .42, int(sl[-1] // 23) + 3))[:len(np.arange(0, sl[-1] + 40, 23.))]); z = z + lift
        n = int(sl[-1] / step); u = np.linspace(0, sl[-1], n); s.W = np.stack([np.interp(u, sl, W[:, 0]), np.interp(u, sl, W[:, 1]), np.interp(u, sl, z) + WR], 1); s.s = u; s.L = sl[-1]; s.i = i; s.n = n; s.width = s.W[:, 0].max(); s.x0, s.y0 = PX[i], U(0, PY[i])[1]
        w = max(3, int(70. / step)); k = np.hanning(2 * w + 1); k /= k.sum(); s.adv = np.maximum.accumulate(np.convolve(np.pad(s.W[:, 0], w, 'reflect', reflect_type='odd'), k, 'valid'))                          # how far along the line the hand has come
        at = lambda p: int(np.argmin(((s.W[:, :2] - p) ** 2).sum(1))); s.bars = []
        for j in range(int(D[f'nb{i}'])):
            b = D[f'bar{i}_{j}'] * UNIT; P = G.spline(np.concatenate([b[:-1], np.zeros((len(b) - 1, 1))], 1), 12); m = at(b[-1]); zt = max(s.W[q, 2] for q in range(max(0, m - 60), min(n, m + 60)) if np.hypot(*(s.W[q, :2] - b[-1])) < 2.) + 2 * WR; P[:, 2] = zt + .05; s.bars.append((P, m, b[-1]))
        s.dots = [(d_ * UNIT, at(d_ * UNIT - (0, .5 * UNIT))) for d_ in D[f'dots{i}']]
def verse(M, c):
    """-> [(Verse, wire object, [bar objects], [dot objects])]; meshes are written pose by pose in build.py"""
    out = []
    for i in range(4):
        v = Verse(i); w = wire(v.W, WR, 8); w.set(edge=.15, cav=0.); o = w.make(f'verse_{i}', M.copper_wire, c); bars, dots = [], []
        for j, (P, m, b) in enumerate(v.bars): q = wire(P, WR * .93, 8).set(edge=.15, cav=0.); q.uv[:, 0] += 300 * i + 77 * j; blob = ball(1.35, 20, 12).scale(1.25, .95, .72); blob.wobble(.12, 1.2, 9 * i + j).mat(1); s = q + blob.move(*(np.array([b[0], b[1], P[0, 2] + .25]))); s.set(edge=.3, cav=0.); bars.append((s.make(f'verse_{i}_bar{j}', [M.copper_wire, M.solder], c), s))
        for j, (p, m) in enumerate(v.dots): s = ball(1.75, 28, 18).scale(1.04, .98, .86).wobble(.10, 1.6, 40 + 3 * i + j); s.worn(2.); s.move(p[0], p[1], 1.45); dots.append((s.make(f'verse_{i}_dot{j}', M.solder, c), s))
        out.append((v, o, bars, dots))
    return out

# ================================================================================================ the daughter
HOOPS = dict(R=(54., 43.6, 32.2, 21.6), z=(41., 58., 75., 91.), sv=.56, lean=13., cover=.965)
WAIST = (106., 9.4); HIP = 97.
def skirt_shape(flare=0., seed=2, lift=0., phase=0., open_=1., nt=288, nr=34, drop=0., under=False):
    """the crepe-paper petticoat: a gathered cone whose flutes grow toward the hem. flare opens it, lift raises the hem, open_ 0..1 unfolds it from a bud"""
    r = np.random.default_rng(seed); a = np.arange(nt) * 2 * math.pi / nt; u = np.linspace(0, 1, nr); w = u ** 1.05; R0, R1 = WAIST[1] - 1.6, 50.5 + 9. * flare; z0, z1 = WAIST[0] - 1., 35.5 + 9. * lift; n1 = 15; wob = sum(r.uniform(.2, .5) * np.sin(k * a + r.uniform(0, 6.28)) for k in (2, 3, 5)); ph = n1 * a + .85 * np.sin(3 * a + phase) + phase; fl = np.sin(ph) + .28 * np.sin(2 * ph + .9); amp = (.25 + 4.3 * w ** 1.5) * (1 - .35 * flare)
    R = R0 + (R1 - R0) * (w * (1. + .10 * np.sin(math.pi * w)))[:, None] * open_ + amp[:, None] * fl * open_ ** .5 + (1.3 * w ** 2)[:, None] * wob; Z = z0 + (z1 - z0) * u[:, None] - (2.0 * w ** 2)[:, None] * np.cos(ph) * .55 + drop * w[:, None]; ruffle = sstep(u, .88, 1.)[:, None] * (np.sin((4. if under else 5.) * ph + 2 * np.sin(4 * a) + (1. if under else 0.)) * .80 + .35 * np.sin(9 * ph + 3 * a)); R = R + ruffle
    if under: R = R - 1.5 * sstep(u, 0., .3)[:, None] - 1.2 * w[:, None]; Z = Z - 5.2 * (w ** 6)[:, None]
    B = a[None] + (.42 * amp[:, None] * np.sin(2 * ph) * open_ ** .5) / np.maximum(R, 6.); x, y = R * np.cos(B), R * np.sin(B); V = np.stack([x, y, Z], -1); ix = np.arange(nr * nt).reshape(nr, nt); F = np.stack([ix[:-1], ix[1:], np.roll(ix, -1, 1)[1:], np.roll(ix, -1, 1)[:-1]], -1).reshape(-1, 4); s = Shape(V.reshape(-1, 3), F, np.stack([np.repeat((a * 34.)[None], nr, 0), np.repeat((u * 82.)[:, None], nt, 1)], -1).reshape(-1, 2)); s.set(edge=np.repeat(sstep(u, .965, 1.)[:, None], nt, 1).ravel(), cav=0.); return s
def daughter(M, c, tag='girl'):
    """built standing at the origin, 170 mm tall, facing the camera (-Y). -> named objects"""
    O = {}
    h = ball(14, 80, 48, hole=1.1, lip=.5); h.scale(1.02, 1., .965); h.wobble(.10, 9., 2).worn(12.); h.set(edge=np.clip(1.15 - np.hypot(h.V[:, 0], h.V[:, 1]) / 3.6, 0, 1) * (np.abs(h.V[:, 2]) > 10) * .75 + .28 * sstep(fbm(h.V / 5., 8), .25, .7)); O['head'] = h.make(tag + '_head', M.ochre_head, c)
    for sd in (-1, 1):
        e = ball(1.85, 32, 22).scale(1., .62, 1.12); yaw, pit = math.radians(19.5 * sd), math.radians(4.); n = np.array([math.sin(yaw) * math.cos(pit), -math.cos(yaw) * math.cos(pit), math.sin(pit)]); e.turn(math.degrees(yaw)); e.V = e.V + n * (14 * np.array([1.02, 1., .965])).mean() * .985; O['eye_L' if sd < 0 else 'eye_R'] = e.make(tag + ('_eye_L' if sd < 0 else '_eye_R'), M.eye, c, O['head'])
    # the wire that holds her together comes out at the crown and ends in a curl
    t = np.linspace(0, 1, 60); cu = np.concatenate([[(0, 0, 11.), (0, 0, 13.6), (.1, 0, 15.6)], np.stack([.3 + 2.9 * t * 0 + (3.5 - 2.3 * t) * np.sin(2 * math.pi * 1.35 * t) * 1. + 1.2 * t, .5 * np.sin(5 * t), 17.0 + 3.5 - (3.5 - 2.3 * t) * np.cos(2 * math.pi * 1.35 * t)], 1)]); cu = G.spline(even(cu, 1.6), 5); s = wire(cu - (0, 0, 13.6), .62, 12).set(edge=.2, cav=0.); O['curl'] = s.make(tag + '_curl', M.copper_wire, c, O['head'], (0, 0, 13.6 * G.MM))
    b = turned(spline([(0, 97.), (9.6, 97.), (11.4, 97.8), (11.7, 99.5), (10.8, 105.), (8.6, 117.), (6.3, 129.), (5.0, 135.), (4.2, 137.6), (2.6, 138.9), (0., 139.2)], 8), 64, .8).move(0, 0, -HIP).wobble(.10, 8., 4).worn(1.4).knocks(9, 31, (.5, 1.4), .3); O['body'] = b.make(tag + '_body', M.ebony, c)
    k = turned([(0, -4), (.95, -4), (.95, 7.), (0, 7.)], 14, 1.).set(edge=.2, cav=0.); O['neck'] = k.make(tag + '_neck', M.brass, c)
    b = turned(spline([(9.6, -1.4), (10.8, -1.2), (11.35, 0.), (10.8, 1.2), (9.6, 1.4)], 5), 72).worn(1.2, 1); O['belt'] = b.make(tag + '_belt', M.brass, c)
    for sd in (-1, 1):
        q = ball(3.0, 36, 24, hole=.7, lip=.3).wobble(.06, 3., 6 + sd).worn(2.6); q.set(edge=.4 * sstep(fbm(q.V / 2., 5 + sd), .1, .5)); O['hand_L' if sd < 0 else 'hand_R'] = q.make(tag + ('_hand_L' if sd < 0 else '_hand_R'), M.ochre_head, c)
        n = 26; a = np.arange(48) * 2 * math.pi / 48; rings = []                                              # a shoe carved from half a bead: a round toe, a waist, a heel
        for z, f in ((0, .93), (.7, 1.), (2., 1.0), (3.4, .93), (4.8, .78), (5.8, .56), (6.4, .30)): L_ = np.where(np.cos(a) > 0, 8.6, 5.2) * f; W_ = (4.3 + .5 * np.cos(a)) * f; rings.append(np.stack([L_ * np.cos(a), W_ * np.sin(a), np.full(48, z) - .5 * z * sstep(np.cos(a), .2, 1.) * .55], 1))
        V = np.concatenate(rings + [[(0, 0, 0)], [(-.8, 0, 6.5)]]); m = len(rings); ix = np.arange(m * 48).reshape(m, 48); F = np.stack([ix[:-1], np.roll(ix, -1, 1)[:-1], np.roll(ix, -1, 1)[1:], ix[1:]], -1).reshape(-1, 4); tri = np.concatenate([np.stack([np.roll(ix[0], -1), ix[0], np.full(48, m * 48)], 1), np.stack([ix[-1], np.roll(ix[-1], -1), np.full(48, m * 48 + 1)], 1)]); s = Shape(V, [F, tri]).worn(1.5).knocks(4, 60 + sd, (.5, 1.1), .25); O['shoe_L' if sd < 0 else 'shoe_R'] = s.turn(-90 + 24 * sd).make(tag + ('_shoe_L' if sd < 0 else '_shoe_R'), M.ebony_y, c)
    return O

# ================================================================================================ the dancers
DN = dict(leg=(23., 22.3), hip_x=7.4, hip_z=50., body=(29.4, 21., 102.), z0=46., sh=(12.2, 88.), arm=(34., 32.), head=17.0, hand=5.4)
def on_ball(R, az, el): a, e = np.radians(az), np.radians(el); return np.stack([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)], -1) * R
def inlay(R, outline, h=.16, n=10):
    """ivory let into a ball's face: outline in degrees (azimuth, elevation) round its own middle"""
    o = np.asarray(outline, float); m = o.mean(0); rg = []
    for k, t in enumerate(np.concatenate([np.linspace(0, .86, n)[1:], [.94, 1., 1.03]])): q = m + (o - m) * min(t, 1.03); rg.append(on_ball(R + h * (1 if t <= .87 else (.72 if t < .97 else (0. if t <= 1. else -.6))), q[:, 0], q[:, 1]))
    V = np.concatenate([on_ball(R + h, m[:1], m[1:])] + rg); k = len(o); ix = np.arange(len(rg) * k).reshape(len(rg), k) + 1; F = np.stack([ix[:-1], ix[1:], np.roll(ix, -1, 1)[1:], np.roll(ix, -1, 1)[:-1]], -1).reshape(-1, 4); tri = np.stack([np.zeros(k, int), ix[0], np.roll(ix[0], -1)], 1); s = Shape(V, [F, tri])
    if (s.normals() * s.V).sum() < 0: s.F = [f[:, ::-1] for f in s.F]
    return s.set(edge=np.concatenate([[0.], np.repeat(np.concatenate([np.zeros(n - 2), [.25, .7, 1., 1.]]), k)]), cav=0.)
def flower(M, c, name, mat, R=9.5, parent=None):
    """a paper rosette: two rounds of petals cut from crepe, curled over a needle, a brass pin through the middle"""
    out = None; r = np.random.default_rng(len(name))
    for lay, (n, R_, up, z) in enumerate(((12, R, .55, 0.), (9, R * .66, 1.3, .9))):
        for k in range(n):
            a = 2 * math.pi * (k + .5 * lay) / n + r.normal(0, .05); nu, nv = 11, 7; u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(-1, 1, nv), indexing='ij'); w = R_ * .30 * np.sin(math.pi * np.clip(.10 + .80 * u, 0, 1)) ** .8 + .25; x = 1.0 + (R_ - 1.0) * u; y = w * v; zz = z + up * 2.6 * u ** 1.4 - 1.7 * u ** 4 + .9 * v * v * (.3 + u) + .35 * np.sin(5 * v + k) * u + r.normal(0, .15); P = np.stack([x, y, zz], -1).reshape(-1, 3); P[:, 0] -= .5 * (np.abs(v.ravel()) ** 3) * u.ravel() * 1.4; I = np.arange(nu * nv).reshape(nu, nv); s = Shape(P, np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4), np.stack([y.ravel() + 9 * k, x.ravel()], 1)).turn(math.degrees(a)); s.set(edge=sstep(u, .85, 1.).ravel(), cav=0.); out = s if out is None else out + s
    out = out + turned([(0, 0), (1.5, .6), (1.7, 1.4), (1.35, 2.3), (.7, 2.8), (0, 3.)], 24, .3).move(0, 0, 1.2).mat(1).set(edge=.3); return out.make(name, [mat, M.brass], c, parent)
def dancer(M, c, tag, paint, wirem, crepe, seed):
    """a softly squared bar of wood, a round head on a pin, legs on brass pins, wire arms. origin: between its feet on the floor"""
    O = {}; D = DN; w, d, h = D['body']
    b = softbar(w, d, h, 4.6, 4.2, 1.6, 1.5, 112, taper=-.05, belly=.012)
    b.wobble(.20, 24., seed, 3).worn(2.8).knocks(26, seed, (.7, 2.4), .45)
    for sd in (-1, 1): q = turned([(0, -.8), (1.2, -.62), (2.0, -.05), (2.05, .35), (1.1, .5), (0, .5)][::-1], 28, .2); q.F = [f_[:, ::-1] for f_ in q.F] if (q.normals() * q.V).sum() < 0 else q.F; q.turn(90, 'X').mat(1).set(edge=.35, cav=0.).move(D['hip_x'] * sd, -d / 2 - .02, D['hip_z'] - D['z0']); q.V[:, 1] = 2 * (-d / 2) - q.V[:, 1] if q.V[:, 1].min() > -d / 2 - .3 else q.V[:, 1]; b = b + q
    O['body'] = b.make(tag + '_body', [paint, M.brass], c)
    hd = ball(D['head'], 88, 56).wobble(.10, 11., seed + 1); r = np.random.default_rng(seed); hd.set(cav=np.clip(1 - np.hypot(hd.V[:, 0], hd.V[:, 1]) / 5., 0, 1) * (hd.V[:, 2] < 0), edge=np.clip(1.1 - np.hypot(hd.V[:, 0], hd.V[:, 1]) / 5.5, 0, 1) * (hd.V[:, 2] > 0) * .55 + .50 * sstep(fbm(hd.V / 6., seed + 2), .28, .62)); O['head'] = hd.make(tag + '_head', paint, c)
    t = np.linspace(0, 2 * math.pi, 28, endpoint=False); R = D['head']; f = None
    for sd in (-1, 1): e = inlay(R, np.stack([20. * sd + 7.4 * np.cos(t), 6.5 + 8.2 * np.sin(t)], 1)); f = e if f is None else f + e
    q = np.radians(np.linspace(202, 338, 22)); o_, i_ = np.stack([25.5 * np.cos(q), -6. + 20.5 * np.sin(q)], 1), np.stack([20.0 * np.cos(q[::-1]), -6. + 14.6 * np.sin(q[::-1])], 1); cap = lambda a, b, m=5: [(a + b) / 2 + (a - b) / 2 * math.cos(x) + np.array([(a - b)[1], -(a - b)[0]]) / 2 * math.sin(x) * -1 for x in np.linspace(0, math.pi, m + 2)[1:-1]]
    sm = np.concatenate([o_, cap(o_[-1], i_[0]), i_, cap(i_[-1], o_[0])]); f = f + band(R, q, 25.5, 20.5, 20.0, 14.6, -6.); O['face'] = f.make(tag + '_face', M.ivory, c, O['head'])
    n = turned([(0, -6), (2.3, -6), (2.3, 6.), (0, 6.)], 24, 1.).set(edge=.2, cav=.2); O['neck'] = n.make(tag + '_neck', M.brass, c)
    fl = flower(M, c, tag + '_flower', crepe, 10., O['head']); q = on_ball(R, 44., 47.) if seed % 2 else on_ball(R, 44., 47.); z = Vector(q).to_track_quat('Z', 'Y'); fl.matrix_local = Matrix.Translation(Vector(q * .97) * G.MM) @ z.to_matrix().to_4x4(); O['flower'] = fl
    # legs: thigh and shin, flat sticks with round ends, a shoe; every joint a brass pin with two heads
    def stick(L, w, th, s0): s = plate([np.concatenate([[(w / 2 * math.sin(a), w / 2 * math.cos(a) - 0.) for a in np.linspace(-math.pi / 2, math.pi / 2, 14)], [(w * .46 * math.cos(a), -L - w * .46 * math.sin(a)) for a in np.linspace(0, math.pi, 14)]])], th, .8, 3); s.turn(90, 'X'); return s.wobble(.07, 6., s0, 2).worn(.8, 1)
    def pin(th): s = turned([(0, -th / 2 - .95), (1.0, -th / 2 - .80), (1.75, -th / 2 - .25), (1.8, -th / 2), (1.0, -th / 2), (1.0, th / 2), (1.8, th / 2), (1.75, th / 2 + .25), (1.0, th / 2 + .80), (0, th / 2 + .95)], 24); s.turn(90, 'X'); return s.mat(1).set(edge=.35, cav=0.)
    for sd, nm in ((-1, 'L'), (1, 'R')):
        L1, L2 = D['leg']; s = stick(L1, 8.2, 4.6, seed + 3 + sd) + pin(12.5); O['thigh_' + nm] = s.make(f'{tag}_thigh_{nm}', [paint, M.brass], c)
        s = stick(L2, 7.6, 4.4, seed + 7 + sd).move(0, 4.7, 0) + pin(9.2).move(0, 2.4, 0); O['shin_' + nm] = s.make(f'{tag}_shin_{nm}', [paint, M.brass], c, O['thigh_' + nm], (0, 0, -L1 * G.MM))
        s = block(17., 9.6, 6.6, r=2.4, step=.9, arc=5); s.V[:, 2] *= 1 - .30 * sstep(s.V[:, 0], 0, 8.); s.V[:, 1] *= 1 + .12 * sstep(s.V[:, 0], -2, 6.) ; s.move(4.2, 0, 0).scale(sd, 1, 1); s.F = [f_[:, ::-1] for f_ in s.F] if sd < 0 else s.F; s.wobble(.07, 6., seed + 11 + sd, 2).worn(1.6).knocks(6, seed + 12 + sd, (.5, 1.4), .3); O['shoe_' + nm] = s.make(f'{tag}_shoe_{nm}', paint, c)
        q = ball(D['hand'], 44, 30).wobble(.08, 5., seed + 15 + sd); q.set(edge=.55 * sstep(fbm(q.V / 3.4, seed + 16 + sd), .15, .5), cav=0.); O['hand_' + nm] = q.make(f'{tag}_hand_{nm}', paint, c)
        s = turned([(1.3, 0), (2.9, 0), (3.0, .35), (2.5, .8), (1.5, .95), (1.3, .6)], 28, .25).set(edge=.3, cav=.1); s.turn(90 * sd, 'Y'); O['eyelet_' + nm] = s.make(f'{tag}_eyelet_{nm}', M.brass, c)
    return O
def band(R, q, ao, eo, ai, ei, ce, h=.16, m=7):
    """the smile: a crescent band with round ends let into the ball"""
    n = len(q); t = np.linspace(0, 1, n); th = np.sin(np.pi * np.clip(t * 1. + 0., 0, 1)) ** .35 * .5; mid_a, mid_e = (ao + ai) / 2 * np.cos(q), ce + (eo + ei) / 2 * np.sin(q); da, de = (ao - ai) / 2 * np.cos(q), (eo - ei) / 2 * np.sin(q); lvl = np.linspace(-1.12, 1.12, 2 * m + 1); H = np.where(np.abs(lvl) < .8, h, np.where(np.abs(lvl) < .97, h * .7, np.where(np.abs(lvl) < 1.03, 0., -h * .8))); V = np.stack([on_ball(R + H[j], mid_a + da * lvl[j] * 2 * th, mid_e + de * lvl[j] * 2 * th) for j in range(2 * m + 1)], 1); k = 2 * m + 1; ix = np.arange(n * k).reshape(n, k); F = np.stack([ix[:-1, :-1], ix[1:, :-1], ix[1:, 1:], ix[:-1, 1:]], -1).reshape(-1, 4); s = Shape(V.reshape(-1, 3), F)
    if (s.normals() * s.V).sum() < 0: s.F = [f[:, ::-1] for f in s.F]
    return s.set(edge=np.tile(sstep(np.abs(lvl), .6, 1.), n), cav=0.)

# ================================================================================================ the wheel, the bunting, the paper
WH = dict(z=141., y=88., R=(36.5, 66.5, 96.5, 125.))
def wheel(M, c):
    """four rings, eight sectors each, on one brass axle. pivots on the axle; they turn about their own Y"""
    out = []; names = ('ochre', 'sky', 'rose', 'ash'); r0 = 0.
    for r, R in enumerate(WH['R']):
        a, b, h, q = (r0 + .55 if r else 0.), R - .35, 8.4 - .7 * r, 1.15; sec = []
        if r: sec = [(a, -h / 2 + q)] + [(a + q - q * math.cos(t), h / 2 - q + q * math.sin(t)) for t in np.linspace(0, math.pi / 2, 5)]
        else: sec = [(0, h / 2)]
        sec += [(x, h / 2) for x in np.linspace(a + q, b - q, max(4, int((b - a) / 2.6)))[1:-1]] + [(b - q + q * math.sin(t), h / 2 - q + q * math.cos(t)) for t in np.linspace(0, math.pi / 2, 5)] + [(b, -h / 2 + q), (b - q, -h / 2)] + ([(a + q, -h / 2)] if r else [(0, -h / 2)]); sec = np.array(sec); n8 = 8
        f = np.concatenate([[0, .0035, .008, .014, .024], np.linspace(.05, .95, 22 + 5 * r), [.976, .986, .992, .9965]]); th = np.concatenate([(k + f) * 2 * math.pi / n8 for k in range(n8)]); m = len(f); fr = np.tile(f, n8); D = np.minimum(fr, 1 - fr) * 2 * math.pi / n8; nt, k = len(th), len(sec); rr, zz = np.repeat(sec[None, :, 0], nt, 0), np.repeat(sec[None, :, 1], nt, 0).copy(); gr = np.exp(-(D[:, None] * rr / .42) ** 2) * (rr > 3.); zz -= np.sign(zz) * gr * .55 * (np.abs(zz) > h / 2 - .3); V = np.stack([rr * np.cos(th)[:, None], -zz, rr * np.sin(th)[:, None]], -1); ix = np.arange(nt * k).reshape(nt, k); n = np.roll(ix, -1, 0); F = np.stack([ix[:, :-1], ix[:, 1:], n[:, 1:], n[:, :-1]], -1); mi = np.repeat((np.repeat(np.arange(n8), m) + r) % 4, k - 1); F = F.reshape(-1, 4); a_, l_ = 2 * math.pi / n8, 0; uv = np.stack([(((th - (np.floor(th / a_) + .5) * a_)[:, None]) * rr + 200. * np.floor(th / a_)[:, None]), rr], -1).reshape(-1, 2)
        s = Shape(V.reshape(-1, 3), F, uv, mi); V2, F2, ii = G.weld(s.V, s.F, 1e-4) if False else (s.V, s.F, None)
        if (s.normals() * (s.V - np.stack([np.repeat(np.cos(th) * (a + b) / 2, k), np.zeros(nt * k), np.repeat(np.sin(th) * (a + b) / 2, k)], 1))).sum() < 0: s.F = [q_[:, ::-1] for q_ in s.F]
        s.wobble(.10, 22., 11 + r, 2).worn(1.0, 2); s.at['edge'] = np.maximum(s.at['edge'], (gr > .3).ravel() * .35); s.at['cav'] = np.maximum(s.at['cav'], gr.ravel() * .9); s.knocks(14, 21 + r, (2.6, 4.6), .34); o = s.make(f'wheel_ring_{r}', [M.wheel(q_) for q_ in names], c); out.append(o); r0 = R
    s = turned([(0, 2.6), (2.2, 2.4), (3.6, 1.6), (4.6, .5), (7.4, .25), (7.8, -.2), (7.8, -.8), (3., -.8), (3., -30.), (0, -30.)], 40); s.V[:, 2] += 4.2; s.turn(90, 'X').worn(1.); out.append(s.make('wheel_axle', M.brass, c)); return out
def stand(M, c):
    """the wheel's upright (its thread post too) and the two side posts"""
    O = {}; s = block(11., 11., 284., r=1.2, step=3., arc=3).worn(1.).knocks(18, 5, (.6, 1.8), .35); s = s.move(0, 0, 10.) + block(104, 52, 11., r=2.2, step=2.4, arc=4).worn(2.).knocks(20, 6, (.8, 2.4), .4); s = s + ball(5.4, 32, 20).worn(5.).move(0, 0, 298.5).mat(1); O['post_mid'] = s.make('post_mid', [M.wood, M.wheel('ochre')], c)
    for sd, n in ((-1, 'L'), (1, 'R')): p = turned([(0, 0), (20, 0), (21.6, 1.2), (21.8, 3.6), (20.4, 5.6), (13., 7.2), (7.4, 9.5), (5.6, 14.), (4.4, 24.), (4.1, 60.), (3.7, 180.), (3.5, 275.), (3.6, 281.), (5.2, 283.), (5.3, 284.6), (3.2, 286.6)] + G.arc_pts(0, 292.6, 6.6, -64, 90, 14), 40, 1.8).worn(3.).knocks(12, 9 + sd, (.6, 1.8), .3); O['post_' + n] = p.make('post_' + n, M.ebony if False else M.wood, c)
    return O
SPAN = 292.
def swag(x):
    """the bunting's thread between its three posts: z over the bench (mm)"""
    u = (np.asarray(x, float) % SPAN) / SPAN; return 281. - 21. * 4 * u * (1 - u)
def bunting(M, c, y):
    x = np.concatenate([np.linspace(-SPAN, 0, 130), np.linspace(0, SPAN, 130)[1:]]); u = (x + SPAN) / SPAN; z = np.where(x < 0, 281. - 21. * 4 * (u % 1) * (1 - u % 1), 281. - 21. * 4 * (u % 1) * (1 - u % 1)); z[-1] = z[0] = 281.; P = np.stack([x, np.full(len(x), y), z], 1); o = wire(P, .42, 8).set(edge=0., cav=0.).make('thread', M.thread, c); F = []; r = np.random.default_rng(8)
    for k in range(18):
        xx = -SPAN + SPAN / 9 * (k + .5) if k < 9 else SPAN / 9 * (k - 9 + .5); zz = float(np.interp(xx, x, z)); sl = float(np.interp(xx + 4, x, z) - np.interp(xx - 4, x, z)) / 8; n = 13; W, H = 12.6, 25.; V, uv = [], []; a = np.linspace(0, 1, n); cu, cv_ = r.normal(0, 1.6), r.uniform(.6, 2.4)
        for i, t in enumerate(a):
            for j in range(9): v = -1 + j / 4; V.append((W * v * (1 - t) ** .98, -.5 - cu * t * t - cv_ * (1 - t) * (1 - v * v) * .8, -H * t - .4)); uv.append((v * W * (1 - t), H * t))
        I = np.arange(n * 9).reshape(n, 9); f = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); s = Shape(V, f, uv); s.set(edge=np.repeat(sstep(a, .9, 1.), 9) + np.tile(sstep(np.abs(np.linspace(-1, 1, 9)), .8, 1.) * .5, n), cav=0.); hem = np.array([(v * W, .62 * math.cos(q), .62 * math.sin(q)) for v in np.linspace(-1, 1, 9) for q in np.linspace(-2.2, 2.6, 7)]); I = np.arange(63).reshape(9, 7); h = Shape(hem, np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4)).set(edge=.3, cav=0.); ob = (s + h).make(f'flag_{k:02d}', M.paper(('red', 'blue', 'ochre')[k % 3]), c); F.append((ob, (xx, y, zz), math.degrees(math.atan(sl))))
    return o, F
def confetti(M, c, n=150, seed=14):
    """cut paper: squares, discs, strips, triangles, small letters; each a little bent. -> [(object, kind, size)]"""
    r = np.random.default_rng(seed); K = []; font = bpy.data.fonts.load(os.path.join(HERE, '..', 'fonts', 'fell_italic.ttf')); lets = {}
    for ch in 'aeiouthgw':
        cu = bpy.data.curves.new('L', 'FONT'); cu.font, cu.body, cu.size, cu.extrude, cu.align_x = font, ch, 11., .06, 'CENTER'; o = bpy.data.objects.new('L', cu); bpy.context.scene.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); V = np.array([v.co[:] for v in me.vertices]); V[:, :2] -= (V[:, :2].max(0) + V[:, :2].min(0)) / 2; T3 = []; [T3.extend([(p.vertices[0], p.vertices[i], p.vertices[i + 1]) for i in range(1, len(p.vertices) - 1)]) for p in me.polygons]; bpy.data.objects.remove(o); bpy.data.meshes.remove(me); bpy.data.curves.remove(cu); V, F, _ = G.weld(V, [np.array(T3)], 1e-3); f = F[0]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; lets[ch] = (V, f)
    bpy.data.fonts.remove(font); inks = ['red', 'blue', 'ochre', 'black', 'rose', 'cream']; pr = [.22, .14, .22, .13, .19, .10]
    def sheet(w, h, nx, ny, t=.13):
        x, y = np.meshgrid(np.linspace(-w / 2, w / 2, nx), np.linspace(-h / 2, h / 2, ny), indexing='ij'); return x, y
    def solid(X, Y, t=.13):
        nx, ny = X.shape; V = np.concatenate([np.stack([X, Y, np.full_like(X, z)], -1).reshape(-1, 3) for z in (t / 2, -t / 2)]); I = np.arange(nx * ny).reshape(nx, ny); q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); m = nx * ny; rim = np.concatenate([I[:, 0], I[-1, 1:], I[-2::-1, -1], I[0, -2:0:-1]]); s_ = np.stack([rim, rim + m, np.roll(rim, -1) + m, np.roll(rim, -1)], 1); e = np.zeros(m); e[rim] = 1.; return Shape(V, [q, q[:, ::-1] + m, s_], V[:, :2], edge=np.tile(e, 2), cav=0.)
    for i in range(n):
        k = ('square', 'disc', 'strip', 'letter', 'tri')[r.choice(5, p=(.27, .24, .22, .15, .12))]; ink = inks[r.choice(6, p=pr)]; z = r.uniform(.75, 1.25)
        if i == 1: k, ink, z = 'disc', 'red', .85                                                             # the one over her hand
        if k == 'square': s = solid(*sheet(6.6 * z, 6.6 * z, 7, 7))
        elif k == 'tri': X, Y = sheet(7.6 * z, 6.8 * z, 7, 7); s = solid(X * (.5 - Y / (6.8 * z)) * 1. + 1e-3 * X, Y)
        elif k == 'disc': a, b = np.meshgrid(np.linspace(-1, 1, 11), np.linspace(-1, 1, 11), indexing='ij'); m = np.maximum(np.abs(a), np.abs(b)); q = np.hypot(a, b) + 1e-9; s = solid(a * m / q * 3.7 * z, b * m / q * 3.7 * z)
        elif k == 'strip': s = solid(*sheet(19. * z, 2.7, 22, 3))
        else: V, f = lets['aeiouthgw'[int(r.integers(9))]]; s = Shape(V * (z * .95, z * .95, 1.), f, V[:, :2]).set(edge=.3, cav=0.)
        # bent the way cut paper is: a curl about some axis, a twist for the strips
        th = r.uniform(0, math.pi); x, y = s.V[:, 0], s.V[:, 1]; u = x * math.cos(th) + y * math.sin(th); kk = r.choice((-1, 1)) * r.uniform(.010, .055) * (1.7 if k != 'strip' else .55)
        if k == 'strip': u = x; tw = r.normal(0, .055); an = tw * x; yy, zz = s.V[:, 1] * np.cos(an) - s.V[:, 2] * np.sin(an), s.V[:, 1] * np.sin(an) + s.V[:, 2] * np.cos(an); s.V[:, 1], s.V[:, 2] = yy, zz; kk *= 1.6
        s.V[:, 2] += kk * u * u; K.append((s.make(f'confetti_{i:03d}', M.paper(ink), c), k, z))
    return K

# ================================================================================================ the sheet the verse is written on
SHEET = (346., 240., 152., -5.)                                                                               # width, depth, its middle on the stage
def sheet(M, c):
    """a sheet of handmade paper: deckled, not quite flat, one corner up"""
    w, d = SHEET[:2]; nx, ny = 150, 104; u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(-1, 1, ny), indexing='ij'); x, y = u * w / 2, v * d / 2; e = fbm(np.stack([x.ravel() / 9., y.ravel() / 9., 0 * x.ravel()], 1), 5, 5, .6).reshape(x.shape); f = fbm(np.stack([x.ravel() / 1.6, y.ravel() / 1.6, 0 * x.ravel() + 5], 1), 9, 3).reshape(x.shape); rx, ry = np.abs(u) ** 26, np.abs(v) ** 18; x = x + np.sign(u) * rx * (1.6 * e + .7 * f); y = y + np.sign(v) * ry * (1.6 * e + .7 * f); q = np.maximum(np.abs(u), np.abs(v)); r = np.hypot(np.maximum(0, u - .72) / .28, np.maximum(0, -v - .60) / .40); z = 1.18 + .5 * sstep(q, .86, 1.) * (.5 + .5 * np.sin(5 * u + 3 * v)) + 7. * sstep(np.maximum(0, u - .78) / .22 + np.maximum(0, -v - .68) / .32 - .75, 0, 1.2) ** 1.4; nT = nx * ny; I = np.arange(nT).reshape(nx, ny); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); V = np.stack([x, y, z], -1).reshape(-1, 3); W = V - (0, 0, .18); rim = np.concatenate([I[:, 0], I[-1, 1:], I[-2::-1, -1], I[0, -2:0:-1]]); s_ = np.stack([rim, rim + nT, np.roll(rim, -1) + nT, np.roll(rim, -1)], 1); ed = sstep(q, .975, 1.).ravel(); return Shape(np.concatenate([V, W]), [F, F[:, ::-1] + nT, s_], np.tile(V[:, :2], (2, 1)), edge=np.tile(ed, 2), cav=0.).make('verse_sheet', M.sheet, c)
