"""THE WIRE'S HANDWRITING: a single-stroke cursive of my own, drawn as pen paths (points and directions, joined by Hobby's splines),
one unbroken wire a line. Runs in plain Python (numpy, cv2 only for the proof):

    python letters.py            writes tex/verse.npz and tmp/verse_proof.png

units: 1.0 = the x-height, y = 0 the writing line. Each letter starts at (0, 0) where the last one left the line (or at the waist,
after b o r w) and ends on the line again. t's bars and i's dots are small separate pieces that belong to a place on the wire."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POEM = ['the shortest wire', 'between two gates', 'is still a way', 'of reaching']
W = .86                                                                                                      # where a high join travels

# ------------------------------------------------------------------------------------------------ Hobby's spline
def _f(th, ph):
    a, b, c = np.sin(th), np.sin(ph), np.cos(th) - np.cos(ph)
    return (2 + np.sqrt(2) * (a - b / 16) * (b - a / 16) * c) / (3 * (1 + .5 * (np.sqrt(5) - 1) * np.cos(th) + .5 * (3 - np.sqrt(5)) * np.cos(ph)))
def hobby(P, din, dout, tens=None, n=26):
    """P (k, 2); din / dout: the pen's direction (radians) coming into / leaving each point, or None. -> a polyline"""
    P = np.asarray(P, float); k = len(P); d = np.diff(P, axis=0); L = np.hypot(*d.T); A = np.arctan2(d[:, 1], d[:, 0]); wrap = lambda x: (x + np.pi) % (2 * np.pi) - np.pi
    th, ph = np.zeros(k - 1), np.zeros(k - 1); known = [i for i in range(k) if din[i] is not None or dout[i] is not None or i in (0, k - 1)]
    for a, b in zip(known, known[1:]):
        m = b - a + 1; T = np.zeros((m, m)); r = np.zeros(m); psi = np.array([0.] + [wrap(A[a + j] - A[a + j - 1]) for j in range(1, m - 1)] + [0.])
        if dout[a] is not None: T[0, 0] = 1; r[0] = wrap(dout[a] - A[a])
        else: T[0, 0] = 1; T[0, 1] = 1; r[0] = -psi[1] if m > 2 else 0                                         # curl 1
        for j in range(1, m - 1):
            l0, l1 = L[a + j - 1], L[a + j]; T[j, j - 1] = 1 / l0; T[j, j] = 2 / l0 + 2 / l1; T[j, j + 1] = 1 / l1; r[j] = -(2 * psi[j] / l0 + (psi[j + 1] if j + 1 < m - 1 else 0) / l1)
        if din[b] is not None:
            T[m - 1, m - 1] = 1; r[m - 1] = wrap(din[b] - A[b - 1])
        else: T[m - 1, m - 1] = 1; T[m - 1, m - 2] = 1; r[m - 1] = 0
        x = np.linalg.solve(T, r)
        for j in range(m - 1): th[a + j] = x[j]; ph[a + j] = -(x[j + 1] + (psi[j + 1] if j + 1 < m - 1 else 0)) if j + 1 < m - 1 else -x[j + 1]
    out = []
    for i in range(k - 1):
        t = 1. if tens is None or tens[i] is None else tens[i]; a, b = th[i], ph[i]; ra, rb = min(4, _f(a, b)) / t, min(4, _f(b, a)) / t; R = lambda q: np.array([np.cos(q), np.sin(q)])
        c0, c3 = P[i], P[i + 1]; c1 = c0 + ra * L[i] * R(A[i] + a); c2 = c3 - rb * L[i] * R(A[i] - b); u = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append((1 - u) ** 3 * c0 + 3 * u * (1 - u) ** 2 * c1 + 3 * u * u * (1 - u) * c2 + u ** 3 * c3)
    return np.concatenate(out + [P[-1:]])

# ------------------------------------------------------------------------------------------------ the letters
# a node: (x, y) | (x, y, dir) | (x, y, dir_in, dir_out). hi: the letter is entered at the waist
def L_t(hi):
    x = .56 if not hi else .60
    return [(x, 1.74, 80, -92), (x + .03, .40, -89), (x + .31, 0, 0)], x + .38, dict(bar=[(x - .30, 1.05), (x + .04, 1.115), (x + .43, 1.21)], bar_on=(x + .0, 1.11))
def L_h(hi): return [(.46, .92, 58), (.84, 1.92, 92), (.62, 2.34, 182), (.38, 1.86, -91), (.36, .02, -90, 84), (.44, .50, 78), (.78, 1.0, 0), (1.02, .60, -90), (1.03, .36, -88), (1.30, 0, 0)], 1.36, {}
def L_l(hi): return [(.44, .92, 58), (.80, 1.92, 92), (.59, 2.34, 182), (.36, 1.86, -91), (.36, .42, -89), (.66, 0, 0)], .74, {}
def L_b(hi): return [(.44, .92, 58), (.80, 1.92, 92), (.59, 2.34, 182), (.36, 1.86, -91), (.35, .46, -89), (.66, 0, 0), (1.03, .50, 90), (.82, .95, 178), (.70, .82, -84), (.92, .74, 10)], 1.18, dict(hi=W - .02)
def L_e(hi):
    if hi: return [(.26, W - .32, -8), (.56, .52, 46), (.76, .80, 94), (.55, 1.0, 180), (.26, .50, -90), (.64, 0, 0)], .74, {}
    return [(.40, .36, 40), (.77, .78, 91), (.55, 1.0, 180), (.26, .50, -90), (.64, 0, 0)], .74, {}
def L_i(hi):
    x = .42 if not hi else .46
    return [(x, 1.0, 70, -91), (x + .02, .38, -90), (x + .30, 0, 0)], x + .37, dict(dot=(x + .10, 1.50))
def L_s(hi): return [(.54, 1.05, 60, -70), (.82, .42, -90), (.52, .0, 182), (.24, .13, 128, -42), (.52, -.075, -2)], 1.06, {}
def L_o(hi):
    a = [(.28, .74, 52), (.74, .93, 4, 150)] if not hi else [(.70, .92, 12, 150)]
    return a + [(.52, 1.02, 182), (.22, .48, -90), (.54, 0, 0), (.88, .52, 90), (.68, .97, 160), (.555, .85, -80), (.78, .76, 10)], 1.08, dict(hi=W)
def L_r(hi):
    x = .40 if not hi else .44
    return [(x, 1.02, 70, -91), (x + .015, .02, -90, 85), (x + .09, .55, 78), (x + .40, .99, 6), (x + .58, .84, -48)], x + .84, dict(hi=.76)
def L_w(hi):
    x = .40 if not hi else .46
    return [(x, 1.0, 70, -91), (x + .01, .42, -90), (x + .27, 0, 0), (x + .54, 1.0, 82, -92), (x + .55, .42, -90), (x + .81, 0, 0), (x + 1.08, .54, 88), (x + 1.03, 1.0, 100, -46)], x + 1.32, dict(hi=W - .02)
def L_n(hi):
    x = .40 if not hi else .46
    return [(x, 1.0, 70, -91), (x + .01, .02, -90, 85), (x + .09, .52, 78), (x + .43, 1.0, 0), (x + .67, .60, -90), (x + .68, .36, -89), (x + .95, 0, 0)], x + 1.02, {}
def _bowl(hi):
    a = [(.28, .72, 52), (.76, .92, 2, 148)] if not hi else [(.72, .92, 8, 148)]
    return a + [(.52, 1.02, 183), (.20, .48, -90), (.48, 0, 0), (.90, 1.02, 78, -91)]
def L_a(hi): return _bowl(hi) + [(.91, .38, -90), (1.19, 0, 0)], 1.26, {}
def L_g(hi): return _bowl(hi) + [(.88, -.66, -91), (.60, -1.26, 182), (.32, -.90, 84), (.88, -.12, 36)], 1.28, dict(low=.10)
def L_y(hi):
    x = .40 if not hi else .46
    return [(x, 1.0, 70, -91), (x + .01, .42, -90), (x + .27, 0, 0), (x + .58, 1.0, 80, -91), (x + .56, -.66, -91), (x + .28, -1.26, 182), (x + .00, -.90, 84), (x + .56, -.12, 36)], x + .98, dict(low=.10)
def L_c(hi):
    a = [(.28, .72, 52), (.76, .84, -8, 118)] if not hi else [(.72, .84, 0, 118)]
    return a + [(.52, 1.02, 182), (.20, .48, -90), (.60, 0, 0)], .74, {}
def L_f(hi):
    a = [(.46, .92, 58)] if not hi else [(.42, 1.06, 40)]
    return a + [(.82, 1.92, 92), (.60, 2.34, 182), (.38, 1.86, -91), (.34, -.70, -91), (.56, -1.24, 2), (.80, -.84, 92), (.43, .04, 176, 10)], 1.02, dict(low=.05)
LET = dict(t=L_t, h=L_h, e=L_e, s=L_s, o=L_o, r=L_r, w=L_w, i=L_i, b=L_b, n=L_n, g=L_g, a=L_a, l=L_l, y=L_y, f=L_f, c=L_c)
GAP = .98
SPACING = {'ee': .02, 'll': .04, 'th': -.02}

def write(text, lead=.55, tail=.55):
    """-> the wire (n, 2) in x-heights before the slant, its bars [(points, s on the wire)], dots, letter spans"""
    N = [(0., 0., 0, 0)]; x, hi, y = lead, None, 0.; bars, dots, spans = [], [], []
    N.append((x, 0., 0, 0)); word = True
    for i, ch in enumerate(text):
        if ch == ' ':
            if hi: N.append((x + .16, .30, -58, -58)); x += .34; hi = None
            N.append((x + GAP * .46, -.105, 0, 0)); x += GAP; N.append((x, 0., 14, 14)); word = True; continue
        nodes, adv, ex = LET[ch](bool(hi)); i0 = len(N) - 1; x += SPACING.get(text[i - 1:i + 1], 0) if i else 0
        for q in nodes: X, Y = q[0] + x, q[1]; a = q[2] if len(q) > 2 else None; b = q[3] if len(q) > 3 else a; N.append((X, Y, a, b))
        if 'bar' in ex: bars.append([(px + x, py) for px, py in ex['bar']] + [(ex['bar_on'][0] + x, ex['bar_on'][1])])
        if 'dot' in ex: dots.append((ex['dot'][0] + x, ex['dot'][1]))
        x += adv; hi = ex.get('hi'); spans.append((ch, i0, len(N) - 1))
        if hi and i + 1 < len(text) and text[i + 1] != ' ': N.append((x, hi, 4, 4))
        elif 'low' in ex: N.append((x, ex['low'], 24, 24))
    if hi: N.append((x + .20, .16, -40, -40)); x += .34
    N.append((x + tail, .03, 6, 6))
    rad = lambda v: None if v is None else np.radians(v); P = np.array([q[:2] for q in N]); C = hobby(P, [rad(q[2]) for q in N], [rad(q[3]) for q in N], n=26)
    return C, bars, dots, spans, x + tail

def smooth(C, ds=.012, sig=.040):
    """the wire's own stiffness: even steps along it, corners opened to the radius a hand can bend"""
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(C, axis=0).T))]); n = int(s[-1] / ds); u = np.linspace(0, s[-1], n); D = np.stack([np.interp(u, s, C[:, k]) for k in (0, 1)], 1); r = max(1, int(3 * sig / ds)); g = np.exp(-.5 * (np.arange(-r, r + 1) * ds / sig) ** 2); g /= g.sum(); E = np.concatenate([2 * D[:1] - D[r:0:-1], D, 2 * D[-1:] - D[-2:-r - 2:-1]]); F = np.stack([np.convolve(E[:, k], g, 'valid') for k in (0, 1)], 1); return F

SLANT = .24
def slant(P): P = np.array(P, float); P[..., 0] += SLANT * P[..., 1]; return P
def crossings(C, skip=30):
    """where the wire crosses itself: (i, j, u) with i < j (indices of the two strands)"""
    out = []; A, B = C[:-1], C[1:]; n = len(A); step = 1
    cell = .10; H = {}
    for i in range(n): H.setdefault((int(np.floor((A[i, 0] + B[i, 0]) / 2 / cell)), int(np.floor((A[i, 1] + B[i, 1]) / 2 / cell))), []).append(i)
    for (cx, cy), L in H.items():
        M = [j for a in (-1, 0, 1) for b in (-1, 0, 1) for j in H.get((cx + a, cy + b), [])]
        for i in L:
            for j in M:
                if j <= i + skip: continue
                p, r, q, s = A[i], B[i] - A[i], A[j], B[j] - A[j]; c = r[0] * s[1] - r[1] * s[0]
                if abs(c) < 1e-12: continue
                t = ((q - p)[0] * s[1] - (q - p)[1] * s[0]) / c; u = ((q - p)[0] * r[1] - (q - p)[1] * r[0]) / c
                if 0 <= t < 1 and 0 <= u < 1: out.append((i, j, abs(c) / (np.hypot(*r) * np.hypot(*s))))
    return sorted(out)

def verse():
    V = []
    for t in POEM:
        C, bars, dots, spans, wd = write(t); D = slant(smooth(C)); V.append(dict(text=t, wire=D, bars=[slant(b) for b in bars], dots=slant(dots) if dots else np.zeros((0, 2)), width=wd, cross=crossings(D)))
    return V
if __name__ == '__main__':
    import cv2
    V = verse(); S = 82; im = np.full((1500, 1920, 3), 236, np.uint8)
    for k, v in enumerate(V):
        o = np.array([60 + (0, 90, 0, 240)[k], 300 + 330 * k]); q = lambda P: (np.array(P) * [S, -S] + o)
        cv2.polylines(im, [np.round(q(v['wire']) * 16).astype(np.int32)], False, (40, 40, 40), 7, cv2.LINE_AA, 4)
        for b in v['bars']: cv2.polylines(im, [np.round(q(b[:-1]) * 16).astype(np.int32)], False, (40, 40, 40), 7, cv2.LINE_AA, 4)
        for d in v['dots']: cv2.circle(im, tuple(int(a) for a in np.round(q(d))), 8, (40, 40, 40), -1, cv2.LINE_AA)
        L = np.hypot(*np.diff(v['wire'], axis=0).T).sum(); print(v['text'], 'width', round(v['width'], 2), 'wire', round(L, 1), 'x-heights; crossings', len(v['cross']))
    os.makedirs(os.path.join(HERE, 'tmp'), exist_ok=True); cv2.imwrite(os.path.join(HERE, 'tmp', 'verse_proof.png'), im)
    D = {}
    for k, v in enumerate(V): D[f'wire{k}'] = v['wire']; D[f'dots{k}'] = v['dots']; D[f'cross{k}'] = np.array([c[:2] for c in v['cross']], int).reshape(-1, 2); D[f'nb{k}'] = len(v['bars']); [D.__setitem__(f'bar{k}_{j}', np.array(b)) for j, b in enumerate(v['bars'])]
    np.savez(os.path.join(HERE, 'tex', 'verse.npz'), **D)
