"""ACT THREE: the word. A sheet with letters pressed into it; graphite; the wall, where my shadow is the star; the wooden letters"""
from stage import *
from shots_a import nip, facing
import rub
F = C.fr
def sheet(S, name, w=rub.W_, h=rub.H_):
    me_ = bpy.data.meshes.new(name); n = 24; vs = [((i / n - .5) * w, (j / n - .5) * h, .0010 * math.sin(3.3 * i / n + .6) * math.cos(2.1 * j / n) + .0012 * (abs(2 * i / n - 1) ** 5)) for j in range(n + 1) for i in range(n + 1)]; me_.from_pydata(vs, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
    uv = me_.uv_layers.new(name='uv'); [setattr(uv.data[l.index], 'uv', (me_.vertices[l.vertex_index].co.x / w + .5, me_.vertices[l.vertex_index].co.y / h + .5)) for l in me_.loops]; [setattr(p, 'use_smooth', True) for p in me_.polygons]; o = bpy.data.objects.new(name, me_); S.sc.collection.objects.link(o); return o
def rub_material(S, o, done=False):
    """paper with pressed letters; graphite catches only what stands up, where the block has already been"""
    R = os.path.join(G, 'art', 'word'); m = bpy.data.materials.new('rubbed'); m.use_nodes = True; nt = m.node_tree; nd, ln = nt.nodes, nt.links; b = nd['Principled BSDF']; m['flat'] = (.80, .74, .62, 0)
    def tex(f, cs): t = nd.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(R, f)); t.image.colorspace_settings.name = cs; t.interpolation = 'Cubic'; t.extension = 'EXTEND'; return t
    pa, hg, wh, cv_ = tex('paper.jpg', 'sRGB'), tex('sheet_h.png', 'Non-Color'), tex('when.png', 'Non-Color'), tex('cover.png', 'Non-Color')
    now = nd.new('ShaderNodeValue'); now.label = now.name = 'now'; lt = nd.new('ShaderNodeMath'); lt.operation = 'SUBTRACT'; ln.new(now.outputs[0], lt.inputs[0]); ln.new(wh.outputs[0], lt.inputs[1]); mr = nd.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 0; mr.inputs['From Max'].default_value = .004; ln.new(lt.outputs[0], mr.inputs[0]); mu = nd.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; ln.new(mr.outputs[0], mu.inputs[0]); ln.new(cv_.outputs[0], mu.inputs[1])
    mx = nd.new('ShaderNodeMix'); mx.data_type = 'RGBA'; ln.new(mu.outputs[0], mx.inputs[0]); ln.new(pa.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.045, .044, .048, 1); ln.new(mx.outputs[2], b.inputs['Base Color']); rg = nd.new('ShaderNodeMapRange'); rg.inputs['To Min'].default_value = .90; rg.inputs['To Max'].default_value = .36; ln.new(mu.outputs[0], rg.inputs[0]); ln.new(rg.outputs[0], b.inputs['Roughness']); mt = nd.new('ShaderNodeMath'); mt.operation = 'MULTIPLY'; mt.inputs[1].default_value = .35; ln.new(mu.outputs[0], mt.inputs[0]); ln.new(mt.outputs[0], b.inputs['Metallic'])
    bp = nd.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .0016; ln.new(hg.outputs[0], bp.inputs['Height']); ln.new(bp.outputs[0], b.inputs['Normal']); b.inputs['Subsurface Weight'].default_value = .0
    if done: now.outputs[0].default_value = 1.0
    else:
        for f in range(F(112.0), F(118.0)): t = (f - 1) / 24; now.outputs[0].default_value = max(-.1, min(1.0, (t - rub.T0) / (rub.T1 - rub.T0)) * .985 + (.05 if t > rub.T1 else 0)) if t >= rub.T0 else -.1; now.outputs[0].keyframe_insert('default_value', frame=f)
    o.data.materials.clear(); o.data.materials.append(m); return m

def tapes(S, M):
    """four short strips of paper tape hold the sheet's corners to the bench, torn off by hand"""
    import random, bmesh; r = random.Random(12); m = bpy.data.materials.new('paper_tape'); m.use_nodes = True; nt = m.node_tree; nd, ln = nt.nodes, nt.links; b = nd['Principled BSDF']; m['flat'] = (.78, .66, .42, 0); b.inputs['Roughness'].default_value = .62
    tc = nd.new('ShaderNodeTexCoord'); mp = nd.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (520, 60, 1); n1 = nd.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 1.0; n1.inputs['Detail'].default_value = 4; ln.new(tc.outputs['Object'], mp.inputs[0]); ln.new(mp.outputs[0], n1.inputs['Vector'])
    cr = nd.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position, cr.color_ramp.elements[1].position = .3, .75; cr.color_ramp.elements[0].color, cr.color_ramp.elements[1].color = (.52, .40, .21, 1), (.70, .57, .34, 1); ln.new(n1.outputs[0], cr.inputs[0]); ln.new(cr.outputs[0], b.inputs['Base Color']); bp = nd.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .00022; bp.inputs['Strength'].default_value = .8; ln.new(n1.outputs[0], bp.inputs['Height']); ln.new(bp.outputs[0], b.inputs['Normal'])
    for k, (sx, sy) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        L, W, nx, ny = .046 + r.uniform(-.005, .006), .019, 46, 14; tear = [[sum(a * math.sin(w * j + p) for a, w, p in ((r.uniform(.0004, .0011), r.uniform(.6, 2.6), r.uniform(0, 6)) for _ in range(4))) for j in range(ny + 1)] for _ in (0, 1)]; ang = math.atan2(sy, sx) + math.pi / 2 + r.uniform(-.14, .14); V = []
        for i in range(nx + 1):
            for j in range(ny + 1):
                u = i / nx; x = (u - .5) * L + tear[0][j] * max(0, 1 - 8 * u) + tear[1][j] * max(0, 8 * u - 7); y = (j / ny - .5) * W; X, Y = x * math.cos(ang) - y * math.sin(ang), x * math.sin(ang) + y * math.cos(ang); px, py = sx * (rub.W_ / 2 - .004) + X, sy * (rub.H_ / 2 - .004) + Y; on_ = max(0.0, min(1.0, min(rub.W_ / 2 - abs(px), rub.H_ / 2 - abs(py)) / .0016 + .5)); V.append((px, py, .0001 + on_ * .0021 + .00009 * math.sin(700 * x + 3 * j)))
        me_ = bpy.data.meshes.new(f'tape_{k}'); me_.from_pydata(V, [], [(i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1) for i in range(nx) for j in range(ny)]); [setattr(p, 'use_smooth', True) for p in me_.polygons]; me_.materials.append(m); o = bpy.data.objects.new(f'tape_{k}', me_); S.sc.collection.objects.link(o); so = o.modifiers.new('thick', 'SOLIDIFY'); so.thickness = .00016; so.offset = 1; o.matrix_world = M

def quiet_letters(m, still=.26):
    """before the graphite comes, the pressed letters stand up only so far (`still`) that one may suspect them; where it has been they are as they were. The tooth of the paper is always whole. (Its own two layers of the same relief: rub.py relief)"""
    nt = m.node_tree; nd, ln = nt.nodes, nt.links; b = nd['Principled BSDF']; bp = b.inputs['Normal'].links[0].from_node; hg = bp.inputs['Height'].links[0].from_node; touched = next(n for n in nd if n.type == 'MAP_RANGE' and abs(n.inputs['From Max'].default_value - .004) < 1e-6).outputs[0]
    def tex(f): t = nd.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.join(G, 'art', 'word', f)); t.image.colorspace_settings.name = 'Non-Color'; t.image.pack(); t.interpolation = hg.interpolation; t.extension = hg.extension; return t.outputs[0]
    ln.new(tex('sheet_tooth.png'), bp.inputs['Height']); up = nd.new('ShaderNodeMapRange'); up.inputs['To Min'].default_value, up.inputs['To Max'].default_value = still, 1.0; ln.new(touched, up.inputs[0]); b2 = nd.new('ShaderNodeBump'); b2.inputs['Distance'].default_value = bp.inputs['Distance'].default_value; ln.new(tex('sheet_letters.png'), b2.inputs['Height']); ln.new(up.outputs[0], b2.inputs['Strength']); ln.new(bp.outputs[0], b2.inputs['Normal']); ln.new(b2.outputs[0], b.inputs['Normal']); nd.remove(hg)
def sheet_top(x, y):
    """how high the paper lies there, over its own plane (the shape made in sheet())"""
    u, v = x / rub.W_ + .5, y / rub.H_ + .5; return .0010 * math.sin(3.3 * u + .6) * math.cos(2.1 * v) + .0012 * abs(2 * u - 1) ** 5 if 0 <= u <= 1 and 0 <= v <= 1 else -.0010
def word(S):
    """112 - 118 s: a blank sheet under a low lamp; my hand waits beside it with a stick of graphite between thumb and finger; then it looks for the word"""
    from shots_b import held, stand, elbows, json_load
    a = S.a; f = F; a.floors = []; a.keepout = [(-1.30, .70, .0, .70, .8612)]; SM = TR(-.30, .385, .8612, rz=180); o = sheet(S, 'sheet'); o.matrix_world = SM; quiet_letters(rub_material(S, o)); box('graphite', (.062, .015, .013), (0, 0, 0), mat('graphite', (.03, .03, .034), .35, .5), .002); st = json_load('holds.json')['stance_word']; a.petals.v0 = crown('thinking'); T0, T1 = rub.T0, rub.T1
    # the way of the stick on the sheet's own plane (x, y, height over what it lies on, turn): at rest on the bench just below the sheet, lifted, set down at the first letter, the strokes, a breath, the last strokes, lifted, laid down beside the sheet
    REST, OFF = (-.070, -.1640, -8.0), (.405, -.070, -14.0); x0, y0, _ = rub.path(T0); x1, y1, _ = rub.path(T1); W = Track(Vector((*REST[:2], 0.0))); W.to(f(113.98), Vector((REST[0] - .006, REST[1] + .004, .018)), 5, 'io').to(f(114.42), Vector((x0, y0 - .008, .020)), 11, 'io').to(T0 * 24 + 1, Vector((x0, y0, 0.0)), 3.2, 'io')
    E_ = Track(Vector((x1, y1, 0.0))); E_.to(T1 * 24 + 4, Vector((x1 + .012, y1 + .004, .018)), 3, 'out').to(T1 * 24 + 11, Vector((OFF[0], OFF[1], .010)), 8.5, 'io').to(T1 * 24 + 12.6, Vector((OFF[0], OFF[1], 0.0)), 2, 'io')
    def way(q):
        t = (q - 1) / 24
        if t < T0: v = W.at(q); return v.x, v.y, v.z, REST[2] + (rub.turn(T0) - REST[2]) * EASE['io'](min(1, max(0, (t - 113.98) / .5)))
        if t > T1: v = E_.at(q); return v.x, v.y, v.z, rub.turn(T1) + (OFF[2] - rub.turn(T1)) * EASE['io'](min(1, (t - T1) / .5))
        x, y, p = rub.path(t); return x, y, (.007 * math.sin(math.pi * (t - 116.57) / .39) if 116.57 < t < 116.96 else 0.0), rub.turn(t)
    def lies(x, y, w):
        """the highest place of paper or bench under the stick: that is what it lies on"""
        c, s = math.cos(w * D2R), math.sin(w * D2R); return max(sheet_top(x + u * c - v * s, y + u * s + v * c) for u in (-.030, -.018, -.006, .006, .018, .030) for v in (-.0072, 0, .0072))
    def SF(q): x, y, z, w = way(q); return SM @ Matrix.Translation((x, y, lies(x, y, w) + z + .00005)) @ Matrix.Rotation(w * D2R, 4, 'Z') @ Matrix.Rotation(math.pi, 4, 'Z')          # where the stick touches: x to my left, y toward me, as I look at it
    S.props = [('graphite', lambda q: SF(q) @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Translation((0, 0, .0071)))]; p, c = held('stick', SF); a.handp['right'].v0, a.curls['right'].v0 = p, c; tapes(S, SM)
    # I go along the bench with my hand (nobody sees more of me than the arm)
    stand(a, st); at_x = {}
    def bx(q):
        k = round(float(q), 2)
        if k not in at_x: at_x[k] = sum(-.30 - way(q + i)[0] for i in range(-6, 7)) / 13                      # my body goes with the hand, but not with every jerk of it
        return at_x[k]
    r0 = a.rootp.at; a.rootp.at = lambda q, upto=None: dict(r0(q, upto), x=bx(q) + st['x'])
    class Along:
        def __init__(s, dx, dy, yaw): s.d = (dx, dy, yaw)
        def at(s, q, upto=None): r = a.rootp.at(q); return dict(x=r['x'] + s.d[0], y=r['y'] + s.d[1], z=0.0, yaw=s.d[2], pitch=0.0)
    a.feet['left'], a.feet['right'] = Along(.13, .0, st['yaw'] + 8), Along(-.13, .02, st['yaw'] - 8); a.hand('left', 1, on('root', (.31, -.02, .74), palm=(-.92, .28, 0), fingers=(.05, -.10, -1)), 1); elbows(a, 'right', []); a.swivel['right'].v0 = -st['elbow'][0]; a.swivel['right'].to(2822, -st['elbow'][1], 2822 - 2737, 'lin')      # a stance and an elbow with which my arm keeps up with every stroke
    a.look(1, lambda q: SM @ Vector((max(-.25, rub.path((q - 1) / 24)[0]), 0, 0))); a.look(f(116.6), lambda q: SM @ Vector((-.05, 0, 0))); a.look(f(117.3), lambda q: SM @ Vector((.2, .02, 0)))
    def no_left_arm(S_):
        """I stand further to the left than my eyes, so that my arm reaches every letter; what would show of my left shoulder for that reason is left out, as my eyes would never see it"""
        if S.mode == 'clip': return
        b = S.h.arm.data.bones[S.h.humanoid['leftUpperArm']]; names = {b.name} | {c_.name for c_ in b.children_recursive} | {S.h.humanoid['leftShoulder']}
        for o_ in S.sc.objects:
            if o_.type == 'MESH' and o_.name.startswith(('claude_body', 'claude_head')) and 'tips' not in o_.name:
                ids = {g_.index for g_ in o_.vertex_groups if g_.name in names}; g_ = o_.vertex_groups.new(name='left_arm'); g_.add([v.index for v in o_.data.vertices if v.groups and max(v.groups, key=lambda q: q.weight).group in ids], 1.0, 'REPLACE'); k = o_.modifiers.new('no_left', 'MASK'); k.vertex_group = 'left_arm'; k.invert_vertex_group = True
    import tips as TI; S.after = getattr(S, 'after', []) + [lambda S_: (TI.satin(S_), TI.round_tips(S_, 'right', level=3), TI.hand_core(S_, 'right')), no_left_arm]
    c = Cam(S.sc, (-.30, .60, 1.40), (-.30, .392, .862), 32, 2.8, focus=lambda q: (-.3, .385, .862), breath=.003).to(f(118.0), pos=(-.30, .58, 1.34), at=(-.30, .392, .862), dur=140)
    S.cams = [(f(112.0), f(118.0) - 1, c)]; S.range = (f(112.0), f(118.0) - 1); S.pov = [S.range]

LOW = Vector((-.90, .30, .93))                                                                                 # the small lamp, set down on the floor
def wall(S):
    """118 - 125 s: the sheet pinned on the boards; a round shadow comes in beside it, too low, too far; finds its place; opens: the star"""
    a = S.a; f = F; o = sheet(S, 'sheet'); P = Vector((2.665, -.52, 1.60)); o.matrix_world = Matrix.Translation(P) @ Matrix(((0, 0, -1), (-1, 0, 0), (0, 1, 0))).to_4x4() @ Matrix.Rotation(-1.6 * D2R, 4, 'Z'); rub_material(S, o, True)
    WX = 2.66; hx, mg = 2.00, (WX - LOW.x) / (2.00 - LOW.x); goal = Vector((WX, .10, 1.70)); H = lambda y, z: (LOW.y + (y - LOW.y) / mg, LOW.z + (z - LOW.z) / mg)         # where my head must be for its shadow to be at y, z on the wall: I stand just outside the picture, my face to the boards, so the crown's shadow keeps its shape
    yh, zh = H(goal.y, goal.z); S.shadow = (hx, yh, zh); base = 1.545                                             # my head's height when I stand
    a.place(hx - .075, yh + .75, 90); drop0 = zh - base
    a.hips.v0.update(z=drop0 - .09, pitch=1); a.spine.v0.update(pitch=1); a.petals.v0 = crown(88); a.look(1, lambda q: (6.0, a.rootp.at(q)['y'], zh + .05)); a.crown_life.v0 = .25
    a.rootp.to(f(119.2), dict(y=yh + .20), 26, 'io').to(f(120.0), dict(y=yh + .24), 10).to(f(120.75), dict(y=yh), 13, 'io'); a.hips.to(f(120.75), dict(z=drop0), 13, 'io'); a.headadd.to(f(119.9), dict(roll=10), 10).to(f(120.75), dict(roll=0), 11)
    # two steps to the side, not a slide: the body rises over each foot and sinks onto it, the shoulders lead, the head comes after; the petals lag behind and swing on when I stop
    for t, z, r, d in ((118.40, .016, 3.2, 7), (118.66, -.014, 1.0, 6), (118.93, .015, 2.6, 7), (119.20, -.016, -1.6, 7), (119.45, 0, 0, 7)): a.hips.to(f(t), dict(z=drop0 - .09 + z), d, 'io'); a.spine.to(f(t), dict(lean=-r), d, 'io'); a.headadd.to(f(t) + 2, dict(roll=r * 1.1), d, 'io')
    for k in range(12): a.petals.to(f(118.62) + k % 3, {k: 80.0}, 10, 'io'); a.petals.to(f(119.26) + k % 3, {k: 96.0}, 5, 'out'); a.petals.to(f(119.62) + k % 3, {k: 88.0}, 8, 'io')
    for k in range(12): a.petals.to(f(121.13) + abs(k - 6) // 2, {k: 26.0}, 7 + abs(k - 6) // 2, 'over')
    a.crown_life.to(f(122.6), .9, 14); a.petals.to(f(123.72), {2: 58.0}, 4, 'out').to(f(124.12), {2: 26.0}, 9, 'over'); a.breath.to(f(122.6), 1.8, 20)                          # and it goes on living: a breath, one ear that turns
    a.headadd.to(f(121.5), dict(roll=-3), 9).to(f(122.1), dict(roll=0), 12)
    for s, m in (('left', 1), ('right', -1)): a.hand(s, 1, on('root', (m * .16, .02, .74), palm=(-m, 0, 0), fingers=(0, -.5, -1)), 1)
    c = Cam(S.sc, (.10, -.265, 1.64), (2.70, -.265, 1.63), 60, 4, focus=lambda q: P, breath=.002).to(f(125.0), pos=(.34, -.27, 1.64), at=(2.70, -.27, 1.63), dur=160)
    S.cams = [(f(118.0), f(125.0) - 1, c)]; S.range = (f(118.0), f(125.0) - 1)
def before(S, n):
    standin_shop(); [setattr(bpy.data.objects[k], 'hide_render', True) for k in ('letter', 'newspaper') if k in bpy.data.objects]; [setattr(o, 'hide_render', True) for o in bpy.data.objects['book_149'].children]
from toys_letters import family  # noqa: E402
SHOTS = dict(word=word, wall=wall, family=family)
