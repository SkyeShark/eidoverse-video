"""THE WORD FAMILY in carved wood, stop motion on threes, 125 - 136 s. place(S.sc, root_matrix) appends the letters and keys them.
s and t never move. guest: a brass ball rolls up like a small sun. host: a lit door. hostile: red wedges, and the lamp goes. one word: it balances, and never settles"""
from stage import *
import json, random
F = C.fr; J = json.load(open(os.path.join(ASSETS, 'letters', 'places.json'))); SC = .060 / J['SZ']; GX = J['W']['ghosti']['g'] + J['ws']['g'] * J['SZ'] / 2; X0P = GX + .1985 / SC; SX = lambda x: (x - X0P) * SC; T0, T1 = 125.0, 136.0
sm = lambda x: x * x * (3 - 2 * x); lin = lambda x: x
def back(x, s=1.9): x = x - 1; return x * x * ((s + 1) * x + s) + 1
def K(t, *kv, e=sm):
    if t <= kv[0][0]: return kv[0][1]
    for (a, u), (b, v) in zip(kv, kv[1:]):
        if t <= b: q = e((t - a) / (b - a)) if b > a else 1; return u + (v - u) * q
    return kv[-1][1]
def cx(word, c): return SX(J['W'][word][c] + J['ws'][c] * J['SZ'] / 2)
PIV = .0315; TOP = PIV + .038                                                                                 # the beam rests on the fulcrum; the letters stand at TOP
STOP = -.2489                                                                                                 # here the ball's skin meets the bowl of the g (the g of 'guest')
FLX = cx('ghosti', 'g') - .0395                                                                               # the flower's wire stands here in the beam
OUTL = json.load(open(os.path.join(ASSETS, 'letters', 'outlines.json')))
FEET = {'L_' + c: [((x - OUTL[c]['w'] / 2) * .060, z * .060) for k in OUTL[c]['c'] for x, z in k if z < .3] for c in 'hosteluis'}; FEET.update(arch=[(-.031, 0), (.031, 0)], wedge_small=[(-.026, 0), (.026, 0)], wedge_a=[(0, 0), (.23, -.0675)])
def stand(n, M):
    """whatever stands on the beam touches it: a hand never sets a thing down quite straight, then it stands on one corner, not in the wood"""
    return Matrix.Translation((0, 0, TOP - min((M @ Vector((x, 0, z))).z for x, z in FEET[n]))) @ M
def sway(t): return 0.0 if t < 134.05 else 2.6 * math.sin(1.9 * (t - 134.05)) * min(1, (t - 134.05) / .5)
def rolls(t, dt=1 / 240):
    """how far the ball has rolled along the tilting beam (m): a slope moves it, the wood's grain holds it back"""
    x, v, q = 0.0, 0.0, 134.05
    while q < t: a = 9.81 * .714 * math.sin(sway(q) * D2R) * .19; v += (a - 1.6 * v - 2.0 * x) * dt; x += v * dt; q += dt
    return x
FLOWER = {127.5: (.036, 4.0, 0), 127.625: (.150, 8.5, -.012), 133.25: (.185, -9.0, -.050), 133.375: (.060, -5.0, -.024), 133.5: (0, 2.6, 0), 133.625: (0, -1.4, 0), 133.75: (0, .6, 0)}      # lift, lean, aside: pulled out of its hole; planted again, from the left, clear of the g that comes down beside it
def pose(t):
    """{object: matrix in the stage's space}, sway of the beam (deg)"""
    r = random.Random(int(round(t * 8))); jit = lambda: Matrix.Translation((r.gauss(0, .00022), r.gauss(0, .00022), 0)) @ Matrix.Rotation(r.gauss(0, .30) * D2R, 4, 'Y') @ Matrix.Rotation(r.gauss(0, .5) * D2R, 4, 'Z'); O = {}
    seqs = [(124.0, 'ghosti'), (127.55, 'guest'), (129.45, 'host'), (131.05, 'hostile'), (132.95, 'ghosti')]; UPZ = .30
    for c in 'ghostuel':
        keys = []; k = sum(map(ord, c)) % 3 * .07
        for a, w in seqs: on_ = c in J['W'][w]; keys.append((a + k, cx(w, c) if on_ else (keys[-1][1] if keys else cx('guest' if c in 'gue' else 'hostile', c)), on_))
        x, vis = keys[0][1], 1.0 if keys[0][2] else 0.0; z, y, turn = (0 if vis else UPZ), 0, 0
        for (a, p, oa), (b, q, ob) in zip(keys, keys[1:]):
            if t >= b:
                u = min(1, (t - b) / .42); x = p + (q - p) * back(u, 1.1) if (oa and ob) else q; z0, z1 = (0 if oa else UPZ), (0 if ob else UPZ); z = z0 + (z1 - z0) * (sm(u) if z1 else u ** 1.7 if u < 1 else 1); y = -.028 * sm(min(1, u / .25)) if (oa and not ob) else 0; turn = (16 if c in 'gul' else -14) * (1 - u if z1 == 0 else u) * (abs(z1 - z0) > .1)
                if z1 == 0 and u >= 1 and t - b < .62: z = .004 * (1 if t - b < .52 else 0)                      # it lands, bounces a hair, stands
        if z < UPZ * .98: O['L_' + c] = Matrix.Translation((x, y, TOP + max(0, z))) @ Matrix.Rotation(-turn * D2R, 4, 'Y') @ jit(); O['L_' + c] = stand('L_' + c, O['L_' + c]) if z <= 0 and c != 'g' else O['L_' + c]
        else: O['L_' + c] = Matrix.Translation((x, 3, 0))
    ws = J['ws']['i'] * J['SZ'] / 2; home, inn = cx('ghosti', 'i'), cx('hostile', 'i'); out, near, door = SX(5.9 + ws), SX(4.05 + ws), SX(4.55)
    xi = K(t, (126.2, home), (126.95, out), (127.9, out), (128.6, near), (129.5, near), (130.15, door), (131.05, door), (131.45, inn), (132.95, inn), (133.35, home)); walk = 126.2 < t < 126.95 or 127.9 < t < 128.6 or 129.5 < t < 130.15
    th = 11 * math.sin(2 * math.pi * (t - 126.2) * 4) if walk else (K(t, (128.6, 0), (128.85, 15), (129.2, 0)) if 128.6 < t < 129.25 else 0); foot = J['ws']['i'] * .060 / 2 * (1 if th > 0 else -1)      # it walks on its corners; it bows
    O['L_i'] = Matrix.Translation((xi, 0, TOP)) @ Matrix.Translation((foot, 0, 0)) @ Matrix.Rotation(th * D2R, 4, 'Y') @ Matrix.Translation((-foot, 0, 0)) @ jit(); O['L_i'] = stand('L_i', O['L_i'])
    O['_nod'] = K(t, (126.95, 0), (127.1, -10), (127.4, -10), (127.6, 0), (128.6, 0), (128.85, 16), (129.2, 0), (131.45, 0), (131.6, -14), (132.9, -14), (133.2, 0))
    # guest: the ball rolls in from the far left like a small sun, knocks against the g and rolls back a little; the g gives and stands again. Later it lies at the end of the beam
    bx = K(t, (127.75, -.72), (128.0, -.47), (128.125, -.358), (128.25, STOP), (128.375, -.2680), (128.5, -.2795), (128.625, -.2828), (128.75, -.283), e=lin) if t < 133 else K(t, (133.2, -.283), (133.75, -.405), e=back) + rolls(t)
    O['ball'] = Matrix.Translation((bx, .012, TOP + .0225)) @ Matrix.Rotation(bx / .0225, 4, 'Y'); give = {128.25: .35, 128.375: 1.25, 128.5: -.55, 128.625: .2}.get(round(t * 8) / 8, 0)
    if give: O['L_g'] = O['L_g'] @ Matrix.Rotation(give * D2R, 4, 'Y')
    # host: a small lit door comes up behind the i
    az = K(t, (129.62, .30), (130.12, 0), e=lambda u: u ** 1.8 if u < 1 else 1) if t < 131 else K(t, (131.0, 0), (131.35, .32)); O['arch'] = Matrix.Translation((door, 0, TOP + az)) @ jit() if az < .29 else Matrix.Translation((0, 3, 0)); O['arch'] = stand('arch', O['arch']) if az <= 0 else O['arch']; O['arch_glow'] = O['arch'].copy()
    # hostile: three red wedges
    h = K(t, (131.38, 0), (131.80, 1), e=back) * K(t, (132.95, 1), (133.3, 0)); rj = lambda s: Matrix.Rotation(r.gauss(0, s) * D2R, 4, 'Y') if h > .9 else Matrix(); hide = Matrix.Translation((0, 3, 0))
    O['wedge_a'] = stand('wedge_a', Matrix.Translation((.62 - .50 * h, .0262, TOP + .001)) @ Matrix.Rotation(-16.4 * D2R, 4, 'Y') @ rj(.5)) if h > .02 else hide
    O['wedge_b'] = Matrix.Translation((-.33 + .12 * h, .030, TOP + .30 - .215 * h)) @ Matrix.Rotation(-122 * D2R, 4, 'Y') @ rj(.6) if h > .02 else hide
    O['wedge_c'] = Matrix.Translation((-.62 + .40 * h, -.075, .036)) @ Matrix.Rotation(math.pi - 14.9 * D2R * -1, 4, 'Y') @ rj(.6) if h > .02 else hide
    ws_ = K(t, (133.35, .82), (133.85, .405), e=back); O['wedge_small'] = stand('wedge_small', Matrix.Translation((ws_, .012, TOP)) @ jit()) if t > 133.35 else hide
    # the flower: one piece with its wire. It is pulled up out of its hole and planted again like the other toys, and turns on the wire's end the way a paper windmill does
    up, lean, dx = FLOWER.get(round(t * 8) / 8, (0, 0, 0)); gone = 127.7 < t < 133.2; q = random.Random(int(round(t * 8)) + 900); lean += q.gauss(0, .22)
    O['starwire'] = hide if gone else Matrix.Translation((FLX + dx, 0, TOP + up)) @ Matrix.Translation((0, .020, 0)) @ Matrix.Rotation(lean * D2R, 4, 'Y') @ Matrix.Translation((0, -.020, 0))
    O['star'] = hide if gone else O['starwire'] @ Matrix.Translation((-.004, 0, .0815)) @ Matrix.Rotation((5 * (t - 125) if t < 130 else 7 * (t - 134.2)) * D2R, 4, 'Y'); return O, sway(t)
def dark(t): return 131.98 <= t < 132.95
def place(S, root=None, letters_only=False):
    root = root or Matrix.Translation((-.30, .30, .8632 if S.real else .86))                                     # (the old bench top stands a millimetre or two proud here and there)
    with bpy.data.libraries.load(os.path.join(ASSETS, 'letters', 'letters.blend')) as (s, d): d.objects = [n for n in s.objects if not n.startswith('tb_')]
    P = {o.name.split('.')[0]: o for o in d.objects if o}; [S.sc.collection.objects.link(o) for o in P.values()]; beam = ('beam_back', 'beam_front', 'beam_front_r'); nod0 = P['L_i_dot'].location.copy(); lib = []
    for k in range(int((T1 - T0) * 8)):
        t = T0 + k / 8; f = F(t); O, sw = pose(t); B_ = Matrix.Translation((0, 0, PIV)) @ Matrix.Rotation(sw * D2R, 4, 'Y') @ Matrix.Translation((0, 0, -PIV)); fixed = {'fulcrum': Matrix.Translation((0, 0, 0)), **{b: B_ @ Matrix.Translation((0, 0, TOP)) for b in beam}}
        for n, o in P.items():
            if n == 'L_i_dot': o.location = nod0; o.rotation_mode = 'XYZ'; o.location.x = nod0.x + .0035 * math.sin(O['_nod'] * D2R); o.rotation_euler = (0, O['_nod'] * D2R, 0); o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_euler', frame=f); continue
            M = fixed.get(n)
            if M is None: M = O.get(n); M = (B_ @ M if n != 'wedge_c' else M) if M is not None else Matrix.Translation((0, 3, 0))
            o.rotation_mode = 'QUATERNION'; l, q, s_ = (root @ M).decompose(); o.location, o.rotation_quaternion, o.scale = l, q, s_; [o.keyframe_insert(p, frame=f) for p in ('location', 'rotation_quaternion', 'scale')]
    for o in P.values():
        if o.animation_data and o.animation_data.action:
            for la in o.animation_data.action.layers:
                for st in la.strips:
                    for cb in st.channelbags:
                        for fc in cb.fcurves:
                            for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
    return P, root
def family(S):
    f = F; f0, f1 = f(T0), f(T1) - 1; P, R = place(S); at_ = lambda x, y, z: tuple(R @ Vector((x, y, z)))
    # a sheet of paper stands behind, curved up from the bench
    n = 40; vs, fs = [], []
    for j in range(n + 1):
        u = j / n; a = u * 1.55; y, z = (.16 + .20 * math.sin(min(a, math.pi / 2)), .20 * (1 - math.cos(min(a, math.pi / 2)))) if u < .55 else (.36, .20 + (u - .55) * 1.0)
        y, z = (-.32 + u / .45 * .50, 0) if u < .45 else ((.18 + .16 * math.sin((u - .45) / .2 * math.pi / 2), .16 * (1 - math.cos((u - .45) / .2 * math.pi / 2))) if u < .65 else (.34 + .02 * (u - .65), .16 + (u - .65) * 1.6)); vs += [R @ Vector((x, y, z + .0006)) for x in (-.86, .86)]
    fs = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(n)]; m = bpy.data.meshes.new('cove'); m.from_pydata(vs, [], fs); [setattr(p, 'use_smooth', True) for p in m.polygons]; o = bpy.data.objects.new('cove', m); S.sc.collection.objects.link(o); m.materials.append(paper_mat()); S.cove = o
    c = Cam(S.sc, at_(-.035, -1.42, .150), at_(-.035, 0, .078), 82, 5.6, focus=lambda q: Vector(at_(0, 0, .09)), breath=.0008).to(f(133.6), pos=at_(-.03, -1.36, .148), dur=205).to(f(134.5), pos=at_(0, -2.02, .155), at=at_(0, 0, .072), dur=20); S.cams = [(f0, f1, c)]; S.range = (f0, f1); S.threes = True
    if S.real:                                                                                                # the bench's pegs are pushed down out of the way
        for n_ in ('bench_dog_1', 'bench_dog_2', 'bench_dog_3'):
            if n_ in bpy.data.objects: bpy.data.objects[n_].location.z -= .035
    if S.real: S.after = [lambda S_: light(S_, R)]
def paper_mat():
    m = mat('cove_paper', (.80, .735, .61), .92); nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 700; n1.inputs['Detail'].default_value = 5; n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 9; n2.inputs['Detail'].default_value = 5; [nt.links.new(tc.outputs['Object'], n.inputs['Vector']) for n in (n1, n2)]; bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = .00025; bp.inputs['Strength'].default_value = .5; nt.links.new(n1.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal']); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .93; mr.inputs['To Max'].default_value = 1.05; nt.links.new(n2.outputs[0], mr.inputs[0]); mu = nt.nodes.new('ShaderNodeVectorMath'); mu.operation = 'SCALE'; mu.inputs[0].default_value = (.80, .735, .61); nt.links.new(mr.outputs[0], mu.inputs['Scale']); nt.links.new(mu.outputs[0], b.inputs['Base Color']); return m

def light(S, R):
    """lamplight on paper; at 'hostile' the lamp goes out and one hard red light comes in low"""
    sc = S.sc; A, B = F(131.98 + .02), F(132.95); at_ = lambda x, y, z: R @ Vector((x, y, z))
    import shots_t; shots_t.clear_bench(S)

    def lamp(n, kind, loc, to, size, w, col, spans, spot=None):
        d = bpy.data.lights.new(n, kind); d.color = col; o = bpy.data.objects.new(n, d); sc.collection.objects.link(o); o.location = at_(*loc); o.rotation_euler = (at_(*to) - at_(*loc)).to_track_quat('-Z', 'Y').to_euler()
        if kind == 'AREA': d.shape = 'DISK'; d.size = size
        else: d.shadow_soft_size = size
        if spot: d.spot_size = spot * D2R; d.spot_blend = .35
        for f, k in spans: d.energy = w * k; d.keyframe_insert('energy', frame=f)
        for la in d.animation_data.action.layers:
            for st in la.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves: [setattr(k_, 'interpolation', 'CONSTANT') for k_ in fc.keyframe_points]
        return o
    day = [(1, 1), (A, 0), (B, 1)]; night = [(1, 0), (A, 1), (B, 0)]
    lamp('key_family', 'AREA', (-.62, -.70, .78), (0, 0, .06), .16, 9.0, (1, .80, .56), day); lamp('fill_family', 'AREA', (.9, -1.0, .55), (0, 0, .08), .7, 2.2, (.62, .75, 1.0), day)
    lamp('hostile_key', 'SPOT', (.92, -.46, .085), (-.05, .02, .09), .006, 34.0, (1, .30, .16), night, 60); lamp('hostile_rim', 'AREA', (-.9, .10, .60), (0, 0, .08), .10, 1.1, (.40, .55, 1.0), night)
    for f, k in ((1, .55), (A, 0.0), (B, .55)): S.WS.level('lamp', k, f)
    for f, k in ((1, .5), (A, .12), (B, .5)): S.WS.level('window', k, f); S.WS.level('embers', k, f)
