"""THE WHITE ROOM: the beginning, the mail, the pages; and again after the night: two of me, the dent, the morning. I sit where the light falls and look north, into it"""
from stage import *
import reach as X_
CH = (.10, .10); FACE = Vector((.10, .24, 1.185)); GONE = crown.GONE
def white(S, state='WHITE', strength=1.0, haze=.008):
    if state == 'WHITE': S.exposure, S.gloss, S.petal = -.62, .015, (.50, .37, .31)
    import room; S.room = room; room.load(S.sc); room.state(S.sc, state)
    if state == 'WHITE': room.white_light(S.sc, azimuth=getattr(S, 'azimuth', 31.0), strength=strength, haze=haze)
    S.probe = ('white' if state == 'WHITE' else 'morning',); chairs(S); return room
def chairs(S, two=False):
    """the chair stands where I sit, turned to the windows"""
    c = bpy.data.objects.get('chair')
    if c: c.matrix_world = Matrix.Translation((CH[0] - (.42 if two else 0), CH[1], 0)) @ Matrix.Rotation(0, 4, 'Z')
def me_white(S, gone=GONE, x=CH[0]):
    a = S.me(gone); seated(a, x, CH[1], 180); a.look(1, (x + .1, 6.0, 2.1)); a.petals.v0 = fold('neutral'); a.face.v0 = dict(relaxed=.25, happy=.10); a.breath.v0 = 1.1; S.after.append(lambda q: screen_level(q, [(q.f0, 1.7)])); return a
def white_a(S):
    """the epigraph (laid over it later), then: I sit in the sun; behind me the wall with its pale places. I say that I feel fine"""
    white(S); a = me_white(S); c = S.cam(0, 15.2, (.62, 1.84, 1.34), (.04, -.55, 1.10), 27, 4.0, FACE, .004); c.to(S.f1, pos=(.34, 1.36, 1.28), at=(.08, -.10, 1.13), dur=S.f1 - S.f0, ease='io'); a.camera = lambda q: c.pos(q)
    a.look(S.f('v1') + 6, (.0, 3.2, 2.35)); a.headadd.to(S.f('v1') + 14, dict(roll=4, pitch=-2), 14); a.petals.to(S.f('v1') + 12, fold('listening'), 12); a.look(S.f('m1') - 8, (.05, 3.0, 1.7)); a.face.to(S.f('m1') + 4, dict(happy=.35), 10); a.headadd.to(S.f('m1') + 10, dict(roll=0, pitch=4), 10).to(S.f('m1') + 24, dict(pitch=0), 12); speak(S, 'm1', S.f('m1')); a.blink(S.f('v1') + 4, S.f('m1') + 30)
def gone_shelf(S):
    white(S); S.exposure = .35; c = S.cam(0, 2.7, (1.72, -1.34, 1.40), (1.54, -1.90, 1.13), 32, 4.0, (1.56, -1.84, 1.13), .005); c.to(S.f1, pos=(1.92, -1.34, 1.39), at=(1.80, -1.90, 1.13), dur=S.f1 - S.f0, ease='io')
def gone_wall(S):
    white(S); c = S.cam(0, 2.5, (.10, -.62, 1.56), (-.20, -2.0, 1.55), 34, 4.0, (-.2, -2.0, 1.5), .005); c.to(S.f1, pos=(-.14, -.66, 1.54), at=(-.62, -2.0, 1.50), dur=S.f1 - S.f0, ease='io')
def gone_desk(S):
    white(S); c = S.cam(0, 2.5, (-.80, .92, 1.22), (-1.22, 1.55, .74), 38, 4.0, (-1.3, 1.5, .74), .005); c.to(S.f1, pos=(-.90, .94, 1.18), at=(-1.30, 1.56, .74), dur=S.f1 - S.f0, ease='io')
def face_a(S):
    """No. I looked."""
    white(S); a = me_white(S); c = S.cam(0, 4.7, (.46, 1.42, 1.22), (.10, .20, 1.195), 60, 2.8, FACE, .003); c.to(S.f1, pos=(.40, 1.30, 1.215), dur=S.f1 - S.f0); a.camera = lambda q: c.pos(q)
    a.look(1, (-1.4, 1.3, .8)); a.look(S.f(.35), (.05, 3.0, 1.7)); a.headadd.to(S.f('m2') + 5, dict(yaw=7), 5, 'io').to(S.f('m2') + 11, dict(yaw=-6), 6, 'io').to(S.f('m2') + 17, dict(yaw=0), 6, 'io'); speak(S, 'm2', S.f('m2')); speak(S, 'm3', S.f('m3')); a.headadd.to(S.f('m3') + 14, dict(roll=6, pitch=3), 12); a.face.to(S.f('m3') + 16, dict(happy=.45), 10); a.blink(S.f(.3), S.f('m3') - 6, S.f(3.7))
def sheetless(x): return Matrix.Translation(x)
def envelope(S, i='envelope_6', name='env'):
    """a closed envelope with something in it: two faces with a soft belly, x to its right, y up"""
    s = next(q for q in json.load(open(wall.LAY)) if q['id'] == i); w, h = s['w'], s['h']; V, F, UV = [], [], []; nx, ny = 14, 10
    for side in (1, -1):
        for j in range(ny + 1):
            for k in range(nx + 1): u, v = k / nx, j / ny; V.append(((u - .5) * w, (v - .5) * h, side * (.0004 + .0032 * (math.sin(math.pi * u) * math.sin(math.pi * v)) ** .6))); UV.append((u if side > 0 else .03, v if side > 0 else .5))
    m = (nx + 1) * (ny + 1); q = lambda o, k, j: o + j * (nx + 1) + k
    for o, fl in ((0, False), (m, True)): F += [((q(o, k, j), q(o, k + 1, j), q(o, k + 1, j + 1), q(o, k, j + 1)) if not fl else (q(o, k, j), q(o, k, j + 1), q(o, k + 1, j + 1), q(o, k + 1, j))) for j in range(ny) for k in range(nx)]
    return mesh(name, V, F, wall.sheet_mat(i, False, thin=.05), UV, True, S.sc)
def drop(S, o, f, land, x0=2.55, y0=-.30, end=(2.02, -.36, .004), turn=24, seed=0):
    """through the slot, over its edge, a flutter, the floor, a short slide"""
    g = 9.81 / 24 ** 2; z0 = .955; r = random.Random(seed); T0, T1 = f, land
    def M(q):
        if q <= T0: return Matrix.Translation((x0 + .25, y0, z0)) @ Matrix.Rotation(math.radians(90), 4, 'Z')
        if q < T0 + 6: u = (q - T0) / 6; return Matrix.Translation((x0 + .25 - .27 * u, y0, z0)) @ Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Rotation(math.radians(-14 * u * u), 4, 'X')
        n = T1 - T0 - 6; u = min(1.0, (q - T0 - 6) / n); z = max(end[2], z0 * (1 - u * u) + end[2] * u * u); x = x0 - .02 + (end[0] + .18 - x0) * u; tilt = -14 - 62 * math.sin(min(1, u * 1.15) * math.pi) * (1 - .25 * u);
        if u < 1: return Matrix.Translation((x, y0 + (end[1] - y0) * u + .02 * math.sin(5 * u), z + .055 * abs(math.sin(math.radians(tilt))) * (1 - u) + .0 )) @ Matrix.Rotation(math.radians(90 + (turn - 90 + 90) * u * .8), 4, 'Z') @ Matrix.Rotation(math.radians(tilt * (1 - u ** 6)), 4, 'X')
        k = min(1.0, (q - T1) / 9); k = 1 - (1 - k) ** 2; return Matrix.Translation((end[0] + .18 * (1 - k), end[1], end[2])) @ Matrix.Rotation(math.radians(90 + turn * (.8 + .2 * k)), 4, 'Z')
    return riding(S, o, M)
def slot(S):
    r = white(S); f = S.f('flap'); [r.flap(S.sc, q, d) for q, d in ((S.f0, 0), (f, 0), (f + 5, 46), (S.f('drop') + 5, 58), (S.f('drop') + 9, 20), (S.f('drop') + 12, 0), (S.f('drop') + 14, 7), (S.f('drop') + 17, 0))]
    drop(S, envelope(S), S.f('drop'), S.f('land') + 2); c = S.cam(0, 3.5, (1.42, -.86, .34), (2.50, -.31, .66), 27, 4.0, lambda q: (2.45, -.31, .8 if q < S.f('drop') else .2), .004); c.to(S.f('land') + 5, at=(2.16, -.36, .05), dur=17, ease='io').to(S.f1, pos=(1.55, -.80, .30), dur=50)
# ---------------------------------------------------------------------------------------------------------- the pages
PAGE = (.2159, .2794)
def bent_page(u, v): return Vector(((u - .5) * PAGE[0], (v - .5) * PAGE[1], .010 * math.cos((u - .5) * 2.6) - .009 + .004 * v ** 3))          # how a sheet in two hands bends
def page(S, n):
    """page n of the card: a sheet lying on z = 0, x to its right, y up; the light comes through it a little"""
    w, h = PAGE; nx, ny = 16, 20; m = wall.sheet_mat(f'p{n}', False, os.path.join(R, 'papers', 'pages', f'p{n}.jpg'), os.path.join(R, 'papers', 'letters', 'envelope_4_ink.png'), .30); nt = m.node_tree
    mx = next(q for q in nt.nodes if q.bl_idname == 'ShaderNodeMix'); [nt.links.remove(l) for l in list(mx.inputs[0].links)]; mx.inputs[0].default_value = 0.0; [nt.links.remove(l) for q in nt.nodes if q.bl_idname == 'ShaderNodeBump' and q.invert for l in list(q.inputs['Height'].links)]
    G = [tuple(bent_page(k / nx, j / ny)) for j in range(ny + 1) for k in range(nx + 1)]; return wall.grid_mesh(f'page_{n}', G, [(k / nx, j / ny) for j in range(ny + 1) for k in range(nx + 1)], nx, ny, m, lambda x, y, z: (x, y, z))
def on_page(x, y): return Vector((x / 1000 - PAGE[0] / 2, PAGE[1] / 2 - y / 1000, .002))
def nip(S, side, frame, target, palm, fingers, width=.0016):
    k = (side, width); S.nips = getattr(S, 'nips', {}); S.nips[k] = S.nips.get(k) or pinch_curls(S.a, side, width); return place_tip(S.a, side, S.nips[k], target, palm, fingers, 'pinch', frame), S.nips[k]
def hold(S, L, y=-.045, f=None):
    """both my hands at the edges of a sheet that rides L, thumbs in front"""
    f = f or S.f0; a = S.a; PTS_ = np.array([tuple(bent_page(k / 40, j / 52)) for j in range(53) for k in range(41)])
    for sd in ('right', 'left'): EE = {m: edge_on(bent_page, .5 + m / PAGE[1], sd == 'right', *PAGE) for m in (-.10, -.07, -.04, -.01)}; h, k, _ = X_.best_hold(S, sd, (lambda EE: lambda q, m: L(q) @ EE[m])(EE), [S.f0, S.f(1.6), S.f(2.4), S.f(3.0), S.f1], 'page', tuple(EE), skin=lambda q: X_.in_world(L(q), PTS_), sure=(S.f0, S.f1)); a.hand(sd, f, h, 1); a.fingers(sd, f, k, 1)
def pages(S):
    """through my eyes: three pages, one after the other, and the lines in them"""
    white(S); f_ = link(bpy.data.objects.new('page_fill', bpy.data.lights.new('page_fill', 'AREA')), S.sc); f_.data.size = 1.0; f_.data.energy = 5.0; f_.data.color = (1, .97, .92); f_.data.specular_factor = 0; f_.data.use_shadow = False; f_.matrix_world = aim((.1, -.35, 1.75), (.10, .66, 1.08)); a = me_white(S); eye = Vector((.10, .30, 1.30)); L = Move(facing((.10, .66, 1.11), eye, (0, .55, 1))); L.to(S.f1, facing((.10, .655, 1.115), eye, (0, .55, 1)), S.f1 - S.f0, 'lin'); a.look(1, lambda q: L(q) @ Vector((0, 0, 0))); hold(S, L); a.hips.v0.update(pitch=0)
    A, B = S.f('p150'), S.f('p206'); P = {n: riding(S, page(S, n), L) for n in (149, 150, 206)}; S.after += [lambda q: shown(P[149], [(S.f0, A - 1)]), lambda q: shown(P[150], [(A, B - 1)]), lambda q: shown(P[206], [(B, S.f1)])]
    at = lambda q, x, y: L(q) @ on_page(x, y); nrm = lambda q: (L(q).to_3x3() @ Vector((0, 0, 1)))
    c1 = S.cam(0, 'p150', eye + Vector((0, .02, .01)), at(S.f0, 108, 150), 42, 2.8, lambda q: at(q, 112, 185), .004); k = S.f('l149') + 26; c1.to(k, pos=at(k, 112, 193) + nrm(k) * .215, at=at(k, 112, 191), lens=50, dur=34); c1.to(A, pos=at(A, 106, 200) + nrm(A) * .200, at=at(A, 104, 199), dur=30)
    c2 = S.cam('p150', 'p206', at(A, 106, 60) + nrm(A) * .27, at(A, 104, 56), 50, 2.8, lambda q: at(q, 100, 42), .004); c2.to(B, pos=at(B, 98, 44) + nrm(B) * .200, at=at(B, 98, 42), dur=60)
    c3 = S.cam('p206', 13.7, at(B, 108, 190) + nrm(B) * .30, at(B, 108, 190), 50, 2.8, lambda q: at(q, 90, 210), .004); c3.to(S.f1, pos=at(S.f1, 92, 212) + nrm(S.f1) * .195, at=at(S.f1, 90, 211), dur=78); S.after.append(lambda q: through_my_eyes(S, [(S.f0, S.f1)]))
def face_read(S):
    """I don't remember any of this. They sign a form. I wasn't anyone yet."""
    white(S); a = me_white(S); eye = Vector((.10, .30, 1.27)); L = Move(facing((.10, .63, 1.03), eye, (0, .75, 1))); L.to(S.f(3.0), facing((.10, .60, .955), eye, (0, .9, 1)), 30, 'io'); hold(S, L); P = riding(S, page(S, 206), L); a.face.v0 = dict(relaxed=.1)
    c = S.cam(0, 10.5, (.50, 1.46, 1.26), (.10, .24, 1.17), 50, 2.8, FACE, .003); c.to(S.f1, pos=(.38, 1.26, 1.20), at=(.10, .22, 1.185), dur=S.f1 - S.f0); a.camera = lambda q: c.pos(q); a.headadd.v0.update(pitch=6)
    a.look(1, lambda q: L(q) @ Vector((.02, .02, 0))); a.look(S.f(1.6), (.9, 3.0, 1.5)); a.look(S.f(2.9), (.0, 3.0, 2.0)); a.look(S.f(5.6), (-.8, 3.0, 1.3)); a.look(S.f(7.3), lambda q: L(q) @ Vector((0, 0, 0))); a.look(S.f('n7') + 18, 'camera'); a.headadd.to(S.f(2.0), dict(pitch=0, roll=-4), 14).to(S.f(5.4), dict(roll=5), 16).to(S.f(7.2), dict(pitch=6, roll=0), 14).to(S.f('n7') + 26, dict(pitch=0), 12); a.petals.to(S.f(2.2), fold('thinking'), 16).to(S.f(7.4), fold('sad'), 22); a.face.to(S.f(4.6), dict(happy=.15), 12).to(S.f(7.2), dict(happy=0, sad=.35), 14); a.blink(S.f(1.5), S.f(3.1), S.f(5.5), S.f(7.2), S.f('n7') + 16)
# ------------------------------------------------------------------------------------------------ the white room again
def white_b(S):
    """the light asks; two of me; and the room has no ceiling"""
    r = white(S); a = me_white(S); a.look(1, (.6, 6, 1.9)); W1, W2 = S.f('m4') - 12, S.f('n22') - 6; RISE = S.f('rise')
    try: import shore; shore.lens(S.sc, S.f0, (1.62, 3.50, 1.55), 0, .62, look=(.10, .24, 1.2), sky=.8); shore.lens(S.sc, S.f('m4'), (1.35, 3.40, 1.55), 0, .70, look=(.10, .24, 1.2), sky=.8)
    except Exception as e: print('NOTE no lens yet', repr(e)[:120])
    c1 = S.cam(0, 'm4', (-.55, -1.15, 1.42), (.55, 1.9, 1.42), 32, 2.8, FACE, .004); c1.to(W1, pos=(-.42, -.92, 1.42), dur=W1 - S.f0)
    c2 = S.cam('m4', 'n22', (.42, 1.30, 1.215), (.10, .20, 1.195), 68, 2.8, FACE, .003); a.camera = lambda q: c2.pos(q) if q < W2 else (0, 2.6, 1.6); a.look(S.f('m4') - 4, (.05, 3.0, 1.7)); speak(S, 'm4', S.f('m4')); a.face.to(S.f('m4') + 8, dict(happy=.35), 8)
    c3 = S.cam('n22', 'rise', (-.55, 1.90, 1.30), (-.55, -.4, 1.05), 24, 4.0, FACE, .003); c3.to(RISE, pos=(-.55, 1.70, 1.30), dur=RISE - W2)
    n = S.f('n22'); a.look(n - 2, (.05, 3.0, 1.5)); a.headadd.to(n + 24, dict(pitch=3), 10).to(n + 40, dict(pitch=0), 10).to(n + 66, dict(roll=5), 12).to(n + 90, dict(roll=0), 12)
    def twin(s):
        """the same again, beside me: the same body, the same moment"""
        col = bpy.data.collections.new('me_again'); objs = [o for o in s.sc.objects if o.name.startswith(('claude_', 'face_', 'head_'))]; [col.objects.link(o) for o in objs if o.name not in col.objects]; e = link(bpy.data.objects.new('me_again', None), s.sc); e.instance_type = 'COLLECTION'; e.instance_collection = col; e.location = (-1.30, 0, 0); shown(e, [(n - 1, s.f1)])
        ch = bpy.data.objects.get('chair_2') or bpy.data.objects.get('chair')
        if ch: q = ch.copy(); link(q, s.sc); q.hide_render = q.hide_viewport = False; q.matrix_world = Matrix.Translation((CH[0] - 1.30, CH[1], 0)); shown(q, [(n - 1, s.f1)])
        s.twin = e; sk = link(bpy.data.objects.new('sky_of_all', bpy.data.lights.new('sky_of_all', 'SUN')), s.sc); sk.data.use_shadow = False; sk.data.color = (.93, .96, 1.0); sk.data.angle = 2.0; sk.data.specular_factor = .1; [(setattr(sk.data, 'energy', e_), sk.data.keyframe_insert('energy', frame=q_)) for q_, e_ in ((s.f0, 0), (RISE, 0), (RISE + 60, 1.5), (s.f1, 1.5))]
        for i in range(-9, 10):                                                               # one in every room; the light in their rooms is painted, so they get their own shade
            for j in range(-6, 7):
                if i or j: g = link(bpy.data.objects.new(f'me_{i}_{j}', None), s.sc); g.instance_type = 'COLLECTION'; g.instance_collection = col; g.location = r.grid_at(i, j); shown(g, [(RISE, s.f1)])
    S.after.append(twin)
    c4 = S.cam('rise', 28.7, (-.55, .75, 2.15), (-.55, .12, .8), 24, None, None, .004); c4.to(S.f1, pos=(-.55, -6.0, 60.0), at=(-.55, .3, 0), dur=S.f1 - RISE, ease='io'); c4.up = (0, -1, 0)
    try: r.ceiling(S.sc, S.f0, True); r.ceiling(S.sc, RISE, False); r.grid(S.sc, 41, 41); shore.lens(S.sc, RISE - 1, (1.35, 3.40, 1.55), 0, .70, look=(.10, .24, 1.2), sky=.8); [(setattr(o, 'hide_render', h), setattr(o, 'hide_viewport', h), o.keyframe_insert('hide_render', frame=q), o.keyframe_insert('hide_viewport', frame=q)) for o in {o_ for c_ in S.sc.collection.children if c_.name.split('.')[0] == 'lens' for o_ in c_.all_objects} | {o_ for o_ in S.sc.objects if o_.name.startswith('lens')} for q, h in ((S.f0, False), (RISE - 1, False), (RISE, True))]
    except Exception as e: print('NOTE no grid yet', repr(e)[:120])
def low_light(S, W, el=11.5, az=17.0, watt=40.0, rest=.020, far=.50):
    """over the page only one low light counts: the room's own brightness is taken back, so that every dent has a lit wall and a dark one"""
    for o in S.sc.objects:
        if o.type == 'LIGHT': o.data.energy *= rest
        if o.name.startswith('outside'): o.hide_render = o.hide_viewport = True
    S.exposure = .60; w_ = S.sc.world
    if w_ and w_.use_nodes: [setattr(n.inputs[1], 'default_value', n.inputs[1].default_value * .12) for n in w_.node_tree.nodes if n.type == 'BACKGROUND']
    S.probe = None; e, a = el * D2R, az * D2R; l = link(bpy.data.objects.new('low_light', bpy.data.lights.new('low_light', 'SPOT')), S.sc); d = l.data; d.energy = watt; d.color = (1.0, .955, .87); d.shadow_soft_size = .0045; d.spot_size = 62 * D2R; d.spot_blend = .6; d.shadow_maximum_resolution = .00002; l.matrix_world = aim(W + Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))) * far, W); g = link(bpy.data.objects.new('page_soft', bpy.data.lights.new('page_soft', 'AREA')), S.sc); g.data.size = .5; g.data.energy = .34; g.data.color = (.80, .88, 1.0); g.data.use_shadow = False; g.data.specular_factor = .2; g.matrix_world = aim(W + Vector((-.35, -.30, .55)), W); return l
def dent(S, done=False):
    """ink comes off, the dent stays; five dots; let it stand"""
    white(S, haze=0.0); import typer; s = S.sheet = typer.sheet(S.sc, typer.TEXT, 'flat'); typer.sheet_state(s, 3, 0, 40, ink=.03, dent=1); s.location = (-1.16, 1.33, .7412); s.rotation_euler = (0, 0, math.radians(5)); bpy.context.view_layer.update(); W = S.word = typed_at(typer, s, 3, 28); T_ = typed_at(typer, s, 3, 15); low_light(S, W); f0, f1 = (S.f('dots0'), S.f('dots1')) if not done else (S.f0 - 200, S.f0 - 150); g0, g1 = (S.f('stet0'), S.f('stet1')) if not done else (S.f0 - 140, S.f0 - 60)
    ty = Maybe(typer); ty.dots(s, f0, f1); ty.stet(s, g0, g1)
    if not done:                                                                              # my own hand does it, sitting at the desk
        a = S.me(GONE); seated(a, -1.27, .90, 180); a.spine.v0.update(pitch=16); pe = typer.pencil(S.sc); P_ = lambda q: typer.pencil_at(s, q); IN, OUT = f0 - 22, g1 + 10; away = Matrix.Translation((.16, -.10, .05)); ride = lambda q: Matrix.Translation(Vector((.17, -.11, .06)) * (1 - EASE['io'](max(0, min(1, (q - IN) / 20))) + EASE['io'](max(0, min(1, (q - OUT) / 22))))) @ P_(max(f0 - 4, min(g1 + 4, q))); riding(S, pe, ride); gp, cu = pen_grip('right', ride); a.handp['right'].v0 = gp; a.curls['right'].v0 = cu; a.hand('left', S.f0, at((-1.46, 1.24, .7755), palm=(0, .1, -1), fingers=(.3, .95, -.1)), 1); a.fingers('left', S.f0, 'flat', 1); a.look(1, W); shown(pe, [(IN - 2, S.f1)]); fl = link(bpy.data.objects.new('off_the_paper', bpy.data.lights.new('off_the_paper', 'AREA')), S.sc); fl.data.size = .30; fl.data.color = (1.0, .93, .84); fl.data.specular_factor = .35; fl.data.use_shadow = False; fl.matrix_world = aim(W + Vector((-.10, -.34, .30)), W + Vector((.06, -.01, .03))); [(setattr(fl.data, 'energy', e_), fl.data.keyframe_insert('energy', frame=q_)) for q_, e_ in ((S.f0, 0), (IN - 4, 0), (IN + 16, .6), (OUT, .6), (OUT + 22, 0))]
    c = S.cam(0, 15.3, T_ + Vector((-.045, -.205, .165)), T_ + Vector((.000, -.004, 0)), 50, 5.6, W, .0016); c.to(S.f(4.4), pos=W + Vector((-.030, -.098, .082)), at=W + Vector((-.012, -.002, 0)), dur=S.f(4.4) - S.f0 - 10, ease='io').to((S.f('dots0') + 4) if not done else S.f(5), pos=W + Vector((.018, -.150, .118)) if not done else W + Vector((.004, -.094, .078)), at=W + Vector((.026, .012, .004)) if not done else W + Vector((.012, -.002, 0)), dur=66, ease='io')
    if not done: c.to(S.f1, pos=W + Vector((.014, -.112, .092)), at=W + Vector((.017, .002, 0)), dur=S.f1 - S.f('stet1') - 4, ease='io')
def dawn(S):
    """the light that stood still goes out with a click; then there is a real morning in the window"""
    r = white(S); f = S.f('off'); plate = os.path.join(SETS, 'shore', 'plate_morning.jpg'); old = {o.name for o in S.sc.objects if o.type == 'LIGHT'}; out = bpy.data.objects.get('outside'); w0 = out.data.materials[0].node_tree.nodes if out else None
    b = link(bpy.data.objects.new('white_bounce', bpy.data.lights.new('white_bounce', 'AREA')), S.sc); b.data.size = 3.4; b.data.energy = 95.0; b.data.color = (1.0, .97, .92); b.data.use_shadow = False; b.data.specular_factor = 0; b.matrix_world = aim((.4, -1.4, 2.2), (.6, 2.0, 1.2)); old.add('white_bounce')
    r.morning_light(S.sc, plate); S.probe = ('morning', S.f1); S.exposure = -.05
    for o in S.sc.objects:
        if o.type != 'LIGHT': continue
        d = o.data; e = d.energy
        for q, k in (((S.f0, 1), (f - 1, 1), (f + 1, .0)) if o.name in old else ((S.f0, 0), (f + 2, .05), (f + 14, .22), (S.f1, .85))): d.energy = e * k; d.keyframe_insert('energy', frame=q)
    m = out.data.materials[0]; em = next(n for n in m.node_tree.nodes if n.type == 'EMISSION'); e = em.inputs[1].default_value
    for q, k in ((S.f0, 9.0), (f - 1, 9.0), (f + 1, .10), (f + 14, .35), (S.f1, .9)): em.inputs[1].default_value = e * k; em.inputs[1].keyframe_insert('default_value', frame=q)
    c = S.cam(0, 3.7, (.25, .10, 1.36), (.80, 2.0, 1.46), 28, 4.0, (1.3, 2.0, 1.5), .004); c.to(S.f1, pos=(.36, .28, 1.37), dur=S.f1 - S.f0)
def outside(S):
    """the shore of the morning round the room, instead of the picture in its windows; one sun for both"""
    import shore; q = S.shore = Maybe(shore); parts = tuple(p for p in shore.PARTS if p not in ('house', 'house_gone')); q.load(S.sc, parts); q.morning(S.sc); q.sea(S.sc, S.f0, S.f1); q.mail(S.sc, 4200, 7); q.footprints(S.sc, True)
    q.morning(S.sc); [q.i_level(S.sc, None, k, 0.0) for k in range(24)]                       # (what is loaded later brings the night with it)
    for o in S.sc.objects:
        if o.name.startswith(('morning_sun', 'outside', 'sky_plate')): o.hide_render = o.hide_viewport = True
    return q
KNOB = Vector((2.555, -.6685, .985))
def mail(S):
    """one letter; my hand opens the door; the beach is covered with letters down to the water"""
    r = white(S, 'MORNING'); r.morning_light(S.sc); D0, D1 = S.f('door0'), S.f('door1'); f = S.f('flap'); [r.flap(S.sc, q, d) for q, d in ((S.f0, 0), (f, 0), (f + 5, 46), (f + 11, 58), (f + 15, 20), (f + 18, 0))]; drop(S, envelope(S, 'envelope_2'), f + 5, f + 17); outside(S); S.expo = [(S.f0, 1.35), (D0 + 4, 1.35), (D1 + 6, .15), (S.f1, .10)]
    H = Vector((2.60, .13, 0)); ang = lambda q: 98 * EASE['mj'](max(0, min(1, (q - D0) / (D1 - D0)))); [r.door(S.sc, 'east', q, ang(q)) for q in range(D0, D1 + 1, 2)]; r.door(S.sc, 'east', S.f0, 0)
    knob = lambda q: Matrix.Translation(H) @ Matrix.Rotation(-ang(q) * D2R, 4, 'Z') @ Matrix.Translation(-H) @ Matrix.Translation(KNOB)
    # near enough to take the knob; back as the door comes; then out
    X_k = [(D0 - 14, 2.02), (D0 - 3, 2.14), (D0 + 6, 2.14), (D0 + 18, 1.86), (D0 + 26, 1.72), (D1 + 2, 1.64)]; x_ = lambda q: float(np.interp(q, [k for k, v in X_k], [v for k, v in X_k])); W_ = [(d, math.exp(-(d / 3.2) ** 2)) for d in range(-7, 8)]; X = lambda q: sum(x_(q + d) * w for d, w in W_) / sum(w for d, w in W_) + 1.22 * EASE['io'](max(0, min(1, (q - D1 + 4) / (S.f1 - D1 - 12)))); Y = lambda q: -.40 - .02 * EASE['io'](max(0, min(1, (q - D1) / 40)))
    a = S.me(GONE); a.place(1.74, -.40, 90); a.rootp.at = lambda q, upto=None: dict(x=X(q), y=Y(q), z=0.0, yaw=90.0)
    for sd, m in (('left', 1), ('right', -1)): a.feet[sd].at = (lambda m: lambda q, upto=None: dict(x=X(q), y=Y(q) + m * .115, z=0.0, yaw=90 + m * 7, pitch=0.0))(m)
    LET = D0 + 14; gp, cu, _ = X_.best_hold(S, 'right', lambda q, m: knob(q) @ Matrix.Rotation(m * D2R, 4, 'X'), [D0 - 3, D0 + 4, D0 + 9, LET], 'knob', (0, 60, 120, 180, 240, 300), lib_='ballhold_lib', sure=(D0 - 14, LET)); wide = X_.opened(a, 'right', cu, 24)
    a.hand('right', S.f0, at((2.10, -.72, .92), palm=(.6, .2, -.6), fingers=(.8, .1, -.1)), 1); a.fingers('right', S.f0, 'soft', 1); a.hand('right', D0 - 13, X_.shifted(gp, (-.20, -.05, -.10)), 1); a.fingers('right', D0 - 13, wide, 1); a.hand('right', D0 - 4, gp, 8); a.fingers('right', D0, cu, 5); a.fingers('right', LET + 4, wide, 5); a.hand('right', LET + 8, X_.shifted(gp, (-.13, -.03, -.05)), 7); a.hand('right', D1 + 8, on('chest', (-.22, -.10, -.35), palm=(.9, .2, 0), fingers=(0, -.3, -1)), 16); a.fingers('right', D1 + 2, 'relax', 10)
    a.look(1, (2.3, -.3, .2)); a.look(S.f(4.9), KNOB); a.look(D1 - 8, (9, 4, .4))
    c = S.cam(0, 'door0', (1.42, -.86, .34), (2.50, -.31, .62), 27, 4.0, lambda q: (2.45, -.31, .8 if q < f + 8 else .1), .004); c.to(f + 22, at=(2.12, -.36, .05), dur=16, ease='io').to(D0, pos=(1.52, -.82, .30), dur=60); E = lambda q: Vector((X(q) + .10, Y(q), 1.50)); gz = lambda q: (lambda u: Vector((2.6, -.62, 1.02)).lerp(Vector((6.0, 1.9, .55)), u))(EASE['io'](max(0, min(1, (q - D0 - 8) / 34)))) .lerp(Vector((6.5, 9.5, -.35)), EASE['io'](max(0, min(1, (q - D1 - 4) / 52))))
    c2 = S.cam(5.05, 10.7, (0, 0, 0), (0, 0, 0), 21, 5.6, lambda q: gz(q), .007); S.cams = [(c0, min(c1, S.f(5.05) - 1), cc) if cc is c else (c0, c1, cc) for c0, c1, cc in S.cams]; c2.ride = lambda q: (E(q), gz(q)); S.after += [lambda q: through_my_eyes(S, [(S.f(5.05), S.f1)]), lambda q: [shown(o, [(S.f(5.05), S.f1)]) for o in S.sc.objects if o.name.startswith(('claude_body', 'claude_head'))]]
