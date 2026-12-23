"""ACT FOUR: out over the snow with the bench on my shoulder; the two-faced stone; the ridge; setting it down; sitting, and the long night"""
from stage import *
from acting import Track
from walk import *
from walk import _mj
import shots_b as B
import night
F = C.fr
PATH = Path(np.load(os.path.join(FILM, 'path.npy')))
def before(S, n):
    """rehearsal: the ground as a grey sheet, the shed, wall and stone as boxes"""
    import bmesh
    snow = mat('si_snow', (.62, .70, .82)); sub = 6; Z = GZ[::sub, ::sub]; ny, nx = Z.shape; vs = [(X0 + (i * sub + .5) * ST, Y0 + (j * sub + .5) * ST, float(Z[j, i])) for j in range(ny) for i in range(nx)]; fs = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]; m = bpy.data.meshes.new('snow'); m.from_pydata(vs, [], fs); m.materials.append(snow); S.sc.collection.objects.link(bpy.data.objects.new('snow', m))
    far = bpy.data.meshes.new('valley'); far.from_pydata([(-900, -30, -60), (900, -30, -60), (900, -1500, -75), (-900, -1500, -75)], [], [(0, 1, 2, 3)]); far.materials.append(mat('si_valley', (.40, .50, .66))); S.sc.collection.objects.link(bpy.data.objects.new('valley', far)); dark = mat('si_wood2', (.16, .11, .08)); stone = mat('si_stone', (.36, .35, .33))
    if n in ('door', 'gate', 'ridge'):
        import sys as _s; R = Matrix.Translation((13, 27, -1.93)) @ Matrix.Rotation(-.4487233, 4, 'Z')
        for nm, sz, lc in (('front_l', (.70, .08, 2.64), (-2.45, -2.2, 1.32)), ('front_r', (3.94, .08, 2.64), (.83, -2.2, 1.32)), ('lintel', (.96, .08, .42), (-1.62, -2.2, 2.43)), ('side_l', (.08, 4.4, 2.3), (-2.8, 0, 1.15)), ('side_r', (.08, 4.4, 2.3), (2.8, 0, 1.15)), ('back', (5.6, .08, 2.3), (0, 2.2, 1.15))): o = box('shed_' + nm, sz, (0, 0, 0), dark, 0); o.matrix_world = R @ Matrix.Translation(lc)
        o = box('shed_door', (.94, .04, 1.9), (0, 0, 0), dark, 0); S.door0 = R @ Matrix.Translation((-2.10, -2.23, 1.26)); o.matrix_world = S.door0 @ Matrix.Translation((.47, 0, 0))
        for i, (x, y) in enumerate(((3.05, 9.05), (4.62, 8.38))): box(f'post{i}', (.34, .34, 1.3 if i else 1.0), (x, y, ground(x, y) + (.65 if i else .5)), stone, .02)
        box('herm', (.20, .28, .50), (4.61, 8.38, 1.1), stone, .06)
SHB = dict(ox=.6243, oy=-.06, oz=1.5435, roll=6.0)                                                             # where the bench's own origin is, in front of an upright me, and how far its seat leans away from my head (deg)
EARS = dict(p1=52, p2=74, p3=76, p4=72, p5=52)                                                                  # the petals beside the seat are laid back, like ears
def hinged(S):
    """my petals fold back at their roots, each about its own hinge (the baked keys turn most of them about their own length instead, which moves no tip away from anything)"""
    from eidoblend.characters import robot_dof as dof
    from bpy_extras import anim_utils
    arm = S.a.h.arm; ad = arm.animation_data; cb = anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot); C_ = {(c.data_path, c.array_index): c for c in cb.fcurves if 'petal_' in c.data_path}
    for i in range(12):
        A = dof.PETAL_A[i] * D2R; b = f'petal_{i:02d}'; ax = arm.data.bones[b].matrix_local.to_3x3().inverted() @ Vector((-math.cos(A), 0, math.sin(A))); Q = [(r['f'], Quaternion(ax, (r['petals'][i] - dof.PETAL_REST) * D2R)) for r in S.a.frames]
        for k in range(4): c = C_[f'pose.bones["{b}"].rotation_quaternion', k]; c.keyframe_points.foreach_set('co', [x for f, q in Q for x in (f, q[k])]); c.update()
def toes(S):
    """while the heel rises the toes stay flat on the ground: the bend my walk asks for (walk.Tread) goes onto the toes' own hinge"""
    from bpy_extras import anim_utils
    h = S.a.h; arm = h.arm; ad = arm.animation_data; cb = anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot); C_ = {(c.data_path, c.array_index): c for c in cb.fcurves if 'Toe' in c.data_path}
    for sd in ('left', 'right'):
        b = h.humanoid[sd + 'Toes']; Q = [(r['f'], h.basis_from_normalized(b, Quaternion((1, 0, 0), -min(40.0, S.a.feet[sd].at(r['f']).get('toe', 0.0)) * D2R))) for r in S.a.frames]
        for k in range(4): c = C_[f'pose.bones["{b}"].rotation_quaternion', k]; c.keyframe_points.foreach_set('co', [x for f, q in Q for x in (f, q[k])]); c.update()
def shouldered(S, a):
    """the bench on my left shoulder like a roof over my head: its front edge lies on the shoulder, its back is above me; the right hand holds the rail, fingers over it and thumb under it, the left hand carries the edge from below"""
    ch = a.H['upperChest']; O = Vector((SHB['ox'], SHB['oy'], SHB['oz'])); R = Matrix((Vector((0, -1, 0)), Vector((0, 0, 1)), Vector((-1, 0, 0)))).transposed().to_4x4(); REL = Matrix.Translation(O - Vector(ch)) @ Matrix.Rotation(SHB['roll'] * D2R, 4, 'Y') @ R; S.rel = REL
    a.petals.v0 = crown('neutral', **EARS); a.spine.v0.update(pitch=7, lean=-3); a.hips.v0.update(pitch=3)
    P = B.take(S, 'wood/bench.blend', B.BENCH); S.home = {}; bpy.context.view_layer.update()
    for k, o in P.items(): S.home[k] = Matrix.LocRotScale(o.location, o.rotation_euler if o.rotation_mode != 'QUATERNION' else o.rotation_quaternion, o.scale)
    from acting import grip
    THUMB = dict(right=(75, 64, 0, 0), left=None)                                                             # under the rail (searched on the rail's own section)
    def hold(side, part, p, n, d, st='open'):
        Ri = REL.inverted(); q, c = grip(a, side, P[part], Ri @ Vector(p), Ri.to_3x3() @ Vector(n), Ri.to_3x3() @ Vector(d), start=st, matrix=S.home[part], thumb=THUMB[side]); a.handp[side].v0 = on('chest', REL @ q, palm=n, fingers=d); a.curls[side].v0 = c
    up, in_ = REL.to_3x3() @ Vector((0, 1, 0)), REL.to_3x3() @ Vector((0, 0, -1)); up = Matrix.Rotation(10 * D2R, 3, in_) @ up; hold('right', 'crest', REL @ Vector((.13, .273, .860)) - up * .0335 - in_ * .012, in_, up); hold('left', 'seat_ash', REL @ Vector((.42, -.218, .424)) + Vector((0, .01, -.03)), (.10, .12, 1), (.62, -.78, .05))
    for _ in range(2):                                                                                       # what my wrists can really do, then the fingers closed on the wood from there
        a.bake(1, 2, key=False, pre=6, verbose=False); rec = a.frames[-1]; pc, Wc = a.rig.bone_world(rec, 'upperChest'); CI = (Matrix.Translation(pc) @ Wc.to_matrix().to_4x4()).inverted()
        for side, part in (('right', 'crest'), ('left', 'seat_ash')): H_ = CI @ a.palm_frame(rec['f'], side); hold(side, part, H_.to_translation() - H_.to_3x3().col[2] * .006, H_.to_3x3().col[2], H_.to_3x3().col[0])
    root = bpy.data.objects.new('bench_root', None); S.sc.collection.objects.link(root)
    for k, o in P.items(): o.parent = root; o.matrix_parent_inverse = Matrix(); o.matrix_basis = S.home[k]
    def ride(S_):
        f0 = a.frames[0]['f']
        def M(q): rec = a.frames[max(0, min(len(a.frames) - 1, q - f0))]; p, W = a.rig.bone_world(rec, 'upperChest'); return Matrix.Translation(p) @ W.to_matrix().to_4x4() @ REL
        key_matrix(root, M, S.range[0], S.range[1])
    S.after = getattr(S, 'after', []) + [ride, hinged, toes]
LEGS = dict(door=(136.0, .0), gate=(141.0, 17.85), ridge=(146.0, 19.6))                                          # shot: (film second, where on the path I am then)
class Soft:
    """a track of numbers without corners in it: every moment is the mean of the moments round it"""
    def __init__(s, t, sig): s.t, s.w = t, [(i, math.exp(-(i / sig) ** 2 / 2)) for i in range(-int(3 * sig), int(3 * sig) + 1)]; n = sum(w for _, w in s.w); s.w = [(i, w / n) for i, w in s.w]
    def at(s, q, upto=None): L = [(s.t.at(q + i), w) for i, w in s.w]; return {k: sum(d[k] * w for d, w in L) for k in L[0][0]}
    def to(s, *a, **k): s.t.to(*a, **k); return s
def steered(a, turn, aside):
    """my way with a turn of the whole body (degrees, + to my left) and a step aside (metres, to my right) laid over it"""
    base = a.rootp
    class Steer:
        def at(s_, q, upto=None): r = dict(base.at(q)); r['yaw'] += turn.at(q); w = Matrix.Rotation(r['yaw'] * D2R, 2) @ Vector((-1, 0)); r['x'] += w.x * aside.at(q); r['y'] += w.y * aside.at(q); return r
    a.rootp = Steer()
OPEN = 105.0                                                                                                  # how far the shed's door stands open once I have gone through (deg): there the bank of cleared snow holds it
class Leaf:
    """the door's angle: it stands as I left it when I came back for the bench; in passing the end of the bench takes it along, it swings on by itself and comes to rest at OPEN"""
    def __init__(s, S, start): s.S, s.start, s.T = S, start, None
    def build(s):
        S, a = s.S, s.S.a; f0, f1 = S.range; R = (Matrix.Translation((13, 27, 0)) @ Matrix.Rotation(-.4487233, 4, 'Z')).inverted(); P = []
        for k in ('crest', 'seat_ash', 'seat_walnut'): V = bpy.data.objects[k].data.vertices; P += [S.home[k] @ V[i].co for i in range(0, len(V), max(1, len(V) // 4000))]
        P = np.array([p[:] for p in P if p.x > .60]); need = []
        for f in range(f0, f1 + 1):                                                                            # the least angle at which nothing of the bench's front end is in the leaf (hinge line u -2.10, v -2.23; the planks' inner face 2 cm before it)
            M = np.array(R @ a._frame_matrix('chest', f, a.frames[f - a.frames[0]['f']]) @ S.rel); q = P @ M[:3, :3].T + M[:3, 3]; q = q[(q[:, 2] > -1.61) & (q[:, 2] < .285)]; u, v = q[:, 0] + 2.10, q[:, 1] + 2.23; r = np.hypot(u, v); k = (r > .021) & (r < .96); need.append(float((np.degrees(np.arctan2(-v[k], u[k])) + np.degrees(np.arcsin(.0200 / r[k]))).max()) if k.any() else -9.0)
        x, w, T, free = s.start, 0.0, [], False
        for i, n in enumerate(need):
            if not free:
                if n > x: w = max(w, n - x); x = n
                elif w > 0: free = True; i0, x0, w0 = i - 1, x, max(w, 1.6); D_ = max(1.0, OPEN - x0)
            if free: t = min(i - i0, 2 * D_ / w0); x = max(n, x0 + w0 * t - (w0 * t) ** 2 / (4 * D_))         # an even braking: it loses its swing to the hinges
            T.append(x)
        s.T = T; s.need = need; print('NOTE the leaf: touched at frame', next((f0 + i for i, n in enumerate(need) if n > s.start), None), 'let go at', f0 + i0 if free else None, 'at', round(x0, 1) if free else None, 'turning', round(w0 * 24) if free else None, 'deg/s, at rest', round(T[-1], 1), flush=True)
    def __call__(s, q):
        if s.T is None: s.build()
        return s.T[max(0, min(len(s.T) - 1, int(round(q)) - s.S.range[0]))]
def door(S):
    """136 - 141 s: the door stands open on blue snow; I go through, bench on my shoulder, ducking under the lintel; the bench's end brushes the leaf, which swings on and rests; up the path"""
    a = S.a; f = F; f0, f1 = f(136.0), f(141.0) - 1; pre = Path(np.concatenate([[PATH.P[0] + (PATH.P[0] - PATH.at(1.0)) * k for k in (1.9, 1.2, .6)], PATH.P])); a.place(0, 0, 0); shouldered(S, a); S.steps_made = []; s = walk(a, pre, 1.15, f0 + 8, f1, prints=S.steps_made); S.range = (f0, f1); a.feet['right'].over = {f0 + 40: .15}      # the first step out goes over the doorsill
    turn = Track(-14.0); turn.to(f0 + 23, 0.0, 17, 'io').to(f0 + 42, 14.0, 18, 'io').to(f0 + 68, 0.0, 19, 'io'); aside = Track(.037); aside.to(f0 + 68, 0.0, 18, 'io')       # the doorway is 96 cm wide, the bench 87: its legs go right first, then I swing its tail through
    steered(a, turn, aside)
    R = PATH.dir(.4); a.look(1, lambda q: (pre.at(s(q) + 6).x, pre.at(s(q) + 6).y, ground(*pre.at(s(q) + 6)) + 1.4)); a.headadd.v0.update(roll=0)
    duck = lambda q: math.exp(-((s(q) - 1.80) / 1.05) ** 4)
    def dk(q, st): st['hips']['z'] -= .045 * duck(q) + .016; st['hips']['pitch'] += 2 * duck(q); st['spine']['pitch'] += 1.5 * duck(q)
    a.extra.append(dk); S.sw = sw = Leaf(S, 84.0); S.props = [] if S.real else [('shed_door', lambda q: S.door0 @ Matrix.Rotation(-sw(q) * D2R, 4, 'Z') @ Matrix.Translation((.47, 0, 0)))]
    p = pre.at(-0.0); d = pre.dir(.3); side = Vector((-d.y, d.x)); cp = p - d * .55 + side * .28; c = Cam(S.sc, (cp.x, cp.y, ground(*PATH.P[0]) + 1.28), (pre.at(5).x, pre.at(5).y, ground(*pre.at(5)) + 1.15), 28, 3.5, focus=lambda q: (pre.at(s(q)).x, pre.at(s(q)).y, ground(*pre.at(s(q))) + 1.4), breath=.004).to(f1, pos=(cp.x + d.x * .35, cp.y + d.y * .35, ground(*PATH.P[0]) + 1.32), dur=112)
    S.cams = [(f0, f1, c)]
def halt(S, a, s, at_, hold, soft=8):
    """I stand still for a moment. From frame at_ on the clock of my walk runs down within `soft` frames, stands for `hold` and starts again: path, feet, sway and prints only wait, soft + hold frames in all (a multiple of 16: the steps after it still
    land on the beat). While I stand, the foot in front lies flat and the heel behind is down. -> s(q), where I am on the path now"""
    g = lambda u: (lambda x: x * x * (3 - 2 * x))(max(0.0, min(1.0, u))); env = lambda q: g((q - at_) / soft) * (1 - g((q - at_ - soft - hold) / soft)); T = at_ + np.arange(8 * 900) / 8; W = at_ + np.concatenate([[0], np.cumsum([(1 - env(t + 1 / 16)) / 8 for t in T[:-1]])]); w = lambda q: float(np.interp(q, T, W)) if q > at_ else q; stand = w(at_ + soft + hold / 2)
    class Wait:
        def __init__(o, t, d=0.0): o.t, o.d = t, d
        def __getattr__(o, k): return getattr(o.t, k)
        def at(o, q, upto=None): return o.t.at(w(q) + o.d * env(q))
    last = {sd: max(k[0] for k in t.steps if k[0] <= stand) for sd, t in a.feet.items()}; front = max(last, key=last.get); a.rootp = Wait(a.rootp); a.feet = {sd: Wait(t, 5.0 if sd == front else -4.0) for sd, t in a.feet.items()}; b = a.extra.pop(); a.extra.append(lambda q, st: b(w(q), st)); S.steps_made[:] = [(*p[:5], int(math.ceil(np.interp(p[5], W, T) - .02)) if p[5] > at_ else p[5]) for p in S.steps_made]; return lambda q: s(w(q))
def gate(S):
    """141 - 146 s: low by the gatepost: the stone looks both ways; I come up the path, stop, bow to it, and go by"""
    a = S.a; f = F; f0, f1 = f(141.0), f(146.0) - 1; a.place(0, 0, 0); shouldered(S, a); S.steps_made = []; s = walk(a, PATH, LEGS['gate'][1] - 1.6, f0, f1, 'left', prints=S.steps_made); S.range = (f0, f1); hm = Vector((4.61, 8.38, 1.12)); s = halt(S, a, s, f0 + 13, 24)
    turn = Track(5.0); turn.to(f(141.6), 16.0, 14, 'io').to(f(142.15), 19.0, 13, 'io').to(f(144.25), 0.0, 22, 'io'); steered(a, turn, Track(.04))                       # who carries a bench on his shoulder looks to that side with his whole body: past the end of the seat I see the stone's face, and it sees mine. By the gate I walk straight again
    ahead = lambda q: (PATH.at(s(q) + 5.5).x, PATH.at(s(q) + 5.5).y, ground(*PATH.at(s(q) + 5.5)) + 1.3); a.look(1, ahead); a.look(f(141.25), hm); a.look(f(143.45), ahead); a.petals.to(f(141.65), crown('curious', **EARS), 9); a.face.to(f(141.8), dict(relaxed=.3, happy=.15), 10); a.blink(f(141.2), f(144.9)); dn, up = f(142.36), f(142.66)                    # the bow: down in half a second, a breath, up again slowly; my eyes close on the way down
    a.headadd.to(dn, dict(pitch=46), 14, 'io').to(up + 16, dict(pitch=0), 16, 'io'); a.spine.to(dn + 1, dict(pitch=16), 15, 'io').to(up + 16, dict(pitch=7), 17, 'io'); a.hips.to(dn + 1, dict(pitch=8, y=-.025), 15, 'io').to(up + 16, dict(pitch=3, y=0), 17, 'io'); a.face.to(dn - 1, dict(blink=1.0), 7, 'io').to(up + 9, dict(blink=0.0), 6, 'io'); a.petals.to(dn + 8, crown(16, **EARS), 11, 'io').to(up + 25, crown('curious', **EARS), 15, 'io')       # (the crown swings after the head)
    me_ = lambda t: lambda_pt(PATH.at(s(f(t))), 1.35); g = ground(2.15, 5.55); c = Cam(S.sc, (2.15, 5.55, g + .98), (4.12, 8.75, 1.02), 42, 2.8, focus=lambda q: hm, breath=.003).focus(f(141.35), hm, 4).focus(f(141.95), me_(142.2), 13).focus(f(143.9), me_(143.9), 18).focus(f(145.4), lambda_pt(PATH.at(s(f(145.4))), 1.35), 48).to(f1, pos=(2.05, 5.40, g + 1.00), at=(3.86, 8.35, 1.16), dur=110)
    S.cams = [(f0, f1, c)]; S.s = s
def lambda_pt(p, h): return (p.x, p.y, ground(p.x, p.y) + h)
def ridge(S):
    """146 - 153 s: far off, tiny, from the lit house to the tree along the white crest under the stars, my shadow before me and my prints behind me (from this height the ground is seen, not only its edge)"""
    a = S.a; f = F; f0, f1 = f(146.0), f(153.0) - 1; a.place(0, 0, 0); shouldered(S, a); S.steps_made = []; s = walk(a, PATH, LEGS['ridge'][1], f0, f1, prints=S.steps_made); S.range = (f0, f1); a.look(1, lambda q: (PATH.at(min(PATH.L, s(q) + 5)).x, PATH.at(min(PATH.L, s(q) + 5)).y, ground(*PATH.at(min(PATH.L, s(q) + 5))) + 1.3))
    c = Cam(S.sc, (-38, 6, 5.2), (0, 11.2, 2.3), 50, None, breath=.02).to(f1, at=(0, 9.8, 2.3), dur=168); S.cams = [(f0, f1, c)]
MEX = -.38                                                                                                    # my end of the bench
def seated(S, a, x=MEX):
    """sitting: hips on the wood, feet flat in the snow, hands in my lap"""
    a.place(x, -.50, 0); g = {sd: ground(x + m * .13, -.56) - .03 for sd, m in (('left', 1), ('right', -1))}
    for sd, m in (('left', 1), ('right', -1)): a.feet[sd].v0 = dict(x=x + m * .13, y=-.56, z=g[sd], yaw=m * 9, pitch=0.0)
    a.hips.v0.update(y=-.47, z=-.385, pitch=-3); a.spine.v0.update(pitch=5); a.petals.v0 = crown('neutral'); S.lap = {}
    for sd, m in (('left', 1), ('right', -1)): p = on('hips', (m * .093, -.300, .075), palm=(-m * .25, .10, -1), fingers=(-m * .50, -.86, -.10)); S.lap[sd] = p; a.handp[sd].v0 = p; a.curls[sd].v0 = HANDS['relax']
    return a
def the_bench(S, M=None): B.bench_at(S, M or Matrix(), B.BENCH)
def setdown(S):
    """153 - 160 s: the bench goes down into the snow; I square it by a finger's width; I go round it; I sit"""
    a = S.a; f = F; f0, f1 = f(153.0), f(160.0) - 1; g0 = ground(0, .80); a.place(0, .80, 0, z=g0 - .035)
    M = Move(TR(0, -.02, .20, rx=-6, rz=1.2)); M.to(f(154.25), TR(.025, .012, 0, rz=1.6), 27, 'io').to(f(155.15), TR(.025, .012, 0, rz=1.6), 6).to(f(155.42), TR(-.004, .004, 0, rz=-.5), 6, 'io').to(f(155.75), TR(0, 0, 0), 5, 'io'); S.down = f(154.25); the_bench(S, M)
    from acting import grip
    cw = bpy.data.objects['crest']; H_ = Matrix.LocRotScale(cw.location, cw.rotation_euler if cw.rotation_mode != 'QUATERNION' else cw.rotation_quaternion, cw.scale)
    for sd, m in (('left', 1), ('right', -1)):                                                               # a clamp round the rail: the palm on top, the fingers flat down its front, the thumb down its back (angles found by search against the real wood)
        pn, fn_ = Vector((0, .12, -1)), Vector((-m * .06, -1, -.12)); q, c = grip(a, sd, cw, (m * .24, .290, .93), pn, fn_, matrix=H_, thumb=(50, 60, 0, 20)); a.handp[sd].v0 = on(M, q, palm=pn, fingers=fn_); a.curls[sd].v0 = c; a.swivel[sd].v0 = -30.0; a.swivel[sd].to(f(156.35), 0.0, 12, 'io')          # elbows low, the way one carries something heavy
    a.hips.v0.update(y=.02, pitch=3, z=-.04); a.spine.v0.update(pitch=3); a.hips.to(f(154.25), dict(y=.10, pitch=21, z=-.09), 29, 'io'); a.spine.to(f(154.25), dict(pitch=18), 29, 'io'); a.petals.v0 = crown('thinking')
    a.look(1, (0, .1, .45)); a.look(f(154.7), (-.6, 0, .3)); a.look(f(155.0), (.55, 0, .3)); a.look(f(155.7), (0, -.1, .45)); a.blink(f(154.3), f(155.85))
    a.hips.to(f(156.3), dict(y=0, pitch=2, z=-.03), 14); a.spine.to(f(156.3), dict(pitch=4), 14); a.face.to(f(156.1), dict(happy=.3), 8)
    # round my end of the bench: I turn, and each foot keeps to its own side of the way. (landing, foot, place, toes, round what stands in its way, frames in the air, lift)
    ST = [(f(156.35), 'right', (-.40, .905), -62, (0, 0), 10, .10), (f(156.85), 'left', (-.77, .61), -45, (0, 0), 10, .11), (f(157.35), 'right', (-1.24, .31), -30, (-.07, .11), 10, .11), (f(157.85), 'left', (-1.06, -.13), 16, (-.10, 0), 10, .10),
          (f(158.30), 'right', (-.88, -.70), 26, (-.18, -.03), 9, .10), (f(158.72), 'left', (MEX + .13, -.56), 9, (-.115, -.135), 9, .10), (f(159.00), 'right', (MEX - .13, -.56), -9, (0, 0), 6, .06)]
    R = Round(a, (0, .80), ST, [(f(155.95), 0), (f(156.35), -48), (f(156.85), -52), (f(157.35), -22), (f(157.85), 12), (f(158.30), 40), (f(158.72), 16), (f(159.05), 0)], (MEX, -.50), .035); zr = lambda q: (g0 - .035) * (1 - _mj((q - f(156.4)) / (f(158.8) - f(156.4)))); at_ = R.at; a.rootp = type('Way', (), dict(at=lambda s_, q, upto=None: dict(at_(q), z=zr(q))))(); a.extra.append(R.body); a.extra.append(lambda q, st: setattr(a, 'keep_clear', not f(156.75) < q < f(158.95)))             # while my arms swing they are led past my hips by hand; the solver's own dodging made the forearm flick
    # sitting down: the back bends forward, the hips go back and down onto the wood (159.5: it creaks), then I come upright
    a.hips.to(f(159.10), dict(pitch=20), 11, 'io').to(f(159.60), dict(y=-.47, z=-.380), 19, 'io').to(f(159.60), dict(pitch=2), 11, 'io').to(f(159.93), dict(pitch=-3), 8, 'io'); a.spine.to(f(159.10), dict(pitch=13), 11, 'io').to(f(159.46), dict(pitch=22), 9, 'io').to(f(159.95), dict(pitch=5), 12, 'io')
    a.look(f(156.2), (-1.2, -.4, .3)); a.look(f(157.4), (-.3, -.3, .5)); a.look(f(158.5), (.3, -4, 1.0)); a.look(f(159.35), (-1.5, -60, 2)); a.petals.to(f(159.9), crown('neutral'), 14)
    # where my shoulders and thighs are all this time: the arms hang from the one and come to rest on the other
    held = {sd: a.handp[sd].v0 for sd in ('left', 'right')}; a.bake(f(155.8), f1, key=False, pre=2, verbose=False); SH, TH = {'left': {}, 'right': {}}, {'left': {}, 'right': {}}
    for rec in a.frames:
        fw = a.rig.bone_world(rec, 'upperChest')[1] @ Vector((0, -1, 0)); yw = math.atan2(fw.x, -fw.y)
        for sd in TH: p, W = a.rig.bone_world(rec, sd + 'UpperLeg'); TH[sd][rec['f']] = Matrix.Translation(p) @ W.to_matrix().to_4x4(); SH[sd][rec['f']] = Matrix.Translation(a.rig.bone_world(rec, sd + 'UpperArm')[0]) @ Matrix.Rotation(yw, 4, 'Z')
    lo, hi_ = min(TH['left']), max(TH['left']); rides = lambda D, sd: (lambda q: D[sd][max(lo, min(hi_, int(round(q))))])
    for sd, m in (('left', 1), ('right', -1)):
        A_ = [Vector(a.H[sd + k]) for k in ('UpperArm', 'LowerArm', 'Hand')]; ln = .945 * ((A_[1] - A_[0]).length + (A_[2] - A_[1]).length) + a.hm[sd].palm_centre.length; swing = lambda deg, out=.095, sd=sd, m=m, ln=ln: on(rides(SH, sd), Vector((m * out / ln, -math.sin(deg * D2R), -math.cos(deg * D2R))).normalized() * ln, palm=(-m * .95, .25, 0), fingers=(m * .01, -math.sin((deg + 18) * D2R), -math.cos((deg + 18) * D2R)))
        h_ = held[sd]; op = dict(HANDS['open'], Thumb=a.curls[sd].v0['Thumb']); a.fingers(sd, f(155.92), op, 4); a.hand(sd, f(156.12), on(M, h_.pos + Vector((m * .01, .070, .080)), palm=h_.palm, fingers=(-m * .06, -1, .10)), 5); a.fingers(sd, f(156.25), 'open', 5); a.hand(sd, f(156.31), on(rides(SH, sd), (m * .10, -.29, -.27), palm=(-m * .25, .05, -1), fingers=(0, -1, .02)), 6); a.hand(sd, f(156.52), swing(30, .13), 6); a.fingers(sd, f(156.75), 'relax', 9)      # let go: the fingers open, the palms come up off the wood, the arms fall to my sides
        for t, st, *_r in ST[1:-1]:                                                                          # and swing against the legs, always a little in front of me (the elbow turns outwards as soon as the hand is behind); on the long steps round the corner the right thigh comes out to the side, and that arm hangs wider and quieter
            a.hand(sd, t, swing(4 if st == sd else 15 if t > f(158) or sd == 'right' else 5, (.105 if t < f(157) else .070 if t < f(158) else .130) if sd == 'left' else .130) if sd == 'left' or t < f(157.6) else swing(8 if f(158.1) < t < f(158.5) else 12, .155), 11, 'io')
        a.hand(sd, f(159.00), swing(10), 7, 'io'); hp, kn = Vector(a.H[sd + 'UpperLeg']), Vector(a.H[sd + 'LowerLeg']); leg = lambda t, side, front, sd=sd, hp=hp, kn=kn, m=m: on(rides(TH, sd), (kn - hp) * t + Vector((m * side, -front, 0)), palm=(-m * .12, 1, 0), fingers=(-m * .22, 0, -1))
        a.hand(sd, f(159.22), leg(.74, .035, .155), 6, 'lin'); a.fingers(sd, f(159.30), curl((8, 10, 6), (9, 11, 6), (11, 12, 7), (13, 14, 8), (8, 8, 8, 8)), 8); a.hand(sd, f(159.42), leg(.64, .022, .112), 6); a.fingers(sd, f(159.95), 'relax', 10)
        a.hand(sd, f(159.95), on('hips', (m * .093, -.300, .075), palm=(-m * .25, .10, -1), fingers=(-m * .50, -.86, -.10)), 12, 'io')                    # my hands go down onto my thighs and end in my lap, where the next picture finds them
    if S.real:                                                                                               # the prints go where the feet go (only in this shot: the others were seen from the far side)
        import real; real.ROUND = real.ROUND[:4] + [(x, y, yw, sd, t) for t, sd, (x, y), yw, *_r in ST]
    c = Cam(S.sc, (-2.95, -2.15, 1.02), (-.10, .15, .755), 28.5, 3.2, focus=lambda q: (a.rootp.at(q)['x'], a.rootp.at(q)['y'], 1.0), breath=.004).to(f1, pos=(-2.75, -2.30, 1.02), at=(-.22, .02, .73), dur=160); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
BEHIND = ((0.0, 3.4, 1.35), (0, 0, .75), 35)
def alone(S):
    """160 - 168 s: THE MAIN PICTURE: from behind, me at one end of a bench for two, and the whole valley. I look at the empty place, then down into my lap; there the next picture finds me"""
    a = night.on_the_wood(seated(S, S.a)); f = F; the_bench(S); night.went_round(S); f0, f1 = f(160.0), f(168.0) - 1; a.look(1, (-6, -60, -8)); a.look(f(162.3), (14, -60, -10)); a.look(f(165.0), (.42, -.05, .50)); a.headadd.to(f(165.5), dict(roll=-4), 16).to(f(167.3), dict(roll=3), 16); a.look(f(166.75), (MEX, -.62, .55)); a.petals.to(f(165.3), crown('sad'), 18).to(f(167.65), crown('resting', p0=30, p6=30), 22); a.breath.v0 = 1.4
    c = Cam(S.sc, *BEHIND, None, breath=.0015).to(f1, pos=(0.0, 3.32, 1.34), dur=190); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
def snowface(S):
    """168 - 175 s: snow settles on me; I say the thing I can't prove. The first petal to face the sky has snow on it: it slides off when I lift them all"""
    a = night.on_the_wood(seated(S, S.a)); f = F; the_bench(S); f0, f1 = f(168.0), f(175.0) - 1; S.lifts = f(171.33); a.look(1, (MEX, -.62, .55)); a.look(f(170.6), (-1.2, -8, .9)); a.look(f(171.85), 'camera'); a.look(f(174.35), (-.6, -9, 1.6)); a.headadd.v0.update(roll=3); a.headadd.to(f(171.9), dict(roll=0), 12).to(f(173.0), dict(pitch=-2), 14); a.petals.v0 = crown('resting', p0=30, p6=30); a.petals.to(f(171.9), crown('listening'), 20).to(f(174.4), crown('neutral'), 14); a.face.v0 = dict(relaxed=.35); a.face.to(f(171.9), dict(relaxed=.12), 10).to(f(174.2), dict(happy=.28), 14); a.blink(f(169.4), f(170.5), f(171.75), f(173.2), f(174.3)); a.breath.v0 = 1.3
    c = Cam(S.sc, (-.02, -2.05, 1.12), (MEX, -.02, 1.24), 82, 2.0, focus=lambda q: (MEX, -.13, 1.25), breath=.002).to(f1, pos=(-.06, -1.86, 1.14), at=(MEX, -.02, 1.25), dur=165); S.cams = [(f0, f1, c)]; S.range = (f0, f1); a.camera = lambda q: c.pos(q)
STARS = ((.0, 3.9, .92), (0, 0, 1.62), 24)
def under_the_stars(S):
    """my part from the first star of the story to the last, 175 - 184 s; the time lapse goes on from where it ends. My head follows them: the door, the stranger on the road until the seat, the cup that comes from the door"""
    a = night.on_the_wood(seated(S, S.a)); f = F; the_bench(S); night.went_round(S); a.petals.v0 = crown('curious'); go = lambda t0, x0, t1, x1, z=20: (lambda q: (x0 + (x1 - x0) * EASE['io'](max(0.0, min(1.0, (q - f(t0)) / (f(t1) - f(t0))))), -40, z))
    a.look(1, (-13, -40, 22)); a.look(f(176.75), go(176.9, 13.5, 178.8, 3.0)); a.look(f(179.2), go(179.0, -7.5, 180.1, 1.0, 19)); a.look(f(182.6), (10, -40, 25)); a.spine.v0.update(pitch=-3); a.headadd.to(f(180.9), dict(roll=6), 20).to(f(183), dict(roll=-2), 20); return a
def stories(S):
    """175 - 184 s: from behind, lower: the stars above the valley join into figures; my head follows them"""
    under_the_stars(S); f0, f1 = F(175.0), F(184.0) - 1; c = Cam(S.sc, *STARS, None, breath=.001); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
def wheel(S):
    """184 - 192 s: hours go by in eight seconds: the stars wheel, the moon goes down, lamps go out in the valley, the snow grows on me. I begin as the last picture left me and sink very slowly"""
    a = under_the_stars(S); f = F; f0, f1 = f(184.0), f(192.0) - 1; u = lambda q, x, y: EASE['io'](max(0.0, min(1.0, (q - f(x)) / (f(y) - f(x))))); a.breath.to(f(185.2), .25, 28, 'io'); a.crown_life.to(f(185.2), .2, 28, 'io')
    a.look(f0, lambda q: tuple(Vector((10, -40, 25)).lerp(Vector((0, -40, 14)), u(q, 184.0, 187.0)).lerp(Vector((-4, -40, 4)), u(q, 186.2, 189.6)))); a.headadd.to(f(188.2), dict(pitch=7, roll=0), 60, 'io').to(f(191.0), dict(pitch=11, roll=3), 60, 'io'); a.petals.to(f(190.5), crown('resting'), 110, 'io'); a.spine.to(f(191), dict(pitch=9), 150, 'io'); a.face.to(f(190), dict(blink=1), 30)
    c = Cam(S.sc, *STARS, None, breath=.001); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
SHOTS = dict(door=door, gate=gate, ridge=ridge, setdown=setdown, alone=alone, snowface=snowface, stories=stories, wheel=wheel)
