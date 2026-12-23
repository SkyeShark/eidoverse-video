"""warm.py: two hands round a cup, everything solved in the cup's own frame (metres, z up, foot at 0). A hand is told where its palm lies (el: 0 at the cup's side .. 90 from right below; az: which side of the cup, degrees, 0 = +x,
-90 = -y; fa: which way the fingers run in the palm's plane, 0 = forward round the cup .. 90 = up; sl: how far the cup's middle lies toward the fingers); the palm comes down on the clay, the fingers close on it one after
the other, the second hand goes over the first and never into it, and each thumb is laid against the outside of the wall. -> places and finger angles any shot can use"""
import math
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from acting import HA, frame_of, D2R, R2D, on
class Cup:
    """the cup as a solid of revolution, closed at the rim: nothing may be inside it, and nothing in its opening"""
    def __init__(s, V):
        r = np.hypot(V[:, 0], V[:, 1]); z = V[:, 2]; s.top = float(z.max()); Z = np.linspace(0, s.top, 26); R = np.array([r[np.abs(z - q) < .0022].max() for q in Z]); s.Z, s.R = Z, R; P = [(0., 0.)] + [(float(a), float(b)) for a, b in zip(R, Z)] + [(0., s.top)]; s.P = np.array(P); s.A, s.B = s.P[:-1], s.P[1:]
    def sdf(s, P):
        P = np.asarray(P, float); q = np.stack([np.hypot(P[:, 0], P[:, 1]), P[:, 2]], 1); d = s.B - s.A; w = q[:, None] - s.A[None]; t = np.clip((w * d).sum(2) / ((d * d).sum(1) + 1e-15), 0, 1); e = np.linalg.norm(w - t[..., None] * d[None], axis=2).min(1); ins = (q[:, 1] > 0) & (q[:, 1] < s.top) & (q[:, 0] < np.interp(q[:, 1], s.Z, s.R)); return np.where(ins, -e, e)
class Hulls:
    """a posed hand as the convex skins of its links"""
    def __init__(s, hm):
        import bmesh; s.hm = hm; s.H = {}
        for n, P in hm.pts.items():
            if len(P) < 8: continue
            bm = bmesh.new(); [bm.verts.new(p) for p in P]; bmesh.ops.convex_hull(bm, input=bm.verts); bm.normal_update(); N = np.array([f.normal[:] for f in bm.faces]); O = np.array([f.normal.dot(f.verts[0].co) for f in bm.faces]); bm.free(); flip = np.where(N @ P.mean(0) - O > 0, -1.0, 1.0); s.H[n] = (N * flip[:, None], O * flip)
    def pose(s, links): s.L = {n: (np.array(p), np.array(W.to_matrix())) for n, (p, W) in links.items() if n in s.H}; return s
    def each(s, P): return {n: ((P - p) @ R @ s.H[n][0].T - s.H[n][1]).max(1) for n, (p, R) in s.L.items()}
    def sdf(s, P): P = np.asarray(P, float); return np.min(np.stack(list(s.each(P).values())), 0)
class Both:
    def __init__(s, *f): s.f = f
    def sdf(s, P): return np.min(np.stack([q.sdf(P) for q in s.f]), 0)
class Stand:
    """my hand standing at a place, without the rest of me"""
    def __init__(s, rig, p, W): s._r, s._p, s._W = rig, p, W
    def __getattr__(s, k): return getattr(s._r, k)
    def bone_world(s, rec, name): return s._p, s._W
def way(side, el, fa, az):
    """the palm's normal and the fingers' way"""
    e = el * D2R; n = Vector((-math.cos(e), 0, math.sin(e))); up = Vector((math.sin(e), 0, math.cos(e))); d = (Vector((0, -1, 0)) * math.cos(fa * D2R) + up * math.sin(fa * D2R)).normalized()
    if side == 'right': n, d = Vector((-n.x, n.y, n.z)), Vector((-d.x, d.y, d.z)); az = az - 180
    q = Quaternion((0, 0, 1), az * D2R); return q @ n, q @ d
def real(hm, N, th):
    """fingers and thumb as my hand's own joints leave them (the little finger's two share one stop)"""
    from eidoblend.characters import robot_dof as dof
    from eidoblend.characters._math import q_from_three, q_to_three
    H = hm.rig.hands; st = H.side[hm.side]; keep = (st['alpha'], st['beta'], st.get('dbg'), dict(H.rotor_out)); st['alpha'], st['beta'] = th[0], th[1]; p3 = {n: q_to_three(q) for n, q in N.items()}; dof.apply_hand_dof(H, p3); st['alpha'], st['beta'], st['dbg'] = keep[:3]; H.rotor_out.clear(); H.rotor_out.update(keep[3])
    return {n: q_from_three(p3[n]) for n in p3 if n.startswith(hm.side) and any(f in n for f in HA.FINGERS + ('Thumb',))}
def links(a, side, curls, p, W):
    hm = a.hm[side]; N = {k: Quaternion() for k in a.h.humanoid}; HA.set_curls(hm, N, curls); N.update(real(hm, N, curls['Thumb'])); L = hm.chain_world(N, p, W); L[side + 'Hand'] = (p, W); return L
def seat(a, side, n, d, surf, c0, gap=.0007):
    hm = a.hm[side]; turn = a._turn(side, n, d); base = hm.pts[side + 'Hand'] @ np.array(turn.to_matrix()).T - np.array(turn @ hm.palm_centre); s = .11
    while s > -.03:
        q = float(surf.sdf(base + np.array(c0 - n * s)).min())
        if q <= gap: break
        s -= max(q * .8, .0003)
    return c0 - n * s, turn
def thumb(a, side, curls, p, W, cup, other=None, top=.066, low=.0, t0s=(-10, 10, 30, 50, 70), want=None, say='', fine=False, along=False, near_=.012, start=None):
    """the thumb laid against the wall outside: tried through its joints, then finer. want: azimuth (degrees) its tip should come to"""
    hm = a.hm[side]; T = [side + k for k in HA.THUMB]; own = [side + f + k for f in HA.FINGERS for k in HA.LINKS]; hull = getattr(a, '_hull_' + side, None) or Hulls(hm); setattr(a, '_hull_' + side, hull); base = links(a, side, dict(curls, Thumb=(0, 0, 0, 0)), p, W); hull.pose({k: v for k, v in base.items() if k in own}); rng = [hm.pins[k]['range'] for k in ('ThumbRotor', 'ThumbMetacarpal', 'ThumbProximal', 'ThumbDistal')]
    def cost(t):
        t = tuple(min(max(x * D2R, r[0]), r[1]) for x, r in zip(t, rng)); L = links(a, side, dict(curls, Thumb=t), p, W); P = [hm.link_points(k, *L[k]) for k in T]; A = np.concatenate(P); sd = cup.sdf(A); tip = P[-1]; mid = P[-2]; dt, dm = float(cup.sdf(tip).min()), float(cup.sdf(mid).min()); ax = tip.mean(0); r = math.hypot(ax[0], ax[1]); hi = float(tip[:, 2].max()); o_, W_ = L[T[2]]; way_ = np.array(ax - np.array(o_)); way_ = way_ / np.linalg.norm(way_); m_ = tip @ way_; end = tip[m_ > m_.max() - .007].mean(0); root = tip[m_ < m_.min() + .007].mean(0); de = float(cup.sdf(end[None])[0]); dr = float(cup.sdf(root[None])[0])
        e = 6e3 * max(0., .0006 - float(sd.min())) + 400 * max(0., dt - .0010) + 60 * max(0., dm - .004) + 260 * max(0., de - .0085) + 90 * max(0., dr - .0115) + 260 * max(0., hi - top) + 200 * max(0., low - float(tip[:, 2].min())) + 120 * max(0., .038 - r)
        if along:                                                                                     # laid along my own index finger instead, clear of the cup and of its opening
            I_ = hull.each(np.concatenate([tip, mid])); ix = np.min(np.stack([v for k_, v in I_.items() if 'Index' in k_]), 0); nt = len(tip); q_ = np.hypot(A[:, 0], A[:, 1]); e = 6e3 * max(0., .0008 - float(sd.min())) + 300 * max(0., float(ix[:nt].min()) - .0015) + 200 * max(0., float(ix[nt:].min()) - .004) + 200 * max(0., hi - top) + 30. * float(((q_ < .036) & (A[:, 2] > cup.top - .002)).mean())
        g = hull.sdf(A[::2]); e += 1.5e3 * max(0., .0004 - float(g.min()))
        if other is not None: e += 4e3 * max(0., .0012 - float(other.sdf(A[::2]).min()))
        if want is not None: e += near_ * abs((math.degrees(math.atan2(ax[1], ax[0])) - want + 180) % 360 - 180)
        return e + .0010 * (abs(t[1]) * R2D + abs(t[2]) * R2D + abs(t[3]) * R2D), (round(dt * 1000, 1), round(dm * 1000, 1), round(hi * 1000), round(math.degrees(math.atan2(ax[1], ax[0]))), 'end / root of the last link', round(de * 1000, 1), round(dr * 1000, 1))
    first = [(*cost(tuple(start)), tuple(start))] if start else sorted(((*cost((i, j, k, l)), (i, j, k, l)) for i in t0s for j in ((-20, 0, 20, 40) if not fine else (-20, -5, 10, 25, 40, 55)) for k in ((0, 20, 45) if not fine else (0, 20, 40, 60)) for l in ((0, 20, 45) if not fine else (0, 20, 40, 60))), key=lambda q: q[0]); best = first[0]; runs = []
    for start in first[:1] if not fine else [first[0], *[q for q in first[1:60] if sum(abs(x - y) for x, y in zip(q[2], first[0][2])) > 45][:3]]:
     best = start
     for st in (10, 5, 2.5, 1.2):
         for _ in range(4):
             b0 = best[0]
             for i in range(4):
                 for s_ in (st, -st):
                     t = list(best[2]); t[i] += s_; c = cost(t)
                     if c[0] < best[0] - 1e-6: best = (*c, tuple(t))
             if best[0] > b0 - 1e-5: break
     runs.append(best)
    best = min(runs, key=lambda q: q[0])
    print(f'NOTE thumb {side} {say}: cost {best[0]:.2f}, tip / middle link from the clay, top of the tip (mm), round at (deg) {best[1]}, joints {[round(x) for x in best[2]]}'); return tuple(min(max(x * D2R, r[0]), r[1]) for x, r in zip(best[2], rng))
def close(a, side, p, W, surf, start=None, gap=.0007):
    hm = a.hm[side]; keep = hm.rig; hm.rig = Stand(keep, p, W)
    try: N = {k: Quaternion() for k in a.h.humanoid}; c, clr = HA.close_on(hm, {'N': N}, surf, gap=gap, open_curls=start, alphas=(0,))
    finally: hm.rig = keep
    return c, {k: round(1000 * v, 1) for k, v in clr.items()}
def hold(a, V, L, R, first='left', say=True):
    """-> {side: (palm place in the cup's frame as (pos, palm, fingers), curls)} , and what touches what"""
    keep_ = dict(a.hm); a._fine = getattr(a, '_fine', None) or {sd: HA.HandModel(a.rig, sd, step=1) for sd in keep_}; a.hm = dict(a._fine)                         # (every point of my surface, not every third)
    try: return _hold(a, V, L, R, first, say)
    finally: a.hm = keep_
def _hold(a, V, L, R, first='left', say=True):
    cup = Cup(V); out, rep, other = {}, {}, None
    for side, q in (('left', L), ('right', R)) if first == 'left' else (('right', R), ('left', L)):
        hm = a.hm[side]; n, d = way(side, q['el'], q['fa'], q['az']); c0 = Vector((0, 0, q.get('z', .036 if q['el'] < 50 else .02))) - d * q.get('sl', 0.); surf = cup if other is None else Both(cup, other); pos, turn = seat(a, side, n, d, surf, c0); pos = pos - n * q.get('off', 0.); p = pos - turn @ hm.palm_centre; c, clr = close(a, side, p, turn, surf, q.get('start')); k = q.get('curl', 1.0)
        if k != 1.0: c = {f: tuple(x * k for x in v) if f != 'Thumb' else v for f, v in c.items()}
        if q.get('little'):                                                                                  # the little finger goes under the foot, beside the ring finger, as near as it can without touching what is not clay
            f = 'Little'; best = None
            if q['little'] == 'ring': c[f] = c['Ring']; best = (0, c['Ring'])                                # side by side with the ring finger
            for u, v, w_ in ((u, v, w_) for u in range(0, 81, 6) for v in range(0, 94, 9) for w_ in (0, 14, 28, 42, 56) if u + v < 100 and q['little'] != 'ring'):
                t = (u * D2R, v * D2R, w_ * D2R); L_ = links(a, side, dict(c, Little=t, Thumb=(0, 0, 0, 0)), p, turn); A = [surf.sdf(hm.link_points(side + f + k_, *L_[side + f + k_])[::3]) for k_ in HA.LINKS]; e = 9e3 * max(0., .0008 - min(float(x.min()) for x in A)) + 1000 * float(np.mean([x.mean() for x in A])) + 600 * max(float(x.max()) for x in A)
                if best is None or e < best[0]: best = (e, t)
            c[f] = best[1]
        c['Thumb'] = (0., 0., 0., 0.) if q.get('thumb') == 'open' else tuple(x * D2R for x in q['thumb']) if isinstance(q.get('thumb'), (list, tuple)) else thumb(a, side, c, p, turn, cup, other, q.get('top', .066), want=q.get('want'), say='from there', near_=q.get('pull', .012), start=q['from_']) if q.get('from_') else thumb(a, side, c, p, turn, cup, other, q.get('top', .066), want=q.get('want'), say=q.get('name', ''), fine=bool(q.get('fine')), along=bool(q.get('along')), near_=q.get('pull', .012))
        L_ = links(a, side, c, p, turn); gaps = {k_[len(side):]: round(float(cup.sdf(hm.link_points(k_, *v)).min()) * 1000, 1) for k_, v in L_.items()}; deep = None if other is None else round(min(float(other.sdf(hm.link_points(k_, *v)).min()) for k_, v in L_.items()) * 1000, 1)
        rep[side] = dict(palm=gaps['Hand'], tips={f[:2]: gaps[f + 'Distal'] for f in HA.FINGERS + ('Thumb',)}, near={f[:2]: min(gaps[f + k_] for k_ in HA.LINKS) for f in HA.FINGERS}, other=deep); out[side] = ((tuple(pos), tuple(n), tuple(d)), c); other = Hulls(hm).pose(L_)
        if say: print(f'NOTE hold {side}: el {q["el"]} fa {q["fa"]} az {q["az"]} | palm from the clay {gaps["Hand"]} mm, fingertips', rep[side]['tips'], '| nearest link of each finger', rep[side]['near'], '| from the other hand', deep)
    return out, rep
def places(K, h):
    """on the moving cup: what Actor.handp and Actor.curls take"""
    return {s: (on(K, Vector(p), palm=n, fingers=d), c) for s, ((p, n, d), c) in h.items()}
def load():
    """the hold that was chosen (film/warm_solve.py): hold: {side: ((pos, palm, fingers), curls)}, st: for each station of the cup's way its place, turn, my trunk, my elbows"""
    import json, os; D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'warm_hold.json'))); return dict(hold={s: ((tuple(q['pos']), tuple(q['palm']), tuple(q['fingers'])), {k: tuple(v) for k, v in q['curls'].items()}) for s, q in D['hold'].items()}, st=D['st'])
def rolling(a, V, K, last, u, el=64., fa=15., az=0., sl=.016, n=6):
    """my left palm first flat under the free foot, then rolling up round the bowl into the hold, touching the clay all the way. u: frame -> 0..1; last: the hold's own place. -> a place that rides K"""
    cup = Cup(V); G = []; (p1, n1, d1), _ = last
    for k in range(n):
        t = k / (n - 1); q = [x * (1 - t) + y * t for x, y in zip((el, fa, az, sl, .002), (45., 42., -25., 0., .004))]; nn, d = way('left', q[0], q[1], q[2]); pos, _ = seat(a, 'left', nn, d, cup, Vector((0, 0, q[4])) - d * q[3]); G.append(frame_of(pos, nn, d))
    G[-1] = frame_of(p1, n1, d1)
    def M(f):
        x = min(max(u(f), 0.), 1.) * (n - 1); i = min(int(x), n - 2); t = x - i; A, B = G[i], G[i + 1]; qa, qb = A.to_quaternion(), B.to_quaternion(); return K(f) @ Matrix.LocRotScale(A.translation.lerp(B.translation, t), qa.slerp(qb if qa.dot(qb) >= 0 else -qb, t), None)
    return on(M, (0, 0, 0), palm=(0, 0, 1), fingers=(1, 0, 0)), G[0]
class Way:
    """the cup's way through its stations, all that belongs to a station (its place, the turn of the round cup, my trunk, the swing of my elbows) going along with it. moves: [(from frame, to frame, [stations, the last one is where it rests])]"""
    def __init__(s, x, st, start, moves, f0, f1, ease, soft=1.6):
        V = lambda n: np.array([st[n]['at'][0] + x, *st[n]['at'][1:], st[n]['rz'], *st[n]['trunk'], st[n]['elbow']['left'], st[n]['elbow']['right']], float); s.F0 = f0 - 40; F = np.arange(s.F0, f1 + 41); T = np.tile(V(start), (len(F), 1)); last = start
        for a, b, names in moves:
            L = [V(last)] + [V(n) for n in names]; last = names[-1]
            for i, f in enumerate(F):
                if f > a: q = ease(min(1.0, (f - a) / (b - a))) * (len(L) - 1); k = min(int(q), len(L) - 2); T[i] = L[k] * (1 - q + k) + L[k + 1] * (q - k)
        d = np.arange(-6, 7); g = np.exp(-(d / soft) ** 2 / 2); g /= g.sum(); s.T = np.stack([np.convolve(np.pad(T[:, i], 6, 'edge'), g, 'valid') for i in range(T.shape[1])], 1)
    def row(s, f): x = min(max(f - s.F0, 0.0), len(s.T) - 1.001); i = int(x); return s.T[i] * (1 - x + i) + s.T[i + 1] * (x - i)
    def __call__(s, f): r = s.row(f); return Matrix.Translation(r[:3].tolist()) @ Matrix.Rotation(float(r[3]) * D2R, 4, 'Z')
    def drive(s, a):
        """my trunk and my elbows go along"""
        class At:
            def __init__(q, fn): q.at = fn; q.keys = []
        a.spine = At(lambda f: (lambda r: dict(yaw=float(r[4]), lean=float(r[5]), pitch=float(r[6])))(s.row(f))); a.swivel = {sd: At(lambda f, i=i, m=m: float(s.row(f)[i]) * m) for sd, i, m in (('left', 7, 1), ('right', 8, -1))}
