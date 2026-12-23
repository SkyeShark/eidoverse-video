"""guest.py: the guest for a shot.   import sys; sys.path.insert(0, '<this folder>'); import guest
    me = guest.load(scene, 'near')                     the wrapped-up figure on the bench (collection GUEST), in the bench's own space: nothing to place. 'near' sits at x = +0.27, close enough
                                                       for the lean to reach me; 'figure' sits at +0.38. (The blanket lies on the curved crest rail of its own seat: don't slide them along the bench)
    hands = guest.load(scene, 'hands', at=(.38, 0, .445))   the mittens (collection GUEST_HANDS); at = the seat under the guest; they look along -Y
    guest.pose(hands, 'offer', f)                      a hold lands on frame f: rest, hold_pot, pour, offer, open. grip=Matrix moves what is held (rig space)
    guest.play(hands, 'mitt_give', f0, speed=1.0)      a performance's keys copied in from frame f0: mitt_pour_tea (128 frames), mitt_give (150), or g_sit, g_look_at_me, g_lean, g_sip on the figure
    guest.dial(me, f, lean=1.0, yaw=40, tip=-3)        the figure's dials land on frame f
    guest.breathe(me, f0, f1)                          in and out, and the smoke of it
    guest.sun(me); guest.tea(hands, K, pot)            the two shots, played on the film's clock (see their notes below); guest.air(me) after your own dials
    guest.hold(hands, cup, 'cup', f0, f1)              the cup (or 'pot') rides in the mittens over these frames; let go, it stays where it was, for my hands to take
    guest.eyes(me)                                     for the shot through their eyes: hides the figure's head, hat, arms, hands, breath and blanket (its edges would cross the hands); the coat over the knees stays.
                                                       The eyes are at EYES (world, on the bench at x = +0.38); load the hands with at=(.38, 0, .445) and both belong together
Everything is ordinary keys on the rig's own action: edit or delete them like any others."""
import os, math, json, bpy
from mathutils import Matrix, Quaternion, Vector
HERE = os.path.dirname(os.path.abspath(__file__)); FILES = dict(figure=('guest.blend', 'GUEST', 'guest_rig', 'g_'), near=('guest_near.blend', 'GUEST', 'guest_rig', 'g_'), hands=('hands.blend', 'GUEST_HANDS', 'guest_hands_rig', 'mitt_'))
def load(scene, what='figure', at=None):
    f, c, r, pre = FILES[what]
    with bpy.data.libraries.load(os.path.join(HERE, f), link=False) as (a, b): b.collections = [c]; b.actions = [n for n in a.actions if n.startswith(pre)]
    for x in b.actions: x.use_fake_user = True
    scene.collection.children.link(b.collections[0]); rig = next(o for o in b.collections[0].objects if o.type == 'ARMATURE')
    if at is not None: rig.location = at
    scene.render.hair_type = 'STRIP'; return rig
EYES = (.38, -.055, 1.175)
def eyes(rig, on=True):
    for o in rig.children_recursive:
        if any(o.name.startswith(q) for q in ('guest_head', 'guest_hat', 'guest_cowl', 'guest_pompom', 'guest_arm', 'guest_mitten', 'guest_breath', 'guest_blanket', 'guest_fringe', 'guest_body')): o.hide_render = o.hide_viewport = on
def curves(a): return [(cb, fc) for l in a.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
def _own(rig):
    ad = rig.animation_data_create(); a = ad.action
    if a is None or not a.name.startswith('shot_' + rig.name): ad.action = None; ad.action = bpy.data.actions.new('shot_' + rig.name)
    return ad.action
def play(rig, name, f0=1, speed=1.0, f_from=1):
    src = bpy.data.actions[name]; act = _own(rig)
    for _, fc in curves(src):
        t = act.fcurve_ensure_for_datablock(rig, fc.data_path, index=fc.array_index)
        for k in fc.keyframe_points:
            p = t.keyframe_points.insert(f0 + (k.co[0] - f_from) / speed, k.co[1], options={'FAST'}); p.interpolation = k.interpolation; p.easing = k.easing
        for m in fc.modifiers:
            if m.type == 'NOISE' and not len(t.modifiers): n = t.modifiers.new('NOISE'); n.strength, n.scale, n.phase, n.depth = m.strength, m.scale, m.phase, m.depth
        t.update()
    return f0 + (src.frame_range[1] - f_from) / speed
def pose(rig, name, f, grip=None, side=None):
    src = bpy.data.actions['mitt_' + name]; act = _own(rig); quat = {}
    for _, fc in curves(src):
        if side and f'_{side}"]' not in fc.data_path: continue                                                    # one mitten only
        v = fc.evaluate(1); t = act.fcurve_ensure_for_datablock(rig, fc.data_path, index=fc.array_index); quat.setdefault(fc.data_path, {})[fc.array_index] = (t, v)
    for path, ch in quat.items():
        s = 1.0
        if path.endswith('rotation_quaternion') and len(ch) == 4 and len(ch[0][0].keyframe_points): s = -1.0 if sum(ch[i][0].evaluate(f - .01) * ch[i][1] for i in range(4)) < 0 else 1.0                      # the short way round
        for t, v in ch.values(): t.keyframe_points.insert(f, v * s); t.update()
    if grip is not None: l, q, _ = _loc(rig, 'grip', Matrix(grip) @ rig.data.bones['grip'].matrix_local.to_3x3().to_4x4()).decompose(); _key(rig, f, 'pose.bones["grip"].location', l); _turn(rig, f, 'grip', q)
def dial(rig, f, **kw):
    act = _own(rig)
    for n, v in kw.items(): act.fcurve_ensure_for_datablock(rig, f'["{n}"]').keyframe_points.insert(f, float(v))
def breathe(rig, f0, f1, period=82, depth=1.0, smoke=True):
    f, k = f0, 0
    while f < f1:
        q = period * (1 + .09 * math.sin(k * 2.4 + f0)); dial(rig, f, breath=0.0); dial(rig, f + q * .42, breath=depth * (1 - .1 * (k % 3 == 1)))
        if smoke: puff(rig, f + q * .46, min(76, q * .92))
        f += q; k += 1
    dial(rig, f, breath=0.0)
def puff(rig, f, life=76):
    """one breath let out at frame f, gone `life` frames later"""
    c = _own(rig).fcurve_ensure_for_datablock(rig, '["puff"]')
    for x, v in ((f, 0.0), (f + life, 1.0)): k = c.keyframe_points.insert(x, v); k.interpolation = 'LINEAR' if v < .5 else 'CONSTANT'
def air(rig):
    """call it last: every breath stays in the air where it left the mouth, whatever the head does afterwards"""
    sc = bpy.context.scene; b = next(o for o in rig.children if o.name.startswith('guest_breath')); c = _own(rig).fcurve_ensure_for_datablock(rig, '["puff"]'); st = [k.co[0] for k in c.keyframe_points if k.co[1] < .5]; was = sc.frame_current; at = []
    if b.parent is None: return
    for f in st: sc.frame_set(int(round(f))); bpy.context.view_layer.update(); at.append((f, b.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()))
    b.parent = None; b.matrix_parent_inverse = Matrix.Identity(4); b.rotation_mode = 'XYZ'
    for f, m in at:
        b.location = m.to_translation(); z = m.to_euler().z; b.rotation_euler = (0, 0, z)
        for d in ('location', 'rotation_euler'): b.keyframe_insert(d, frame=f)
    for _, fc in curves(b.animation_data.action):
        for k in fc.keyframe_points: k.interpolation = 'CONSTANT'
    sc.frame_set(was)
def sun(rig, fr=lambda t: int(round(1 + 24 * t))):
    """THE LAST PICTURE (244 - 256 s), on the film's clock: a sip as the light comes, a look at me through my line about tomorrow, then the lean. Every dial is keyed; change any of them"""
    K = dict(sip=[(244.35, 0), (245.55, .84), (246.05, 1), (246.85, 1), (247.2, .92), (248.6, .03), (248.85, 0)],
             tip=[(243, 2.5), (245.4, 5), (246.1, -3), (246.85, -5.5), (247.5, 1), (248.7, 2), (249.5, -2.5), (251.5, -.5), (252.8, 4), (254.2, 5), (256.5, 3.5)],
             yaw=[(243, 0), (248.5, 1), (248.8, -1.5), (249.62, 41), (250.0, 42.5), (251.75, 41), (253.0, 11), (254.4, 6), (256.5, 7)],
             roll=[(248.5, 0), (249.7, 4), (251.7, 5.5), (252.7, 6.5), (254.2, 11), (256.5, 12)],
             lean=[(243, 0), (252.0, 0), (252.3, -.015), (253.75, .93), (254.3, 1), (256.5, .985)],
             breath=[(243, .2), (244.1, .85), (245.3, .1), (247.05, .15), (247.75, 1), (249.4, 0), (250.35, .75), (251.9, 0), (253.3, .35), (254.5, 1), (256.5, 0)])
    for d, ks in K.items():
        for t, v in ks: dial(rig, fr(t), **{d: v})
    for t in (240.9, 247.82, 251.0, 254.55): puff(rig, fr(t), 74)
    air(rig)
def hold(rig, ob, what='cup', f0=None, f1=None):
    """ob's own origin sits on the socket: the foot's middle, as the tea things are made"""
    c = ob.constraints.new('CHILD_OF'); c.name = 'in the mittens'; c.target = rig; c.subtarget = 'cup' if 'cup' in rig.data.bones and 'socket_cup' not in rig.data.bones else 'socket_' + what; c.inverse_matrix = Matrix.Identity(4); loc = ob.location.copy(); rot = ob.rotation_euler.copy()
    if f0 is None: ob.location = (0, 0, 0); ob.rotation_euler = (0, 0, 0); return c
    for f, i in ((f0 - 1, 0.), (f0, 1.), (f1, 1.), (f1 + 1, 0.)): c.influence = i; c.keyframe_insert('influence', frame=f)
    for f, l, r in ((f0 - 1, loc, rot), (f0, (0, 0, 0), (0, 0, 0)), (f1, (0, 0, 0), (0, 0, 0))): ob.location = l; ob.rotation_euler = r; ob.keyframe_insert('location', frame=f); ob.keyframe_insert('rotation_euler', frame=f)
    sc = bpy.context.scene; was = sc.frame_current; sc.frame_set(int(f1)); bpy.context.view_layer.update(); m = rig.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = m.matrix_world @ m.pose.bones[c.subtarget].matrix; ob.location, ob.rotation_euler = m.to_translation(), m.to_euler()          # let go: it stays in the air where it was, for another hand
    ob.keyframe_insert('location', frame=f1 + 1); ob.keyframe_insert('rotation_euler', frame=f1 + 1); sc.frame_set(was); return c

# ------------------------------------------------------------------------------------------------ the arms behind the mittens, and the shot with the tea
_H = None
def holds():
    global _H
    if _H is None: _H = {k: {q: Matrix(m) for q, m in v.items()} for k, v in json.load(open(os.path.join(HERE, 'holds.json'))).items()}
    return _H
def _ik(a, c, l1, l2, pole):
    d = c - a; L = min(d.length, (l1 + l2) * .995); d.normalize(); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); p = pole - d * pole.dot(d); p.normalize(); return a + d * x + p * math.sqrt(max(l1 * l1 - x * x, 1e-8))
def _key(rig, f, path, vals, interp=None):
    act = _own(rig)
    for i, v in enumerate(vals):
        k = act.fcurve_ensure_for_datablock(rig, path, index=i).keyframe_points.insert(f, v)
        if interp: k.interpolation = interp
def _turn(rig, f, bone, q):
    act = _own(rig); c = [act.fcurve_ensure_for_datablock(rig, f'pose.bones["{bone}"].rotation_quaternion', index=i) for i in range(4)]; s = -1.0 if len(c[0].keyframe_points) and sum(c[i].evaluate(f - .01) * q[i] for i in range(4)) < 0 else 1.0
    for i in range(4): c[i].keyframe_points.insert(f, q[i] * s)
def _loc(rig, bone, m, parent=None):
    """armature-space matrix -> the bone's own location and rotation. parent: where its parent is (armature space); None = at rest"""
    b = rig.data.bones[bone]; return (b.parent.matrix_local.inverted() @ b.matrix_local).inverted() @ (parent or b.parent.matrix_local).inverted() @ m
def _at(rig, bone, f, parent=None):
    """the bone in armature space at frame f, read from its curves"""
    act = _own(rig); ev = lambda p, n: [act.fcurve_ensure_for_datablock(rig, f'pose.bones["{bone}"].{p}', index=i).evaluate(f) for i in range(n)]; b = rig.data.bones[bone]; q = Quaternion(ev('rotation_quaternion', 4)); q.normalize(); return (parent or b.parent.matrix_local) @ b.parent.matrix_local.inverted() @ b.matrix_local @ Matrix.LocRotScale(Vector(ev('location', 3)), q, None)
def place(rig, f, hold, at, yaw=None, body=None, elbows=None, blend=None, side=None):
    """THE MITTENS, ANYWHERE: the hold `hold` lands on frame f with what is held at `at` (WORLD: a Matrix or a place). yaw: which way the hands point, degrees to the right of the bench's forward (-Y);
    None = from the body to the cup. The elbows are found from the shoulders (body: how far they have turned to the right; the shoulders come along when the reach is long).
    elbows: dict(L=(x, y, z), R=..., mix=1.0) in the world, when you know better (mix: how far from the found place to yours). blend=('open', .3): part of the way to another hold. side='R': that mitten alone (the other stays with the grip)"""
    L = Matrix.Translation(rig.location).inverted() @ (at if isinstance(at, Matrix) else Matrix.Translation(at)); p = L.to_translation(); sides = side or 'LR'
    if yaw is None: yaw = math.degrees(math.atan2(-p.x, max(.05, -p.y)))
    Gm = Matrix.LocRotScale(p, L.to_quaternion(), None) @ Matrix.Rotation(math.radians(-yaw), 4, 'Z'); H = holds()[hold]; act = _own(rig); pose(rig, hold, f, None if side else Gm, side)
    if blend:
        h2, u = blend; src = {(c.data_path, c.array_index): c.evaluate(1) for _, c in curves(bpy.data.actions['mitt_' + h2])}
        for _, c in curves(act):
            if any(f'_{q}"]' in c.data_path for q in sides) and 'elbow' not in c.data_path:
                v = src.get((c.data_path, c.array_index))
                if v is not None: c.keyframe_points.insert(f, c.evaluate(f) * (1 - u) + v * u)
        H = {k: Matrix([[H[k][i][j] * (1 - u) + holds()[h2][k][i][j] * u for j in range(4)] for i in range(4)]) for k in 'LR'}
    if side:                                                                                                                   # the hand hangs from the grip: undo wherever the grip is now
        g = rig.data.bones['grip']; b = rig.data.bones['hand_' + side]; here = _at(rig, 'hand_' + side, f, Gm @ g.matrix_local.to_3x3().to_4x4()); l, q, _ = _loc(rig, 'hand_' + side, here, _at(rig, 'grip', f)).decompose(); _key(rig, f, f'pose.bones["hand_{side}"].location', l); _turn(rig, f, 'hand_' + side, q)
    by = yaw * .7 if body is None else body; R = Matrix.Rotation(math.radians(-by), 3, 'Z'); W = {s: (Gm @ H[s]).to_translation() for s in sides}; mid = sum(W.values(), Vector()) / len(W); c = Vector((0, .045, .510)); S = {s: c + R @ Vector((m * .160, 0, 0)) for s, m in (('L', 1), ('R', -1)) if s in sides}
    for _ in range(12):                                                                          # a long reach brings the shoulders along
        far = max((W[s] - S[s]).length for s in sides) - .515
        if far <= 0: break
        d = (mid - c).normalized() * far * .6; S = {s: v + d for s, v in S.items()}; c += d
    for s, m in (('L', 1), ('R', -1)):
        if s not in sides: continue
        E = _ik(S[s], W[s], .262, .285, R @ Vector((m * .75, .30, -1.0)))
        if elbows and s in elbows: E = E.lerp(Vector(elbows[s]) - rig.location, elbows.get('mix', 1.0))
        _key(rig, f, f'pose.bones["elbow_{s}"].location', _loc(rig, 'elbow_' + s, Matrix.Translation(E) @ rig.data.bones['elbow_' + s].matrix_local.to_3x3().to_4x4()).to_translation())
    return Gm
LIP = Vector((.1200, 0, .0893))                                                                                       # the teapot's lip in its own frame
def pot_over(cup, tilt=60.0, spout=(-.342, .940), lift=0.0, hold='hold_pot_l', height=.062, speed=.55):
    """the pot tipped `tilt` degrees (it pours from 58), its lip where the stream falls into the middle of the cup that stands at `cup`, the spout pointing along `spout` (x, y).
    -> (the grip's frame, the pot's own matrix), world"""
    a = math.radians(max(tilt, 58.0) - 20); vx, vz = math.cos(a) * speed, -math.sin(a) * speed; t = (vz + math.sqrt(vz * vz + 2 * 9.81 * (height + .030))) / 9.81; d = Vector((spout[0], spout[1], 0)).normalized()
    P = Matrix.Translation(Vector(cup) - d * vx * t + Vector((0, 0, .072 + height + lift))) @ Matrix.Rotation(math.atan2(d.y, d.x), 4, 'Z') @ Matrix.Rotation(math.radians(tilt), 4, 'Y') @ Matrix.Translation(-LIP); return P @ holds()[hold]['prop'].inverted(), P
def tea(rig, K, pot=None, fr=lambda t: int(round(1 + 24 * t)), pour=(228.35, 230.25), away=231.05, back=231.85, give=234.02, gone=235.3, lap=(.36, -.26, .640), spout=(-.342, .940), lid=False, elbows=None):
    """THE SHOT WITH THE TEA (228 - 236 s). The left mitten pours, the right one steadies the cup (lid=True: it holds the lid instead); the pot goes to the lap, out of sight; the left comes back,
    both carry the cup along K (frame -> the cup's world matrix; it should not move before `back`), and let go of it at `give`. pour: when the tea runs.
    Returns pot_at(frame) -> the pot's world matrix, for the stream; the pot itself is held here when `pot` is given."""
    f = fr; cup = K(f(228.0)).to_translation(); hold = 'hold_pot_l'; Hp = holds()[hold]['prop']; EL = elbows or dict(L=(.335, -.30, .93), R=(.345, .125, .735)); one = None if lid else 'L'
    keys = [(227.4, 16., .030), (228.0, 45., .010), (pour[0] - .05, 57.5, .0), (pour[0] + .35, 60., .0), (pour[1] - .25, 63., .003), (pour[1] + .20, 34., .010), (pour[1] + .42, 6., .028), (pour[1] + .55, -3., .036)]
    for t, tp, up in keys: u = min(1.0, tp / 58.0); _grip(rig, f(t), hold, pot_over(cup, tp, spout, up)[0], 42, {'L': Vector(EL['L']) * u + (Vector(EL['L']) + Vector((.055, .03, -.10))) * (1 - u), 'R': Vector(EL['R'])}, one)
    a = math.atan2(spout[1], spout[0]); _grip(rig, f(away), hold, Matrix.Translation(lap) @ Matrix.Rotation(a, 4, 'Z') @ Hp.inverted(), 25, None, one)
    yw = lambda q: 58.0 + 16.0 * min(1, max(0, (q - f(back)) / (f(give) - f(back)))); C0 = K(f(back)).to_translation()
    over = Vector((.335, -.165, .815)); R0 = Vector(EL['R'])                                                                                     # the left arm comes back over the knee, not through it
    if lid: place(rig, f(away) + 7, 'open', Vector(lap) * .5 + C0 * .5 + Vector((0, 0, .05)), 55, blend=('offer', .45), side='R'); place(rig, f(back) - 3, 'open', C0, 58, blend=('offer', .2), side='R')
    else: [place(rig, q, 'offer', cup, yw(0), None, {'R': R0}, side='R') for q in range(f(227.4), f(back) - 1)]                                     # on the cup from the first frame, whatever the pot does
    # the grip passes from the pot to the cup while the left hand travels
    place(rig, f(away) + 7, 'open', Vector(lap) * .55 + C0 * .45 + Vector((.04, -.05, .11)), 50, None, {'L': over + Vector((.05, -.03, .02))}, ('offer', .35), 'L'); q = f(back) - 1; q0 = q
    mix = lambda k: 1.0 - (lambda u: u * u * (3 - 2 * u))(min(1.0, max(0.0, (k - q0) / 22.0))); LOW = dict(L=Vector((.355, .040, -.105)), R=Vector((.305, .185, -.130)))                                  # later the arms come up from below, so that mine can reach over them (from the cup)
    def el(k):
        if k < f(232.35): return dict(L=over + Vector((0, 0, .02)) * (1 - mix(k)), R=R0, mix=mix(k))
        c_ = K(min(k, f(give))).to_translation(); u = min(1.0, (k - f(232.35)) / (f(233.35) - f(232.35))); return dict(L=c_ + LOW['L'], R=c_ + LOW['R'], mix=u * u * (3 - 2 * u))
    place(rig, q, 'offer', C0, yw(q), None, el(q))
    if not lid: [place(rig, k, 'offer', cup, yw(0), None, {'R': R0}, side='R') for k in range(f(away), q)]
    place(rig, q - 5, 'open', C0 + Vector((.012, -.016, .010)), yw(q), None, {'L': over}, ('offer', .12), 'L'); q += 2
    while q < f(give) - 2: place(rig, q, 'offer', K(q).to_translation(), yw(q), None, el(q)); q += 2 if q < q0 + 24 else 4
    # letting go, one hand after the other: the left first (that is where my own left hand comes in), then the right
    g = f(give); out = Vector((.03, -.045, -.012)); place(rig, g, 'offer', K(g).to_translation(), yw(g), None, el(g)); place(rig, g + 5, 'offer', K(g + 5).to_translation(), yw(g), None, el(g)); place(rig, g + 5, 'open', K(g + 5).to_translation() + out, yw(g), None, el(g), ('offer', .15), 'L')
    e = g + 10; Ke = K(e).to_translation(); bk = Ke + (rig.location + Vector((0, 0, .30)) - Ke) * .42; low = dict(el(e), mix=.7); place(rig, e, 'open', Ke, yw(e), None, el(e), ('offer', .12)); place(rig, e, 'open', Ke + out * 1.8, yw(e), None, el(e), None, 'L')
    place(rig, e + 7, 'open', Ke.lerp(bk, .28) - Vector((0, 0, .03)), yw(e), None, low); place(rig, f(gone), 'open', bk - Vector((0, 0, .04)), 62)
    pot_at = lambda q: Matrix.Translation(rig.location) @ _at(rig, 'grip', q) @ rig.data.bones['grip'].matrix_local.to_3x3().to_4x4().inverted() @ Hp
    if pot is not None: hold_(rig, pot, 'pot', f(228.0) - 12, f(away))
    return pot_at
def _grip(rig, f, name, g, body, elbows=None, side=None):
    """a hold with its grip frame given whole (world); side: only that mitten goes with it"""
    p = g.to_translation(); q = g.to_quaternion(); fw = q @ Vector((0, -1, 0)); yaw = math.degrees(math.atan2(-fw.x, -fw.y)); m = Matrix.LocRotScale(p, q @ Matrix.Rotation(math.radians(yaw), 3, 'Z').to_quaternion(), None)
    if side: L = Matrix.Translation(rig.location).inverted() @ g; l, r, _ = _loc(rig, 'grip', L @ rig.data.bones['grip'].matrix_local.to_3x3().to_4x4()).decompose(); _key(rig, f, 'pose.bones["grip"].location', l); _turn(rig, f, 'grip', r); _key(rig, f, 'pose.bones["socket_pot"].location', _loc(rig, 'socket_pot', _pot_rest(rig, L, name), _at(rig, 'grip', f)).to_translation()); _turn(rig, f, 'socket_pot', _loc(rig, 'socket_pot', _pot_rest(rig, L, name), _at(rig, 'grip', f)).to_quaternion())
    return place(rig, f, name, m, yaw, body, elbows, None, side)
def _pot_rest(rig, L, name): return L @ holds()[name]['prop']                                                             # the pot's socket: its axes are the pot's own
hold_ = hold
