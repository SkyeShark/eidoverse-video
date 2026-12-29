"""WHAT MY REAL JOINTS CAN DO: finds, for every touch, a hold (out of a library of clean ones) and a stand of my body that shoulder, elbow and wrist reach without giving way. Results are kept in film/solved.json.
    hold_lib(a, side)                              the clean holds at the edge of a sheet (film/edgehold_lib.json, made by edgehold.py lib)
    best_hold(S, side, E, frames, tag)             -> (Place, curls): E(q) = frame of the edge at picture q
    solve_writing(S, side, fn, frames, root, tag)  -> (palm, fingers, (dx, y, z)): how the hand stands and where my shoulders go"""
import hashlib, itertools, time
from stage import *
from acting import q_from_three, quat_from_euler, UP, tip_of, like, HA
_F = os.path.join(FILM, 'solved.json'); _L = {}
def _kept(): return json.load(open(_F)) if os.path.exists(_F) else {}
def _keep(k, v): d = _kept(); d[k] = v; t = _F + f'.{os.getpid()}'; json.dump(d, open(t, 'w'), indent=0); os.replace(t, _F)
def recs(a, f, root=None, hips=None, spine=None):
    """my body at picture f without arms: root, hips, spine as they are asked"""
    r = root or a.rootp.at(f); M = Matrix.Translation((r['x'], r['y'], r['z'])) @ Matrix.Rotation(r['yaw'] * D2R, 4, 'Z'); hi, sp = dict(a.hips.at(f)), dict(a.spine.at(f)); hi.update(hips or {}); sp.update(spine or {}); st = dict(hips=hi, spine=sp, f=f); [fn(f, st) for fn in a.extra]; hi, sp = st['hips'], st['spine']; N = {n: Quaternion() for n in a.h.humanoid}
    N['hips'] = q_from_three(quat_from_euler(hi['pitch'] * D2R, hi['yaw'] * D2R, -hi['roll'] * D2R, 'YXZ')); N['spine'] = q_from_three(quat_from_euler(max(-25, min(25, sp['pitch'])) * D2R, max(-20, min(20, sp['yaw'])) * D2R, max(-15, min(15, -sp['lean'])) * D2R, 'XZY')); return {'N': N, 'off': Vector((hi['x'], -hi['y'], hi['z'] - .012)), 'M': M}
def arm(a, side, f, place, turn_w=1.6, last=None, step=15, span=60, sw=None, **q):
    """how far my palm stays from this place: (mm, degrees, swivel)"""
    rec = recs(a, f, **q); pc, turn = a._eval_place(side, place, f, rec); rr = a._reach(rec, side, pc - turn @ a.hm[side].palm_centre, turn, (a.swivel[side].at(f) if sw is None else sw) * D2R * (1 if side == 'left' else -1), None, last=last, span=0 if sw is not None else span, step=step, turn_w=turn_w); tp = tip_of(place)
    if tp: r2, off = a.true_tip(rec, side, pc - turn @ a.hm[side].palm_centre, turn, tp, rr, None); arm.stretch = stretch(a, rec, side); return off, r2['miss_deg'], r2['swivel']
    arm.stretch = stretch(a, rec, side)
    return rr['miss_mm'], rr['miss_deg'], rr['swivel']
def stretch(a, rec, side):
    """how straight my arm is: 1 = quite straight. Near that an elbow does not know which way it bends, and the forearm spins"""
    q = {'N': HA.arm_preview(a.rig, rec['N'], side, None), 'off': rec['off'], 'M': rec['M']}; u, e, w = (a.rig.bone_world(q, side + n)[0] for n in ('UpperArm', 'LowerArm', 'Hand')); arm.shoulder = u; return (w - u).length / ((e - u).length + (w - e).length)
LONG = .955
def hold_lib(side, name='edgehold_lib'):
    """edgehold_lib: at the edge of a sheet (film/edgehold.py); ballhold_lib: round a door knob (film/ballhold.py)"""
    if name not in _L: _L[name] = json.load(open(os.path.join(FILM, name + '.json')))
    return _L[name][side]
def _key(*q): return hashlib.md5(repr(q).encode()).hexdigest()[:10]
def best_hold(S, side, E, frames, tag, more=(0.0,), skin=None, sure=None, lib_='edgehold_lib'):
    """E(q, m): the frame of the edge; m runs over `more` (other places on the edge, other turns). skin(q): points of the sheet itself in the world at picture q: the hold is then fitted to it. sure = (first, last): for these pictures my elbow gets the one steady angle that serves the hold best. -> place, curls, m"""
    a = S.a; lib = hold_lib(side, lib_); skins = {f: np.asarray(skin(f), float) for f in frames} if skin else {}; k = f'hold3 {S.name} {side} {tag} ' + _key(frames, more, [[round(x, 3) for x in E(f, m).to_translation()] + [round(x, 2) for x in E(f, m).to_quaternion()] for f in frames for m in more], len(lib), [np.round(q[::7], 4).tolist() for q in skins.values()], [[round(x, 3) for x in a.rig.bone_world(recs(a, f), side + 'UpperArm')[0]] for f in frames]); d = _kept().get(k)
    if d is None:
        t = time.time(); R_ = []
        for m in more:
            for i, e in enumerate(lib):
                p = Place(Vector(e['pos']), e['palm'], e['fingers'], (lambda m: lambda q: E(q, m))(m)); c = 0.0; w = []
                for f in frames:
                    mm, dg, _ = arm(a, side, f, p, step=20); c += mm + 1.6 * dg; w.append((round(mm, 1), round(dg, 1)))
                    if len(R_) >= 8 and c > R_[-1][0] + 30: break
                else: R_.append((c, i, m, w)); R_.sort(key=lambda q: q[0]); R_ = R_[:8]
        best = None
        for c, i, m, w in R_:                                                                  # the ones my arm reaches best, each fitted to the paper as it lies
            e, pen = lib[i], 0.0
            if skins: e, pen = fit_to_sheet(a, side, e, [(lambda I: q @ I[:3, :3].T + I[:3, 3])(np.array(E(f, m).inverted())) for f, q in skins.items()])
            p = Place(Vector(e['pos']), e['palm'], e['fingers'], (lambda m: lambda q: E(q, m))(m)); see = lambda v: [tuple(round(x, 2) for x in arm(a, side, f, p, sw=v)[:2]) for f in frames]; price = lambda w: sum(mm + 1.6 * dg for mm, dg in w) + 2 * max(mm + 1.6 * dg for mm, dg in w); top = min(((price(w_), abs(v), v, w_) for v in range(-60, 61, 10) for w_ in [see(v)]), key=lambda q: q[:2])
            for st_ in (5, 2.5, 1.2):
                for v in (top[2] - st_, top[2] + st_): w_ = see(v); top = min(top, (price(w_), abs(v), v, w_), key=lambda q: q[:2])
            w = top[3]; c = top[0] + 60 * pen
            if best is None or c < best[0]: best = (c, e, m, w, pen, top[2])
            if skins and best[4] < .01 and best[0] < 4: break
        d = dict(e=best[1], m=best[2], cost=best[0], miss=best[3], pen=best[4], sw=best[5]); _keep(k, d); print('NOTE solved', k, round(time.time() - t), 's', flush=True)
    if sure:
        if sure[0] <= S.f0: a.swivel[side].v0 = d['sw']
        else: a.swivel[side].to(sure[0], d['sw'], 1)
        a.sure = tuple(a.sure) + ((side, *sure),)
    e = d['e']; print('NOTE hold', S.name, side, tag, 'worst (mm, deg)', max(q[0] for q in d['miss']), max(q[1] for q in d['miss']), 'through the paper (mm2)', d['pen'], 'variant', d['m'], 'elbow', round(d['sw'], 1)); mm_ = tuple(d['m']) if isinstance(d['m'], list) else d['m']; return Place(Vector(e['pos']), e['palm'], e['fingers'], lambda q: E(q, mm_)), {q: tuple(v) for q, v in e['curls'].items()}, mm_
def opened(a, side, cu, deg=15.0):
    """the same hand a moment before it takes hold: the thumb and the fingers wide enough apart for a sheet to come in between"""
    from acting import tips
    c = {k: tuple(v) for k, v in cu.items()}; gap = lambda q: (lambda t: (t['Thumb'] - t['Index']).length)(tips(a, side, q)); x = deg * D2R
    for f in ('Index', 'Middle', 'Ring', 'Little'): c[f] = (c[f][0] - x, max(0.0, c[f][1] - .5 * x), c[f][2])
    T = c['Thumb']; return max(({**c, 'Thumb': (T[0], T[1] + u * x, *T[2:])} for u in (-1, 1)), key=gap)
def behind(cu, deg=10.0):
    """the thumb stays on the front, the fingers behind the sheet give it room while it bends and slides"""
    x = deg * D2R; return {k: (tuple(v) if k == 'Thumb' else (v[0] - x, max(0.0, v[1] - .4 * x), v[2])) for k, v in cu.items()}
def shifted(P, d):
    """a hold moved by d in the frame it rides"""
    q = like(P, P.frame); q.pos = P.pos + Vector(d); return q
def near_edge(P, E, r=.13):
    """the points of a sheet within r of its edge's frame, in the world"""
    P = np.asarray(P, float); return P[np.linalg.norm(P - np.array(E.to_translation()), axis=1) < r]
def in_world(M, P): A = np.array(M); return np.asarray(P, float) @ A[:3, :3].T + A[:3, 3]
def _poly(x, y): return np.stack([np.ones_like(x), x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3], 1)
_MODEL = {}
def fit_to_sheet(a, side, e, skins, seed=4, evals=1500, front=.0011, back=.0024):
    """a hold found at the edge of a flat sheet, fitted to the sheet as it really lies. skins: its points near the hold, in the frame of its edge, one array for every picture looked at. The thumb stays `front` metres before the paper, the fingers `back` metres behind it: nobody sees that gap, everybody sees a fingertip coming through. -> e, how much still goes through (mm2)"""
    from edgehold import model, rot
    from acting import _c, frame_of, tips
    m = 1 if side == 'left' else -1; pts = _MODEL.setdefault(side, model(a, side)); B = np.array(frame_of((0, 0, 0), e['palm'], e['fingers']).to_3x3()); r = np.random.default_rng(seed); K = []
    for P in skins:
        P = np.asarray(P, float); near = (np.abs(P[:, 0]) < .13) & (np.abs(P[:, 1]) < .13); Q = P[near] if near.sum() > 24 else P; K.append((np.linalg.lstsq(_poly(Q[:, 0], Q[:, 1]), Q[:, 2], rcond=None)[0], Q[:, 1].min() - .001, Q[:, 1].max() + .001))
    c0 = {k: tuple(v) for k, v in e['curls'].items()}; d_ = np.degrees
    def curls(v): i, tb, t0, j = v[5], v[6], v[7], v[8]; return {'Index': _c(i, i * .92, i * .45), 'Middle': _c(j, j * .95, j * .45), 'Ring': _c(j * 1.05, j, j * .5), 'Little': _c(j * 1.08, j, j * .5), 'Thumb': (t0 * D2R, tb * D2R, v[9] * D2R, v[10] * D2R)}
    t = tips(a, side, c0); mid = np.array((t['Thumb'] + t['Index']) * .5); o = np.array(e['pos']) + B @ mid; v0 = np.array((0, 0, 0, m * o[0], o[2], d_(c0['Index'][0]), d_(c0['Thumb'][1]), d_(c0['Thumb'][0]), d_(c0['Middle'][0]), d_(c0['Thumb'][2]), d_(c0['Thumb'][3])), float)
    def cost(v, full=False):
        c = curls(v); th, ot, pa = pts(c); R_ = rot(v[:3]) @ B; t = tips(a, side, c); off = np.array((m * v[3], o[1], v[4])) - R_ @ np.array((t['Thumb'] + t['Index']) * .5); q = [P @ R_.T + off for P in (th, ot, pa)]; pen, touch = 0.0, 0.0
        for w, y0, y1 in K:
            gaps = []
            for P, s_, G in ((q[0], 1, front), (q[1], -1, back), (q[2], -1, back)):
                P = P[(P[:, 0] * m > -.001) & (P[:, 1] > y0) & (P[:, 1] < y1)]
                if not len(P): gaps.append(.03); continue
                g = s_ * (P[:, 2] - _poly(P[:, 0], P[:, 1]) @ w); pen += float((np.maximum(0, G - g) ** 2).sum()) * 1e6; gaps.append(float(g.min()))
            touch += abs(gaps[0] - front) * 1e3 + abs(gaps[1] - back) * 1e3
        pen /= len(K); touch /= len(K); return (pen, touch, c, R_, off) if full else 3 * pen + 1.2 * touch ** 2 + 30 * float((v[:3] ** 2).sum()) + .004 * float(((v[5:] - v0[5:]) ** 2).sum()) + 40 * max(0, v[3] - .019) * 1e3 + 40 * max(0, .006 - v[3]) * 1e3
    lo = np.array((-.5, -.5, -.5, .004, -.008, 6, 0, 0, 5, 0, 0)); hi = np.array((.5, .5, .5, .020, .008, 80, 48, 60, 74, 45, 45)); sg = np.array((.07, .07, .07, .0012, .0012, 6, 5, 6, 6, 4, 4)); v = np.clip(v0, lo, hi); c = cost(v)
    for k in range(evals):
        w = np.clip(v + r.normal(size=11) * sg * (r.random(11) < .45) * (1 - .92 * k / evals), lo, hi); q = cost(w)
        if q < c: v, c = w, q
    pen, touch, cu, R_, off = cost(v, True); return dict(palm=[float(x) for x in R_[:, 2]], fingers=[float(x) for x in R_[:, 0]], pos=[float(x) for x in off], curls={k_: list(map(float, x)) for k_, x in cu.items()}), round(pen, 3)
def angles(psi, th, phi):
    """a pointing hand: turned psi to the left, the fingers th degrees down, rolled phi -> palm, fingers"""
    M = Matrix.Rotation(psi * D2R, 3, 'Z') @ Matrix.Rotation(-th * D2R, 3, 'X') @ Matrix.Rotation(phi * D2R, 3, 'Y'); return M @ Vector((0, 0, -1)), M @ Vector((0, 1, 0))
def solve(S, side, make, frames, root, tag, O, B, step=(14, 14, 14, .056, .056, .056), rest=lambda o, b: 0.0, tol=1.3, SW=(-45, -30, -15, 0, 15, 30, 45), extra=None):
    """make(o) -> the hand's place for the angles o; root(q, *b) -> my body's stand. O: three lists of angles to try, B: three lists of body offsets; a list with one entry stays as it is. SW: how the elbow stands (degrees), one steady angle for the whole touch. -> o, b, sw"""
    a = S.a; k = f'touch3 {S.name} {side} {tag} ' + _key(tol, [round(extra(f, Vector((3.0, 12.3, -.5))), 2) for f in frames] if extra else 0, [[round(x, 3) for x in a.rig.bone_world(recs(a, f, root=root(f, *[q[len(q) // 2] for q in B])), side + 'UpperArm')[0]] for f in frames], frames, O, B, SW, [[round(x, 3) for x in a._eval_place(side, make([q[len(q) // 2] for q in O]), f, recs(a, f, root=root(f, *[q[len(q) // 2] for q in B])))[0]] for f in frames]); d = _kept().get(k)
    if d is None:
        t = time.time()
        def cost(o, b, F, sws):
            p = make(o); top = None; RT = [root(f, *b) for f in F]
            for v in sws:
                w, c = [], rest(o, b) + .06 * abs(v)
                for k_, (f, rt) in enumerate(zip(F, RT)):
                    mm, dg, _ = arm(a, side, f, p, sw=v, root=rt); far_ = 3000 * max(0.0, arm.stretch - LONG) + (extra(f, arm.shoulder) if extra else 0.0); w.append((round(mm, 1), round(dg, 1), round(arm.stretch, 3))); c += (mm + tol * dg + far_) / len(F)
                    if top and c > top[0]: break
                else:
                    c += max(mm + .5 * dg + 2000 * max(0.0, x_ - LONG) for mm, dg, x_ in w) * .5
                    if top is None or c < top[0]: top = (c, v, w)
            return top
        F1 = frames[::max(1, len(frames) // 5)]; mid = [q[len(q) // 2] for q in B]; L = sorted((cost(o, mid, F1, SW[::2])[0], o) for o in itertools.product(*O)); best = None
        for _, o in L[:6]:
            for b in itertools.product(*B):
                c, v, w = cost(o, b, F1, SW)
                if best is None or c < best[0]: best = (c, o, b, v, w)
        for f_ in (1.0, .5, .25, .12):                                                            # finer, all pictures
            _, o, b, v, _ = best; c0, v0, w0 = cost(o, b, frames, SW if f_ == 1.0 else (v - 5, v, v + 5)); best = (c0, o, b, v0, w0)
            for _r in range(2):
                for i, s_ in itertools.product(range(7), (-1, 1)):
                    o2, b2, v2 = list(best[1]), list(best[2]), best[3]
                    if i < 6:
                        L_ = O[i] if i < 3 else B[i - 3]
                        if len(L_) < 2: continue
                        if i < 3: o2[i] += s_ * step[i] * f_
                        else: b2[i - 3] += s_ * step[i] * f_
                        v = (o2 + b2)[i]; g = (max(L_) - min(L_)) * .15
                        if not min(L_) - g <= v <= max(L_) + g: continue
                    else: v2 += s_ * 12 * f_
                    c, v, w = cost(o2, b2, frames, (v2,))
                    if c < best[0]: best = (c, tuple(o2), tuple(b2), v, w)
        d = dict(o=[float(x) for x in best[1]], b=[float(x) for x in best[2]], sw=float(best[3]), cost=float(best[0]), miss=best[4]); _keep(k, d); print('NOTE solved in', round(time.time() - t), 's', flush=True)
    print('NOTE touch', S.name, side, tag, 'hand', [round(x, 2) for x in d['o']], 'body', [round(x, 3) for x in d['b']], 'elbow', round(d['sw'], 1), 'worst (mm, deg)', max(q[0] for q in d['miss']), max(q[1] for q in d['miss']), 'pictures over 3 mm', sum(q[0] > 3 for q in d['miss']), 'of', len(d['miss']), 'arm straight at most', max(q[2] for q in d['miss']), flush=True); return d['o'], d['b'], d['sw']
def pointing(a, side, curls, FR): return lambda o: place_tip(a, side, curls, (0, 0, 0), *angles(*o), 'Index', FR)
def palm_down(FR): return lambda o: (lambda M: Place(Vector((0, 0, 0)), M @ Vector((0, .06, -1)), M @ Vector((0, 1, -.06)), FR))(Matrix.Rotation(o[0] * D2R, 3, 'Z') @ Matrix.Rotation(-o[1] * D2R, 3, 'X') @ Matrix.Rotation(o[2] * D2R, 3, 'Y'))
WRITING = ((-60, -35, -10, 15, 40), (30, 44, 58), (-60, -30, 0, 30, 60))
def some(spans, n, a=None, b=None):
    """n pictures out of these spans"""
    F = [f for u, v in spans for f in range(int(math.ceil(u)), int(v) + 1) if (a is None or f >= a) and (b is None or f <= b)]; return [F[int(i * (len(F) - 1) / (n - 1))] for i in range(n)]
TENT = curl((34, 30, 14), (36, 32, 14), (38, 32, 14), (36, 30, 14), (30, 16, 14, 12))
def leaning(a, side, FR): return lambda o: place_tip(a, side, TENT, (o[0], 0, 0), *angles((22 if side == 'left' else -22) * -1 + 0 * o[1], o[1], o[2]), 'Middle', FR)
def rock(S, spans):
    """on my knees I lean over them, forward and back and sideways, as far as the work asks: the knees stay where they are, the hips swing over them on the length of my thighs. spans: [(first, last, fn(q) -> degrees forward[, degrees to my left])]"""
    a = S.a; B_ = a.rig.body
    def joints(f, st, legs=False):
        r = a.rootp.at(f); M = Matrix.Translation((r['x'], r['y'], r['z'])) @ Matrix.Rotation(r['yaw'] * D2R, 4, 'Z'); hi = st['hips']; N = {n: Quaternion() for n in a.h.humanoid}; N['hips'] = q_from_three(quat_from_euler(hi['pitch'] * D2R, hi['yaw'] * D2R, -hi['roll'] * D2R, 'YXZ')); p, W = B_.hips(M, Vector((hi['x'], -hi['y'], hi['z'] - .012)), N); out = {}
        for s_ in ('left', 'right'):
            if legs: fo = a.feet[s_].at(f); B_.solve_leg(s_, p, W, N, Vector((fo['x'], fo['y'], fo['z'] + a.H[s_ + 'Foot'].z + abs(math.sin(fo['pitch'] * D2R)) * .06)), Quaternion(UP, fo['yaw'] * D2R) @ Quaternion((1, 0, 0), fo['pitch'] * D2R)); out[s_] = B_.leg_fk(s_, p, W, N)['p_kn']
            else: out[s_] = p + W @ B_.leg[s_]['hip']
        return out
    def fn(f, st):
        for a_, b_, al in spans:
            if a_ <= f <= b_:
                g_ = al(f); g_, h_ = g_ if isinstance(g_, tuple) else (g_, 0.0); K = joints(f, dict(hips=dict(st['hips'])), True); T_ = B_.leg['left']['u'].length; st['hips']['y'] += T_ * math.sin(g_ * D2R); st['hips']['x'] += T_ * math.sin(h_ * D2R); st['hips']['pitch'] += .5 * g_
                P = joints(f, st); st['hips']['z'] += sum(K[s_].z + math.sqrt(max(0, T_ * T_ - (P[s_].x - K[s_].x) ** 2 - (P[s_].y - K[s_].y) ** 2)) - P[s_].z for s_ in K) / 2
    S.a.extra.append(fn)
def out_of_sight(z0, eye, lens=15.5, margin=6.0, weight=9.0):
    """my eyes look down and a little forward on the work: the beginning of my arm must stay under the lower edge of the picture. eye(q) -> (y of the camera, y it looks at, its height over the ground z0); margin in degrees"""
    def fn(f, p): y, c, H = eye(f); return weight * max(0.0, math.degrees(math.atan2(p.y - y, max(.05, z0 + H - p.z))) - (math.degrees(math.atan2(c - y, H)) - math.degrees(math.atan(10.125 / lens))) + margin)
    return fn
def lean_best(S, side, tag, frames, rt, x_, GZ, dxs, ys):
    """tries places on the ground beside my work and turns of the hand (the fingertips stay where they stand; the hand above them may lean as my body does): -> (hold, dx, y, elbow)"""
    best = None
    for dx in dxs:
        for y_ in ys:
            FR = (lambda dx, y_: lambda q: Matrix.Translation((x_(q) + dx, y_, GZ(x_(q) + dx, y_) + .002)))(dx, y_); o, _, v = solve(S, side, leaning(S.a, side, FR), frames, lambda q, *_: rt(q), f'{tag} {dx} {y_}', ((-.04, 0.0, .04), (22, 38, 54), (-45, -15, 15)), ((0,), (0,), (0,)), step=(.03, 10, 14, 0, 0, 0), tol=.3); p = leaning(S.a, side, FR)(o); c = sum((lambda w: w[0] + .3 * w[1])(arm(S.a, side, f, p, sw=v, root=rt(f))) for f in frames)
            if best is None or c < best[0]: best = (c, o, dx, y_, v)
    print('NOTE touch', S.name, side, tag, 'stands', best); return leaning(S.a, side, None)(best[1]), best[2], best[3], best[4]
def arms_down(S, f0, f1):
    """on my knees with empty hands: my arms simply hang (film/t21.py found where), and go along with my chest"""
    a = S.a; rec = recs(a, f0); hp, hW = a.rig.bone_world(rec, 'hips'); C_ = a._frame_matrix('chest', f0, rec).inverted(); R = C_.to_quaternion()
    for sd, m in (('left', 1), ('right', -1)):
        P = Place(C_ @ (hp + hW @ Vector((m * .20, -.10, -.15))), R @ (hW @ Vector((-m, .12, -.05))), R @ (hW @ Vector((m * .02, -.15, -1))), 'chest')
        if f0 <= S.f0: a.handp[sd].v0 = P; a.swivel[sd].v0 = -80.0; a.curls[sd].v0 = HANDS['relax']
        else: a.hand(sd, f0, P, 1); a.swivel[sd].to(f0, -80.0, 1); a.fingers(sd, f0, 'relax', 1)
        a.sure = tuple(a.sure) + ((sd, f0, f1),)
