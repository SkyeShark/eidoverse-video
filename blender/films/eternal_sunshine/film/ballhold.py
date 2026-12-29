"""HOW I HOLD A DOOR KNOB: a search over the place and turn of my hand and the curl of my fingers: thumb on one side, index and middle on the other, nothing through the brass or the door. -> film/_ball_<side>_<seed>.json   (blender -b -P film/ballhold.py -- <side> <seed>)
The frame: origin = the middle of the ball, +x into the door, z up."""
import os, sys, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from stage import *
from acting import _c, frame_of, HA
from edgehold import rot
R0 = .0268; DOOR = .036                                                                    # the ball; how far behind its middle the door begins
def parts(a, side):
    hm = a.hm[side]; d, k, n = HA.hand_frame(hm); F = np.array(frame_of(hm.palm_centre, n, d).inverted()); L = {'t': [side + 'Thumb' + q for q in ('Metacarpal', 'Proximal', 'Distal')], 'i': [side + 'Index' + q for q in HA.LINKS], 'm': [side + 'Middle' + q for q in HA.LINKS], 'o': [side + f + q for f in ('Ring', 'Little') for q in HA.LINKS]}; palm = hm.pts[side + 'Hand'] @ F[:3, :3].T + F[:3, 3]
    def points(c):
        N = {q: Quaternion() for q in a.h.humanoid}; HA.set_curls(hm, N, c); W = hm.chain_world(N, Vector((0, 0, 0)), Quaternion()); out = {}
        for g, names in L.items():
            for q in names:
                if q in W: P = hm.link_points(q, *W[q]); out[(g, 'tip' if q.endswith('Distal') else q)] = P @ F[:3, :3].T + F[:3, 3]
        out[('p', 'palm')] = palm; return out
    return points
def library(a, side, n=60, evals=1500, seed=1):
    pts = parts(a, side); r = np.random.default_rng(seed); out = []; m = 1 if side == 'left' else -1; G = .0006
    def curls(v): i, j = v[6], v[7]; return {'Index': _c(i, i * .85, i * .4), 'Middle': _c(j, j * .85, j * .4), 'Ring': _c(j * 1.08 + 3, j * .95, j * .45), 'Little': _c(j * 1.12 + 6, j, j * .5), 'Thumb': tuple(x * D2R for x in v[8:12])}
    def cost(v, B, full=False):
        c = curls(v); Q = pts(c); R_ = rot(v[:3]) @ B; o = v[3:6]; pen = 0.0; con = {}
        for (g, nm), P in Q.items():
            P = P @ R_.T + o; s = np.linalg.norm(P, axis=1) - R0; pen += float((np.maximum(0, G - s) ** 2).sum()) * 1e6 + float((np.maximum(0, P[:, 0] - DOOR + .003) ** 2).sum()) * 1e6; stem = np.hypot(P[:, 1], P[:, 2])[P[:, 0] > .018]; pen += float((np.maximum(0, .013 - stem) ** 2).sum()) * 1e6 if len(stem) else 0
            if nm == 'tip' or g == 'p': j = int(np.argmin(s)); con[g] = (float(s[j]), P[j] / (np.linalg.norm(P[j]) + 1e-9))
        t, i, k_ = con['t'], con['i'], con['m']; touch = sum(abs(q[0] - G) * 1e3 for q in (t, i, k_)); far = max(0.0, con['p'][0] - .030) * 1e3
        opp = float(t[1] @ (i[1] + k_[1]) * .5)                                                              # thumb against the two fingers
        back = max(0.0, max(t[1][0], i[1][0], k_[1][0]) - .55)                                               # the pads on the widest part, not behind the ball
        e = pen + 1.6 * touch ** 2 + 30 * max(0.0, opp + .45) ** 2 + 40 * back ** 2 + .02 * far ** 2 + 1.0 * float((v[:3] ** 2).sum())
        return (pen, touch, opp, c, R_, o) if full else e
    lo = np.array((-1.2, -1.2, -1.2, -.16, -.12, -.12, 8, 8, 0, 0, 0, 0)); hi = np.array((1.2, 1.2, 1.2, .03, .12, .12, 70, 74, 60, 46, 45, 45)); sg = np.array((.14, .14, .14, .010, .010, .010, 8, 8, 9, 7, 6, 6))
    for k in range(n):
        el = r.uniform(-.15, 1.0); az = r.uniform(-.9, .9); f = np.array((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el))); g = np.array((.55, r.uniform(-.8, .8), r.uniform(-1, .3))); g -= f * (g @ f); g /= np.linalg.norm(g); B = np.array(frame_of((0, 0, 0), Vector(g), Vector(f)).to_3x3())
        o = -(B[:, 0] * .050 + B[:, 2] * .050); v = np.clip(np.r_[0, 0, 0, o, 34, 36, 40, 24, 18, 14], lo, hi); c = cost(v, B)
        for j in range(evals):
            w = np.clip(v + r.normal(size=12) * sg * (r.random(12) < .45) * (1 - .94 * j / evals), lo, hi); e = cost(w, B)
            if e < c: v, c = w, e
        pen, touch, opp, cu, R_, o = cost(v, B, True)
        if pen < .03 and touch < 1.2 and opp < -.2: out.append(dict(palm=[float(x) for x in R_[:, 2]], fingers=[float(x) for x in R_[:, 0]], pos=[float(x) for x in o], curls={k_: list(map(float, x)) for k_, x in cu.items()}, opp=round(opp, 2)))
    print('NOTE library ball', side, seed, len(out), 'clean holds of', n, flush=True); return out
if __name__ == '__main__':
    S = Shot('stet'); a = S.me(); a.place(0, 0, 0); q = sys.argv[sys.argv.index('--') + 1:]; sd, k = q[0], int(q[1]); json.dump(library(a, sd, seed=k), open(os.path.join(FILM, f'_ball_{sd}_{k}.json'), 'w')); print('DONE')
