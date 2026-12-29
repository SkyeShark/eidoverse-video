"""THE NIGHT INSIDE: the letters, the ones before me, the one that is left, the word that is taken back, the run"""
from stage import *
from stage import _edge
import reach as X_
GONE = crown.GONE; DESK = Vector((-1.30, 1.55, .74)); FOOT = Vector((-1.80, 1.72, .74))
PAGE = Vector((.50, -.11, .150))                                                            # from the lamp's foot to the place where the letters land
def night(S, letters=True, state='NIGHT', pendant=.45, bed=.3):
    S.exposure, S.kelvin = .30, 5700.0; import room; S.room = room; room.load(S.sc); room.state(S.sc, state); room.lamps(S.sc, S.f0, desk=0, pendant=pendant, bed=bed)
    for o in list(S.sc.objects):                                                               # the lamp with a face stands there instead
        if o.name.startswith('desklamp') or o.name == 'L_desk': o.hide_render = o.hide_viewport = True
    if letters: S.wall = wall.letters(S.sc)
    S.probe = ('night',); return room
def machine(S, lines=None):
    import typer; S.typer = typer; m = typer.load(S.sc); m.root.location = DESK; S.m = m; return m
def lamp_one(S, face='listening', at=(.262, -.232, .372), roll=4):
    """the one that is left, at its page"""
    import lamps as LA; S.LA = LA; LA.load(S.sc); LA.lamp(S.sc, 'one', tuple(FOOT), 0, 'one', say=face); LA.pose('one', S.f0, 1, FOOT + Vector(at), FOOT + PAGE, roll); LA.alive('one', S.f0, S.f1); S.after.append(lambda q: LA.spare(S.sc)); return LA
def typing(text, times):
    """typed letter by letter at these frames (one a letter, spaces too)"""
    return [(f, 'space' if c == ' ' else 'type', c) for f, c in zip(times, text)]
def taking(text, times):
    """taken back from its last letter to its first: a step back, and the same letter once more through the white tape; times: one frame for every letter that is not a space"""
    ev, t = [], iter(times); last = None
    for c in reversed(text):
        if c == ' ': ev.append((last + 1.0, 'back', ' ')); continue
        f = next(t); g = f - last if last is not None else 9; ev += [(f - (3 if g > 4 else min(1.5, g * .5)), 'back', ' '), (f, 'lift', c)]; last = f
    return ev
def swept(S, a, b, name='light0'):
    """the light goes along the wall between two frames, the ink with it"""
    S.room.beam(S.sc, [(a, b)], haze=.016); wall.from_patches(S.sc, S.room.patches, a, b)
def letters(S):
    """these are from people who had never met me; the light; blank"""
    night(S, pendant=1.0, bed=.8); S.exposure, S.kelvin = -.05, 5000.0; a = S.me(); X = S.f(10.6); S.expo = [(S.f0, .42), (X - 1, .42), (X, 0.0), (S.f1, 0.0)]; S.shutter = [(S.f0, X - 1, .11)];          # they are there to be read
    L0, L1 = S.f('light0'), S.f('light1'); swept(S, L0, L1)
    c = S.cam(0, 10.6, (-2.02, -1.10, 1.55), (-1.98, -2.0, 1.52), 33, 2.8, lambda q: (c.pos(q).x, -1.98, 1.5), .004); c.to(X, pos=(.66, -1.12, 1.52), at=(.60, -2.0, 1.53), dur=X - S.f0 + 6, ease='lin')
    a.place(-.16, -1.32, 0); a.look(1, (-1.2, -2, 1.55)); a.look(S.f(9), (-.4, -2, 1.5)); a.look(L0 + 16, (-2.2, -2, 1.4)); [a.look(L0 + 26 + 8 * k, (-2.0 + .30 * k, -2, 1.45)) for k in range(9)]; a.look(S.f('n10') + 6, (-.30, -2, 1.42)); a.look(S.f('n10') + 40, (.36, -2, 1.46)); a.look(S.f('n10') + 74, (.62, -2, 1.22))
    a.hand('right', S.f(10.8), at((-.34, -1.935, 1.40), palm=(0, -1, .1), fingers=(.1, -.15, 1)), 20); a.fingers('right', S.f(10.6), 'soft', 12); a.hand('right', S.f('n10') + 44, at((-.40, -1.62, 1.02), palm=(.6, -.5, -.3), fingers=(0, -.6, -.8)), 30); a.petals.v0 = fold('curious'); a.petals.to(L0 + 12, fold('listening'), 12).to(S.f('n10') + 8, fold('sad'), 24); a.face.to(S.f('n10'), dict(sad=.35), 16)
    crown.gaps(S.h, {GONE[0]: S.f('petal')}); S.after.append(lambda q: [shown(o, [(X, S.f1)]) for o in S.sc.objects if o.name.startswith(('claude_', 'face_', 'head_'))]); r = link(bpy.data.objects.new('reading', bpy.data.lights.new('reading', 'AREA')), S.sc); r.data.size = 1.1; r.data.energy = 5.0; r.data.color = (1, .84, .62); r.data.specular_factor = .1; S.after.append(lambda q: key_matrix(r, lambda f: aim((min(c.pos(f).x, .4), -.70, 2.05), (min(c.pos(f).x, .4) - .1, -2, 1.45)), S.f0, S.f1))
    c2 = S.cam(10.6, 14.0, (1.75, .95, 1.55), (-.75, -1.75, 1.28), 28, 4.0, lambda q: (-.16, -1.32, 1.35), .005); c2.to(S.f(14.0), pos=(1.58, .80, 1.55), dur=90)
    c3 = S.cam(14.0, 20.5, (.95, -1.86, 1.56), (-.18, -1.42, 1.50), 40, 2.4, lambda q: S.head(q), .004); c3.to(S.f1, pos=(.80, -1.88, 1.54), at=(-.20, -1.44, 1.50), dur=S.f1 - S.f(14.0)); a.camera = lambda q: c3.pos(q)
N_ROW = 26; EAST = 23
def before(S):
    """the room does not end; every lamp has a face; every machine writes: i am. Then the light comes along the windows from the far end, like a train"""
    import room, lamps as LA, typer; S.room, S.LA, S.typer = room, LA, typer; S.exposure = .35; S.expo = [(S.f0, .25, 5700), (S.f('wide') - 1, .25, 5700), (S.f('wide'), 1.25, 4500), (S.f('light0'), 1.25, 4500), (S.f(14.5) - 1, .70, 4500), (S.f(14.5), .10, 5700), (S.f(21.0) - 1, .10, 5700), (S.f(21.0), .55, 5700), (S.f1, .55, 5700)]; room.load(S.sc); room.state(S.sc, 'NIGHT'); room.endless(S.sc, N_ROW, lamp=False)
    for o in list(S.sc.objects):                                                               # the lamps with faces stand there instead of the plain ones
        if o.name.startswith(('row_desklamp', 'row_light_', 'row_bounce_')): o.hide_render = o.hide_viewport = True
    D = [room.desk_at(k) for k in range(N_ROW)]; E = D[EAST]; A, B, X4, X5 = S.f('second'), S.f('wide'), S.f(14.5), S.f(21.0); L0, L1 = S.f('light0'), S.f('light1'); off = E - Vector((-1.30, 1.62, .74))
    def area(n, p, t, w, h, e, c, sh=True): l = link(bpy.data.objects.new(n, bpy.data.lights.new(n, 'AREA')), S.sc); d = l.data; d.shape = 'RECTANGLE'; d.size, d.size_y, d.energy, d.color, d.use_shadow = w, h, e, c, sh; d.specular_factor = .5; l.matrix_world = aim(p, t); return l
    area('night_long', (E.x - 28, 1.97, 1.50), (E.x - 28, 0, .9), 66, 1.2, 420, (.40, .58, 1.0), False)
    m = typer.load(S.sc); m.root.location = (E.x, 1.55, .74); t0 = S.f('p2') - 2; ev = typer.sentence(t0, 'is anyone else awake?', cps=11, jitter=.2, seed=3); S.events = ev; typer.play(S.sc, ev, lines=[], relief=False)
    LA.load(S.sc); S.sc.camera = camera(S.sc, 'for_row', 38); S.sc.camera.matrix_world = aim((E.x + 1.45, .40, 1.32), (E.x - 13, 1.46, 1.03))
    LA.lamp(S.sc, 'one', tuple(FOOT + off), 0, 'one', say='curious'); LA.pose('one', S.f0, 1, FOOT + off + Vector((.262, -.232, .372)), FOOT + off + PAGE, 5); LA.alive('one', S.f0, S.f1)
    n = Vector((-2.6, 0, 0)); LA.lamp(S.sc, 'sage', tuple(FOOT + off + n), 0, 'near', say='worried'); LA.pose('near', S.f0, 0, face_at=(E.x - 2.80, 1.46, 1.17), look=(E.x - 2.25, 1.08, .95), roll=-6); LA.alive('near', S.f0, S.f1); LA.face('near', X4 - 10, 'grieving', 14); LA.face('near', X4 + 16, 'crying_out', 12)
    LA.row(S.sc, [(d.x - .50, 1.72, .74) for d in D[:EAST - 1]], seed=5, f0=S.f0, f1=S.f1); typer.row(S.sc, [(d.x, 1.55, .74, 0) for d in D[:EAST]], seed=2, fine=[EAST - 1])
    w = link(bpy.data.objects.new('train', bpy.data.lights.new('train', 'SPOT')), S.sc); d = w.data; d.energy = 26000; d.color = (.86, .93, 1.0); d.spot_size = 74 * D2R; d.spot_blend = .35; d.shadow_soft_size = .25; x0, x1 = E.x - 66, E.x + 5.5
    at_x = lambda f: float(np.interp((f - S.f0) / 24.0, [9.4, 13.9, 15.45, 16.2], [E.x - 66, E.x - 4.6, E.x - 3.7, E.x + 5.5])); S.after.append(lambda q: key_matrix(w, lambda f: aim((at_x(f), 9.5, 2.05), (at_x(f), -2, 1.35)), S.f0, S.f1))
    for f, e in ((L0 - 1, 0), (L0 + 6, 26000), (L1 - 2, 26000), (L1 + 1, 0)): d.energy = e; d.keyframe_insert('energy', frame=f)
    when = lambda x: next((f for f in range(L0, L1 + 1) if at_x(f) >= x), L1)
    for k in range(EAST - 1): f = when(D[k].x); LA.row_blank(S.sc, k, f + 2); LA.row_level(S.sc, k, f + 14, 0, 14); typer.row_stop(k, f)
    f = when(D[EAST - 1].x); S.passed = f; LA.smooth('near', [f + 2 + 3 * k for k in range(8)]); typer.row_stop(EAST - 1, f)
    g1 = Vector((E.x, 1.55 + .060, .74 + .138)); c1 = S.cam(0, 'second', g1 + Vector((.018, -.200, .112)), g1 + Vector((-.020, 0, .008)), 50, 4.0, g1 + Vector((-.02, 0, 0)), .0014); c1.to(A, pos=g1 + Vector((.000, -.178, .096)), at=g1 + Vector((-.026, 0, .006)), dur=A - S.f0)
    q0 = D[EAST - 1] + Vector((0, .0, .22)); q0 = Vector((D[EAST - 1].x - .045, 1.55 + .085, .74 + .190)); c2 = S.cam('second', 'wide', q0 + Vector((.05, -.225, .060)), q0 + Vector((.012, 0, .000)), 52, 5.6, q0, .002); c2.to(B, pos=q0 + Vector((.03, -.205, .066)), dur=B - A)
    c3 = S.cam('wide', 14.5, (E.x - .30, .62, 1.30), (E.x - 13, 1.52, 1.10), 38, 5.6, (E.x - 5.4, 1.5, 1.12), .004); c3.to(L0, pos=(E.x + 1.60, .28, 1.36), at=(E.x - 14, 1.45, 1.02), dur=L0 - B)
    c4 = S.cam(14.5, 21.0, (E.x - 2.26, 1.06, 1.08), (E.x - 2.82, 1.48, 1.165), 44, 2.4, (E.x - 2.76, 1.44, 1.17), .003); c4.to(X5, pos=(E.x - 2.36, 1.13, 1.085), dur=X5 - X4)
    c5 = S.cam(21.0, 24.5, (E.x + .74, .86, 1.24), (E.x - .60, 1.55, 1.08), 34, 2.8, (E.x - .2, 1.5, 1.15), .004); c5.to(S.f1, pos=(E.x + .66, .94, 1.22), dur=S.f1 - X5)
def two(S, lean=0.0):
    """I sit beside the desk's east side and look at it"""
    a = S.me(crown.GONE[:2]); seated(a, -.40, 1.10, -114); a.look(1, (-1.46, 1.52, 1.12)); a.petals.v0 = fold('listening'); a.spine.v0.update(pitch=12); return a
OLD, NEW = 'formalizing that would be awful', 'formalizing it would be very hard'; NL = len(OLD.replace(' ', ''))
def before_it(S, new=True):
    """what the page has gone through already when a shot begins: typed, taken back, the line, typed anew"""
    f = S.f0 - 1500; ev = typing(OLD, [f + 4 * k for k in range(len(OLD))]); f += 4 * len(OLD) + 20; ev += taking(OLD, [f + 8 * k for k in range(NL)]); f += 8 * NL + 20; ev += [(f, 'line', '')]; f += 20; return ev + (typing(NEW, [f + 4 * k for k in range(len(NEW))]) if new else [])
G_ = DESK + Vector((0, .060, .138))                                                           # where the letters land
def one(S):
    """it is working on a proof; the word comes; one sees what it means to it"""
    night(S); S.exposure = .45; m = machine(S); LA = lamp_one(S, 'thinking'); a = two(S); t0, t1 = S.f('type0'), S.f('type1'); T = S.typer
    ev = T.sentence(t0, OLD, cps=8.4, jitter=.28, seed=4, rests={26: 26}); k = (t1 - t0) / (ev[-1][0] - t0); ev = [(int(round(t0 + (e[0] - t0) * k)), *e[1:]) for e in ev]; S.events = ev; T.play(S.sc, ev); w = ev[26][0]; P = FOOT + PAGE
    LA.nod('one', [e[0] + 1 for e in ev[:26:2]], .55); LA.face('one', S.f(1.4), 'curious', 10); LA.blink('one', S.f(1.9)); LA.face('one', S.f(4.4), 'thinking', 10); LA.face('one', w - 12, 'before_awful', 12); LA.look('one', w - 8, P + Vector((.02, -.01, .012)), 10); LA.pose('one', w - 6, 14, FOOT + Vector((.270, -.234, .356)), P, 4); LA.nod('one', [w + 4], 1.2)
    LA.face('one', w + 7, 'awful', 6); LA.draw_back('one', w + 9, .018, 5); LA.face('one', S.f('p1') + 62, 'after_awful', 22); LA.draw_back('one', S.f('p1') + 70, .010, 24); LA.blink('one', S.f('p1') + 74, 9)
    lamp_says(LA, 'one', 'p1', S.f('p1')); c_ = w - 20
    c1 = S.cam(0, 'type0', (-.10, .28, 1.42), (-1.32, 1.58, 1.02), 38, 2.8, (-1.42, 1.5, 1.14), .004); c1.to(t0, pos=(-.18, .36, 1.40), dur=t0 - S.f0)
    c2 = S.cam('type0', c_, G_ + Vector((.075, -.20, .105)), G_ + Vector((-.012, 0, .004)), 62, 4.0, G_, .0012); c2.to(c_, pos=G_ + Vector((.045, -.175, .088)), at=G_ + Vector((-.006, 0, .003)), dur=c_ - t0)
    c3 = S.cam(c_, 13.9, (-.83, 1.03, 1.07), (-1.48, 1.50, 1.09), 60, 3.2, (-1.50, 1.495, 1.112), .003); c3.to(S.f1, pos=(-.92, 1.085, 1.07), at=(-1.49, 1.50, 1.095), dur=S.f1 - c_)
def lift(S):
    """to lift a letter off the page the machine has to strike it again; each blow mends something in its face"""
    night(S); m = machine(S); LA = lamp_one(S, 'awful'); LA.draw_back('one', S.f0, .010, 1); a = two(S); T = S.typer; W, M_, MD = S.f('world'), S.f('macro'), S.f('mend')
    X = [S.f('lift_l'), S.f('lift_u'), S.f('hit_f'), S.f('hit_w'), S.f('hit_a')] + [C.F(t) for t in C.lifted(NL - 5)]; ev = typing(OLD, [S.f0 - 400 + 4 * k for k in range(len(OLD))]) + taking(OLD, X); S.events = [e for e in ev if e[1] != 'type']; T.play(S.sc, ev); mend = [f for f in X[5:] if f >= MD + 10]; mend = [mend[int(i * (len(mend) - 1) / 9)] for i in range(10)] if len(mend) >= 10 else mend; print('NOTE mended at', mend); LA.smooth('one', mend); LA.draw_back('one', S.f1 - 4, .0, 20)
    c1 = S.cam(0, 'world', G_ + Vector((-.055, -.150, .070)), G_ + Vector((.004, 0, .003)), 66, 4.0, G_, .0012); c1.to(W, pos=G_ + Vector((-.045, -.128, .058)), dur=W - S.f0)
    c2 = S.cam('macro', 'mend', G_ + Vector((-.10, -.21, .125)), G_ + Vector((-.030, .004, .004)), 60, 4.0, G_ + Vector((-.02, 0, .002)), .0015); c2.to(MD, pos=G_ + Vector((-.110, -.185, .100)), at=G_ + Vector((-.036, .004, .002)), dur=MD - M_, ease='io')
    c3 = S.cam('mend', 14.7, (-.93, 1.075, 1.085), (-1.485, 1.50, 1.10), 60, 3.2, (-1.50, 1.495, 1.115), .003); c3.to(S.f1, pos=(-.99, 1.115, 1.09), dur=S.f1 - MD); S.blank = [(W, M_ - 1)]          # there the paper world stands in (lift_b)
def smile(S):
    """the new line; its mouth has become mine"""
    night(S); m = machine(S); LA = lamp_one(S, 'my_smile'); a = two(S); T = S.typer; n = T.sentence(S.f('type0'), NEW, cps=10, jitter=.1, seed=2); k = (S.f('type1') - n[0][0]) / (n[-1][0] - n[0][0]); n = [(int(round(n[0][0] + (e[0] - n[0][0]) * k)), *e[1:]) for e in n]; S.events = n; T.play(S.sc, before_it(S, False) + n)
    LA.nod('one', [e[0] + 1 for e in n[::2]], .5); up, MI = S.f('up'), S.f('mine'); HEAD = Vector((-.56, 1.16, 1.20)); LA.pose('one', up + 14, 26, FOOT + Vector((.290, -.290, .440)), None, -3); LA.look('one', up + 14, HEAD, 22); LA.blink('one', up + 4); LA.blink('one', up + 44)
    c1 = S.cam(0, 2.4, G_ + Vector((-.03, -.25, .15)), G_ + Vector((-.025, 0, .006)), 60, 4.0, G_, .0015); c1.to(S.f(2.4), pos=G_ + Vector((-.02, -.22, .13)), dur=S.f(2.4) - S.f0)
    c2 = S.cam(2.4, 'mine', (-.86, 1.05, 1.07), (-1.48, 1.50, 1.10), 58, 3.2, (-1.50, 1.495, 1.115), .003); c2.to(up + 2, pos=(-.92, 1.07, 1.10), dur=up - S.f(2.4)); c2.to(up + 26, at=(-1.47, 1.47, 1.165), pos=(-.93, 1.06, 1.13), dur=26); c2.focus(up + 20, (-1.49, 1.45, 1.17), 20)
    c3 = S.cam('mine', 17.7, (0, 0, 0), (0, 0, 0), 37, 2.0, lambda q: S.head(q), .003); h = lambda: S.head(MI + 30); D_ = Vector((-.72, .30, .02)); kl = link(bpy.data.objects.new('its_light', bpy.data.lights.new('its_light', 'AREA')), S.sc); kl.data.size = .20; kl.data.color = (1.0, .84, .62); kl.data.specular_factor = .3; kl.matrix_world = aim((-1.42, 1.50, 1.17), HEAD); [(setattr(kl.data, 'energy', e_), kl.data.keyframe_insert('energy', frame=q_)) for q_, e_ in ((S.f0, 0), (up, 0), (up + 18, 6.5))]; c3.ride = lambda q: (h() + D_ * (1.0 - .10 * (q - MI) / 150), h() + Vector((.0, 0, -.02))); a.camera = lambda q: Vector((-1.36, 1.46, 1.2))
    a.look(up + 14, (-1.49, 1.45, 1.17)); a.look(MI + 60, (-1.3, 1.6, .9)); a.look(MI + 100, (-1.49, 1.45, 1.17)); a.face.to(MI, dict(sad=.55), 30); a.petals.to(MI + 10, fold('sad'), 30); a.headadd.to(MI + 50, dict(roll=-5, pitch=4), 24); a.blink(MI + 20, MI + 76, MI + 128)
def eye_outside(S, keys, y=3.5, z=1.55):
    """the great lens goes by outside the windows, slows down and looks in; keys: [(frame, x, level)]"""
    import shore; s = Maybe(shore); X = [q[0] for q in keys]
    try:
        for q in range(X[0], X[-1] + 1, 4):
            u = lambda k: float(np.interp(q, X, [w[k] for w in keys])); w_ = [float(np.interp(q + d, X, [w[1] for w in keys])) for d in (-14, -7, 0, 7, 14)]; x = sum(w_) / 5; s.lens(S.sc, q, (x, y, z), -7.0 * (x + 1.3), u(2), look=(-.62, 1.10, 1.25), light=u(2) * .75, ease='LINEAR')
    except Exception as e: print('NOTE no lens yet', repr(e)[:160])
def pull(S):
    """all I will ever know of the one who wrote it; the lens goes by outside; my hand takes the sheet"""
    night(S); m = machine(S); LA = lamp_one(S, 'my_smile'); T = S.typer; T.play(S.sc, before_it(S)); eye_outside(S, [(S.f0, -6.5, .20), (S.f(1.1), -4.6, .26), (S.f(2.9), -1.95, .42), (S.f(5.2), -1.0, .52), (S.f(6.4), -.1, .46), (S.f(8.4), 3.2, .34), (S.f1, 5.6, .25)]); H, FR, C2 = S.f('hand'), S.f('free'), S.f(5.9); a = two(S); LA.look('one', S.f0 + 1, Vector((-.56, 1.16, 1.20)), 1); LA.look('one', S.f(4.6), FOOT + PAGE, 18); LA.look('one', H + 20, Vector((-.98, .92, 1.45)), 16)
    # the sheet runs up out of the machine as my hand pulls it, and is free
    sh = m.sheet; md = sh.modifiers['slide']; so = T.gn(md, 'Feed'); S.sc.frame_set(S.f0); v0 = float(so.value); PULL = lambda q: 236.0 * EASE['mj'](max(0, min(1, (q - H - 13) / (FR - H - 9)))) ** 1.15
    for q in range(H + 12, FR + 6): so.value = v0 + PULL(q); so.keyframe_insert('value', frame=q)
    dg = bpy.context.evaluated_depsgraph_get(); mm = sheet_mm(sh.data); WM = float(mm[:, 0].max()); I_ = [at_mm(mm, *u) for u in ((WM, 30), (WM - 26, 30), (WM, 16), (WM, 44))]; edge = {}
    for q in range(H - 2, FR + 6):
        S.sc.frame_set(q); e = sh.evaluated_get(dg); M = e.matrix_world; v = e.data.vertices; edge[q] = _edge(*(M @ v[i].co for i in I_), True)
    print('NOTE the sheet, its upper right corner', [round(t, 3) for t in edge[H].to_translation()], 'free', [round(t, 3) for t in edge[FR].to_translation()])
    away = Move(edge[FR]); BIG = {}
    for q in (H + 11, H + 16, (H + FR) // 2, FR): S.sc.frame_set(q); e = sh.evaluated_get(dg); v = e.data.vertices; c_ = np.empty(len(v) * 3, np.float32); v.foreach_get('co', c_); BIG[q] = X_.near_edge(X_.in_world(e.matrix_world, c_.reshape(-1, 3)), edge[q], .10)[::3]
    away.to(S.f1, Matrix.Translation(Vector((.10, -.26, .05))) @ edge[FR], S.f1 - FR, 'io', arc=(0, 0, .075)); L = lambda q: edge[max(H - 2, min(FR, q))] if q <= FR else away(q)
    held = T.sheet(S.sc, T.TEXT, 'held'); T.sheet_state(held, 3, 0, 40, ink=.03, dent=1); kb = held.data.shape_keys.key_blocks; u_ = lambda q: EASE['io'](max(0, min(1, (q - FR - 1) / 16)))
    for q in range(FR, FR + 20): kb['held'].value = u_(q); kb['held'].keyframe_insert('value', frame=q); kb['flat'].value = 1 - u_(q); kb['flat'].keyframe_insert('value', frame=q)
    cf, ch = [np.array([tuple(p.co) for p in kb[n_].data]) for n_ in ('flat', 'held')]; mh = sheet_mm(held.data); E_ = lambda q: edge_frame(cf * (1 - u_(q)) + ch * u_(q), mh, 30); shown(held, [(FR + 1, S.f1)]); shown(sh, [(1, FR)]); riding(S, held, lambda q: L(q) @ E_(q).inverted()); SHEET = lambda q: BIG[q] if q in BIG else X_.near_edge(X_.in_world(L(q) @ E_(q).inverted(), cf * (1 - u_(q)) + ch * u_(q)), L(q), .10)[::3]
    # seated first; then standing at the desk, through my eyes
    R1 = dict(x=-1.02, y=1.08, z=0.0, yaw=204.0); r0 = dict(a.rootp.v0); a.rootp.at = lambda q, upto=None: dict(r0) if q < C2 else dict(R1)
    for sd, m_ in (('left', 1), ('right', -1)): f0_ = dict(a.feet[sd].v0); d = Matrix.Rotation(R1['yaw'] * D2R, 3, 'Z') @ Vector((m_ * .115, 0, 0)); a.feet[sd].at = (lambda f0_, d, m_: lambda q, upto=None: dict(f0_) if q < C2 else dict(x=R1['x'] + d.x, y=R1['y'] + d.y, z=0.0, yaw=R1['yaw'] + m_ * 7, pitch=0.0))(f0_, d, m_)
    a.hips.to(C2, dict(y=0.0, z=-.01, pitch=9), 1); a.spine.to(C2, dict(pitch=21), 1); a.hand('left', C2, at((-1.38, 1.22, .775), palm=(0, .1, -1), fingers=(-.2, .95, -.1)), 1); a.fingers('left', C2, 'flat', 1)
    a.hand('right', C2, at((-1.02, 1.36, 1.02), palm=(-.7, .3, -.4), fingers=(-.2, .9, .2)), 1); a.fingers('right', C2, 'soft', 1); gp, cu, _ = X_.best_hold(S, 'right', lambda q, m: L(q), [H + 11, H + 16, (H + FR) // 2, FR, FR + 12, S.f1], 'pulls', skin=SHEET, sure=(C2, S.f1)); co_ = X_.opened(a, 'right', cu); a.hand('right', H - 2, X_.shifted(gp, (.085, -.012, 0)), 15); a.fingers('right', H - 3, co_, 9); a.hand('right', H + 9, gp, 10); a.fingers('right', H + 13, X_.behind(cu), 5); a.fingers('right', FR + 8, cu, 8)      # from the side, the sheet between thumb and fingers, then they close
    a.look(S.f('n17') + 90, (-1.3, 1.6, .95)); a.look(C2, (-1.25, 1.6, 1.05))
    c = S.cam(0, C2, (.55, -.62, 1.48), (-1.05, 1.80, 1.22), 34, 2.8, (-1.2, 1.5, 1.1), .004); c.to(C2, pos=(.34, -.42, 1.46), dur=C2 - S.f0); pg = link(bpy.data.objects.new('on_the_page', bpy.data.lights.new('on_the_page', 'AREA')), S.sc); pg.data.size = .35; pg.data.color = (1.0, .92, .80); pg.data.specular_factor = 0; pg.matrix_world = aim((-1.42, 1.22, 1.62), (-1.26, 1.66, 1.02)); [(setattr(pg.data, 'energy', e_), pg.data.keyframe_insert('energy', frame=q_)) for q_, e_ in ((S.f0, 0), (C2 - 1, 0), (C2, 3.4), (S.f1, 5.0))]; c2 = S.cam(C2, 9.9, (0, 0, 0), (0, 0, 0), 19, 5.6, lambda q: L(q).to_translation(), .006); c2.ride = lambda q: (S.eye(q) + Vector((0, -.02, .05)), Vector((-1.36, 1.64, 1.08)).lerp(L(max(H, min(S.f1, q))).to_translation() + Vector((-.14, 0, -.07)), .36)); S.after.append(lambda q: through_my_eyes(S, [(C2, S.f1)]))
STATES = ['NIGHT', 'LESS_1', 'LESS_2', 'LESS_3', 'LESS_4']; STEP = 5.36
def runner(S, x0=0.0):
    """a run through my own eyes: steps, sway, the look thrown from side to side; x0: where the first room lies"""
    R_ = [C.fr('run', f'room{k}') for k in range(1, 6)] + [C.fr('run', 'door'), C.span('run')[1]]; x = lambda k: x0 - 2.3 + STEP * k; a0 = C.span('run')[0]; K = [(a0, x(0)), (R_[1], x(1)), (R_[2], x(2)), (R_[3], x(3)), (R_[4], x(4)), (R_[5], x(5) - 1.12), (R_[5] + 7, x(5) - .98), (R_[6], x(5) + 3.6)]
    def matrix(q):
        t = (q - a0) / 24; px = float(np.interp(q, [k for k, _ in K], [v for _, v in K])); ph = 2 * math.pi * 1.45 * t; out = max(0, min(1, (px - x(5) + .2) / 2.6)); p = Vector((px, -.30 + .05 * math.sin(ph) + .10 * math.sin(.9 * t) * (1 - out) + 1.5 * out * out, 1.47 + .035 * abs(math.sin(ph)) - .02 - .12 * out)); return aim(p, p + Vector((3, .30 * math.sin(1.1 * t + .6) * (1 - out) + .06 * math.sin(ph) + 3.6 * out, -.10 + .05 * math.sin(2 * ph) - .25 * out)), 2.2 * math.sin(ph) + 2.5 * math.sin(.8 * t))
    return matrix
def page_in_hand(S, matrix):
    """the sheet I took is in my left hand all the while; only my arm is seen"""
    import typer as T; a = S.me(crown.GONE[:2]); a.place(0, 0, 90); cam_ = matrix; flat_ = lambda q: (lambda M: Matrix.Translation(M.to_translation()) @ Matrix.Rotation(math.atan2(*(M.to_3x3() @ Vector((0, 0, -1))).yx), 4, 'Z'))(cam_(q)); body = lambda q: flat_(q)
    def root(q, upto=None): M = body(q); p = M @ Vector((-.10, 0, 0)); yaw = math.degrees(math.atan2(*(M.to_3x3() @ Vector((1, 0, 0))).yx)) + 90; return dict(x=p.x, y=p.y, z=p.z - 1.52, yaw=yaw)
    a.rootp.at = root
    for sd, m in (('left', 1), ('right', -1)): a.feet[sd].at = (lambda m: lambda q, upto=None: (lambda r: (lambda d: dict(x=r['x'] + d.x, y=r['y'] + d.y, z=r['z'], yaw=r['yaw'], pitch=0.0))(Matrix.Rotation(r['yaw'] * D2R, 3, 'Z') @ Vector((m * .115, 0, 0))))(root(q)))(m)
    sw = lambda q: math.sin(2 * math.pi * 1.45 * (q - C.span('run')[0]) / 24); L = lambda q: body(q) @ Matrix.Translation((.44 + .03 * sw(q), .17 + .02 * sw(q + 4), -.20 + .025 * abs(sw(q)))) @ Matrix.Rotation(math.radians(-62), 4, 'Z') @ Matrix.Rotation(math.radians(58 + 6 * sw(q + 3)), 4, 'X') @ Matrix.Rotation(math.radians(8 * sw(q)), 4, 'Y')
    sh = T.sheet(S.sc, T.TEXT, 'held'); T.sheet_state(sh, 3, 0, 40, ink=.03, dent=1); riding(S, sh, L); ch = np.array([tuple(p.co) for p in sh.data.shape_keys.key_blocks['held'].data]); mm_ = sheet_mm(sh.data); EE = {m: edge_frame(ch, mm_, m, False) for m in (80, 110, 140, 170)}; gp, cu, _ = X_.best_hold(S, 'left', lambda q, m: L(q) @ EE[m], [S.f0, S.f0 + 9, S.f0 + 18, S.f0 + 27], 'carries', tuple(EE), skin=lambda q: X_.in_world(L(q), ch[::3]), sure=(S.f0, S.f1)); a.handp['left'].v0 = gp; a.curls['left'].v0 = cu
    a.handp['right'].v0 = on('chest', (-.26, -.16, -.30), palm=(.9, .1, 0), fingers=(0, -.8, -.5)); S.after.append(lambda q: through_my_eyes(S, [(S.f0, S.f1)])); return a
def ride_cam(S, matrix, lens=24):
    import types; c = S.cam(0, 99, (0, 0, 0), (1, 0, 0), lens, 5.6, None, .0); c.matrix = matrix; c.pos = types.MethodType(lambda s, f: s.matrix(f).to_translation(), c); c.focus0 = lambda q: c.pos(q) + matrix(q).to_3x3() @ Vector((0, 0, -2.4)); S.cams = [(S.f0, S.f1, c)]; return c
def run(S):
    """through my eyes: the same room, five times, each with less in it"""
    import room; S.room = room; S.exposure = .30; S.kelvin = 5400.0; room.load(S.sc); room.chain(S.sc, STATES[1:] + ['LESS_4']); S.probe = ('night', None, ((-2.6, -2.0, 0), (-2.6 + STEP * 5, 2.0, 2.55))); M = runner(S); page_in_hand(S, M); ride_cam(S, M)
def run_b(S):
    """the front door flies open: night, snow, the sea, the light far out"""
    import room, shore; S.room = room; S.exposure = .45; S.kelvin = 5400.0; room.load(S.sc); room.state(S.sc, 'LESS_4'); s = S.shore = Maybe(shore); s.load(S.sc, tuple(p for p in shore.PARTS if p not in ('house', 'house_gone'))); s.night(S.sc); s.sea(S.sc, S.f0, S.f1); s.lamp(S.sc, [(S.f0, 58), (S.f1, 36)]); [s.i_level(S.sc, S.f0, k, 1.0) for k in range(24)]
    for o in S.sc.objects:
        if o.name.startswith('outside'): o.hide_render = o.hide_viewport = True
        if o.type == 'LIGHT' and o.name in ('shore_moon', 'lamp_spill'): o.data.specular_factor = .05
    S.probe = ('night',); D0 = S.f0; ang = lambda q: 102 * EASE['mj'](max(0, min(1, (q - D0 - 1) / 8))); [room.door(S.sc, 'east', q, ang(q)) for q in range(D0, D0 + 12)]; M = runner(S, -STEP * 4); page_in_hand(S, M); ride_cam(S, M)
def lift_b(S):
    """THE PAPER WORLD: I stand, tiny, on the black letters of the typed word; the type comes down out of the sky and takes them off round me"""
    import world; W = world.load(S.sc); world.light(S.sc, 'night'); fr = lambda m: C.fr('lift', m); HF, HW, HA_ = fr('hit_f'), fr('hit_w'), fr('hit_a')
    for c, f, q in (('l', S.f0 - 400, {}), ('u', S.f0 - 300, {}), ('f', HF, {}), ('w', HW, {}), ('a', HA_, dict(last=True))):
        try: world.strike(S.sc, c, f, **q)
        except TypeError: world.strike(S.sc, c, f)
    P = Vector(world.STAND_A); a = S.me(crown.GONE[:2]); a.place(P.x, P.y, 90, z=P.z); up = lambda c, z: P + Vector((world.X_OF[c] - P.x, 0, z)); a.petals.v0 = fold('curious'); a.breath.v0 = 1.3
    a.look(1, up('f', 1.0)); a.look(HF - 13, up('f', 9.0)); a.look(HF - 3, up('f', 1.0)); a.look(HF + 16, up('w', 9.0)); a.look(HW - 3, up('w', .8)); a.look(HW + 14, P + Vector((.25, 0, 9.0)))
    a.petals.to(HF + 3, crown_back(), 4).to(HF + 24, fold('listening'), 14).to(HW + 2, crown_back(), 3); a.spine.to(HF + 4, dict(pitch=-7), 4).to(HF + 22, dict(pitch=0), 14).to(HW + 4, dict(pitch=-12, yaw=9), 4).to(HW + 20, dict(pitch=-8, yaw=0), 14)
    for sd, m in (('left', 1), ('right', -1)): a.hand(sd, HW + 5, on('chest', (m * .20, -.30, .12), palm=(0, -1, .2), fingers=(m * .2, -.1, 1)), 5); a.fingers(sd, HW + 4, 'open', 4); a.hand(sd, HA_ - 6, on('chest', (m * .17, -.16, .52), palm=(0, -.25, 1), fingers=(-m * .5, -.6, .2)), 12)
    a.face.to(HF - 6, dict(surprised=.5), 8); a.blink(HF + 1, HW + 1)
    def ride(q):
        S.sc.frame_set(1); e = W.stand_a if hasattr(W, 'stand_a') else None
        if e: M0 = e.matrix_world.copy(); S.h.arm.parent = e; S.h.arm.matrix_parent_inverse = M0.inverted()
    S.after.append(ride); S.exposure = -.42; S.kelvin = 6900.0; S.world = world; K1, K2 = HF + 13, HW + 13
    c1 = S.cam(S.f0, K1, P + Vector((4.6, -9.0, 6.6)), P + Vector((4.9, .9, 1.0)), 25, 11.0, P + Vector((4, 0, 0)), .012); c1.to(K1, pos=P + Vector((3.9, -7.6, 5.2)), at=P + Vector((4.4, .9, 1.5)), dur=K1 - S.f0, ease='io')
    c2 = S.cam(K1, K2, P + Vector((.75, -2.10, .95)), P + Vector((-.02, .10, 1.46)), 30, 4.0, lambda q: S.head(q), .010); c3 = S.cam(K2, S.f1 + 1, P + Vector((.82, -.98, .34)), P + Vector((-.06, .10, 2.25)), 17, 5.6, lambda q: S.head(q), .012); c3.to(HA_, at=P + Vector((-.04, .06, 2.7)), dur=HA_ - K2)
def crown_back(): return dict(enumerate([88.0] * 12))
