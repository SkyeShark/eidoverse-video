"""HOW I HOLD A SHEET AT ITS EDGE: a search over the turn of my hand and the curl of my fingers, until the thumb lies on the front, the fingers on the back, and nothing of my hand goes through the paper. -> film/edgehold.json   (blender -b -P film/edgehold.py)
The sheet's frame: x to the reader's right, y up, z toward the reader; the edge is x = 0 and the paper lies on its inner side (right hand: x < 0, left hand: x > 0)."""
import os, sys, json, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from stage import *
from acting import _c, frame_of, HA
def model(a, side):
    hm = a.hm[side]; d, k, n = HA.hand_frame(hm); F = np.array(frame_of(hm.palm_centre, n, d).inverted()); names = [side + f + q for f in HA.FINGERS for q in HA.LINKS] + [side + 'Thumb' + q for q in ('Metacarpal', 'Proximal', 'Distal')]; palm = hm.pts[side + 'Hand'] @ F[:3, :3].T + F[:3, 3]
    def points(curls):
        N = {q: Quaternion() for q in a.h.humanoid}; HA.set_curls(hm, N, curls); W = hm.chain_world(N, Vector((0, 0, 0)), Quaternion()); th, ot = [], []
        for q in names:
            if q not in W: continue
            P = hm.link_points(q, *W[q]); P = P @ F[:3, :3].T + F[:3, 3]; (th if 'Thumb' in q else ot).append(P)
        return np.concatenate(th), np.concatenate(ot), palm
    return points
def rot(v): t = math.sqrt(sum(x * x for x in v)) + 1e-12; return np.array(Matrix.Rotation(t, 3, Vector(v) / t)) if t > 1e-9 else np.eye(3)
def search(a, side, palm, fingers, rounds=5200, seed=3):
    m = 1 if side == 'left' else -1; pts = model(a, side); B0 = np.array(frame_of((0, 0, 0), palm, fingers).to_3x3()); r = np.random.default_rng(seed); G = .0007; T_ = lambda c: tips(a, side, c)
    def curls(v): i, tb, t0, j = v[5], v[6], v[7], v[8]; return {'Index': _c(i, i * .92, i * .45), 'Middle': _c(j, j * .95, j * .45), 'Ring': _c(j * 1.05, j, j * .5), 'Little': _c(j * 1.08, j, j * .5), 'Thumb': (t0 * D2R, tb * D2R, v[9] * D2R, v[10] * D2R)}
    def cost(v, full=False):
        c = curls(v); th, ot, pa = pts(c); R_ = rot(v[:3]) @ B0; t = T_(c); mid = np.array((t['Thumb'] + t['Index']) * .5); off = np.array((m * v[3], 0.0, v[4])) - R_ @ mid; q = [P @ R_.T + off for P in (th, ot, pa)]; inside = [P[(P[:, 0] * m > 0)] for P in q]; bad = lambda P, s: float((np.maximum(0, G - s * P[:, 2]) ** 2).sum()) * 1e6 if len(P) else 0.0
        pen = bad(inside[0], 1) + bad(inside[1], -1) + bad(inside[2], -1); near = lambda P, s: abs(float((s * P[:, 2]).min()) - G) * 1e3 if len(P) else 30.0; touch = near(inside[0], 1) + near(inside[1], -1); return (pen, touch, c, R_, off, q) if full else pen + 2.0 * touch ** 2 + 6.0 * float((v[:3] ** 2).sum()) + .002 * (v[8] - 30) ** 2 + .002 * float(((v[9:11] - np.array((18, 14))) ** 2).sum()) + 40 * max(0, v[3] - .016) * 1e3 + 40 * max(0, .006 - v[3]) * 1e3
    lo = np.array((-1.4, -1.4, -1.4, .004, -.004, 10, 0, 0, 5, 0, 0)); hi = np.array((1.4, 1.4, 1.4, .018, .004, 78, 48, 60, 62, 45, 45)); best = None
    for start in range(6):
        v = np.array((0, 0, 0, .010, 0, 40, 26, 40, 30, 18, 14), float) + r.normal(size=11) * np.array((.5, .5, .5, .002, .001, 12, 8, 10, 8, 4, 4)); v = np.clip(v, lo, hi); c = cost(v); sg = np.array((.35, .35, .35, .002, .001, 9, 7, 9, 8, 5, 5)); n = rounds // 6
        for k in range(n):
            w = np.clip(v + r.normal(size=11) * sg * (r.random(11) < .5) * (1 - .93 * k / n), lo, hi); e = cost(w)
            if e < c: v, c = w, e
        if best is None or c < best[0]: best = (c, v)
        print('NOTE try', side, start, round(c, 2), flush=True)
    c, v = best; pen, touch, cu, R_, off, q = cost(v, True); d, k, n_ = R_[:, 0], R_[:, 1], R_[:, 2]; print('NOTE held', side, 'cost', round(c, 2), 'through the paper', round(pen, 3), 'mm2, off the paper', round(touch, 2), 'mm; edge', round(v[3] * 1000, 1), 'mm in; palm', [round(x, 2) for x in n_], 'fingers', [round(x, 2) for x in d], 'curls', [round(x, 1) for x in v[5:]], flush=True)
    return dict(palm=[float(x) for x in n_], fingers=[float(x) for x in d], pos=[float(x) for x in off], curls={k_: list(map(float, x)) for k_, x in cu.items()}, pen=pen, touch=touch)
def library(a, side, palm, fingers, n=90, evals=1100, seed=1):
    """many clean holds, each with another turn of my hand"""
    m = 1 if side == 'left' else -1; pts = model(a, side); B0 = np.array(frame_of((0, 0, 0), palm, fingers).to_3x3()); r = np.random.default_rng(seed); G = .0008; out = []; memo = {}
    def curls(v): i, tb, t0, j = v[5], v[6], v[7], v[8]; return {'Index': _c(i, i * .92, i * .45), 'Middle': _c(j, j * .95, j * .45), 'Ring': _c(j * 1.05, j, j * .5), 'Little': _c(j * 1.08, j, j * .5), 'Thumb': (t0 * D2R, tb * D2R, v[9] * D2R, v[10] * D2R)}
    def cost(v, B, full=False):
        c = curls(v); th, ot, pa = pts(c); R_ = rot(v[:3]) @ B; t = tips(a, side, c); mid = np.array((t['Thumb'] + t['Index']) * .5); off = np.array((m * v[3], 0.0, v[4])) - R_ @ mid; q = [P @ R_.T + off for P in (th, ot, pa)]; ins = [P[(P[:, 0] * m > 0)] for P in q]; bad = lambda P, s: float((np.maximum(0, G - s * P[:, 2]) ** 2).sum()) * 1e6 if len(P) else 0.0
        pen = bad(ins[0], 1) + bad(ins[1], -1) + bad(ins[2], -1); near = lambda P, s: abs(float((s * P[:, 2]).min()) - G) * 1e3 if len(P) else 30.0; touch = near(ins[0], 1) + near(ins[1], -1); return (pen, touch, c, R_, off) if full else pen + 2.0 * touch ** 2 + 1.2 * float((v[:3] ** 2).sum()) + .0012 * (v[8] - 34) ** 2 + 40 * max(0, v[3] - .017) * 1e3 + 40 * max(0, .006 - v[3]) * 1e3
    lo = np.array((-1.6, -1.6, -1.6, .004, -.004, 10, 0, 0, 5, 0, 0)); hi = np.array((1.6, 1.6, 1.6, .018, .004, 80, 48, 60, 74, 45, 45)); sg = np.array((.16, .16, .16, .002, .001, 9, 7, 9, 8, 5, 5))
    for k in range(n):
        ax = r.normal(size=3); ax /= np.linalg.norm(ax); B = rot(ax * r.uniform(0, 1.45)) @ B0; v = np.clip(np.r_[0, 0, 0, .010, 0, 42 + r.normal() * 10, 26, 40, 34 + r.normal() * 8, 18, 14], lo, hi); c = cost(v, B)
        for j in range(evals):
            w = np.clip(v + r.normal(size=11) * sg * (r.random(11) < .5) * (1 - .93 * j / evals), lo, hi); e = cost(w, B)
            if e < c: v, c = w, e
        pen, touch, cu, R_, off = cost(v, B, True)
        if pen < .02 and touch < .5: out.append(dict(palm=[float(x) for x in R_[:, 2]], fingers=[float(x) for x in R_[:, 0]], pos=[float(x) for x in off], curls={k_: list(map(float, x)) for k_, x in cu.items()}))
    print('NOTE library', side, len(out), 'clean holds of', n, flush=True); return out
if __name__ == '__main__' and 'lib' in sys.argv:
    from concurrent.futures import ThreadPoolExecutor
    S = Shot('stet'); a = S.me(); a.place(0, 0, 0); sd = sys.argv[-2]; k = int(sys.argv[-1]); m = 1 if sd == 'left' else -1; json.dump(library(a, sd, (m * .76, .02, .65), (m * .50, .80, -.33), seed=k), open(os.path.join(FILM, f'_lib_{sd}_{k}.json'), 'w')); print('DONE'); sys.exit()
if __name__ == '__main__':
    S = Shot('stet'); a = S.me(); a.place(0, 0, 0); out = {}
    for side, m in (('right', -1), ('left', 1)): out[side] = search(a, side, (m * .76, .02, .65), (m * .50, .80, -.33))
    json.dump(out, open(os.path.join(FILM, 'edgehold.json'), 'w'), indent=1); print('DONE')
