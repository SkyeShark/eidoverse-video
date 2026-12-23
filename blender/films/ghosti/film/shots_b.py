"""ACT TWO, the work: planing, the shaving, a leg driven home, the key across the joint, the star, the oil"""
from stage import *
from perform import planing, Along
import grips as GR
F = C.fr
BENCH = ['seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3', 'stretcher_left', 'stretcher_mid', 'stretcher_right', 'crest'] + [f'leg_{i}' for i in range(1, 5)] + [f'spindle_{i}' for i in range(1, 10)] + [f'wedge_{i}_{k}' for i in range(1, 5) for k in range(1, 4)]
def take(S, blend, names, light=.08):
    """the real things from the wood shop's files; in a rehearsal a light copy of each"""
    with bpy.data.libraries.load(os.path.join(ASSETS, blend)) as (s, d): d.objects = [n for n in s.objects if n in names]
    out = {}
    for o in d.objects:
        S.sc.collection.objects.link(o); out[o.name] = o
        if not S.real and len(o.data.polygons) > 3000: m = o.modifiers.new('light', 'DECIMATE'); m.ratio = max(.01, 3000 / len(o.data.polygons))
        if not S.real: o.data.materials.clear(); o.data.materials.append(mat('si_' + o.name, (.30, .17, .09) if any(w in o.name for w in ('walnut', 'crest', 'wedge_1', 'wedge_2', 'plane')) else (.70, .54, .34)))
    return out
def before(S, n):
    standin_shop(); [setattr(bpy.data.objects[k], 'hide_render', True) for k in ('letter', 'newspaper') if k in bpy.data.objects]
    for o in list(bpy.data.objects['book_149'].children): o.hide_render = True
def bench_at(S, M, names=None, vary=None):
    """the bench's parts under one matrix (constant, or a function of the frame); vary: {part: fn(f) -> extra matrix in the bench's space}"""
    P = take(S, 'wood/bench.blend', names or BENCH); S.home = {k: o.matrix_world.copy() for k, o in P.items()}; bpy.context.view_layer.update()
    for k, o in P.items():
        H = Matrix.LocRotScale(o.location, o.rotation_euler if o.rotation_mode != 'QUATERNION' else o.rotation_quaternion, o.scale); v = (vary or {}).get(k)
        if v is None and not callable(M): o.matrix_world = M @ H; continue
        S.props = getattr(S, 'props', []) + [(k, (lambda q, H=H, v=v: (M(q) if callable(M) else M) @ (v(q) if v else Matrix()) @ H))]
    return P

def roomy(o, up=.008, front=.003, down=.002):
    """the plane's closed handle was made for a smaller hand: its opening grows upwards until three of my fingers go through; the outline stays as it was"""
    me_ = o.data; n = len(me_.vertices); V = np.empty(n * 3, np.float32); me_.vertices.foreach_get('co', V); V = V.reshape(-1, 3).astype(float); me_.calc_loop_triangles(); T = np.empty(len(me_.loop_triangles) * 3, np.int32); me_.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3)
    T = T[((V[T][:, :, 0] < -.088) & (V[T][:, :, 2] > .0595)).all(1)]; E = np.concatenate([T[:, (0, 1)], T[:, (1, 2)], T[:, (2, 0)]]); E = np.concatenate([E, E[:, ::-1]]); E = E[np.argsort(E[:, 0], kind='stable')]; at_ = np.searchsorted(E[:, 0], np.arange(n + 1)); mine = np.zeros(n, bool); edge = [int(np.argmax(np.where(V[:, 0] < -.15, V[:, 2], 0)))]; mine[edge] = True
    while len(edge): q = np.unique(np.concatenate([E[at_[v]:at_[v + 1], 1] for v in edge])); edge = q[~mine[q]]; mine[edge] = True                  # the handle alone: everything that hangs together with its horn
    T = T[mine[T[:, 0]]]; cx, cz = -.158, .098; a = V[T][:, :, 1] - .0003; k = (a.min(1) < 0) & (a.max(1) > 0); P = np.array([p[i] + s[i] / (s[i] - s[(i + 1) % 3]) * (p[(i + 1) % 3] - p[i]) for p, s in zip(V[T[k]], a[k]) for i in range(3) if (s[i] < 0) != (s[(i + 1) % 3] < 0)])
    th, r = np.arctan2(P[:, 2] - cz, P[:, 0] - cx), np.hypot(P[:, 0] - cx, P[:, 2] - cz); e = np.linspace(-np.pi, np.pi, 91); i = np.clip(np.digitize(th, e) - 1, 0, 89); c = (e[1:] + e[:-1]) / 2; have = np.array([(i == b).any() for b in range(90)]); hole, rim = (np.interp(c, c[have], np.array([g(r[i == b]) for b in range(90) if have[b]]), period=2 * np.pi) for g in (np.min, np.max))
    u = np.where(mine)[0]; x, z = V[u, 0] - cx, V[u, 2] - cz; th, r = np.arctan2(z, x), np.hypot(x, z); Ri, Ro = np.interp(th, c, hole, period=2 * np.pi), np.interp(th, c, rim, period=2 * np.pi); s, k = np.sin(th), np.cos(th); d = up * np.clip(s, 0, 1) ** 2 + front * np.clip(k, 0, 1) ** 2 + down * np.clip(-s, 0, 1) ** 2; q = np.clip((Ro - r) / np.maximum(Ro - Ri, 1e-4), 0, 1)
    r = r + d * np.where(V[u, 2] < .0635, 0, q * q * (3 - 2 * q)); V[u, 0], V[u, 2] = cx + r * k, cz + r * s; me_.vertices.foreach_set('co', V.astype(np.float32).ravel()); me_.update(); return len(u)
def plane(S):
    """84 - 94 s: five long strokes, one to a bar; my face low over the cut, then the shaving standing up in the lamplight"""
    a = S.a; f = F; f0 = f(84.0); M, St = planing(a, f0, 5, V=json_load('plane_v.json'))
    S.strokes = [(s, e - 3) for s, e in St]; S.fall = dict(fall_frames=70, solid=5, slip=(9.0, .5), hop=.02, skin=.004, each=[dict(seed=q[0], throw=q[1], tumble=q[2], along=q[3]) for q in ((71, .9, 7, 0), (131, .9, 6, .5), (132, 1.2, 5, -.35), (306, .9, 5, -.35), (44, .6, 7, 0))])      # the cut runs out three frames before the plane stands: the curl slides from the opening, tips over to the free side and is on the bench before my hand comes back; each lies beside the others
    S.props = [('plane', M)]; roomy(take(S, 'wood/tools.blend', ['plane'])['plane']); a.auto_blinks(f0 + 20, f(94))
    S.extra_props = [('plank', (1.55, .22, .045), (-.3, .50, .8825))]
    c1 = Cam(S.sc, (1.02, -.52, 1.27), (-.32, .60, 1.05), 46, 2.4, focus=lambda q: M(q) @ Vector((-.30, .15, .30))).to(f(88.0), pos=(.94, -.44, 1.22), at=(-.34, .60, 1.06), dur=94)
    c2 = Cam(S.sc, (-1.75, -.95, 1.42), (-.45, .62, 1.10), 40, 2.8, focus=lambda q: (-.5, .6, 1.1)).to(f(90.0), pos=(-1.62, -1.02, 1.38), at=(-.42, .62, 1.10), dur=46)
    c3 = Cam(S.sc, (.62, .05, 1.045), (-.30, .52, .985), 85, 2.2, focus=lambda q: M(q) @ Vector((-.02, 0, .10)), breath=.002).to(f(94.0), pos=(.50, .02, 1.06), at=(-.26, .52, .99), dur=94)
    S.cams = [(f0, f(88.0) - 1, c1), (f(88.0), f(90.0) - 1, c2), (f(90.0), f(94.0) - 1, c3)]; S.range = (f0, f(94.0) - 1); a.camera = lambda q: c1.pos(q); S.after = [lambda S_: even('plane')]

HM = Matrix.Translation((.0, -1.02, 0))                                                                       # a clear patch of floor in front of the workbench
def rides(S, name, side, gripname, f0=None, f1=None, true=None, hits=()):
    """the tool goes where my solved hand really is, held as it was gripped; near a blow it turns inside the grip onto its true path"""
    import json as J; g = J.load(open(GR.P))[f'{gripname}/{side}']; from acting import frame_of; REL = frame_of(g['pos'], g['palm'], g['fingers']).inverted(); gp = Vector(g['pos'])
    def M(q, a):
        H_ = a.palm_frame(q, side); R = H_ @ REL
        if true is None: return R
        w = max([0.0] + [max(0.0, 1 - max(0, abs(q - h) - 1) / 6) for h in hits]); w = w * w * (3 - 2 * w)
        if w <= 0: return R
        rot = R.to_quaternion().slerp(true(q).to_quaternion(), w); return Matrix.Translation(H_.to_translation()) @ rot.to_matrix().to_4x4() @ Matrix.Translation(-gp)
    S.after = getattr(S, 'after', []) + [lambda S_: key_matrix(bpy.data.objects[name], lambda q: M(q, S_.a), f0 or S_.range[0], f1 or S_.range[1])]
def even(*names):
    """between two frames a thing in my hand moves as evenly as my hand does (it is the same blur)"""
    for n in names:
        for l in bpy.data.objects[n].animation_data.action.layers:
            for c in (c for st in l.strips for cb in st.channelbags for c in cb.fcurves):
                for k in c.keyframe_points: k.interpolation = 'LINEAR'
def with_hand(S, name, side, moments):
    """the tool is in my hand between the frames too: on a fast arc a hand and a thing keyed frame by frame part by some millimetres in the blur"""
    o = bpy.data.objects[name]; b = S.h.humanoid[side + 'Hand']
    def B(q): S.sc.frame_set(int(q), subframe=q - int(q)); dg = bpy.context.evaluated_depsgraph_get(); e = S.h.arm.evaluated_get(dg); return e.matrix_world @ e.pose.bones[b].matrix, o.evaluated_get(dg).matrix_world.copy()
    H0, M0 = B(S.range[0]); rel = H0.inverted() @ M0; K = [(q, (B(q)[0] @ rel).decompose()) for q in moments]
    for q, (l, r, _) in K:
        o.location = l; r = -r if r.dot(o.rotation_quaternion) < 0 else r; o.rotation_quaternion = r; o.keyframe_insert('location', frame=q); o.keyframe_insert('rotation_quaternion', frame=q)
def json_load(n):
    import json; p = os.path.join(FILM, n); return json.load(open(p)) if os.path.exists(p) else None
def json_save(n, v):
    import json; json.dump(v, open(os.path.join(FILM, n), 'w'), indent=0)
def swing(S, side, name, hits, face, home, up=.34, back=(0, .10), dur=(13, 5, 4)):
    """a mallet's path: raised, down on the beat, a small bounce. hits: frames; face(k) -> matrix of the mallet at the k-th blow; home: matrix at rest"""
    m = Move(home); prev = None
    for k, h in enumerate(hits):
        H = face(k); R = Matrix.Translation((back[0], back[1], up)) @ H @ Matrix.Rotation(-34 * D2R, 4, 'Y'); m.to(h - dur[1], R, max(4, min(dur[0], h - dur[1] - (hits[k - 1] + dur[2] if k else -99))), 'io'); m.to(h, H, dur[1], 'in'); m.to(h + dur[2], Matrix.Translation((0, 0, .022)) @ H @ Matrix.Rotation(-3 * D2R, 4, 'Y'), dur[2], 'out')
    return m

def leg(S):
    """94 - 98 s: the seat lies on its face on two low trestles; the last leg goes home, three blows on the beat"""
    a = S.a; f = F; TH = .46; FL = HM @ Matrix.Translation((0, 0, TH + .445)) @ Matrix.Rotation(math.pi, 4, 'X'); f0 = f(94.0); hits = [f(95.0), f(96.0), f(97.0)]               # the bench upside down
    V = json_load('leg_v.json'); at_ = lambda k: (lambda q: V[k][max(0, min(len(V[k]) - 1, int(round(q)) - f0))])                                                                    # worked out frame by frame beforehand: a stance in which no joint of mine comes near a stop, and the arm's swing in its own joints
    out, back, elbow = at_('out'), at_('back'), at_('elbow')                                                   # how far the leg still stands out (it moves only while the mallet pushes it, two frames from each blow on), my back, my elbow
    names = ['seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3', 'leg_1', 'leg_2', 'leg_3', 'leg_4']; axis = Vector((.2164, -.1969, -.9562)).normalized(); bench_at(S, FL, names, {'leg_2': lambda q: Matrix.Translation(axis * out(q))}); foot = FL @ Vector((.690, -.203, 0)); ax = (FL.to_3x3() @ axis).normalized()
    take(S, 'wood/tools.blend', ['mallet']); MP = lambda q: (lambda m: Matrix.LocRotScale(Vector(m[:3]), Quaternion(m[3:]), None))(at_('mallet')(q)); S.props = getattr(S, 'props', []) + [('mallet', MP)]
    a.petals.v0 = crown('thinking'); a.place(*V['root']); a.hips.v0.update(V['hips']); a.spine.v0.update(V['spine']); a.sure = ('left', 'right')
    for sd in ('left', 'right'): a.feet[sd].v0.update(zip(('x', 'y', 'yaw'), V['feet'][sd]))
    def body(q, st): b = back(q); st['spine']['pitch'] += b; st['hips']['z'] -= .005 * max(0.0, min(1.0, (b + 2.5) / 4.5)) ** 2 * (3 - 2 * max(0.0, min(1.0, (b + 2.5) / 4.5)))              # up a little as the mallet rises, down with the blow
    a.extra.append(body); g = V['right']; a.handp['right'].v0 = on(MP, g['pos'], palm=g['palm'], fingers=g['fingers']); a.curls['right'].v0 = {k: tuple(v) for k, v in g['curls'].items()}; a.swivel['right'] = Along(lambda q: -elbow(q))      # the whole hand round the handle, the thumb over the fingers
    g = V['left']; a.handp['left'].v0 = on(lambda q: Matrix.Translation(ax * out(q)), g['pos'], palm=g['palm'], fingers=g['fingers']); a.curls['left'].v0 = {k: tuple(v) for k, v in g['curls'].items()}; a.swivel['left'].v0 = V['elbow_left']                # round the leg, fingers from one side, the thumb from the other; it goes down with the leg
    a.look(1, lambda q: foot + ax * out(q)); [a.blink(h) for h in hits]; [a.headadd.to(h + 2, dict(pitch=3), 3).to(h + 9, dict(pitch=0), 7) for h in hits]; [a.petals.to(h + 2, crown(46), 2).to(h + 11, crown('thinking'), 9) for h in hits]
    a.look(hits[2] + 8, lambda q: FL @ Vector((.6, -.12, .40))); a.face.to(hits[2] + 14, dict(happy=.5), 8)
    c1 = Cam(S.sc, (1.62, -2.02, 1.06), (.50, -.66, 1.08), 36, 2.8, focus=lambda q: foot).to(f(98.0), pos=(1.52, -1.96, 1.02), at=(.52, -.66, 1.09), dur=94)
    S.cams = [(f0, f(98.0) - 1, c1)]; S.range = (f0, f(98.0) - 1); S.foot = foot; S.after = getattr(S, 'after', []) + [lambda S_: (with_hand(S_, 'mallet', 'right', [q + .5 for q in range(f0, S_.range[1]) if not any(h <= q < h + 3 for h in hits)]), even('mallet', 'leg_2'))]
    S.extra_props = [('trestle1', (.10, .42, TH), (-.45, -1.02, TH / 2)), ('trestle2', (.10, .42, TH), (.45, -1.02, TH / 2))]

def held(name, frame=None, off=(0, 0, 0), turn=0.0, opened=False):
    """a solved hold from film/holds.json (my own hand against the real shape): (place, finger angles), riding `frame`; off: moved by so much, turn: degrees about z, opened: the fingers let go"""
    g = json_load('holds.json')[name]; R = Matrix.Rotation(turn * D2R, 3, 'Z'); return Place(R @ Vector(g['pos']) + Vector(off), R @ Vector(g['palm']), R @ Vector(g['fingers']), frame), {k: tuple(v) for k, v in g['open' if opened else 'curls'].items()}
def stand(a, st, f=None, dur=10, ease='io'):
    """a stance found by search, at once or landing on frame f"""
    h, s = dict(x=st['hx'], y=st['hy'], z=st['hz'], pitch=st['hp'], roll=st['hr']), dict(pitch=st['sp'], yaw=st['sy'], lean=st['ln'])
    if f is None: a.place(st['x'], st['y'], st['yaw']); a.hips.v0.update(h); a.spine.v0.update(s)
    else: a.rootp.to(f, dict(x=st['x'], y=st['y'], yaw=st['yaw']), dur, ease); a.hips.to(f, h, dur, ease); a.spine.to(f, s, dur, ease)
def posture(a, f):
    """my trunk and legs at frame f as the bake sets them: what an arm hangs on"""
    from eidoblend.characters._math import q_from_three, quat_from_euler
    rig, h = a.rig, a.h; r, hi, sp = a.rootp.at(f), a.hips.at(f), a.spine.at(f); M = Matrix.Translation((r['x'], r['y'], r['z'])) @ Matrix.Rotation(r['yaw'] * D2R, 4, 'Z'); N = {n: Quaternion() for n in h.humanoid}
    N['hips'] = q_from_three(quat_from_euler(hi['pitch'] * D2R, hi['yaw'] * D2R, -hi['roll'] * D2R, 'YXZ')); N['spine'] = q_from_three(quat_from_euler(sp['pitch'] * D2R, sp['yaw'] * D2R, -sp['lean'] * D2R, 'XZY')); off = Vector((hi['x'], -hi['y'], hi['z'] - .012)); rec = {'N': N, 'off': off, 'M': M}; ph, Wh = rig.body.hips(M, off, N)
    for s in ('left', 'right'): fo = a.feet[s].at(f); rig.body.solve_leg(s, ph, Wh, N, Vector((fo['x'], fo['y'], fo['z'] + a.H[s + 'Foot'].z + abs(math.sin(fo['pitch'] * D2R)) * .06)), Quaternion((0, 0, 1), fo['yaw'] * D2R) @ Quaternion((1, 0, 0), fo['pitch'] * D2R))
    rig._clamp_legs(rec); return rec
def elbows(a, side, spans, ease=8):
    """for every span of frames (from, to) in which this hand touches something: which way my elbow has to point so that hand and wrist really get there. The middle of the widest run of directions in which nothing is missing"""
    prev = None; own = a.__dict__.setdefault('own_elbows', set())
    if not own:
        keep = a._reach
        def directed(rec, sd, w, t, sw, dt, last=None, **k):
            """an elbow that is directed here follows its direction, not the habit of the frame before; and an arm that may touch my own body is not pushed off it"""
            was = a.keep_clear; a.keep_clear = was and sd not in a.may_touch
            try: return keep(rec, sd, w, t, sw, dt, last=None if sd in own else last, **k)
            finally: a.keep_clear = was
        a._reach = directed
    own.add(side)
    for f0, f1 in spans:
        G_, worst = list(range(-80, 81, 5)), np.zeros(33)
        for f in sorted({f0, (2 * f0 + f1) // 3, (f0 + 2 * f1) // 3, f1}):
            rec = posture(a, f); pc, turn = a._eval_place(side, a.handp[side].at(f), f, rec); w = pc - turn @ a.hm[side].palm_centre; worst = np.maximum(worst, [a._reach({'N': dict(rec['N']), 'off': rec['off'], 'M': rec['M']}, side, w, turn, g * D2R, None, span=0)['cost'] for g in G_])
        ok = worst < max(.6, worst.min() * 1.15 + .3); runs, k = [], 0
        while k < 33:
            if ok[k]:
                j = k
                while j + 1 < 33 and ok[j + 1]: j += 1
                runs.append((k, j)); k = j
            k += 1
        i, j = max(runs, key=lambda r: (r[1] - r[0]) - (.02 * abs(G_[(r[0] + r[1]) // 2] - prev) if prev is not None else 0)); g = (G_[i] + G_[j]) / 2; prev = g; v = g * (1 if side == 'left' else -1); tr = a.swivel[side]
        if f0 <= getattr(a, 'first', -10 ** 9) or not tr.keys and tr.v0 == 0.0: tr.v0 = v; tr.to(f1, v, 1)
        else: tr.to(f0 - 2, v, ease, 'io')
        print('[acting] elbow', side, f'{f0}-{f1}: {g:.0f} deg, free from {G_[i]} to {G_[j]}, missing {worst[(i + j) // 2]:.1f}', flush=True)
def dish(x, y):
    """the hollowed face of the seat (assets/wood/bench.py), in the bench's space"""
    return .445 - sum(.0090 * math.exp(-(abs((x - c) / .285) ** 2.6 + abs((y - .002) / .150) ** 2.8)) for c in (-.355, .355))
def keyin(S):
    """98 - 102 s: a butterfly key, one wood into the other: held by its waist, lowered into its bed, let go, pressed home with the heel of the hand, wiped with a thumb"""
    a = S.a; f = F; a.floors = []; a.keepout = [(-1.45, .05, .105, .545, .8985), (-1.30, .70, .0, .70, .8602)]; SEAT = Matrix.Translation((-.70, .33, .86 - .403)); KB = Vector((.36, .004, .436)); K0 = SEAT @ KB; st = json_load('holds.json')['stance_key']; stand(a, st); a.petals.v0 = crown('thinking'); hits = [f(99.0), f(100.0)]
    # the way of the key while I hold it: down over its bed, straightened, set into the mouth of it (98.5); it stays there, 10.5 mm proud, when the fingers open (98.6)
    PROUD = .0105; L = Move(TR(.012, .020, .108, rx=-5, ry=6, rz=10)); L.to(f(98.33), TR(.0, .001, .0175, rz=.8), 14, 'io'); L.to(f(98.54), TR(0, 0, PROUD), 6, 'io')
    # the heel: over it, on it, and with it down; every knock moves the key by just what the hand still has to go
    hz = Track(.052); hz.to(hits[0], .0045, 5, 'in').to(hits[0] + 13, .042, 9, 'io').to(hits[1], 0.0, 6, 'in').to(hits[1] + 13, .030, 8, 'io')
    def lift(q): return min([PROUD] + [hz.at(h) for h in hits if q >= h] + ([max(0.0, hz.at(q))] if q > hits[0] - 3 else []))
    key = lambda q: L(q) if q < f(98.6) else TR(0, 0, lift(q)); Kw = lambda q: Matrix.Translation(K0) @ key(q)
    P_ = bench_at(S, SEAT, ['seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3'], {'key_3': lambda q: Matrix.Translation(KB) @ key(q) @ Matrix.Translation(-KB)})
    if not S.real: P_['key_3'].data.materials.clear(); P_['key_3'].data.materials.append(mat('si_key_dark', (.16, .07, .03)))
    a.hand('right', 1, held('key', Kw)[0], 1); a.fingers('right', 1, held('key')[1], 1); go = f(98.6)
    a.fingers('right', go + 3, held('key', opened=True)[1], 3, 'out'); a.hand('right', go + 5, held('key', Kw, (.002, .004, .026))[0], 3, 'io')
    heel = lambda q: Matrix.Translation(K0 + Vector((0, 0, hz.at(q)))); hp, hc = held('heel', heel); a.hand('right', go + 9, hp, 4, 'io'); a.fingers('right', go + 9, hc, 5)
    # the ball of the thumb: from the near end along the whole butterfly to the far one, and back
    ty = Track(.044); ty.to(f(101.26), -.043, 10, 'io').to(f(101.90), .036, 9, 'io'); tz = Track(.034); tz.to(f(100.80), 0.0, 6, 'io'); top = lambda y: dish(KB.x, KB.y + y) - dish(KB.x, KB.y); thumb = lambda q: Matrix.Translation(K0 + Vector((0, ty.at(q), tz.at(q) + top(ty.at(q))))); tp, tc = held('thumb', thumb)
    a.hand('right', f(100.62), tp, 11); a.fingers('right', f(100.58), tc, 9)
    # the left hand steadies the boards
    lx, ly = .12, .47; rp, rc = held('rest_left', None, (lx, ly, SEAT.translation.z + dish(lx - SEAT.translation.x, ly - .075 - SEAT.translation.y)), -40); a.hand('left', 1, rp, 1); a.fingers('left', 1, rc, 1)
    elbows(a, 'right', [(f(98.0), go + 5), (go + 10, hits[1] + 5), (f(100.75), f(102.0) - 1)]); elbows(a, 'left', [(f(98.0), f(102.0) - 1)])
    # while I hold the key it is where my fingers really are
    def in_hand(S_):
        o = P_['key_3']; g = json_load('holds.json')['key']; R = frame_of(g['pos'], g['palm'], g['fingers']).inverted(); e = f(98.42)
        for q in range(f(98.0), e): o.matrix_world = a.palm_frame(q, 'right') @ R; o.keyframe_insert('location', frame=q); o.keyframe_insert('rotation_quaternion', frame=q)
    import tips as TI; S.after = [in_hand, lambda S_: (TI.satin(S_), TI.round_tips(S_, 'right', level=3), TI.hand_core(S_, 'right'))]
    a.look(1, K0); [(a.spine.to(h, dict(pitch=st['sp'] + 3.5), 4, 'in').to(h + 11, dict(pitch=st['sp']), 10), a.hips.to(h, dict(z=st['hz'] - .010), 4, 'in').to(h + 11, dict(z=st['hz']), 10)) for h in hits]; a.face.to(f(101.4), dict(happy=.35), 10)
    c1 = Cam(S.sc, (.16, -.10, 1.24), (-.3315, .3485, .90), 62, 2.4, focus=lambda q: K0, breath=.002).to(f(102.0), pos=(.08, -.04, 1.20), at=(-.3345, .3455, .90), dur=94)              # so far to the left that the hole for the next leg stays outside
    S.cams = [(f(98.0), f(102.0) - 1, c1)]; S.range = (f(98.0), f(102.0) - 1)
from shots_a import nip, facing
def flag(S, cells, lamp, u=.62):
    """a flag before a lamp, as on a film set: it is in no picture and only keeps the light off some places of the work. cells: [(place, half size)] that stay in the shade, u: how far from the lamp it hangs"""
    lamp = Vector(lamp); V, F_ = [], []
    for (x, y, z), h in cells: n = len(V); V += [lamp + (Vector((x + i * h, y + j * h, z)) - lamp) * u for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; F_.append((n, n + 1, n + 2, n + 3))
    m = bpy.data.meshes.new('standin_flag'); m.from_pydata(V, [], F_); o = bpy.data.objects.new('standin_flag', m); S.sc.collection.objects.link(o); m.materials.append(mat('si_flag', (.02, .02, .02))); o.visible_camera = o.visible_glossy = o.visible_diffuse = False
    if not S.real: o.hide_render = True
    return o
def wedge(S):
    """102 - 108 s: the leg's end, flush in the seat; three wedges, each brought between thumb and finger, stood in its saw cut, let go, knocked home: a star"""
    a = S.a; f = F; a.floors = []; hits = [f(103.0), f(104.0), f(105.0)]; M0 = HM; TB = Vector((-.59, -.112, .4419)); T = M0 @ TB; take(S, 'wood/tools.blend', ['mallet']); HO = json_load('holds.json'); ST = HO['stance_wedge']
    E = Vector((.216388, .196913, .956243)).normalized(); OUT = .020; at_ = lambda s, x=0, y=0, rx=0, ry=0, rz=0: Matrix.Translation(E * s + Vector((x, y, 0))) @ TR(rx=rx, ry=ry, rz=rz)      # E: the leg's own line, the way the saw cuts run; a wedge stands drawn OUT of its cut along it
    # the way of each wedge in my fingers: from outside the picture over the star, straightened, into its cut
    W = []
    for k, h in enumerate(hits):
        a0, a1, a2 = (h - 22, h - 12, h - 9) if k == 0 else (h - 18, h - 12, h - 9); w = Move(at_(.108, .030, .022, 5, -6, 8)); w.to(a1, at_(.0135, .001, .001, 1, -1, 1), a1 - a0, 'io'); w.to(a2, Matrix(), a2 - a1 + 1, 'io'); W.append((w, a0, a1, a2))
    # the mallet: raised, down on the beat, a small bounce, and aside, so that the next wedge has room
    def face(k): X = Vector((0, 0, -1)); g = ST['mallet'] * D2R; Z = Vector((math.sin(g), -math.cos(g), 0)); Y = Z.cross(X); return Matrix.Translation(T + Vector((0, 0, .0004))) @ Matrix((X, Y, Z)).transposed().to_4x4() @ Matrix.Translation((-.0755, 0, -.215))
    over = lambda k: Matrix.Translation((0, .035, .185)) @ face(k) @ Matrix.Rotation(-22 * D2R, 4, 'Y'); aside = lambda k: Matrix.Translation((-.09, .07, .200)) @ face(k) @ Matrix.Rotation(-24 * D2R, 4, 'Y'); MW = Move(aside(0))
    for k, h in enumerate(hits):
        MW.to(h - 5, over(k), 7 if k else 8, 'io').to(h, face(k), 5, 'in').to(h + 3, Matrix.Translation((0, 0, .016)) @ face(k) @ Matrix.Rotation(-3 * D2R, 4, 'Y'), 3, 'out').to(h + 8, aside(k), 6, 'io')
    MW.to(f(106.1), Matrix.Translation((-.105, .10, .215)) @ face(2) @ Matrix.Rotation(-20 * D2R, 4, 'Y'), 16, 'io'); tz = lambda q: (MW(q) @ Vector((.0755, 0, .215))).z - T.z                                    # how high the striking face is over the star
    def hit_at(h):
        lo, hi = h - 1.5, float(h)
        for _ in range(30): m = (lo + hi) / 2; (lo, hi) = (m, hi) if (lambda n: tz(n) + (tz(n + 1) - tz(n)) * (m - n))(math.floor(m)) > OUT * E.z + .0004 else (lo, m)
        return hi
    def sunk(k, q): return 0.0 if q >= hits[k] else OUT
    def drop(k): w, a0, a1, a2 = W[k]; return lambda q: Matrix.Translation(TB) @ (w(q) if q < a2 else Matrix()) @ Matrix.Translation(E * sunk(k, q)) @ Matrix.Translation(-TB)
    P_ = bench_at(S, M0, [n for n in BENCH if not n.startswith(('spindle', 'crest'))], {f'wedge_1_{k + 1}': drop(k) for k in range(3)})
    # my left hand: with each wedge from the first moment one sees it, until it stands; then the fingers open, rise clear of it, and go
    stand(a, ST); a.petals.v0 = crown('thinking'); a.feet['left'].v0.update(x=ST['x'] + .36, y=ST['y'] + .38, yaw=ST['yaw'] + 30); a.feet['right'].v0.update(x=ST['x'] - .20, y=ST['y'] + .15, yaw=ST['yaw'] - 10)                 # feet wide apart: no knee of mine in the bench or near the star
    a.handp['right'].v0, a.curls['right'].v0 = held('mallet', MW)
    for k, h in enumerate(hits):
        w, a0, a1, a2 = W[k]; ride = lambda q, w=w, a2=a2: Matrix.Translation(T) @ (w(q) if q < a2 else Matrix()); p, c = held(f'wedge{k + 1}', ride); o_ = held(f'wedge{k + 1}', opened=True)[1]; up = held(f'wedge{k + 1}', ride, E * .034)[0]; off = held(f'wedge{k + 1}', ride, (.10, .13, .115))[0]
        if k == 0: a.handp['left'].v0, a.curls['left'].v0 = p, c
        else: a.hand('left', a0, p, a0 - go, 'io', arc=(.085, .070, .085)); a.fingers('left', a0 - 1, c, 6)
        lt = a2 + (1 if k == 0 else 0); a.fingers('left', lt + 3, o_, 3, 'out'); a.hand('left', lt + 5, up, 3, 'io'); go = lt + 5
        if k == 2: a.hand('left', lt + 9, off, 5, 'io')
    # two fingertips over the finished star: it is flush
    sx = Track(Vector((.034, .028, .040))); sx.to(f(106.72), Vector((.030, .024, 0)), 8, 'io').to(f(107.32), Vector((-.016, -.014, 0)), 13, 'io'); on_star = lambda q: (lambda v: Matrix.Translation(T + v + Vector((0, 0, dish(TB.x + v.x, TB.y + v.y) - dish(TB.x, TB.y) + .0002))))(sx.at(q)); p, c = held('stroke', on_star); a.hand('left', f(106.45), p, 16); a.fingers('left', f(106.3), c, 12)
    a.hand('left', f(107.42), held('stroke', on_star, (.004, .008, .020))[0], 3, 'io'); a.hand('left', f(107.85), held('stroke', on_star, (.11, .13, .10))[0], 11, 'io'); a.fingers('left', f(107.8), 'relax', 9); a.look(1, T); [a.blink(h) for h in hits]
    def knock(S_):
        """each wedge stands still until the mallet's face is on it, and goes down with that face"""
        for k, h in enumerate(hits):
            o = P_[f'wedge_1_{k + 1}']; q = hit_at(h); o.matrix_world = M0 @ Matrix.Translation(E * OUT) @ Matrix.Translation(TB); o.keyframe_insert('location', frame=q); o.hide_render = o.hide_viewport = False
            for fr, hid in ((W[k][1] - 1, True), (W[k][1], False)): o.hide_render = o.hide_viewport = hid; o.keyframe_insert('hide_render', frame=fr); o.keyframe_insert('hide_viewport', frame=fr)
            print('[acting] wedge', k + 1, 'is struck at', round(q, 2))
        for n in ('mallet', 'wedge_1_1', 'wedge_1_2', 'wedge_1_3'):
            for l in bpy.data.objects[n].animation_data.action.layers:
                for st_ in l.strips:
                    for cb in st_.channelbags:
                        for c_ in cb.fcurves:
                            for q_ in c_.keyframe_points: q_.interpolation = 'LINEAR' if 'hide' not in c_.data_path else 'CONSTANT'
    def in_hand(S_):
        """until it is over its cut, each wedge is where my fingers really are"""
        for k in range(3):
            o = P_[f'wedge_1_{k + 1}']; g_ = HO[f'wedge{k + 1}']; R = frame_of(g_['pos'], g_['palm'], g_['fingers']).inverted()
            for q in range(max(S.range[0], W[k][1] - 1), W[k][2] - 1): o.matrix_world = a.palm_frame(q, 'left') @ R @ Matrix.Translation(E * OUT); o.keyframe_insert('location', frame=q); o.keyframe_insert('rotation_quaternion', frame=q)
    elbows(a, 'left', [(W[0][2], W[0][3] + 4)] + [(W[k][2] + 1, W[k][3] + 3) for k in (1, 2)] + [(f(106.66), f(107.45))]); elbows(a, 'right', [(h - 4, h + 2) for h in hits])
    rides(S, 'mallet', 'right', 'mallet_hit'); S.after = S.after + [in_hand, knock]
    def dark_cuts(S_):
        """the three saw cuts are dark inside, all alike"""
        o = P_['leg_1']; m = o.data; e = E * -1; top = E * ((TB.z - .403) / E.z);                 # (the leg's own origin lies on its line, at the underside of the seat)
        k = len(m.materials); m.materials.append(mat('si_saw_cut', (.030, .014, .007), .95)); n = 0
        for p in m.polygons:
            v = p.center - top; d = v.dot(e)
            if .0005 < d < .0315 and (v - e * d).length < .0168 and abs(p.normal.dot(e)) < .6: p.material_index = k; n += 1
        print('[acting] saw cuts:', n, 'faces darkened')
    dark_cuts(S); D_ = np.load(os.path.join(G, 'art', 'oil', 'flag_star.npz')); flag(S, [((T.x + x, T.y + y, T.z), .0062) for x, y in D_['shade']], D_['lamp'])
    import tips as TI; S.after.append(lambda S_: TI.round_tips(S_, 'left', level=5))
    c1 = Cam(S.sc, T + Vector((-.13, -.24, .20)), T + Vector((0, 0, .004)), 78, 3.2, focus=lambda q: T, breath=.0012).to(f(105.6), pos=T + Vector((-.10, -.20, .185)), at=T, dur=86).to(f(108.0), pos=T + Vector((-.03, -.085, .150)), at=T, lens=90, dur=52)
    S.cams = [(f(102.0), f(108.0) - 1, c1)]; S.range = (f(102.0), f(108.0) - 1)

def oil(S):
    """108 - 112 s: a rag under my hand, two long wipes away from us along the seat, a step between them; and both woods wake up where the cloth has been"""
    import rag
    a = S.a; f = F; a.floors = []; a.keepout = [(-.76, .76, -1.24, -.80, .4490)]; bench_at(S, HM, BENCH); R = os.path.join(G, 'art', 'oil'); D_, H_ = np.load(os.path.join(R, 'rag.npz')), np.load(os.path.join(R, 'hand.npz')); PF = lambda q: HM @ Matrix(rag.frame((q - 1) / 24)); f0, f1 = f(108.0), f(112.0) - 1; HO = json_load('holds.json')
    # the rag: how it lies in every frame was worked out under this very hand (film/rag.py): what palm and fingers press goes with them, the rest follows
    o = take(S, 'wood/tools.blend', ['cloth'])['cloth']; X, m = D_['x'], bpy.data.meshes.new('oil_rag'); m.from_pydata(X[0].tolist(), [], D_['faces'].tolist()); uv = m.uv_layers.new(name='UVMap'); vi = np.empty(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', vi); uv.data.foreach_set('uv', D_['uv'][vi].ravel()); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); m.materials.append(o.data.materials[0] if S.real else mat('si_rag', (.20, .27, .36))); o.data = m; o.matrix_world = HM
    if not S.real and 'light' in o.modifiers: o.modifiers.remove(o.modifiers['light'])
    o.shape_key_add(name='Basis', from_mix=False); [o.shape_key_add(name=f'f{int(D_["f0"]) + i}', from_mix=False) for i in range(1, len(X))]; ks = m.shape_keys; ks.use_relative = False
    for i, kb in enumerate(ks.key_blocks): kb.data.foreach_set('co', X[i].astype(np.float32).ravel()); kb.interpolation = 'KEY_LINEAR'
    for i in (0, len(X) - 1): ks.eval_time = ks.key_blocks[i].frame; ks.keyframe_insert('eval_time', frame=int(D_['f0']) + i)
    for l in ks.animation_data.action.layers:
        for st_ in l.strips:
            for cb in st_.channelbags:
                for c_ in cb.fcurves:
                    for q_ in c_.keyframe_points: q_.interpolation = 'LINEAR'
    a.handp['right'].v0 = Place(Vector(H_['pos']), Vector(H_['palm']), Vector(H_['fingers']), PF); c = H_['curls']; a.curls['right'].v0 = {**{n: tuple(float(x) for x in c[3 * i:3 * i + 3]) for i, n in enumerate(('Index', 'Middle', 'Ring', 'Little'))}, 'Thumb': tuple(float(x) for x in c[12:16])}
    # my body: beside the hand, one side step in each wipe; the weight goes over the leading foot before the other follows
    st = HO['stance_oil']; rel = lambda x: x - st['x']; stand(a, dict(st, x=.60 + st['x'] - .17 + .02)); w0 = a.rootp.v0['x']; w1, w2 = w0 - .435, w0 - .895; a.petals.v0 = crown('happy'); a.face.v0 = dict(relaxed=.3, happy=.2)
    a.rootp.to(f0 + 43, dict(x=w1), 27, 'io').to(f0 + 79, dict(x=w2), 28, 'io'); y0 = st['y']; toe = dict(left=7, right=-9)
    a.feet['left'].v0.update(x=w0 - .15, y=y0 + .02, yaw=st['yaw'] + 7); a.feet['right'].v0.update(x=w0 + .15, y=y0 - .03, yaw=st['yaw'] - 9)
    for sd, land, x in (('left', f0 + 29, w1 - .15), ('right', f0 + 37, w1 + .15), ('left', f0 + 64, w2 - .15), ('right', f0 + 72, w2 + .15)): a.step(sd, land, (x, y0 + (.02 if sd == 'left' else -.03)), st['yaw'] + toe[sd], 10, .040)                 # one foot, then the other: never further from my hips than they allow
    for m_ in (f0 + 29, f0 + 65): a.hips.to(m_, dict(z=st['hz'] - .012), 12, 'io').to(m_ + 15, dict(z=st['hz']), 13, 'io')
    if 'on_thigh' in HO:                                                                                     # my other hand rests on my own thigh and goes where it goes
        legs = {}
        def thigh(q):
            k = round(float(q), 3)
            if k not in legs: p_, W_ = a.rig.bone_world(posture(a, q), 'leftUpperLeg'); legs[k] = Matrix.Translation(p_) @ W_.to_matrix().to_4x4()
            return legs[k]
        a.handp['left'].v0, a.curls['left'].v0 = held('on_thigh', thigh); a.may_touch = ('left',)
    X_ = lambda q: rag.pad((q - 1) / 24)[0]; a.look(1, lambda q: (X_(q) - .05, -1.03, .4455)); elbows(a, 'right', [(f0, f(108.45)), (f(108.7), f(109.2)), (f(109.4), f(109.95)), (f(110.2), f(110.7)), (f(110.95), f1)], 9)
    if 'on_thigh' in HO: elbows(a, 'left', [(f0, f0 + 20)] + [(f0 + 35 * i + u, f0 + 35 * i + v) for i in (0, 1) for u, v in ((24, 24), (26, 28), (30, 30), (33, 33), (38, 55 if i == 0 else 60))], 4)      # it goes with the thigh through each step
    c1 = Cam(S.sc, (1.42, -1.42, .86), (.22, -1.04, .50), 50, 2.4, focus=lambda q: (X_(q) + .02, -1.02, .4455)).to(f(112.0), pos=(1.34, -1.40, .80), at=(.10, -1.03, .50), dur=94)
    S.cams = [(f0, f1, c1)]; S.range = (f0, f1)
def oiled(S):
    """the oil: raw wood, and darker only where the cloth has lain, from the moment it lay there (art/oil/wet.png, made by film/rag.py: red = when, green = whether). The butterflies and the star are dark already, as one has just seen them close by"""
    if not S.real: return
    f0, f1 = S.range; im = bpy.data.images.load(os.path.join(G, 'art', 'oil', 'wet.png')); im.colorspace_settings.name = 'Non-Color'; im.pack(); D = bpy.data.objects
    for part in ('seat_ash', 'seat_walnut'):
        D[part]['dry'] = 1.0; nt = D[part].material_slots[0].material.node_tree; nd, ln = nt.nodes, nt.links; new = lambda t, **k: (lambda n: ([setattr(n, a_, b_) for a_, b_ in k.items()], n)[1])(nd.new(t)); dry = next(n for n in nd if n.type == 'ATTRIBUTE' and n.attribute_name == 'dry'); raw = dry.outputs['Fac'].links[0].to_node
        def mr(s, a_, b_, clamp=False): n = new('ShaderNodeMapRange', clamp=clamp); n.inputs['From Min'].default_value, n.inputs['From Max'].default_value = a_, b_; ln.new(s, n.inputs[0]); return n.outputs[0]
        sp = new('ShaderNodeSeparateXYZ'); ln.new(new('ShaderNodeTexCoord').outputs['Object'], sp.inputs[0]); uv = new('ShaderNodeCombineXYZ'); ln.new(mr(sp.outputs[0], -.75, .75), uv.inputs[0]); ln.new(mr(sp.outputs[1], -.22, .22), uv.inputs[1])
        t = new('ShaderNodeTexImage', image=im, interpolation='Linear', extension='EXTEND'); ln.new(uv.outputs[0], t.inputs[0]); s2 = new('ShaderNodeSeparateColor'); ln.new(t.outputs[0], s2.inputs[0])
        now = new('ShaderNodeValue', name='now', label='now'); d = new('ShaderNodeMath', operation='SUBTRACT'); ln.new(now.outputs[0], d.inputs[0]); ln.new(s2.outputs['Red'], d.inputs[1])
        wet = new('ShaderNodeMath', operation='MULTIPLY'); ln.new(mr(d.outputs[0], 0.0, .016, True), wet.inputs[0]); ln.new(s2.outputs['Green'], wet.inputs[1]); inv = new('ShaderNodeMath', operation='SUBTRACT'); inv.inputs[0].default_value = 1.0; ln.new(wet.outputs[0], inv.inputs[1]); ln.new(inv.outputs[0], raw.inputs[1])
        for q in (f0 - 1, f1 + 1): now.outputs[0].default_value = (q - f0) / (f1 - f0); now.outputs[0].keyframe_insert('default_value', frame=q)
        for l in nt.animation_data.action.layers:
            for st_ in l.strips:
                for cb in st_.channelbags:
                    for c_ in cb.fcurves:
                        for q_ in c_.keyframe_points: q_.interpolation = 'LINEAR'
    print('NOTE the oil follows the cloth')
    L = D['work_lamp'].data; L.shadow_maximum_resolution = .001; L.use_shadow_jitter = True; L.shadow_jitter_overblur = 10.0        # every sample from another point of the wide lamp: half shadows on cloth and wood without dots, as at the leg
SHOTS = dict(plane=plane, leg=leg, keyin=keyin, wedge=wedge, oil=oil)
