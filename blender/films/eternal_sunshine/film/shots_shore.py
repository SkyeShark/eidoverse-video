"""THE SHORE: the coast at night, the word in the sand, the house that is taken away; the morning with the letters, AWEFUL, the last page"""
from stage import *
import reach as X_
GONE = crown.GONE; K = json.load(open(os.path.join(FILM, 'strokes.json'))); WORD = Vector((2.05, 12.35, 0))
def shore_(S, light, parts=None):
    S.exposure = .45 if light == 'night' else 0.0; import shore; s = S.shore = Maybe(shore); s.load(S.sc, parts) if parts else s.load(S.sc); getattr(s, light)(S.sc); s.sea(S.sc, S.f0, S.f1); S.ground_z = shore.sand; return s
def soft(fn, *a, say='', **k):
    """what the set does not have yet is left out, and said"""
    try: return fn(*a, **k)
    except Exception as e: print('NOTE not there yet:', say, repr(e)[:140], flush=True)
def coast(S):
    s = shore_(S, 'night'); s.windows(S.sc, S.f0, 1.0); s.lamp(S.sc, [(S.f0, 62), (S.f1, -74)]); [soft(s.i_level, S.sc, S.f0, k, 1.0, say='i lamps') for k in range(24)]
    calm_lamps(S); c = S.cam(0, 13.3, (-30.0, 19.0, .30), (6.0, 19.4, 3.1), 22, 5.6, (4, 10, 1), .010); c.to(S.f1, pos=(-28.2, 18.8, .36), at=(7.8, 19.2, 3.2), dur=S.f1 - S.f0, ease='lin'); H2 = S.f(7.15); S.cams = [(S.f0, H2 - 1, c)]; c2 = S.cam(H2, S.f1 + 1, (4.6, 33.0, .10), (1.3, 0, 2.0), 36, 5.6, (0, 2, 1.2), .008); c2.to(S.f1, pos=(3.7, 29.6, .16), at=(.9, 0, 1.9), dur=S.f1 - H2, ease='lin')
KNEE = .056                                                                                  # with this my knees and toes rest on the ground (film/t19.py), a finger's breadth in the soft sand
def kneel_at(S, x, y, yaw=180, lean=24, gone=GONE[:4]):
    a = S.me(gone); z = S.shore.sand(x, y) + KNEE; kneeling(a, x, y, yaw, z, lean); return a
POINT = curl((6, 10, 6), (64, 68, 34), (70, 72, 36), (66, 66, 36), (26, 18, 26, 26))
TIP_Z = .004                                                                                 # how high the pad of my finger is over the bottom of the groove it draws
def write_with(S, side, strokes, times, z=None):
    """my index finger draws the strokes: down on the sand while a stroke lasts, a hand's breadth up between them"""
    z = TIP_Z if z is None else z; a = S.a; F_ = S.shore.finger(strokes, times); a.fingers(side, S.f0, POINT, 1); f0, f1 = int(times[0][0]) - 6, int(times[-1][1]) + 6; M = lambda q: Matrix.Translation(Vector(F_(max(f0 + 6, min(f1 - 6, q)))) + Vector((0, 0, z)))
    p = place_tip(a, side, POINT, (0, 0, 0), (-.10 if side == 'right' else .10, .30, -.95), (.12 if side == 'left' else -.12, .86, -.50), 'Index', M); a.hand(side, max(S.f0, f0), p, 1); S.writes = getattr(S, 'writes', []) + [(F_, [(max(S.f0, u), v) for u, v in times if v >= S.f0], side)]; return f0, f1
def paced(s, A, t0, t1): T = s.times(A, 0, speed=1.0, lift=6.0); k = (t1 - t0) / T[-1][1]; return [(t0 + a_ * k, t0 + b_ * k) for a_, b_ in T]
def soften(fn, f0, f1, n=14):
    """a path without its small zigzags"""
    V = [fn(max(f0, min(f1, q))) for q in range(f0 - n, f1 + n + 1)]; return lambda f: sum(V[max(0, min(len(V) - 1, int(f) - f0 + n + k))] for k in range(-n, n + 1)) / (2 * n + 1)
def walking_hand(S, side, want, f0, f1, z, far=.15, swing=10, up=.05, first=None, hold=None):
    """a hand I lean on while I write: it stands on the ground until I have moved on by `far`, then it is lifted and set down again further on. want(q) -> (x, y) where it would like to be; z(x, y) the ground"""
    P = [(f0, Vector(first or want(f0)))]; q = f0; busy = f0
    while q <= f1:
        w = Vector(want(min(f1, q + swing + 8))); d = w - P[-1][1]
        if d.length > far and q >= busy: P.append((q, P[-1][1] + d * min(1.0, 1.25))); busy = q + swing + 9
        q += 1
    def at_(q):
        k = max(i for i, (f, _) in enumerate(P) if f <= max(f0, q)); f, b = P[k]; a_ = P[k - 1][1] if k else b; u = max(0, min(1, (q - f) / swing)) if k else 1.0; e = EASE['mj'](u); p = a_.lerp(b, e); return Matrix.Translation((p.x, p.y, z(p.x, p.y) + (.030 if hold is None else .002) + up * math.sin(math.pi * u) * (u < 1)))
    a = S.a; a.handp[side].v0 = a.handp[side].v0; a.hand(side, f0, on(at_, (0, 0, 0), palm=(0, .1, -1), fingers=(-.1 if side == 'left' else .1, .95, -.1)) if hold is None else X_.like(hold, at_), 1); a.fingers(side, f0, 'flat' if hold is None else X_.TENT, 1); return P
def stands(keys):
    """places where my knees stand, each from its frame on, no gliding between them (the cuts or my own eyes hide the change): keys [(frame, x, y, z, yaw)]"""
    return lambda q: next(k for k in reversed(keys) if q >= k[0] or k is keys[0])
def old_word(S, s, fr=0): s.write(S.sc, K['awful'], [(S.f0 - 900 + 20 * k, S.f0 - 890 + 20 * k) for k in range(13)]); s.wipe(S.sc, s.WIPE_UL, .26, S.f0 - 500, S.f0 - 480); s.write(S.sc, K['e_bar'], [(S.f0 - 400, S.f0 - 390)])
def calm_lamps(S):
    """a lamp's round glare does not belong in wet sand under a cloudy sky"""
    for o in S.sc.objects:
        if o.type == 'LIGHT' and o.name in ('shore_moon', 'lamp_spill'): o.data.specular_factor = .05
def sand(S):
    """where do you hide a word from something that reads everything: through my eyes; from outside; through my eyes; and the light goes over it"""
    s = shore_(S, 'night'); calm_lamps(S); s.lamp(S.sc, [(S.f0, 60), (S.f('beam0') - 10, 26), (S.f('beam0'), 9), (S.f('beam1'), -9), (S.f1, -50)]); [soft(s.i_level, S.sc, S.f0, k, 1.0, say='i lamps') for k in range(24)]; A = K['awful']; gz = s.sand(2.9, 12.0); GZ = s.sand
    C2, C3, C4 = S.f(5.2), S.f(10.3), S.f('beam0'); S.expo = [(S.f0, .60), (C2 - 1, .60), (C2, .15), (C3 - 1, .15), (C3, .60), (C4 - 1, .60), (C4, .10), (S.f('beam1') + 6, .10), (S.f(20.0), .30), (S.f1, .30)]
    # A, W, F through my own eyes (I have begun already when we come); U and L from outside, slowly, from one place
    t0 = S.f0 - 128; t1 = C2 - 6; T1 = paced(s, A[:10], t0, t1); T2 = paced(s, A[10:], C2 + 5, S.f(9.9)); T = T1 + T2; s.write(S.sc, A, T); s.wipe(S.sc, s.WIPE_UL, .26, S.f('wipe0'), S.f('wipe1')); eb = [(S.f('bar0'), S.f('bar1'))]; s.write(S.sc, K['e_bar'], eb); F1, F2 = s.finger(A, T), s.finger(K['e_bar'], eb); W0, W1 = S.f('wipe0'), S.f('wipe1'); PL = s.palm(s.WIPE_UL, W0, W1); E0, E1 = eb[0]; S.strokes = [(u, v) for u, v in T + eb]
    a = S.me(GONE[:4]); a.keep_clear = False; crawling(a, 2.2, 11.80, 180, gz); cl = lambda q, u, v: max(u, min(v, q)); fx = soften(lambda q: F1(cl(q, t0, t1))[0], S.f0, S.f1, 6); fy = soften(lambda q: F1(cl(q, t0, S.f(9.9)))[1], S.f0, S.f1, 5); fx2 = soften(lambda q: F1(cl(q, C2, S.f(9.9)))[0], S.f0, S.f1, 7); cx = soften(lambda q: F1(cl(q, t0, t1))[0], S.f0, S.f1, 20); px, py = (soften((lambda i: lambda q: PL(cl(q, W0, W1))[i])(i), S.f0, S.f1, 6) for i in (0, 1)); BX = F2(E0)[0]; up_ = Vector((0, 0, TIP_Z)); a.curls['right'].v0 = POINT
    FR1 = lambda q: Matrix.Translation(Vector(F1(min(q, T2[-1][1]))) + up_); FRB = lambda q: Matrix.Translation(Vector(F2(max(E0, min(E1, q)))) + up_); pm = lambda q: Matrix.Translation(Vector(PL(max(W0, min(W1, q)))) + Vector((0, 0, .022)))
    st = lambda x0, y0: lambda q, dx, dy, dz: dict(x=(x0(q) if callable(x0) else x0) + dx, y=y0 + dy, z=gz + dz, yaw=180.0); near = lambda o, b: 30 * abs(b[2]) + .05 * abs(o[1] - 46)
    # what my joints can do decides how the hand stands and where my shoulders are; through my eyes only my arms are seen, from outside my knees stand on the ground
    fol = lambda x0, y0, fy_: lambda q, dx, dy, dz: dict(x=x0(q) + dx, y=y0 + dy + .74 * (fy_(q) - 12.56), z=gz + dz, yaw=180.0); mx = sum(F1(q)[0] for q in range(C2 + 5, int(S.f(9.9)))) / max(1, int(S.f(9.9)) - C2 - 5); r1, r2, r3, rB = fol(fx, 11.68, fy), st(3.40, 11.80), fol(px, 11.68, py), st(BX, 11.62); DX, DY, DZ = (-.34, -.25, -.16), (-.09, 0.0, .07), (-.36, -.28, -.20); a.spine.to(C2, dict(pitch=22), 1); X_.rock(S, [(C2, C3 - 1, lambda q: (max(-15, min(15, 76 * (fy(q) - 12.56))), max(-10, min(10, -76 * (fx2(q) - mx)))))])
    o1, b1, v1 = X_.solve(S, 'right', X_.pointing(a, 'right', POINT, FR1), list(range(S.f0, int(t1) + 1, 4)), r1, 'A W F', X_.WRITING, (DX, DY, (-.30, -.20, -.10)), rest=near, extra=X_.out_of_sight(gz, lambda q: (12.66, 12.70, .76), margin=9)); o2, b2, v2 = X_.solve(S, 'right', X_.pointing(a, 'right', POINT, FR1), list(range(C2, int(S.f(9.9)) + 1, 4)), r2, 'U L', X_.WRITING, ((-.20, -.12, -.04, .04), (-.06, .03, .12, .20), (0.0,)), rest=lambda o, b: .05 * abs(o[1] - 46)); fix = tuple((x,) for x in b2); UL = [(list(range(C2, int(T2[0][1]) + 1, 3)), 'U'), (list(range(int(T2[1][0]), int(S.f(9.9)) + 1, 3)), 'L')]; (oU, _, vU), (oL, _, vL2) = (X_.solve(S, 'right', X_.pointing(a, 'right', POINT, FR1), F_, r2, n_, X_.WRITING, fix, rest=lambda o, b: .05 * abs(o[1] - 46)) for F_, n_ in UL)      # each letter its own turn of the hand, my knees where they are
    o3, b3, v3 = X_.solve(S, 'right', X_.palm_down(pm), list(range(int(W0), int(W1) + 1, 4)), r3, 'wipe', ((-50, -25, 0, 25, 50), (0,), (0,)), (DX, (-.10, -.01, .08), (-.36, -.26, -.16)), rest=near, extra=X_.out_of_sight(gz, lambda q: (12.74, 12.77, .92), margin=9)); oB, bB, vB = X_.solve(S, 'right', X_.pointing(a, 'right', POINT, FRB), list(range(int(E0), int(E1) + 1, 2)), rB, 'bar', X_.WRITING, (DX, (-.18, -.09, 0.0), (-.30, -.20, -.10)), rest=near, extra=X_.out_of_sight(gz, lambda q: (12.68, 12.71, .80), margin=9))
    go = lambda q, a_, b_: EASE['io'](max(0, min(1, (q - a_) / (b_ - a_))))
    def root(q, upto=None):
        if q < C2: return r1(q, *b1)
        if q < C3: return r2(q, *b2)
        if q < C4: u = go(q, W1 - 2, E0 - 1); p_, q_ = r3(q, *b3), rB(q, *bB); return {k: p_[k] * (1 - u) + q_[k] * u for k in p_}
        return dict(x=3.62, y=11.72, z=gz, yaw=180.0)
    a.rootp.at = root
    for sd, m in (('left', -1), ('right', 1)): a.feet[sd].at = (lambda m: lambda q, upto=None: (lambda r: dict(x=r['x'] + m * .13, y=r['y'] - .44, z=r['z'] + .055, yaw=180 - m * 3, pitch=62.0))(root(q)))(m)
    p1, p2, p3, pB = X_.pointing(a, 'right', POINT, FR1)(o1), X_.pointing(a, 'right', POINT, FR1)(o2), X_.palm_down(pm)(o3), X_.pointing(a, 'right', POINT, FRB)(oB); a.handp['right'].v0 = p1; a.hand('right', C2, X_.pointing(a, 'right', POINT, FR1)(oU), 1); a.hand('right', T2[1][0], X_.pointing(a, 'right', POINT, FR1)(oL), max(4, int(T2[1][0] - T2[0][1]))); a.hand('right', C3, X_.shifted(p3, (.05, -.02, .13)), 1); a.hand('right', W0 - 1, p3, 9); a.fingers('right', W0 - 5, 'flat', 7); a.fingers('right', E0 - 4, POINT, 7); a.hand('right', E0 - 1, pB, 12); a.hand('right', E1 + 11, X_.shifted(pB, (.03, -.05, .09)), 10)
    S.writes = [(F1, [(max(S.f0, u), v) for u, v in T if v >= S.f0], 'right'), (F2, eb, 'right')]; a.hand('right', C4, at((3.80, 12.20, GZ(3.8, 12.2) + .030), palm=(0, .1, -1), fingers=(.1, .95, -.1)), 1); a.fingers('right', C4, 'flat', 1)
    def lean_hand(tag, rt, b_, F_, x_, dxs=(-.42, -.34, -.26), ys=(12.10, 12.20)):
        """where my left hand can really stand while I write: on its fingertips, as one leans -> hold, how far left of x_, how far up the beach"""
        return X_.lean_best(S, 'left', tag, F_, lambda q: rt(q, *b_), x_, GZ, dxs, ys)
    a.curls['left'].v0 = X_.TENT; a.handp['left'].v0 = hang('left'); H2, d2, y2, vL = lean_hand('leans U L', r2, b2, list(range(C2 + 1, C3, 6)), lambda q: 3.44, (-.32, -.25, -.18), (12.14, 12.22)); a.hand('left', C2, X_.like(H2, lambda q: Matrix.Translation((3.44 + d2, y2, GZ(3.44 + d2, y2) + .002))), 1); a.hand('left', C3, hang('left'), 1)      # through my own eyes only the hand that writes is seen; from outside the other one carries me
    a.sure = (('right', S.f0, C4 - 1), ('left', C2, C3 - 1)); a.swivel['right'].v0 = v1; a.swivel['right'].to(C2, vU, 1); a.swivel['right'].to(T2[1][0], vL2, max(4, int(T2[1][0] - T2[0][1]))); a.swivel['right'].to(C3, v3, 1); a.swivel['right'].to(E0 - 1, vB, 12); a.swivel['right'].to(C4, 0.0, 1); a.swivel['left'].to(C2, vL, 1); a.swivel['left'].to(C3, 0.0, 1); a.fingers('left', C4, 'flat', 1); a.hand('left', C4, at((3.38, 12.16, GZ(3.38, 12.16) + .030), palm=(0, .1, -1), fingers=(-.1, .95, -.1)), 1)
    a.look(1, lambda q: Vector(F2(E1)) if q > W1 else pm(q).to_translation() if q > W0 - 8 else Vector(F1(max(t0, min(S.f(9.9), q))))); a.look(C4, (2.7, 12.5, gz)); a.look(S.f(17.6), (40, 60, 4)); a.look(S.f('n21') + 20, (2.7, 12.55, gz)); a.petals.v0 = fold('thinking'); a.petals.to(C4 + 8, crown_back(), 10); a.petals.to(S.f(18.0), fold('listening'), 26)
    c1 = S.cam(0, 5.2, (0, 0, 0), (0, 0, 0), 15.5, 5.6, lambda q: Vector(F1(max(t0, min(t1, q)))), .005); c1.up = (0, 1, 0); c1.ride = lambda q: ((fx(q) - .10, 12.66, gz + .76), (fx(q) - .13, 12.70, gz))
    c2 = S.cam(5.2, 10.3, (2.55, 13.95, gz + .155), (3.16, 12.1, gz + .50), 30, 2.8, lambda q: S.head(q), .006); c2.to(C3, pos=(2.85, 13.78, gz + .165), at=(3.30, 12.1, gz + .50), dur=C3 - C2)
    c3 = S.cam(10.3, 'beam0', (3.02, 12.74, gz + .92), (3.02, 12.77, gz), 15.5, 5.6, (3.0, 12.5, gz), .005); c3.up = (0, 1, 0); c3.to(S.f('bar0') + 1, pos=(2.86, 12.68, gz + .80), at=(2.80, 12.71, gz), dur=S.f('bar0') - S.f('wipe1') + 7)
    c4 = S.cam('beam0', 23.3, (1.72, 10.75, gz + .98), (3.05, 13.05, gz - .02), 27, 5.6, (2.7, 12.5, gz), .005); c4.to(S.f1, pos=(1.95, 11.05, gz + .90), at=(3.0, 13.0, gz), dur=S.f1 - C4); S.pov = [(S.f0, C2 - 1), (C3, C4 - 1)]; S.after.append(lambda q: through_my_eyes(S, S.pov, sides=('right',)))
def crown_back(): return {i: 88.0 for i in range(12)} if isinstance(fold('neutral'), dict) else type(fold('neutral'))([88.0] * 12)
def house_gone(S):
    s = shore_(S, 'night'); calm_lamps(S); O0, O1 = S.f('over0'), S.f('over1'); s.windows(S.sc, S.f0, 1.0); s.house(S.sc, S.f0 - 2, True); s.house(S.sc, int((O0 + O1) / 2), False); s.lamp(S.sc, [(S.f0, 40), (O0, 10), (O1, -10), (S.f('i0'), -40), (S.f1, -90)]); old_word(S, s)
    
    for k, t_ in C.lamps_out(): f = S.f(t_); soft(s.i_level, S.sc, S.f0, k, 1.0, say='i lamps'); soft(s.i_level, S.sc, f, k, 1.0, say='i'); soft(s.i_level, S.sc, f + 4, k, 0.0, say='i')
    a = kneel_at(S, 3.55, 11.72, 180, 10); gz = s.sand(3.55, 11.72); a.look(1, (3.4, 15, gz + .6)); a.look(S.f('look'), (0, 1, 1.4)); a.spine.to(S.f('look') + 22, dict(yaw=20), 20); a.hips.to(S.f('look') + 24, dict(yaw=26), 20); a.headadd.to(S.f('look') + 24, dict(yaw=24), 20); a.look(S.f('i0') - 6, (20, 22, .5)); a.spine.to(S.f('i0') + 14, dict(yaw=0), 20); a.hips.to(S.f('i0') + 14, dict(yaw=0), 20); a.headadd.to(S.f('i0') + 14, dict(yaw=0), 18); L = S.f('lens'); a.look(L + 6, (3.6, 16.5, gz + 2.0)); a.spine.to(L + 26, dict(pitch=0), 22)
    X_.arms_down(S, S.f0, S.f1)                                                                # my hands have nothing to hold
    c1 = S.cam(0, 'i0', (4.35, 13.75, gz + 1.15), (3.0, 10.4, gz + 1.0), 30, 2.8, lambda q: S.head(q) if q < O0 - 6 else (0, 1.0, .5), .005); c1.to(O1, pos=(4.10, 13.35, gz + 3.7), at=(.5, 1.5, -.1), dur=O1 - S.f('look') - 4); c2 = S.cam('i0', 'lens', (.9, 11.9, gz + 1.25), (16, 19.0, gz + 1.0), 32, 5.6, (12, 18, gz + 1), .006)
    c3 = S.cam('lens', 'blank', (3.15, 9.9, gz + 1.25), (3.6, 15.5, gz + 1.75), 26, 4.0, lambda q: S.head(q), .008); c4 = S.cam('blank', 10.3, (0, 0, 0), (0, 0, 0), 60, 2.8, lambda q: S.head(q), .004); c4.ride = lambda q: (S.head(S.f('blank') + 4) + Vector((.05, 1.12, .02)), S.head(S.f('blank') + 4))
    # it comes along the row, on the sand before the posts (they stand at y 18 .. 20.8, it is 2.7 m wide), and each lamp goes out as it passes; then it stops before me
    HD = (3.55, 11.95, gz + .95); I0, I1, ST = S.f('i0'), S.f('i1'), S.f('stop'); X_l = lambda q: C.lens_x((q - S.f0) / 24); XS = lambda q: sum(X_l(q + d) * w for d, w in zip(range(-12, 13, 3), (1, 2, 3, 4, 5, 4, 3, 2, 1))) / 25
    for q in list(range(I0 - 14, ST + 1, 3)) + [ST + 12]: x = XS(q); near = max(0.0, min(1.0, (14 - x) / 10.4)); soft(s.lens, S.sc, q, (x, 17.35 - 1.05 * near ** 2, 1.12), -62 * (1 - near) ** .8, .10 + .32 * near ** 2, say='lens', size=3.6, look=HD, ease='LINEAR')
    [soft(s.lens, S.sc, q, p, y, l, say='lens', size=3.6, look=HD) for q, p, y, l in ((S.f('white') - 3, (3.58, 16.0, 1.12), 0, .75), (S.f('white') + 6, (3.56, 15.9, 1.1), 0, 1.0))]; S.after.append(lambda q: no_face(S, S.f('blank') + 3))
def letters_in(S): soft(S.shore.mail, S.sc, 4200, 7, say='letters on the beach'); soft(S.shore.footprints, S.sc, True, say='round places'); S.shore.morning(S.sc); [soft(S.shore.i_level, S.sc, None, k, 0.0, say='i lamps') for k in range(24)]
FIRST = 3; FOLDED = ((3, 'someone'), (0, 'father'), (1, 'letter_9'), (2, 'thankyou'), (4, 'ask'))                  # which gap (of GONE) gets which letter; the first one I fold before our eyes
def halves(S, letter, L, bend):
    """a letter in two halves with a crease down its middle; L: the frame of the sheet (x right, y up, z to the reader), bend(q): how far it is closed, like a book, both halves toward the reader (degrees)"""
    s = next(q for q in json.load(open(wall.LAY)) if q['id'] == letter); w, h = s['w'], s['h']; m = wall.sheet_mat(letter, False); out = []
    half = lambda a, b: lambda u, v: Vector(((a + (b - a) * u) * w, (v - .5) * h, .0022 * math.sin(math.pi * u) + .0016 * math.sin(v * 8 + a * 5)))
    for a, b in ((-.5, 0.0), (0.0, .5)):
        G = [tuple(half(a, b)(k / 10, j / 16)) for j in range(17) for k in range(11)]; o = wall.grid_mesh(f'half_{a}', G, [(.5 + a + (b - a) * k / 10, j / 16) for j in range(17) for k in range(11)], 10, 16, m, lambda x, y, z: (x, y, z)); out.append(o)
    ML, MR = (lambda q: L(q) @ Matrix.Rotation(bend(q) * .5 * D2R, 4, 'Y')), (lambda q: L(q) @ Matrix.Rotation(-bend(q) * .5 * D2R, 4, 'Y')); riding(S, out[0], ML); riding(S, out[1], MR); MS = (-.07, -.045, -.02, .01); EL, ER = {m: edge_on(half(-.5, 0.0), .5 + m / h, False, w / 2, h) for m in MS}, {m: edge_on(half(0.0, .5), .5 + m / h, True, w / 2, h) for m in MS}; sk = [np.array([tuple(half(a, b)(k / 24, j / 40)) for j in range(41) for k in range(25)]) for a, b in ((-.5, 0.0), (0.0, .5))]; return out, ML, MR, EL, ER, sk
def petals(S):
    """I sit among them; I read one; I fold it; it becomes a petal"""
    s = shore_(S, 'morning'); letters_in(S); a = S.me(GONE); z = s.ground(3.9, 1.2); seated(a, 3.9, 1.2, 180, z + .22); a.rootp.v0['z'] = 0.0; P2, P3, P4 = S.f(3.7), S.f(8.35), S.f(12.7); SET = S.f('set')
    for sd in ('left', 'right'): a.feet[sd].v0['z'] = z
    [S.after.append((lambda k, l: lambda q: crown.paper(S.sc, S.h, GONE[k], l, SET if k == FIRST else P4))(k, l)) for k, l in FOLDED]
    eye = Vector((3.9, 1.40, z + 1.02)); L = Move(facing((3.9, 1.74, z + .735), eye, (0, .7, 1))); L.to(S.f(6.2), facing((3.9, 1.73, z + .750), eye, (0, .7, 1)), S.f(6.2) - S.f0, 'lin'); B0, B1 = S.f(6.5), S.f(8.25); bend = lambda q: 74 * EASE['io'](max(0, min(1, (q - B0) / (B1 - B0)))); hs, ML, MR, EL, ER, SK = halves(S, 'someone', L, bend); [S.after.append((lambda o: lambda q: shown(o, [(S.f0, P3 - 1)]))(o)) for o in hs]
    gl, cl, _ = X_.best_hold(S, 'left', lambda q, m: ML(q) @ EL[m], [S.f0, S.f(5.0), S.f(6.9), S.f(7.4), S.f(7.8), S.f(8.25)], 'letter', tuple(EL), skin=lambda q: X_.in_world(ML(q), SK[0]), sure=(S.f0, P3 - 1)); gr, cr, _ = X_.best_hold(S, 'right', lambda q, m: MR(q) @ ER[m], [S.f0, S.f(5.0), S.f(6.9), S.f(7.4), S.f(7.8), S.f(8.25)], 'letter', tuple(ER), skin=lambda q: X_.in_world(MR(q), SK[1]), sure=(S.f0, P3 - 1)); a.handp['left'].v0, a.handp['right'].v0 = gl, gr; a.curls['left'].v0, a.curls['right'].v0 = cl, cr; a.fingers('left', S.f(6.9), X_.behind(cl, 12), 9); a.fingers('right', S.f(6.9), X_.behind(cr, 20), 9)
    a.look(1, lambda q: L(q) @ Vector((.01, .03, 0))); a.look(P3, 'camera'); a.look(S.f(11.0), (6, 9, .6)); a.look(P4, (5.2, 7.0, .9)); a.look(S.f(14.0), 'camera'); a.look(S.f(16.9), (7, 12, .3)); a.face.v0 = dict(relaxed=.2); a.face.to(S.f('n30') + 10, dict(happy=.35), 16); a.headadd.v0.update(pitch=4); a.headadd.to(P3, dict(pitch=0), 1); a.petals.v0 = fold('neutral'); a.blink(S.f(3.0), P3 + 40, P4 + 30, S.f('n30') + 6)
    c1 = S.cam(0, 3.7, (4.95, 3.30, z + 1.06), (3.92, 1.45, z + .70), 34, 2.8, (3.9, 1.5, z + .80), .005); c1.to(P2, pos=(4.78, 3.05, z + 1.04), dur=P2 - S.f0); c2 = S.cam(P2, P3, (0, 0, 0), (0, 0, 0), 33, 4.0, lambda q: L(q).to_translation(), .004); c2.ride = lambda q: (S.eye(q) + Vector((0, .02, .03)), L(q) @ Vector((.0, .012, 0)))
    c3 = S.cam(P3, P4, (4.10, 2.90, z + 1.04), (3.93, 1.35, z + .975), 44, 2.8, (3.9, 1.42, z + 1.0), .004); c3.to(P4, pos=(4.06, 2.76, z + 1.03), dur=P4 - P3); c4 = S.cam(P4, 18.7, (4.02, 2.62, z + 1.03), (3.9, 1.35, z + .985), 50, 2.8, (3.9, 1.42, z + 1.0), .004); c4.to(S.f1, pos=(3.98, 2.40, z + 1.03), dur=S.f1 - P4); a.camera = lambda q: (c3 if q < P4 else c4).pos(q)
    # where the folded petal will sit, seen from my head: a first bake tells it; then my right hand carries it there, in the hold that costs my arm the least
    a.bake(S.f0, S.f1, name='petals_first', key=True, verbose=False); body_look(S); k_ = GONE[FIRST]; pp = crown.paper(S.sc, S.h, k_, 'someone', 1); S.sc.frame_set(SET); dg = bpy.context.evaluated_depsgraph_get(); e = pp.evaluated_get(dg); V = np.array([tuple(e.matrix_world @ v.co) for v in e.data.vertices]); rec = a.frames[SET - S.f0]; p, Wq = a.rig.bone_world(rec, 'head'); Hm = Matrix.Translation(p) @ Wq.to_matrix().to_4x4(); IH = np.array(Hm.inverted()); VH = V @ IH[:3, :3].T + IH[:3, 3]; n1 = 27 * 10; front = VH[:n1]
    tip = front[-10:].mean(0); root = front[:10].mean(0); nn = Vector(np.linalg.svd(front - front.mean(0))[2][2]); nn = nn if nn.y < 0 else -nn; ax = Vector(root - tip).normalized(); print('NOTE the petal in my head\'s frame: tip', [round(float(x), 3) for x in tip], 'root', [round(float(x), 3) for x in root]); bpy.data.objects.remove(pp, do_unlink=True); A0 = S.f(7.85); ec = json.load(open(os.path.join(FILM, 'edgehold.json')))['right']
    def way(q):
        """from in front of me to just outside the gap, then along its own axis into the empty bracket"""
        t = (q - A0) / (SET - A0); e1 = EASE['mj'](max(0, min(1, t / .76))); e2 = EASE['io'](max(0, min(1, (t - .66) / .34))); d = Vector((-.19, -.23, .015)) * (1 - e1) + (ax * -.058 + Vector((0, -.022, 0))) * (1 - e2)
        return Matrix.Translation(d) @ Matrix.Translation(Vector(tip)) @ Matrix.Rotation(math.radians(-30 * (1 - e1)), 4, 'X') @ Matrix.Rotation(math.radians(-22 * (1 - e1)), 4, 'Z') @ Matrix.Translation(-Vector(tip))
    def head_(q): r_ = a.frames[max(0, min(len(a.frames) - 1, q - S.f0))]; p_, W_ = a.rig.bone_world(r_, 'head'); return Matrix.Translation(p_) @ W_.to_matrix().to_4x4()
    def rim(sd, deg, back): z_ = nn * sd; into = Matrix.Rotation(math.radians(deg), 3, nn) @ ax; into = (into - nn * into.dot(nn)).normalized(); x_ = -into; y_ = z_.cross(x_); return Matrix.Translation(Vector(tip) + ax * back - into * .0085 - nn * .0008) @ Matrix((x_, y_, z_)).transposed().to_4x4()
    PM = [(sd, deg, back) for sd in (1, -1) for deg in range(-80, 81, 20) for back in (.012, .020)]; RM = {m: rim(*m) for m in PM}; gp, cu, _ = X_.best_hold(S, 'right', lambda q, m: head_(q) @ way(q) @ RM[m], [P3, (P3 + SET) // 2, SET - 3, SET + 3], 'petal', tuple(PM), skin=lambda q: X_.in_world(head_(q) @ way(q), front), sure=(P3, SET + 6)); a.swivel['right'].to(SET + 30, 0.0, 22); a.hand('right', P3, gp, 1); a.fingers('right', P3, cu, 1)
    fly = mesh('petal_in_hand', [tuple(v) for v in VH], [tuple(f.vertices) for f in crown_faces(S, k_)], wall.sheet_mat('someone', False, thin=.35), None, True, S.sc); copy_uv(S, fly, k_); S.after.append(lambda q: (key_matrix(fly, lambda f: head_(f) @ way(f), P3, SET + 1), shown(fly, [(P3, SET - 1)])))
    a.fingers('right', SET + 8, 'open', 5); a.hand('right', SET + 32, on('hips', (-.12, -.27, .09), palm=(.2, .1, -1), fingers=(.3, -.95, -.1)), 22, arc=(-.10, .08, 0)); a.fingers('right', SET + 26, 'relax', 12); a.hand('left', P3, on('hips', (.12, -.27, .09), palm=(-.2, .1, -1), fingers=(-.3, -.95, -.1)), 1); a.fingers('left', P3, 'relax', 1)
    S.after.append(lambda q: through_my_eyes(S, [(P2, P3 - 1)], papers=False))
def _paper_of(S, k): S._pp = getattr(S, '_pp', None) or crown.paper(S.sc, S.h, k, 'someone', 1); S._pp.hide_render = S._pp.hide_viewport = True; return S._pp
def crown_faces(S, k): return _paper_of(S, k).data.polygons
def copy_uv(S, o, k): src = _paper_of(S, k).data.uv_layers[0].data; u = o.data.uv_layers.new(name='uv'); [setattr(u.data[i], 'uv', src[i].uv) for i in range(len(u.data))]; bpy.data.objects.remove(S._pp, do_unlink=True); S._pp = None
def aweful(S):
    """they used to spell it with the awe left in"""
    s = shore_(S, 'morning'); letters_in(S); calm_lamps(S); old_word(S, s); A = K['ful']; gz = s.sand(2.9, 12.0); C2 = S.f(5.7); S.expo = [(S.f0, .50), (C2 - 1, .50), (C2, .0), (S.f1, .0)]; t0, t1 = S.f0 - 34, S.f('write1') + 4; T = paced(s, A, t0, t1); s.write(S.sc, A, T); F1 = s.finger(A, T); S.pov = [(S.f0, C2 - 1)]; fx = soften(lambda q: F1(max(t0, min(t1, q)))[0], S.f0, S.f1, 16)
    a = S.me(GONE); a.keep_clear = False; crawling(a, 3.3, 11.76, 180, gz); S.after.append(lambda q: [crown.paper(S.sc, S.h, GONE[k], l, 1) for k, l in FOLDED]); a.curls['right'].v0 = POINT; S.strokes = T; up_ = Vector((0, 0, TIP_Z)); FR1 = lambda q: Matrix.Translation(Vector(F1(q)) + up_); near = lambda o, b: 30 * abs(b[2]) + .05 * abs(o[1] - 46); GZ = s.sand; cl = lambda q, u, v: max(u, min(v, q)); cx = fx; fx = soften(lambda q: F1(cl(q, t0, t1))[0], S.f0, S.f1, 6); fy = soften(lambda q: F1(cl(q, t0, t1))[1], S.f0, S.f1, 5)
    r1 = lambda q, dx, dy, dz: dict(x=fx(q) + dx, y=11.68 + dy + .74 * (fy(q) - 12.56), z=gz + dz, yaw=180.0); o1, b1, v1 = X_.solve(S, 'right', X_.pointing(a, 'right', POINT, FR1), list(range(S.f0, int(t1) + 1, 4)), r1, 'F U L', X_.WRITING, ((-.34, -.25, -.16), (-.15, -.06, .03), (-.28, -.18, -.08)), rest=near, extra=X_.out_of_sight(gz, lambda q: (12.75, 12.775, .92), margin=9)); p1 = X_.pointing(a, 'right', POINT, FR1)(o1); root = lambda q, upto=None: r1(q, *b1) if q < C2 else dict(x=4.75, y=11.55, z=s.sand(4.77, 11.47) + KNEE - .01, yaw=192.0); X = lambda q: root(q)['x']; a.rootp.at = root
    for sd, m in (('left', -1), ('right', 1)): a.feet[sd].at = (lambda m: lambda q, upto=None: (lambda r: dict(x=r['x'] + m * .13 - (0 if q < C2 else .09), y=r['y'] - .45, z=r['z'] + .055, yaw=r['yaw'] - m * 3, pitch=62.0))(root(q)))(m)
    a.handp['right'].v0 = p1; S.writes = [(F1, [(max(S.f0, u), v) for u, v in T if v > S.f0], 'right')]; a.handp['left'].v0 = hang('left'); a.sure = (('right', S.f0, C2 - 1),); a.swivel['right'].v0 = v1; a.swivel['right'].to(C2, 0.0, 1)
    a.hips.to(C2, dict(y=-.10, z=-.50, pitch=8), 1); a.spine.to(C2, dict(pitch=6), 1)
    X_.arms_down(S, C2, S.f1)
    a.look(1, lambda q: Vector(F1(max(t0, min(t1, q))))); a.look(C2, (3.2, 12.6, gz)); a.look(S.f('w1') + 5, (1.6, 9.0, 1.2)); a.look(S.f('w1') + 36, (6, 60, 1.0)); a.look(S.f('m5') - 6, 'camera'); a.look(S.f('m6') + 14, (6, 60, 1.0)); a.petals.to(S.f('m5'), fold('happy'), 14); a.face.to(S.f('m5') + 6, dict(happy=.5), 10); speak(S, 'm5', S.f('m5')); speak(S, 'm6', S.f('m6'))
    c1 = S.cam(0, 5.7, (2.90, 12.75, gz + .92), (2.92, 12.775, gz), 15.5, 5.6, lambda q: Vector(F1(max(t0, min(t1, q)))), .005); c1.up = (0, 1, 0); c1.to(S.f(5.6), pos=(3.18, 12.75, gz + 1.02), at=(3.17, 12.775, gz), dur=S.f(5.6) - S.f0)
    c2 = S.cam(5.7, 'wide', (0, 0, 0), (0, 0, 0), 58, 2.8, lambda q: S.head(q), .004); h0 = lambda: S.head(S.f('m5')); c2.ride = lambda q: (h0() + Vector((.34 - .10 * (q - C2) / 160, 1.38 - .16 * (q - C2) / 160, .03)), h0() + Vector((0, 0, -.02))); a.camera = lambda q: Vector((X(q) + .3, 13.4, gz + 1.0))
    c3 = S.cam('wide', S.f1 + 1, (0, 0, 0), (0, 0, 0), 24, 8.0, (3.2, 12.4, gz), .010); Q0, Q1 = S.f('wide'), S.f1; P0, PC, P1 = Vector((2.25, 9.35, gz + 2.15)), Vector((-1.6, 4.6, gz + 4.6)), Vector((-7.2, -9.5, 11.5)); A0_, A1_ = Vector((3.45, 12.75, gz + .15)), Vector((2.6, 8.6, -.6))
    def rise(q): u = max(0, min(1, (q - Q0) / (Q1 - Q0))); v = .28 * u + .72 * u * u * (1.9 - .9 * u); return P0 * (1 - v) ** 2 + PC * 2 * v * (1 - v) + P1 * v * v, A0_.lerp(A1_, min(1, v * 1.15) ** 1.2)
    c3.ride = rise; S.after.append(lambda q: through_my_eyes(S, [(S.f0, C2 - 1)], sides=('right',)))
def stet(S):
    import shots_white as W; W.dent(S, True); W_ = S.word; S.cams = []; c = S.cam(0, 7.7, W_ + Vector((-.012, -.150, .115)), W_ + Vector((-.012, .0, 0)), 58, 4.0, W_, .002); c.to(S.f1, pos=W_ + Vector((-.012, -.175, .140)), dur=S.f1 - S.f0)
