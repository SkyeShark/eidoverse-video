"""ACT FIVE: first light, a robin, and you"""
from stage import *
import math
from shots_d import seated, the_bench, MEX, BEHIND, B, ground, before  # noqa: F401
import json, numpy as np
F = C.fr
ROB = Vector((.16, .275, .861))                                                                              # where the robin holds the crest rail
def robin(S, f0=None, place=ROB, yaw=0.0):
    """the real bird with its actions laid out on the film's clock, or a stand-in the size of one"""
    p = os.path.join(ASSETS, 'robin', 'robin.blend')
    if S.real and os.path.exists(p): S.robin = True; return
    m = mat('si_robin', (.85, .25, .08)); o = box('robin', (.06, .09, .075), (place.x, place.y, place.z + .055), m, .025); box('robin_head', (.045, .045, .042), (place.x, place.y - .025, place.z + .105), m, .02)
def lips(S, *ids):
    """my mouth on the words: visemes from the recording's own loudness and the spelling of each word"""
    import wave, numpy as np
    A = {}
    V_ = dict(a='AA', e='E', i='I', o='O', u='U', y='I', m='MBP', b='MBP', p='MBP', f='FV', v='FV', w='U', r='U', l='L', t='L', d='L', n='L', s='CH', c='CH', h='E', k='E', g='E', j='CH')
    data = {}
    for i in ids:
        import struct; p = os.path.join(G, 'audio', 'vo', i + '.npy')
        env = np.load(p); words = C.VO[i]['words']; t0 = C.SAY[i]
        for w, a, b in words:
            L = [c for c in w.lower() if c.isalpha()]; L = [c for k, c in enumerate(L) if not (k and L[k - 1] == c)]
            for k, c in enumerate(L): data.setdefault(i, []).append((t0 + a + (b - a) * k / len(L), t0 + a + (b - a) * (k + 1) / len(L), V_.get(c, 'E')))
        A[i] = (t0, env)
    def at_(q):
        t = (q - 1) / 24; out = {k: 0.0 for k in ('AA', 'E', 'I', 'O', 'U', 'MBP', 'FV', 'L', 'CH')}
        for i, (t0, env) in A.items():
            k = int((t - t0) * 100)
            if -6 <= k < len(env) + 8:
                e = float(env[max(0, min(len(env) - 1, k))])
                for a, b, v in data[i]:
                    if a - .05 <= t <= b + .05: u = min(1, (t - a + .05) / .05, (b + .05 - t) / .05); out[v] = max(out[v], u * (.25 + .75 * e) * (1.0 if v != 'MBP' else .9))
        return out
    return at_
def blue(S):
    """192 - 198 s: first light; a robin comes down on the back of the bench; only my eyes move"""
    a = seated(S, S.a); f = F; the_bench(S); robin(S); f0, f1 = f(192.0), f(198.0) - 1; a.hips.v0.update(z=-.382); a.petals.v0 = crown('resting'); a.headadd.v0.update(pitch=9, roll=3); a.face.v0 = dict(blink=1.0); a.breath.v0 = .7; a.crown_life.v0 = .15; a.look(1, (-1.0, -6, .7)); a.spine.v0.update(pitch=9)
    a.face.to(f(195.3), dict(blink=.55), 5).to(f(195.9), dict(blink=.0), 7); a.look(f(195.9), (-.9, -6, 1.0)); a.eyes.to(f(196.35), dict(left=26), 4).to(f(197.1), dict(left=20, down=-4), 5); a.headadd.to(f(197.6), dict(pitch=4), 24); a.breath.to(f(195.6), .25, 6).to(f(197.8), .9, 20)
    c = Cam(S.sc, (1.22, -1.72, 1.02), (-.08, .10, 1.02), 48, 2.8, focus=lambda q: (MEX, -.10, 1.22)).focus(f(194.7), (ROB.x, ROB.y, ROB.z + .07), 12).focus(f(196.2), (MEX, -.12, 1.22), 10).to(f1, pos=(1.12, -1.66, 1.03), at=(-.10, .10, 1.04), dur=140); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
def sing(S):
    """198 - 206 s: it sings, and my petals lift one after another, dropping their snow, and turn to it like ears"""
    a = seated(S, S.a); f = F; the_bench(S); robin(S); f0, f1 = f(198.0), f(206.0) - 1; a.hips.v0.update(z=-.382); a.petals.v0 = crown('resting'); a.headadd.v0.update(pitch=4, roll=2); a.crown_life.v0 = .2; a.breath.v0 = .8; a.look(1, (.10, -1.0, .98)); a.spine.v0.update(pitch=7); S.sheds = []
    for k, i in enumerate((3, 4, 2, 5, 1, 0)):                                                                  # petal 0 is the top one, 3 points to my left, where the bird is
        t = 199.35 + .42 * k; a.petals.to(f(t) + 5, {i: 6.0}, 6, 'over'); S.sheds.append((i, f(t)))
    [a.petals.to(f(t), {i: 20.0}, 18) for i, t in ((6, 202.75), (7, 202.75), (8, 202.8), (9, 202.85), (10, 203.0), (11, 203.1))]; a.crown_life.to(f(201.5), 1.0, 20); S.sheds += [(9, f(202.2)), (11, f(202.45))]; S.slides = {0: dict(lean=(4, 1, 0)), 11: dict(lean=(-7, 2, 0), hold=(.04, .14), glue=.3)}      # and the two big slabs on the far side go as those petals rise; the top ones slide off sideways, not over my face
    a.look(f(200.3), (ROB.x, ROB.y - .02, ROB.z + .10)); a.headadd.to(f(201.4), dict(roll=9, pitch=0), 26); a.spine.to(f(201.2), dict(yaw=13, pitch=5, lean=3), 30); a.face.to(f(200.8), dict(relaxed=.25, happy=.15), 12).to(f(203.2), dict(happy=.55), 18); a.blink(f(200.15), f(203.9))
    for t in (204.02, 204.35, 204.75): a.petals.to(f(t), {2: -4.0, 3: -4.0, 4: -4.0}, 5).to(f(t) + 9, {2: 12.0, 3: 10.0, 4: 12.0}, 8)
    for t, i, rest in ((204.02, 10, 20.0), (204.35, 11, 20.0), (204.683, 0, 8.0)): a.petals.to(f(t) - 1, {i: 74.0}, 4).to(f(t) + 8, {i: rest}, 7, 'over')          # and I answer in the pause of its song, E G A: one petal bows for each note, the higher the note the further to the right (as in the next shot)
    S.sheds.append((10, f(204.02) - 3))
    c = Cam(S.sc, (.56, -1.30, 1.12), (-.13, .06, 1.10), 58, 2.2, focus=lambda q: (MEX + .03, -.13, 1.22)).to(f1, pos=(.48, -1.24, 1.12), at=(-.14, .06, 1.12), dur=185); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
def pulls(S):
    """206 - 214 s: the two of us, close; I answer with a petal; it thinks that over"""
    a = seated(S, S.a); f = F; the_bench(S); robin(S); f0, f1 = f(206.0), f(214.0) - 1; a.hips.v0.update(z=-.382); a.petals.v0 = {**{k: 20.0 for k in range(6, 12)}, 0: 8.0, 1: 6.0, 2: 12.0, 3: 10.0, 4: 12.0, 5: 6.0}; a.petals.to(f(207.6), {**crown('listening'), 2: 6.0, 3: 4.0, 4: 6.0}, 32); a.headadd.v0.update(roll=9); a.spine.v0.update(yaw=14, pitch=5, lean=3); a.face.v0 = dict(relaxed=.25, happy=.55); a.face.to(f(207.2), dict(happy=.40), 24); a.look(1, (ROB.x, ROB.y - .02, ROB.z + .10))
    # my answer, B A G E G in the pause of its song (209.35 s, three notes a second): one petal bows for each note, the higher the note the further to the right in the picture. They are the ones on top, that you see square on; my head nods along and stays half turned to you, only my eyes are on the bird
    for t, i in ((209.35, 1), (209.683, 0), (210.017, 11), (210.35, 10), (210.683, 11)): a.petals.to(f(t) - 1, {i: 84.0}, 4).to(f(t) + 8, {i: 14.0}, 7, 'over'); a.headadd.to(f(t), dict(pitch=5.0), 3).to(f(t) + 5, dict(pitch=0.0), 4)
    a.petals.to(f(211.05), {k: 8.0 for k in (8, 9, 10, 11, 0, 1)}, 8, 'over').to(f(212.3), {k: 28.0 for k in (8, 9, 10, 11, 0, 1)}, 24)
    a.look(f(207.6), (-.6, -8, 1.1)); a.headadd.to(f(207.9), dict(roll=2), 18); a.spine.to(f(207.9), dict(yaw=2), 20); a.look(f(208.65), (ROB.x, ROB.y - .02, ROB.z + .10)); a.headadd.to(f(209.1), dict(roll=7, yaw=-14), 12).to(f(212.0), dict(yaw=0), 20); a.spine.to(f(209.2), dict(yaw=6), 16).to(f(212.2), dict(yaw=12), 26); a.blink(f(207.5), f(209.0), f(211.3), f(212.7)); a.petals.to(f(213.3), crown('curious'), 5); a.eyes.to(f(213.45), dict(left=18), 3)      # a sound behind us
    c = Cam(S.sc, (.62, -1.06, 1.12), (-.12, .10, 1.112), 52, 2.0, focus=lambda q: (MEX + .05, -.12, 1.22)).focus(f(207.6), (ROB.x, ROB.y, ROB.z + .07), 12).focus(f(209.1), (MEX + .05, -.12, 1.22), 12).focus(f(212.0), (ROB.x, ROB.y, ROB.z + .07), 12).focus(f(213.2), (MEX + .05, -.12, 1.22), 8).to(f1, pos=(.56, -1.00, 1.12), at=(-.13, .10, 1.112), dur=185); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
EYE = Vector((1.36, 1.10, 1.62))                                                                              # where the guest stands at the end of the path
def steps(S):
    """214 - 220 s: your eyes: up the last of the path; I turn round and see you: Oh. Hello."""
    a = seated(S, S.a); f = F; the_bench(S); robin(S); f0, f1 = f(214.0), f(220.0) - 1; a.petals.v0 = crown('curious'); a.look(1, (ROB.x, ROB.y, ROB.z + .1)); a.headadd.v0.update(roll=6); a.spine.v0.update(yaw=10)
    P0, P1 = Vector((2.45, 4.55)), Vector((EYE.x, EYE.y)); w = lambda q: EASE['out'](max(0, min(1, (q - f0) / (f(217.0) - f0)))); class_ = None
    def vp(q): p = P0.lerp(P1, w(q)); ph = (q - f0) / 15; k = 1 - w(q) ** 4; return Vector((p.x + .018 * k * math.sin(math.pi * ph), p.y, ground(p.x, p.y) + 1.66 - .026 * k * abs(math.sin(math.pi * ph))))
    class V(Cam):
        def matrix(s, q): p = vp(q); t = q / 24; at_ = Vector((MEX + .10, .02, 1.12)).lerp(Vector((MEX + .02, -.02, 1.16)), w(q)); return aim(p + Vector((0, 0, .004 * math.sin(t * 1.1))), at_ + Vector((.006 * math.sin(t * .9), 0, .006 * math.sin(t * .7))))
    c = V(S.sc, (0, 0, 0), (0, 0, 1), 34, 2.8, focus=lambda q: (MEX, -.05, 1.22)); a.camera = lambda q: vp(q); S.vp = vp
    a.look(f(215.15), 'camera'); a.spine.to(f(215.9), dict(yaw=20, pitch=2, lean=0), 20, 'io'); a.hips.to(f(216.15), dict(yaw=28, z=-.377, roll=-2.2), 26, 'io'); a.headadd.to(f(215.7), dict(roll=0), 16); q_ = S.lap['left']; a.handp['left'].v0 = on(q_.frame, Vector(q_.pos) + Vector((.027, 0, 0)), palm=q_.palm, fingers=q_.fingers); a.swivel['right'].to(f(215.75), 5.0, 14); a.petals.to(f(215.7), crown('surprised'), 6, 'over').to(f(217.6), crown('happy'), 16, 'over'); a.face.to(f(215.6), dict(surprised=.55), 5).to(f(217.3), dict(surprised=0, happy=.75), 12); a.blink(f(215.2), f(218.6))
    for sd, t, x, y, yw, d_, up in (('left', 215.62, .235, -.50, 24, 10, .026), ('right', 216.08, .005, -.56, 10, 14, .016)): a.step(sd, f(t), (MEX + x, y), yw, d_, up, z=ground(MEX + x, y) - .03)          # my feet come round with me
    import mouth; SAYS = mouth.say([(215.42, {}), (215.60, dict(surprised=1)), (216.77, dict(surprised=1)), (216.84, dict(O=.88)), (216.95, dict(O=.95)), (217.04, dict(U=.8)), (217.14, {}), (217.50, {}), (217.57, dict(E=.45)), (217.625, dict(E=.85)), (217.685, dict(L=.85)), (217.76, dict(O=.95)), (217.86, dict(O=.72)), (217.93, dict(U=.6)), (218.03, {})]); S.after = [lambda S: mouth.right(S.sc.objects, f0, f1, spoken=SAYS)]          # Oh. Hello: on the sound of the recording (216.84 - 217.08, 217.55 - 217.94)
    # what my turning shakes off: (cap, the part of me it lies on, from when, how): the jerk breaks it loose, it slides where that part slopes, and falls
    S.falls = [('heap', 'head headPitch', f(215.35), dict(hold=(0, .22), glue=.2, lean=(2.0, 3.2, 0), size=.019)), ('shoulder_l', 'leftShoulder leftShoulderPitch leftShoulderSwing leftUpperArm upperChest', f(215.45), dict(hold=(.05, .30), glue=.3, lean=(1.6, -3.4, 0), size=.021)), ('hand_l', 'leftHand leftIndexProximal leftMiddleProximal leftRingProximal leftLittleProximal', f(215.40), dict(size=.013))]
    # my hand on the back of the bench, well away from the bird: up and over the rail, a moment above it, then slowly down; the fingers close when it lies
    from acting import grip; cw = bpy.data.objects['crest']; pn, fd = (0, .25, -1), (math.cos(75 * D2R), math.sin(75 * D2R), .06); gq, gc = grip(a, 'left', cw, (MEX + .29, .272, .93), pn, fd, matrix=Matrix.LocRotScale(cw.location, cw.rotation_euler if cw.rotation_mode != 'QUATERNION' else cw.rotation_quaternion, cw.scale)); S.rail_hand = (f(216.1), f(217.0))
    a.hand('left', f(215.80), at((.03, -.16, .80), palm=(-.35, .30, -.88), fingers=(.80, -.45, .30)), 12); a.hand('left', f(216.3), at(Vector(gq) + Vector((.005, -.015, .060)), palm=pn, fingers=fd), 18, arc=(.05, -.02, .04)); a.hand('left', f(216.7), at(gq, palm=pn, fingers=fd), 15); a.fingers('left', f(216.0), 'open', 12); a.fingers('left', f(216.92), gc, 8)
    S.cams = [(f0, f1, c)]; S.range = (f0, f1)
def room(S):
    """220 - 228 s: I look at the snow beside me; I move over; I sweep it clean; there's room"""
    a = seated(S, S.a); f = F; the_bench(S); robin(S); f0, f1 = f(220.0), f(228.0) - 1; e = Vector((.98, -1.62, 1.58)); a.look(1, 'camera'); a.petals.v0 = crown('happy'); a.face.v0 = dict(happy=.7); a.spine.v0.update(yaw=8)
    a.look(f(220.55), (.30, -.05, .46)); a.face.to(f(220.9), dict(happy=.2, surprised=.2), 8); a.petals.to(f(220.9), crown('curious'), 8); a.look(f(221.35), 'camera')
    dx = -.13                                                                                                 # two small shuffles, the way people do
    for t, x in ((221.95, dx * .55), (222.45, dx)): a.hips.to(f(t) - 5, dict(z=-.362, roll=5), 5).to(f(t), dict(x=x, z=-.385, roll=0), 6)
    for sd, m, t in (('right', -1, 221.95), ('left', 1, 222.5)): a.step(sd, f(t), (MEX + dx + m * .13, -.56), m * 9, 8, .035, z=ground(MEX + dx + m * .13, -.56) - .03)
    a.look(f(222.75), (.25, -.05, .46)); z = .4455 + .014; ed = lambda x, y, h=0: at((x, y, z + h), palm=(.92, -.22, -.34), fingers=(.12, -.62, .62) if 0 else (.30, -.95, .05))
    # the way one wipes snow off a seat beside oneself: the hand goes in close to my thigh, fingers outwards, gathers speed, lifts off, and the snow leaves in one slab over the far end; I sit back, and once more for the front half.
    # How far I reach and how far I lean belong together (x 0 at 8 degrees, .38 at 36, elbow up behind): u drives both, so the arm can follow all the way
    T1, T2 = (222.76, 223.42), (223.92, 224.52); fl = lambda u, y, h=0.0: at((.38 * u, y, z + .012 + h), palm=(.30, -.04, -1), fingers=(.985, -.174, .02))
    def body(t, u, dur, ease): a.spine.to(f(t), dict(lean=8 + 28 * u, yaw=0, pitch=8), dur, ease); a.hips.to(f(t), dict(x=dx + .07 * u, z=-.385 + .013 * u, roll=1.4 + 5 * u), dur, ease)
    a.swivel['left'].to(f(222.62), 60.0, 10); a.fingers('left', f(222.45), 'flat', 7); body(T1[0] - .06, 0, 12, 'mj'); a.hand('left', f(T1[0] - .10), fl(0, -.01, .06), 13, arc=(0, 0, .05)); a.hand('left', f(T1[0]), fl(0, -.01), 3)
    n1, n2 = (T1[1] - T1[0]) * 24, (T2[1] - T2[0]) * 24; a.hand('left', f(T1[1]), fl(.76, -.03), n1, 'in'); body(T1[1], .82, n1, 'in'); a.hand('left', f(T1[1] + .14), fl(.78, -.04, .06), 3.4, 'out')                    # never to the end of my reach: there the arm tips over
    a.hand('left', f(T2[0] - .08), fl(0, -.11, .06), 7.5, 'io', arc=(0, 0, .03)); body(T2[0] - .08, 0, 8.5, 'io'); a.hand('left', f(T2[0]), fl(0, -.11), 2); a.hand('left', f(T2[1]), fl(.88, -.11), n2, 'in'); body(T2[1], .94, n2, 'in'); a.hand('left', f(T2[1] + .14), fl(.88, -.12, .07), 3.4, 'out')
    lap = S.lap['right']                                                                                      # leaning that far, my right hand cannot stay on the knee: my trunk takes it along, a hand's breadth up, and it comes down on it again each time
    a.hand('right', f(T1[1]), S_off(lap, (.07, .08, .10)), n1, 'in'); a.hand('right', f(T2[0] - .08), S_off(lap, (.01, .02, .012)), 9, 'io'); a.hand('right', f(T2[1]), S_off(lap, (.07, .08, .10)), n2, 'in'); a.hand('right', f(225.60), lap, 10, 'io')
    a.spine.to(f(225.36), dict(lean=8, yaw=4, pitch=6), 16, 'io').to(f(226.95), dict(lean=2, yaw=8, pitch=5), 18); a.hips.to(f(225.36), dict(x=dx, z=-.385, roll=0), 16, 'io'); a.swivel['left'].to(f(226.6), 0.0, 24); S.sweeps = [(f(T1[0]), f(T1[1])), (f(T2[0]), f(T2[1]))]
    a.look(f(224.62), 'camera'); a.face.to(f(224.70), dict(happy=.6, surprised=0), 6); a.petals.to(f(224.74), crown('happy'), 9, 'over'); a.hand('left', f(225.36), at((.03, -.07, z + .06), palm=(0, 0, -1), fingers=(.80, -.60, .06)), 15, 'io', arc=(0, 0, .03))
    for t in (225.62, 226.0): a.hand('left', f(t), at((.03, -.07, z), palm=(0, 0, -1), fingers=(.80, -.60, .06)), 4, 'in'); a.hand('left', f(t) + 5, at((.03, -.07, z + .035), palm=(0, 0, -1), fingers=(.80, -.60, .06)), 5)
    a.hand('left', f(227.0), S.lap['left'], 18, arc=(0, 0, .04)); a.fingers('left', f(227), 'relax', 12); a.blink(f(220.5), f(221.3), f(222.7), f(224.4), f(226.6)); a.visemes = lips(S, 'room')
    c = Cam(S.sc, e, (-.02, .02, .82), 40, 2.8, focus=lambda q: (MEX, -.10, 1.15), breath=.006).to(f(223.2), at=(.02, 0, .74), dur=30).to(f(224.9), at=(-.16, .02, .96), dur=22).to(f1, pos=(.90, -1.50, 1.54), dur=40); a.camera = lambda q: c.pos(q); S.cams = [(f0, f1, c)]; S.range = (f0, f1); S.mx = MEX + dx
CUP = Vector((-.07, -.36, .80))
def cup_path(S): import tea_guest; return tea_guest.cup_path()
def S_off(p, o): return on(p.frame, Vector(p.pos) + Vector(o), palm=p.palm, fingers=p.fingers)
TURNED = 14.0                                                                                                 # how far I have turned to the guest when I have the cup (`tea` ends so, `hold` begins so)
def round_me(x, deg):
    """everything I hold goes round with my upper body: a turn about the axis of my hips"""
    C_ = Matrix.Translation((x, -.03, 0)); return C_ @ Matrix.Rotation(deg * D2R, 4, 'Z') @ C_.inverted()
def in_the_snow(S, a, x):
    """where I sit now my feet have made their own prints, and stand in them"""
    S.steps_made = []
    for sd, m in (('left', 1), ('right', -1)): g = ground(x + m * .13, -.56); a.feet[sd].v0['z'] = g - .072; S.steps_made.append((x + m * .13, -.56, g, m * 9, sd, 1))
LEFT_UNDER = curl((12, 18, 12), (10, 16, 10), (10, 16, 10), (14, 18, 12), (4, 8, 10, 8))
def real_cup(S, K):
    """the potter's cup itself (and its tea), riding K; and its surface points for my hands to find"""
    P = B.take(S, 'tea/tea.blend', ['cup_1', 'tea_1']); e_ = bpy.data.objects.new('cup_root', None); S.sc.collection.objects.link(e_); c = P['cup_1']; c.parent = e_; c.matrix_parent_inverse = Matrix(); c.matrix_basis = Matrix(); S.cup_obj = c; S.props = getattr(S, 'props', []) + [('cup_root', K)]
    if not S.real: P['tea_1'].hide_render = P['tea_1'].hide_viewport = True
    return np.array([tuple(v.co) for v in c.data.vertices])
def bowl(S, a, K, q, pre=14, R0=(-.0405, .006, .034), Rn=(.985, -.12, -.10), Rf=(.13, -.40, .90)):
    """the way you hold a tea bowl: its foot rests on my left palm, as level as my wrist can make it; my right hand lies round its side. -> places and curls, solved on the real cup at frame q"""
    V = real_cup(S, K) if getattr(S, 'cup_v', None) is None else S.cup_v; S.cup_v = V; L = on(K, (.028, .004, 0), palm=(-.43, .25, .87), fingers=(-.50, -.87, 0)); a.curls['left'].v0 = LEFT_UNDER
    keep = {sd: (a.handp[sd].v0, list(a.handp[sd].keys), a.curls[sd].v0, list(a.curls[sd].keys)) for sd in ('left', 'right')}; Rn, Rf = Vector(Rn).normalized(), Vector(Rf).normalized(); T = K(q); out = {}
    for _ in range(3):
        a.handp['left'].v0, a.handp['left'].keys = L, []; a.handp['right'].v0, a.handp['right'].keys = on(K, R0, palm=Rn, fingers=Rf), []; a.bake(q - 2, q + 1, key=False, pre=pre, verbose=False)
        H_ = T.inverted() @ a.palm_frame(q, 'left'); n = H_.to_3x3().col[2]; d = H_.to_3x3().col[0]; k = int(np.argmin(V @ np.array(n))); L = on(K, Vector(V[k]) - n * .0006 + d * .010, palm=n, fingers=d)
        H_ = T.inverted() @ a.palm_frame(q, 'right'); Rn, Rf = H_.to_3x3().col[2], H_.to_3x3().col[0]; k = int(np.argmin(V @ np.array(Rn))); m_ = float(V[k] @ np.array(Rn)); p = Vector(R0); R0 = tuple(p + Rn * (m_ - p.dot(Rn) - .0006))
    from acting import grip
    rp, rc = grip(a, 'right', S.cup_obj, Vector(R0), Rn, Rf, start='open', matrix=Matrix()); out['left'], out['right'] = (L, LEFT_UNDER), (on(K, rp, palm=Rn, fingers=Rf), rc)
    for sd in keep: a.handp[sd].v0, a.handp[sd].keys, a.curls[sd].v0, a.curls[sd].keys = keep[sd]
    return out
def tea(S):
    """228 - 236 s: you sit beside me; two mittens, a teapot, a cup held out; I take it in both hands"""
    a = seated(S, S.a, MEX - .13); f = F; the_bench(S); robin(S); f0, f1 = f(228.0), f(236.0) - 1; K0 = cup_path(S); K = lambda q: round_me(MEX - .13, TURNED * EASE['io'](min(1, max(0, (q - f(235.85) + 20) / 20)))) @ K0(q); S.cup = K; in_the_snow(S, a, MEX - .13); a.petals.v0 = crown('curious'); a.face.v0 = dict(happy=.35); a.spine.v0.update(yaw=12); a.look(1, K(f(229)).to_translation() + Vector((0, 0, .07))); a.look(f(230.3), 'camera'); a.look(f(231.2), lambda q: K(q).to_translation() + Vector((0, 0, .05))); a.look(f(233.6), 'camera'); a.look(f(234.2), lambda q: K(q).to_translation() + Vector((0, 0, .05))); a.look(f(235.45), 'camera')
    import warm; H = warm.load(); y_, l_, p_ = H['st']['taken']['trunk']; a.spine.to(f(234.0), dict(yaw=22, pitch=14, lean=10), 26).to(f(235.85), dict(yaw=y_, pitch=p_, lean=l_), 20, 'io'); a.hips.to(f(233.9), dict(yaw=10, pitch=1), 26).to(f(235.85), dict(yaw=TURNED, pitch=-3), 20, 'io'); a.petals.to(f(234.6), crown('happy'), 8, 'over'); a.face.to(f(234.6), dict(happy=.6), 8); a.blink(f(230.2), f(232.6), f(234.45))
    import tea_guest as TG; c = TG.eyes(Cam(S.sc, (.3, -.1, 1.2), (0, -.16, .5), 24, 2.8, focus=lambda q: K(q).to_translation() + Vector((0, 0, .05)), breath=.0025)); a.camera = lambda q: c.pos(q); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
    # the guest's right mitten opens and makes room; my left palm goes under the free foot of the cup; the left mitten lets go, and my left hand rolls up round the bowl; then my right hand folds over it, and I have it (film/warm.py)
    r0, r1 = f(234.98), f(235.46); u_ = lambda q: EASE['io'](min(1, max(0, (q - r0) / (r1 - r0)))); e_ = 45 + H['st']['taken']['rz']; Kw = lambda q: K(q) @ Matrix.Rotation((47 + (e_ - 47) * u_(q)) * D2R, 4, 'Z'); cup_ = lambda q: Kw(q) @ Matrix.Rotation(-e_ * D2R, 4, 'Z')                    # (the round cup turns with my left palm as I draw it in, nothing slides on it)
    S.cup = cup_; S.cup_v = real_cup(S, cup_); (lp, lc), (rp, rc) = (warm.places(Kw, H['hold'])[sd] for sd in ('left', 'right')); palm_, g_ = warm.rolling(a, S.cup_v, Kw, H['hold']['left'], u_, el=52., fa=8., az=-25., sl=.014)
    a.handp['right'].v0 = S_off(S.lap['right'], (-.026, .012, 0)); a.handp['left'].v0 = S_off(S.lap['left'], (.012, 0, 0)); t1, t0, t3, t2 = f(234.46), f(234.24), f(235.66), f(235.20)
    a.hand('left', t0, on(Kw, g_.translation + Matrix.Rotation(-47 * D2R, 3, 'Z') @ Vector((-.055, .050, -.140)), palm=g_.to_3x3().col[2], fingers=g_.to_3x3().col[0]), 28, arc=(-.03, -.03, .03)); a.fingers('left', t0 - 2, curl((2, 3, 2), (1, 2, 2), (1, 2, 2), (2, 3, 2), (20, -20, 0, 0)), 14); a.hand('left', t1, palm_, 10); a.fingers('left', f(235.52), lc, 12)
    n_, d_ = Vector(rp.palm), Vector(rp.fingers); a.hand('right', t2, on(Kw, Vector(rp.pos) - n_ * .085 - d_ * .03 + Vector((0, 0, .02)), palm=n_, fingers=d_), 26, arc=(-.05, 0, .03)); a.fingers('right', t2 - 3, 'open', 12); a.hand('right', t3, rp, 10); a.fingers('right', t3 + 5, rc, 9)
def hold(S):
    """236 - 244 s: I lift the cup to my face, its steam on my glass: I can't drink it. I hold it out a little: can I hold it? And then I draw it in"""
    # the hold is one and the same from the moment the guest let go: the bowl in the palm of my left hand, the right one folded over it (film/warm.py, warm_solve.py); its stations: as I got it, before my face, a little lower, held out, at the light in my chest
    import warm; X = MEX - .13; a = seated(S, S.a, X); f = F; the_bench(S); robin(S); in_the_snow(S, a, X); f0, f1 = f(236.0), f(244.0) - 1; H = warm.load(); Q = H['st']
    Ks = warm.Way(X, Q, 'taken', [(f(236.02), f(236.92), ['rise1', 'rise2', 'rise3', 'face']), (f(237.30), f(238.00), ['speak']), (f(238.50), f(239.20), ['out']), (f(240.35), f(241.85), ['in1', 'in2', 'chest'])], f0, f1, EASE['io']); Ks.drive(a); Kw = lambda q: round_me(X, TURNED * (1 - EASE['io'](min(1, max(0, (q - f(236.02)) / (f(236.92) - f(236.02))))))) @ Ks(q); a.hips.v0.update(yaw=TURNED); a.hips.to(f(236.92), dict(yaw=0), f(236.92) - f(236.02), 'io')                  # (I turn back to the front as I lift it)
    K = lambda q: Kw(q) @ Matrix.Rotation(-(45 + Q['taken']['rz']) * D2R, 4, 'Z'); S.cup = K; S.cup_v = real_cup(S, K); BW = warm.places(Kw, H['hold'])                                             # (the cup itself stands as it stood at the end of `tea`, speck for speck)
    for sd in BW: a.handp[sd].v0, a.curls[sd].v0 = BW[sd]
    a.petals.v0 = crown('happy'); a.face.v0 = dict(happy=.6); inn = lambda q: K(q).to_translation() + Vector((0, 0, .07)); import tea_guest as TG; a.look(1, TG.Row('eye').at(f0 - 1)); a.look(f(236.12), inn); a.look(f(237.25), 'camera'); a.face.to(f(236.6), dict(happy=.45), 9).to(f(237.4), dict(happy=.0, sad=.10), 7).to(f(238.9), dict(sad=0, relaxed=.1), 6).to(f(239.25), dict(happy=.35), 6); a.petals.to(f(237.5), crown('sad'), 10).to(f(239.2), crown('curious'), 9); a.headadd.to(f(239.3), dict(roll=8), 12)
    a.look(f(241.0), inn); a.headadd.to(f(241.6), dict(roll=0, pitch=3), 18); a.face.to(f(241.2), dict(happy=.8), 12); a.petals.to(f(241.0), crown('happy'), 12, 'over'); a.face.to(f(242.1), dict(blink=1), 6).to(f(243.4), dict(blink=0), 9); a.breath.to(f(242), 2.0, 12); a.blink(f(237.2), f(238.8), f(240.9)); a.visemes = lips(S, 'cant', 'hold')
    c = Cam(S.sc, (.40, -.40, 1.185), (X + .055, -.215, 1.05), 34, 2.8, focus=lambda q: (X + .05, -.22, 1.20), breath=.004).to(f1, pos=(.34, -.40, 1.175), at=(X + .055, -.215, 1.05), dur=185)        # beside me, where the guest sits: they are the one I ask, and from there the cup shows its free side
    a.camera = lambda q: c.pos(q); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
def sun(S):
    """244 - 256 s: the main picture, two of us now, and the sun"""
    X = MEX - .08; a = seated(S, S.a, X); f = F; the_bench(S); robin(S); f0, f1 = f(244.0), f(256.0) - 1; K = lambda q: TR(X, -.28, .80); S.cup = K; hold_ = lambda m: on(K, (m * .0365, -.012, .036), palm=(-m * .88, .42, .05), fingers=(-m * .42, -.86, .24)); cu = curl((34, 34, 18), (36, 36, 20), (38, 38, 20), (40, 38, 20), (30, 12, 12, 12))
    BW = bowl(S, a, K, f0 + 2)
    for sd in BW: a.handp[sd].v0, a.curls[sd].v0 = BW[sd]
    a.petals.v0 = crown('neutral'); a.look(1, (-14, -40, 2)); a.petals.to(f(246.3), crown('happy'), 26, 'over'); a.look(f(249.0), (.40, -.2, 1.25)); a.headadd.to(f(249.8), dict(roll=-3), 14); a.look(f(251.9), (-14, -40, 3)); a.spine.to(f(252.9), dict(lean=5), 34, 'io'); a.headadd.to(f(253.2), dict(roll=7), 30)
    if not S.real: m = mat('si_guest', (.35, .16, .14)); box('guest', (.48, .34, .62), (.40, .02, .74), m, .14); box('guest_head', (.22, .24, .26), (.40, .0, 1.20), m, .09)
    c = Cam(S.sc, *BEHIND, None, breath=.0015).to(f1, pos=(0.0, 3.62, 1.40), at=(0, 0, .80), dur=280); S.cams = [(f0, f1, c)]; S.range = (f0, f1)
SHOTS = dict(blue=blue, sing=sing, pulls=pulls, steps=steps, room=room, tea=tea, hold=hold, sun=sun)
