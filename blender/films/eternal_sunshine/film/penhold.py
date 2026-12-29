"""HOW I HOLD A PENCIL: a search over the place and turn of my hand and the curl of my fingers: thumb and index on the wood, the middle finger under it, nothing through the pencil or the paper -> film/penhold.json   (blender -b -P film/penhold.py)
The pencil's frame (typer.pencil_at): origin = the point of the lead, +z along the wood toward the blunt end, +y the side that looks away from the paper; the paper's normal in it = (0, cos tilt, sin tilt)."""
import os, sys, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from stage import *
from acting import _c, frame_of, HA
from edgehold import rot
TILT = 52 * D2R; NP = np.array((0, math.cos(TILT), math.sin(TILT))); RAD = .0037; LEN = .092
def parts(a, side):
    hm = a.hm[side]; d, k, n = HA.hand_frame(hm); F = np.array(frame_of(hm.palm_centre, n, d).inverted()); L = {'t': [side + 'Thumb' + q for q in ('Metacarpal', 'Proximal', 'Distal')], 'i': [side + 'Index' + q for q in HA.LINKS], 'm': [side + 'Middle' + q for q in HA.LINKS], 'o': [side + f + q for f in ('Ring', 'Little') for q in HA.LINKS]}; palm = hm.pts[side + 'Hand'] @ F[:3, :3].T + F[:3, 3]
    def points(curls):
        N = {q: Quaternion() for q in a.h.humanoid}; HA.set_curls(hm, N, curls); W = hm.chain_world(N, Vector((0, 0, 0)), Quaternion()); out = {}
        for g, names in L.items():
            for q in names:
                if q in W: P = hm.link_points(q, *W[q]); out[(g, q[-6:])] = P @ F[:3, :3].T + F[:3, 3]
        out[('p', 'palm')] = palm; return out
    return points
def search(a, side, rounds=27000, seed=5):
    pts = parts(a, side); r = np.random.default_rng(seed)
    def curls(v): return {'Index': _c(v[6], v[7], v[8]), 'Middle': _c(v[9], v[10], v[11]), 'Ring': _c(v[9] + 14, v[10] + 12, v[11] + 6), 'Little': _c(v[9] + 20, v[10] + 14, v[11] + 6), 'Thumb': tuple(x * D2R for x in v[12:16])}
    surf = lambda P: np.hypot(P[:, 0], P[:, 1]) - np.minimum(RAD, np.maximum(0, P[:, 2]) * .28)
    def cost(v, full=False):
        c = curls(v); Q = pts(c); R_ = rot(v[:3]) @ B0; o = v[3:6]; pen = pap = 0.0; con = {}
        for (g, n), P in Q.items():
            P = P @ R_.T + o; on = (P[:, 2] > .001) & (P[:, 2] < LEN); s = surf(P); bad = np.maximum(0, .0004 - s[on]); pen += float((bad ** 2).sum()) * 1e6; h = P @ NP; pap += float((np.maximum(0, .0006 - h) ** 2).sum()) * 1e6
            if n == 'Distal' or n.endswith('istal'):
                if on.any(): j = np.where(on)[0][np.argmin(s[on])]; con[g] = (float(s[j]), P[j])
        e = pen * 1.0 + pap * .6
        for g, z0, z1, w in (('t', .024, .040, 1.0), ('i', .022, .038, 1.0), ('m', .014, .034, .6)):
            if g not in con: e += 400; continue
            s, p = con[g]; e += w * (3.0 * ((s - .0005) * 1e3) ** 2 + .30 * (max(0, z0 - p[2]) * 1e3) ** 2 + .30 * (max(0, p[2] - z1) * 1e3) ** 2)
        if 't' in con and 'i' in con and 'm' in con:
            A = [math.atan2(con[g][1][1], con[g][1][0]) for g in 'tim']; dif = lambda x, y: abs((x - y + math.pi) % (2 * math.pi) - math.pi); e += 40 * max(0, dif(A[1], math.pi / 2) - .75) ** 2 + 26 * max(0, 1.75 - dif(A[0], A[1])) ** 2 + 26 * max(0, 1.4 - dif(A[1], A[2])) ** 2 + 14 * max(0, 1.3 - dif(A[0], A[2])) ** 2
        pc = o; e += 9.0 * (max(0, .050 - pc[2]) * 100) ** 2 + 9.0 * (max(0, pc[1] + .006) * 100) ** 2 + .0016 * float(((v[6:12] - np.array((42, 40, 20, 48, 48, 24))) ** 2).sum())
        return (pen, pap, c, R_, o, con) if full else e
    lo = np.array((-3.2, -3.2, -3.2, -.09, -.10, .02, 5, 5, 0, 8, 8, 2, 0, 0, 0, 0)); hi = np.array((3.2, 3.2, 3.2,   .09, .04, .13, 82, 85, 52, 84, 88, 55, 60, 48, 48, 50)); best = None; B0 = np.array(frame_of((0, 0, 0), (-.45, .8, -.3), (.1, .15, -1)).to_3x3()); K = 34
    for start in range(K):
        v = np.clip(np.r_[r.uniform(-1.5, 1.5, 3), r.uniform(-.05, .05), r.uniform(-.05, .0), r.uniform(.05, .09), np.array((42, 40, 20, 48, 48, 24, 30, 22, 18, 16)) + r.normal(size=10) * 8], lo, hi); c = cost(v); sg = np.array((.45, .45, .45, .014, .012, .012, 11, 11, 7, 11, 11, 7, 12, 9, 8, 8)); n = rounds // K
        for k in range(n):
            w = np.clip(v + r.normal(size=16) * sg * (r.random(16) < .4) * (1 - .95 * k / n), lo, hi); e = cost(w)
            if e < c: v, c = w, e
        if best is None or c < best[0]: best = (c, v); print('NOTE try', start, round(c, 2), flush=True)
    c, v = best; sg = np.array((.10, .10, .10, .004, .004, .004, 4, 4, 3, 4, 4, 3, 5, 4, 4, 4))
    for k in range(5000):
        w = np.clip(v + r.normal(size=16) * sg * (r.random(16) < .35) * (1 - .97 * k / 5000), lo, hi); e = cost(w)
        if e < c: v, c = w, e
    pen, pap, cu, R_, o, con = cost(v, True); d, k_, n_ = R_[:, 0], R_[:, 1], R_[:, 2]; print('NOTE held', side, 'cost', round(c, 2), 'in the wood', round(pen, 3), 'in the paper', round(pap, 3), 'touch', {g: (round(s * 1000, 2), [round(float(x) * 1000, 1) for x in p]) for g, (s, p) in con.items()}, 'palm', [round(float(x), 2) for x in n_], 'fingers', [round(float(x), 2) for x in d], flush=True)
    return dict(palm=[float(x) for x in n_], fingers=[float(x) for x in d], pos=[float(x) for x in o], curls={q: list(map(float, x)) for q, x in cu.items()})
if __name__ == '__main__':
    S = Shot('stet'); a = S.me(); a.place(0, 0, 0); json.dump(dict(right=search(a, 'right', seed=int((sys.argv[sys.argv.index('--') + 1:] or ['5'])[0]) if '--' in sys.argv else 5)), open(os.path.join(FILM, 'penhold.json'), 'w'), indent=1); print('DONE')
