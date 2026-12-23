"""pattern.py: the coat's pattern, drafted flat, in centimetres: a straight, roomy winter coat for an adult of 100 cm chest, thigh length, dropped shoulder, two-piece sleeve, stand-and-fall collar.
x across, y down, the cloth's face up, the grain down every piece. Every piece is a loop of named edges; SEAMS says which edges are sewn to which.
    python pattern.py   draws looks/pattern.png and prints the seams' lengths and their ease"""
import os, numpy as np
from scipy.interpolate import CubicSpline
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE)
def ln(a, b, n=24): t = np.linspace(0, 1, n)[:, None]; return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def cv(P, t0=None, t1=None, n=80):
    """a smooth curve through points; t0, t1: directions at its ends"""
    P = np.asarray(P, float); d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); u = lambda t: np.asarray(t, float) / np.linalg.norm(t)
    bc = ((1, u(t0)) if t0 is not None else (2, np.zeros(2)), (1, u(t1)) if t1 is not None else (2, np.zeros(2))); return CubicSpline(d, P, bc_type=bc)(np.linspace(0, d[-1], n))
def length(c): return float(np.linalg.norm(np.diff(c, axis=0), axis=1).sum())
def resample(c, n):
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); q = np.linspace(0, d[-1], n + 1); return np.stack([np.interp(q, d, c[:, k]) for k in range(2)], 1)
# ------------------------------------------------------------------------------------------------ the sleeve (left, as drafted: the forearm line at x = 0, the hind line at x = W)
CAP, ELB, HEM = 11.2, 34.0, 57.5                                     # the depth of the cap, the elbow line, the hem
W0, W1, W2 = 21.6, 20.0, 15.4                                        # half the girth at the biceps, the elbow, the hem
FT, HT = 2.4, 1.3                                                    # how far the seams lie under the arm: at the forearm and at the back
def front(y): return np.interp(y, [CAP, ELB, HEM], [0, 1.15, -.35])  # drafting lines before they are smoothed
def fline(d, y0=CAP): return cv([(d, y0), (d + .55, 22.), (d + 1.10, ELB), (d + .75, 45.5), (d - .30, HEM)], (0.02, 1), (-.06, 1))
def hline(d, y0): return cv([(W0 + d - .05, y0), (W0 + .15 + d, 21.), (W1 + 1.10 + d, ELB), (18.3 + d, 46.5), (W2 - .30 + d, HEM)], (.03, 1), (-.22, 1))
def sleeve():
    f0, h0 = CAP - .7, 5.0
    fl, hl = fline(-FT, f0), hline(HT, h0); top = [('cap', cv([(-FT, f0), (1.6, 6.3), (5.6, 1.75), (11.0, 0.), (16.4, 1.25), (20.4, 3.5), (W0 + HT - .05, h0)], (.55, -1), (1, .55), 140)), ('hind', hl), ('hem', ln(hl[-1], fl[-1], 40)), ('fore', fl[::-1])]
    fu, hu = fline(FT, f0 + .4), hline(-HT, h0 + .3); und = [('cap', cv([(FT, f0 + .4), (5.2, 13.0), (9.6, 13.7), (14.2, 11.9), (18.0, 8.2), (W0 - HT - .05, h0 + .3)], (1, .95), (.55, -1), 140)), ('hind', hu), ('hem', ln(hu[-1], fu[-1], 40)), ('fore', fu[::-1])]
    und = [(n, (c * (-1, 1))) for n, c in und]                       # its face looks the other way: mirrored
    return top, und
# ------------------------------------------------------------------------------------------------ the body (left half, x from the centre toward the side)
def body():
    back = [('neck', cv([(0, 0), (4.6, -.25), (9.0, -2.4)], (1, 0), (.72, -.9))), ('shoulder', cv([(9.0, -2.4), (17., .35), (25.2, 2.9)], (1, .34), (1, .30))), ('arm', cv([(25.2, 2.9), (24.1, 10.), (24.3, 17.5), (26.6, 23.6), (31.0, 26.5)], (-.16, 1), (1, .22), 120)), ('side', ln((31.0, 26.5), (32.4, 86.0), 90)), ('hem', cv([(32.4, 86.0), (16, 86.5), (0, 86.5)], (-1, .05), (-1, 0))), ('cb', ln((0, 86.5), (0, 0), 90))]
    fro = [('neck', cv([(8.8, .0), (7.6, 5.2), (3.6, 8.9), (0, 9.6)], (-.08, 1), (-1, .06))), ('top', ln((0, 9.6), (-3.6, 9.7), 8)), ('edge', ln((-3.6, 9.7), (-3.6, 87.6), 90)), ('hem', cv([(-3.6, 87.6), (14, 87.4), (30.8, 86.6)], (1, 0), (1, -.06))), ('side', ln((30.8, 86.6), (29.6, 27.1), 90)), ('arm', cv([(29.6, 27.1), (25.0, 24.3), (22.4, 18.), (22.6, 11.), (24.6, 5.0)], (-1, -.22), (.30, -1), 120)), ('shoulder', cv([(24.6, 5.0), (16.6, 2.7), (8.8, 0.)], (-1, -.28), (-1, -.36)))]
    return back, fro
STAND, FALL = 4.0, 7.2
def collar(front_len, back_len):
    """half: from the centre back (x = 0) to the front; the roll line at y = 0, the stand below it"""
    L = front_len + back_len; low = cv([(0, STAND), (back_len, STAND - .25), (L, STAND - 2.1)], (1, 0), (1, -.22)); return [('neck', low), ('end', ln(low[-1], (L + 1.6, -FALL - .6), 24)), ('outer', cv([(L + 1.6, -FALL - .6), (back_len + 3, -FALL - .15), (0, -FALL)], (-1, .05), (-1, 0))), ('cb', ln((0, -FALL), (0, STAND), 24))]
STRAP = dict(w=4.2, l=12.6)                                          # sewn into the hind seam, its round end lies on the top sleeve
def strap():
    w, l = STRAP['w'], STRAP['l']; r = w / 2; a = np.linspace(-np.pi / 2, np.pi / 2, 40); tip = np.stack([l - r * 1.15 + np.cos(a) * r * 1.15, w / 2 + np.sin(a) * r], 1); return [('lower', ln((0, 0), tip[0], 30)), ('tip', tip), ('upper', ln(tip[-1], (0, w), 30)), ('seam', ln((0, w), (0, 0), 10))]
def pieces():
    t, u = sleeve(); b, f = body(); nb, nf = length(b[0][1]), length(f[0][1]); P = dict(top=t, under=u, back=b, front=f, collar=collar(nf, nb), strap=strap())
    return P
SEAMS = [('top', 'fore', 'under', 'fore'), ('top', 'hind', 'under', 'hind'), ('back', 'cb', 'back', 'cb'), ('back', 'side', 'front', 'side'), ('back', 'shoulder', 'front', 'shoulder')]
if __name__ == '__main__':
    P = pieces(); L = {k: {n: length(c) for n, c in v} for k, v in P.items()}
    for a, e, b, g in SEAMS: print(f'{a}.{e} {L[a][e]:.1f}  {b}.{g} {L[b][g]:.1f}')
    print('cap', round(L['top']['cap'] + L['under']['cap'], 1), 'armhole', round(L['back']['arm'] + L['front']['arm'], 1), '| hem of the sleeve', round(L['top']['hem'] + L['under']['hem'], 1), '| chest', 2 * (31.0 + 29.6), '| neck', round(2 * (L['back']['neck'] + L['front']['neck']), 1))
    import cv2; S = 11; im = np.full((int(100 * S), int(150 * S), 3), 246, np.uint8); place = dict(back=(6, 6), front=(48, 6), top=(88, 6), under=(141, 6), collar=(88, 82), strap=(120, 84)); ink = (70, 52, 38)
    def poly(c, o, col, t=1, dash=False):
        q = np.round((c + o) * S * 8).astype(np.int32)
        if dash: [cv2.line(im, tuple(int(v) for v in q[i]), tuple(int(v) for v in q[i + 1]), col, t, cv2.LINE_AA, 3) for i in range(0, len(q) - 1, 2)]
        else: cv2.polylines(im, [q], False, col, t, cv2.LINE_AA, 3)
    from shapely.geometry import Polygon
    for k, v in P.items():
        o = np.array(place[k], float); c = np.concatenate([e for _, e in v]); poly(np.concatenate([c, c[:1]]), o, ink, 2); a = Polygon(c).buffer(1.5, join_style=2, mitre_limit=2.5); poly(np.array(a.exterior.coords), o, (170, 150, 130), 1); m = c.mean(0); hh = np.ptp(c[:, 1]) * .28; g0, g1 = (m + o - (0, hh)) * S, (m + o + (0, hh)) * S; cv2.arrowedLine(im, tuple(int(q) for q in g0), tuple(int(q) for q in g1), (60, 60, 190), 1, cv2.LINE_AA, 0, .03); cv2.putText(im, k, tuple(int(q) for q in (m + o + (.6, 0)) * S), 0, .6, ink, 1, cv2.LINE_AA)
        for n, e in v:
            q = resample(e, 4)
            for i in (1, 2, 3): d = q[i + 1] - q[i - 1]; d = np.array([d[1], -d[0]]) / (np.linalg.norm(d) + 1e-9); poly(np.array([q[i], q[i] + d * .6]), o, (60, 60, 190), 1)
    cv2.imwrite(G + '/looks/pattern.png', im); print('looks/pattern.png')
