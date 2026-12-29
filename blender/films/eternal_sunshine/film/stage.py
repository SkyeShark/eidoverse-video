"""the stage every shot is played on: my body, a camera held by a hand, props that ride paths, one shot = one scene.
    S = Shot('sand'); S.f('n19') -> frame of a moment of the clock, S.f(3.5) -> frame 3.5 s into the shot; S.f0, S.f1 first and last frame"""
import json
from common import *
from acting import *
from acting import Track, EASE, crown as fold
import clock as C, crown, wall
PARTS = dict(run=('run', None, 'door'), run_b=('run', 'door', None), lift_b=('lift', 'world', 'macro'))                                      # a shot that is played in more than one scene: (shot of the clock, from, to)
class Shot:
    def __init__(s, name):
        s.scene = name; name, a_, b_ = PARTS.get(name, (name, None, None)); s.name = name; s.f0, s.f1 = C.span(name); s.f0, s.f1 = (C.fr(name, a_) if a_ else s.f0), (C.fr(name, b_) - 1 if b_ else s.f1); s.sc = fresh(); s.cams = []; s.after = []; s.lens = {}; s.exposure = 0.0; s.kelvin = None; s.probe = None; s.expo = None; s.petal = (.72, .66, .62); s.samples = 32; s.a = None
    def f(s, m): return C.fr(s.name, m) if isinstance(m, str) else C.F(C.T(s.name) + m)
    def me(s, gone=(), seed=5, body=True):
        """my body; gone: petals that are missing from the start"""
        s.h, s.rig, s.a = me(); crown.gaps(s.h, {i: 1 for i in gone}); s.a.auto_blinks(s.f0, s.f1); return s.a
    def cam(s, a, b, pos, at, lens=40, fstop=2.8, focus=None, breath=.0035, name=None): c = Cam(s.sc, pos, at, lens, fstop, focus, breath, name or f'cam_{len(s.cams)}'); s.cams.append((s.f(a) if not isinstance(a, int) or a < 60 else a, (s.f(b) if not isinstance(b, int) or b < 60 else b) - 1, c)); return c
    def done(s):
        """bakes me, keys the cameras, runs what waited for that"""
        if s.a is not None:
            s.a.cuts = [a for a, b, c in s.cams[1:]]; s.rep = s.a.bake(s.f0, s.f1, name=s.name); body_look(s); calm_glass(s)
            for f in s.a.cuts:                                                    # what stands somewhere else after a cut gets there while no shutter is open
                try: clean_cut(s.h.arm, f)
                except Exception as e: print('NOTE cut not clean', f, repr(e)[:120], flush=True)
        s.cams = [(a, min(b, s.f1), c.key(a, min(b, s.f1))) for a, b, c in s.cams]; s.sc.frame_start, s.sc.frame_end = s.f0, s.f1
        for fn in s.after: fn(s)
        return s
    def head(s, f, off=(0, -.09, .102)):
        """the middle of my screen (off: from my head's joint, x to my left, -y forward, z up) at frame f, after the bake"""
        rec = s.a.frames[max(0, min(len(s.a.frames) - 1, int(f) - s.a.frames[0]['f']))]; p, W = s.a.rig.bone_world(rec, 'head'); return p + W @ Vector(off)
    def front(s, f, d, side=0.0, up=0.0, turn=1.0):
        """a place in front of my face: d metres away, `side` to my left, `up`; turn 1: it turns with my head, 0: with my body"""
        rec = s.a.frames[max(0, min(len(s.a.frames) - 1, int(f) - s.a.frames[0]['f']))]; p, W = s.a.rig.bone_world(rec, 'head'); W2 = s.a.rig.bone_world(rec, 'hips')[1]; W = W2.slerp(W, turn); return p + W @ Vector((0, -.09, .102)) + W @ Vector((side, -d, up))
    def eye(s, f, n=7, off=(0, 0, 0)):
        """where my eyes are, without the small shakes: for a camera that is me"""
        w = [math.exp(-(k / n * 1.6) ** 2) for k in range(-n, n + 1)]; c_ = [a for a, b, c in s.cams]; lo = max([s.f0] + [q for q in c_ if q <= f]); hi = min([s.f1] + [q - 1 for q in c_ if q > f]); return sum((s.head(max(lo, min(hi, f + k))) * a for k, a in zip(range(-n, n + 1), w)), Vector()) / sum(w) + Vector(off)          # never across a cut
    def cam_for(s, f): return next((c for a, b, c in s.cams if a <= f <= b), s.cams[-1][2])
def clean_cut(o, f):
    """what is somewhere else after a cut at frame f gets there while no shutter is open (the blur of a picture is made from a quarter of a frame to either side)"""
    from bpy_extras import anim_utils; ad = o.animation_data; act = ad.action; cb = anim_utils.action_get_channelbag_for_slot(act, ad.action_slot)
    for c in cb.fcurves:
        a, b = c.evaluate(f - 1), c.evaluate(f)
        if abs(a - b) < 1e-7: continue
        for k in c.keyframe_points:
            if f - 1.5 < k.co.x < f + .5: k.interpolation = 'LINEAR'
        for x, v in ((f - .66, a), (f - .34, b)): k = c.keyframe_points.insert(x, v, options={'FAST'}); k.interpolation = 'LINEAR'
        c.update()
class Move:
    """a prop's path: places that LAND on frames. m = Move(matrix); m.to(f, matrix, dur, ease, arc)"""
    def __init__(s, M): s.t = Track(M, blend=lambda a, b, u: Matrix.LocRotScale(a.to_translation().lerp(b.to_translation(), u), a.to_quaternion().slerp(b.to_quaternion(), u), None)); s.arcs = []
    def to(s, f, M, dur=10, ease='mj', arc=None):
        s.t.to(f, M, dur, ease)
        if arc: s.arcs.append((f - dur, f, Vector(arc), EASE[ease]))
        return s
    def __call__(s, f):
        M = s.t.at(f)
        for a, b, v, ez in s.arcs:
            if a < f < b: M = Matrix.Translation(v * math.sin(math.pi * ez((f - a) / (b - a)))) @ M
        return M
class Cam:
    """camera keys (pos, at, lens) that land; held by a hand: slow sway, small tremor, now and then a correction; the focus is a point or a function of the frame"""
    def __init__(s, sc, pos, at, lens=50, fstop=2.8, focus=None, breath=.0035, name='cam'): s.sc, s.p, s.a, s.l, s.r, s.foc, s.b, s.f = sc, Track(Vector(pos)), Track(Vector(at)), Track(float(lens)), Track(0.0), Track(None, blend=lambda a, b, u: Vector(a).lerp(Vector(b), u)), breath, fstop; s.focus0 = focus; s.name = name; s.ride = None; s.up = None
    def to(s, f, pos=None, at=None, lens=None, roll=None, dur=24, ease='io'):
        if pos is not None: s.p.to(f, Vector(pos), dur, ease)
        if at is not None: s.a.to(f, Vector(at), dur, ease)
        if lens is not None: s.l.to(f, float(lens), dur, ease)
        if roll is not None: s.r.to(f, float(roll), dur, ease)
        return s
    def focus(s, f, at, dur=8): s.foc.to(f, Vector(at), dur, 'io'); return s
    def hand(s, t, k):
        g = lambda w, p: math.sin(6.28318 * w * t + p + k)
        return .55 * g(.17, 1.0) + .32 * g(.41, 2.2) + .20 * g(.83, .4) + .10 * g(1.9, 3.1) + .05 * g(4.3, 5.0) + .025 * g(7.7, .9)
    def matrix(s, f):
        t = f / 24; b = s.b; w = Vector((s.hand(t, 0), .5 * s.hand(t, 11.3), .8 * s.hand(t, 23.1))) * b; v = Vector((s.hand(t, 5.7), .5 * s.hand(t, 31.9), s.hand(t, 17.7))) * b * 1.2; p, q = s.ride(f) if s.ride else (s.p.at(f), s.a.at(f)); p, q, r = Vector(p) + w, Vector(q) + v, s.r.at(f) + s.hand(t, 41.0) * b * 60
        if s.up is None: return aim(p, q, r)
        z = (p - q).normalized(); x = Vector(s.up).cross(z).normalized(); y = z.cross(x); return Matrix.Translation(p) @ Matrix((x, y, z)).transposed().to_4x4() @ Matrix.Rotation(r * D2R, 4, 'Z')
    def key(s, f0, f1, name=None):
        c = camera(s.sc, name or s.name, 50, s.f); prev = None
        fo = bpy.data.objects.new((name or s.name) + '_focus', None); s.sc.collection.objects.link(fo); c.data.dof.focus_object = fo; c.data.dof.use_dof = bool(s.f); c.data.dof.aperture_blades = 7
        for f in range(f0 - 1, f1 + 2):
            l, q, _ = s.matrix(max(f0, min(f1, f))).decompose()                               # it was never anywhere before its first picture: nothing of another place in the blur
            if prev and prev.dot(q) < 0: q.negate()
            prev = q; c.location, c.rotation_quaternion = l, q; c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.lens = s.l.at(f); c.data.keyframe_insert('lens', frame=f)
            p0 = s.focus0(f) if callable(s.focus0) else s.focus0 or s.a.at(f); s.foc.v0 = Vector(p0); p = s.foc.at(f) if s.foc.keys else p0; fo.location = p; fo.keyframe_insert('location', frame=f)
        s.ob = c; return c
    def pos(s, f): return s.matrix(f).to_translation()
# -------------------------------------------------------------------------------------------------------------- me
def seated(a, x, y, yaw=0.0, seat=.45, spread=.13, hands=True):
    """sitting: hips over (x, y) on a seat, feet flat, hands in my lap (yaw 0 looks to -y, 180 to +y)"""
    d = Matrix.Rotation(yaw * D2R, 3, 'Z'); r = Vector((x, y, 0)) + d @ Vector((0, -.47, 0)); a.place(r.x, r.y, yaw)
    for sd, m in (('left', 1), ('right', -1)): p = Vector((x, y, 0)) + d @ Vector((m * spread, -.53, 0)); a.feet[sd].v0 = dict(x=p.x, y=p.y, z=0.0, yaw=yaw + m * 9, pitch=0.0)
    a.hips.v0.update(y=-.47, z=-.385 + (seat - .4458), pitch=-3); a.spine.v0.update(pitch=5); a.petals.v0 = fold('neutral')
    if hands:
        for sd, m in (('left', 1), ('right', -1)): a.handp[sd].v0 = on('hips', (m * .093, -.300, .075), palm=(-m * .25, .10, -1), fingers=(-m * .50, -.86, -.10)); a.curls[sd].v0 = HANDS['relax']
    return a
def kneeling(a, x, y, yaw=0.0, z=0.0, lean=18):
    """on both knees, sitting back a little on the heels"""
    a.place(x, y, yaw, z=z); d = Matrix.Rotation(yaw * D2R, 3, 'Z')
    for sd, m in (('left', 1), ('right', -1)): p = Vector((x, y, 0)) + d @ Vector((m * .13, .46, 0)); a.feet[sd].v0 = dict(x=p.x, y=p.y, z=z + .042, yaw=yaw + m * 3, pitch=62.0)
    a.hips.v0.update(y=-.10, z=-.50, pitch=8); a.spine.v0.update(pitch=lean); a.petals.v0 = fold('neutral'); return a
def crawling(a, x, y, yaw=0.0, z=0.0, pitch=52, spine=22, back=.0):
    """on hands and knees: (x, y) = the ground under my hips; the hands reach the ground in front of my shoulders (about .45 m ahead). back: how far I sit back"""
    a.place(x, y, yaw, z=z); d = Matrix.Rotation(yaw * D2R, 3, 'Z')
    for sd, m in (('left', 1), ('right', -1)): p = Vector((x, y, 0)) + d @ Vector((m * .13, .44, 0)); a.feet[sd].v0 = dict(x=p.x, y=p.y, z=z + .055, yaw=yaw + m * 3, pitch=62.0)
    a.hips.v0.update(y=-.02 - back, z=-.455 - .5 * back, pitch=pitch); a.spine.v0.update(pitch=spine); a.petals.v0 = fold('neutral'); return a
def body_look(S):
    """in this scene only: the petals keep their terracotta under a strong lamp, the glass over my face mirrors less; my screen lights what is near it"""
    for m in bpy.data.materials:
        n0 = m.name.split('.')[0]
        if n0 == 'claude_head' and m.use_nodes and not m.get('mine'):
            m['mine'] = 1; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); s = b.inputs['Base Color']
            if s.is_linked:
                src = s.links[0].from_socket; sep = nt.nodes.new('ShaderNodeSeparateColor'); sep.mode = 'HSV'; nt.links.new(src, sep.inputs[0]); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .35; mr.inputs['From Max'].default_value = .60; nt.links.new(sep.outputs[1], mr.inputs[0]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[7].default_value = (*S.petal, 1); nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[6]); nt.links.new(mx.outputs[2], s)
        if n0 == 'glass' and m.use_nodes and not m.get('mine'):
            m['mine'] = 1
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED': n.inputs['Specular IOR Level'].default_value *= getattr(S, 'gloss', .10)             # (a window in the glass would lie over my eye)
def calm_glass(S):
    """the dome over my face: a window mirrored in it would lie over my eyes"""
    for o in S.h.meshes:
        if not o.name.startswith('head_glass'): continue
        for m in o.data.materials:
            if not m or not m.use_nodes or m.get('calm'): continue
            m['calm'] = 1
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED': print('NOTE glass', m.name, {k: round(n.inputs[k].default_value, 3) for k in ('Specular IOR Level', 'Coat Weight', 'Transmission Weight', 'Alpha', 'Roughness', 'IOR') if k in n.inputs}); g = getattr(S, 'gloss', .10); n.inputs['Specular IOR Level'].default_value *= g; n.inputs['Coat Weight'].default_value *= g
                elif n.type in ('BSDF_GLASS', 'BSDF_GLOSSY'): print('NOTE glass', m.name, n.type); n.inputs['Color'].default_value = (g_ := getattr(S, 'gloss', .10), g_, g_, 1) if n.type == 'BSDF_GLOSSY' else n.inputs['Color'].default_value
        if getattr(S, 'gloss', .10) < .03: o.hide_render = o.hide_viewport = True
    if getattr(S, 'gloss', .10) < .03:                                                          # and in the white room my eyes and mouth stay black in the sun
        for o in S.h.meshes:
            for m in (o.data.materials if o.name.startswith('face_') else ()):
                if m and m.use_nodes and not m.get('matt'):
                    m['matt'] = 1
                    for n in m.node_tree.nodes:
                        if n.type == 'BSDF_PRINCIPLED': n.inputs['Specular IOR Level'].default_value = 0; n.inputs['Coat Weight'].default_value = 0
def screen_level(S, keys):
    """how bright my own screen is: [(frame, 0..1), ...]"""
    for m in bpy.data.materials:
        if m.name.split('.')[0] in ('oled', 'oled_glint', 'oled_teeth', 'oled_dim') and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    s = n.inputs['Emission Strength']; full = m.get('full') or s.default_value; m['full'] = full
                    for f, k in keys: s.default_value = full * k; s.keyframe_insert('default_value', frame=f)
def no_face(S, f, on_=True):
    """from frame f on my screen is empty: no eyes, no mouth"""
    for o in S.h.meshes:
        if o.name.startswith('face_'):
            for q, h in ((f - 1, not on_), (f, on_)): o.hide_render = o.hide_viewport = h; o.keyframe_insert('hide_render', frame=q); o.keyframe_insert('hide_viewport', frame=q)
def speak(S, line, f):
    """my mouth moves with a spoken line: open with its loudness, wide or round with its colour"""
    import wave
    w = wave.open(os.path.join(R, 'audio', 'vo', line + '.wav')); n = w.getnframes(); b = w.readframes(n); q = np.frombuffer(b, np.uint8).reshape(-1, 3); y = (q[:, 0].astype(np.int32) | q[:, 1].astype(np.int32) << 8 | q[:, 2].astype(np.int8).astype(np.int32) << 16) / 2 ** 23; sr = w.getframerate(); k = sr // 24; m = len(y) // k
    e = np.array([np.sqrt(np.mean(y[i * k:(i + 1) * k] ** 2)) for i in range(m)]); e = np.convolve(np.pad(e / (np.percentile(e, 95) + 1e-9), 1, 'edge'), (.2, .6, .2), 'valid').clip(0, 1); c = []
    for i in range(m): s = np.abs(np.fft.rfft(y[i * k:(i + 1) * k] * np.hanning(k))); fr = np.fft.rfftfreq(k, 1 / sr); c.append((s[(fr > 1400) & (fr < 3000)].sum() + 1e-9) / (s[(fr > 250) & (fr < 1000)].sum() + 1e-9))
    c = np.array(c); c = np.clip((np.log(c) - np.median(np.log(c))) / 1.2 + .5, 0, 1); V = S.vis = getattr(S, 'vis', {}); S.a.visemes = lambda q: V.get(int(q), {})
    for i in range(m): V[f + i] = dict(aa=float(.75 * e[i] * (1 - .6 * abs(c[i] - .5) * 2)), ee=float(.6 * e[i] * max(0, c[i] - .5) * 2), oh=float(.7 * e[i] * max(0, .5 - c[i]) * 2))
_EDGE = {}
def edge_grip(side, frame, at=(0, 0, 0)):
    """my hand at the edge of a sheet, thumb on its front, fingers on its back (film/edgehold.py found it). frame: the sheet's (x to the reader's right, y up, z toward the reader), at: the place on its edge. -> (place, curls)"""
    _EDGE.update(_EDGE or json.load(open(os.path.join(FILM, 'edgehold.json')))); e = _EDGE[side]; return Place(Vector(at) + Vector(e['pos']), e['palm'], e['fingers'], frame), {k: tuple(v) for k, v in e['curls'].items()}
def sheet_mm(me_): a = np.empty(len(me_.vertices) * 3, np.float32); me_.attributes['mm'].data.foreach_get('vector', a); return a.reshape(-1, 3)[:, :2]
def at_mm(mm, x, y): return int(np.argmin((mm[:, 0] - x) ** 2 + (mm[:, 1] - y) ** 2))
def _edge(p, q, r1, r2, right):
    """a frame at the edge of a bent sheet: p on the edge, q further in (as far as my fingers reach over the paper), r1 above and r2 below p on the edge"""
    x = (Vector(p) - Vector(q)).normalized() * (1 if right else -1); y = (Vector(r1) - Vector(r2)).normalized(); z = x.cross(y).normalized(); y = z.cross(x); return Matrix.Translation(Vector(p)) @ Matrix((x, y, z)).transposed().to_4x4()
def edge_frame(co, mm, y=30.0, right=True, down=14.0, inset=26.0):
    """the frame of a typed sheet at its own edge, y millimetres under its upper end, out of its points as they lie now"""
    W = float(mm[:, 0].max()); x0, x1 = (W, W - inset) if right else (0, inset); return _edge(*(co[at_mm(mm, *u)] for u in ((x0, y), (x1, y), (x0, max(0, y - down)), (x0, y + down))), right)
def edge_on(fn, v, right=True, w=.21, h=.28, inset=.026, down=.014):
    """the same for a sheet that is a function fn(u, v) -> place, u and v from 0 to 1 (v up)"""
    u0, u1 = (1.0, 1 - inset / w) if right else (0.0, inset / w); return _edge(fn(u0, v), fn(u1, v), fn(u0, min(1, v + down / h)), fn(u0, max(0, v - down / h)), right)
def pen_grip(side, frame):
    """my hand round a pencil that rides `frame` (film/penhold.py found it) -> (place, curls)"""
    e = json.load(open(os.path.join(FILM, 'penhold.json')))[side]; return Place(e['pos'], e['palm'], e['fingers'], frame), {k: tuple(v) for k, v in e['curls'].items()}
def loudness(line, per=24):
    """how loud a spoken line is, picture by picture (0 .. 1)"""
    import wave
    w = wave.open(os.path.join(R, 'audio', 'vo', line + '.wav')); n = w.getnframes(); q = np.frombuffer(w.readframes(n), np.uint8).reshape(-1, 3); y = (q[:, 0].astype(np.int32) | q[:, 1].astype(np.int32) << 8 | q[:, 2].astype(np.int8).astype(np.int32) << 16) / 2 ** 23; k = w.getframerate() // per; e = np.array([np.sqrt(np.mean(y[i * k:(i + 1) * k] ** 2)) for i in range(len(y) // k)]); return np.clip(e / (np.percentile(e, 94) + 1e-9), 0, 1)
def lamp_says(LA, who, line, f, most=.58):
    """a lamp's mouth opens with the voice: wide on the loud vowels, shut between the words"""
    e = loudness(line); e = np.convolve(np.pad(e, 1), (.22, .56, .22), 'valid'); prev = -1.0
    for i in range(0, len(e), 2):
        v = float(max(e[i:i + 2])); v = 0.0 if v < .16 else most * v ** .8
        if abs(v - prev) > .03 or i == 0: LA.mouth(who, f + i, v, 2); prev = v
    LA.mouth(who, f + len(e) + 2, 0, 3)
def through_my_eyes(S, spans, papers=True, sides=('left', 'right'), trunk=False):
    """while the camera is my own eye (frame spans), only my arms and hands are in the picture (sides: which of them; trunk: and my shoulders and chest, when I look down along myself)"""
    h = S.h; arms = set()
    for sd in sides:
        b = h.arm.data.bones[h.humanoid[sd + 'UpperArm']]; arms |= {b.name} | {c.name for c in b.children_recursive} | {n for n in (sd + 'ShoulderPitch', sd + 'ShoulderSwing') if n in h.arm.data.bones}          # the upper half of my upper arm belongs to these two
    if trunk: nk = h.arm.data.bones[h.humanoid['neck']]; other = {q for sd in ('left', 'right') if sd not in sides for b in [h.arm.data.bones[h.humanoid[sd + 'UpperArm']]] for q in {b.name} | {c.name for c in b.children_recursive}}; arms |= {b.name for b in h.arm.data.bones} - {nk.name} - {c.name for c in nk.children_recursive} - other
    for o in S.sc.objects:
        if o.type != 'MESH' or not (o.name.startswith(('claude_', 'face_', 'head_') + (('paper_petal',) if papers else ()))): continue
        keys = [(1, False)] + [k for a, b in spans for k in ((a, True), (b + 1, False))]
        if o.name.startswith(('claude_body', 'claude_head')) and o.vertex_groups:
            ids = {g.index for g in o.vertex_groups if g.name in arms}; keep = [v.index for v in o.data.vertices if v.groups and max(v.groups, key=lambda g: g.weight).group in ids]; vg = o.vertex_groups.new(name='pov_arms'); vg.add(keep, 1.0, 'REPLACE'); m = o.modifiers.new('pov', 'MASK'); m.vertex_group = vg.name; m.threshold = .5
            for f, on_ in keys: m.show_viewport = m.show_render = on_; m.keyframe_insert('show_viewport', frame=f); m.keyframe_insert('show_render', frame=f)
        else:
            for f, on_ in keys: o.hide_render = o.hide_viewport = on_; o.keyframe_insert('hide_render', frame=f); o.keyframe_insert('hide_viewport', frame=f)
def facing(pos, eye, up=(0, 0, 1)):
    """a card at pos whose face looks at `eye`, its top toward `up` (x to its right as the reader sees it)"""
    n = (Vector(eye) - Vector(pos)).normalized(); u = Vector(up); u = (u - n * u.dot(n)).normalized(); r = u.cross(n); return Matrix.Translation(Vector(pos)) @ Matrix((r, u, n)).transposed().to_4x4()
class Maybe:
    """a set that is still being built: what it does not have yet is left out, and said once"""
    def __init__(s, m): s.__dict__.update(m=m, said=set())
    def __getattr__(s, k):
        if hasattr(s.m, k): return getattr(s.m, k)
        if k not in s.said: s.said.add(k); print('NOTE not there yet:', s.m.__name__, k, flush=True)
        return lambda *a, **q: None
def typed_at(typer, sheet, line, col, shape='flat'):
    """where a typed letter lies on a sheet (world), for lens and pencil"""
    me_ = sheet.data; kb = me_.shape_keys.key_blocks[shape].data; F = typer._faces(me_, sheet['row0'] + line, sheet['col0'] + col); P = [Vector(kb[v].co) for f in F for v in me_.polygons[f].vertices]; return sheet.matrix_basis @ (sum(P, Vector()) / len(P))
def riding(S, o, M): S.after.append(lambda q: key_matrix(o, M, S.f0, S.f1)); return o
def shown(o, spans):
    """visible only in these frame spans"""
    for q, h in [(1, True)] + [k for a, b in spans for k in ((a - 1, True), (a, False), (b + 1, True))]:
        if q < 1: continue
        o.hide_render = o.hide_viewport = h; o.keyframe_insert('hide_render', frame=q); o.keyframe_insert('hide_viewport', frame=q)
