"""ACT ONE, in the lamplight: waking, the lamp, the hands, the letter, the book, the shelf, the lens, the newspaper, the plank"""
from stage import *
F = C.fr
CHAIN = Vector((-.261, .152, 1.658))                                                                         # the knob at the end of the lamp's chain
def nip(S, side, frame, target, palm, fingers, width=.0016):
    """thumb and index closed on a thin thing at `target` (in the frame's own space)"""
    k = (side, width); S.nips = getattr(S, 'nips', {}); S.nips[k] = S.nips.get(k) or pinch_curls(S.a, side, width); return place_tip(S.a, side, S.nips[k], target, palm, fingers, 'pinch', frame), S.nips[k]

def wake(S):
    """0 - 12 s: dark; my face finds its light in three steps, the crown opens pair by pair; I look round; my hand finds the chain (9.30: click)"""
    a = S.a; a.place(-.3, .875, 0); f = F
    top = .86
    a.hips.v0.update(y=.03, pitch=9); a.spine.v0.update(pitch=20); a.headadd.v0.update(pitch=26); a.breath.v0 = .55
    for s, m in (('left', 1), ('right', -1)): a.hand(s, 1, at((-.3 + m * .27, .50, top + .028), palm=(0, 0, -1), fingers=(-m * .25, -1, -.04)), 1); a.fingers(s, 1, 'soft', 1)
    a.look(1, (-.3, .30, .90)); a.petals.v0 = crown(92); a.crown_life.v0 = .3
    # the light comes in three steps; the eyes open on the third
    S.face_light = [(1, 0.0), (f(2.35), 0.0), (f(2.35) + 1, .10), (f(2.85), .07), (f(2.85) + 1, .34), (f(3.35), .26), (f(3.35) + 2, 1.0)]
    a.face.v0 = dict(blink=1.0, relaxed=.0); a.face.to(f(3.95), dict(blink=.45), 12).to(f(4.45), dict(blink=0.0), 8)
    # the crown: from the bottom to the top, one pair to a note (5 and 6 are the two lowest, 0 and 11 the two at the top)
    for k in range(6): a.petals.to(f(3.72 + .115 * k) + 12, {5 - k: 16.0, 6 + k: 16.0}, 13, 'over')
    a.breath.to(f(3.6), 1.6, 10).to(f(5.0), 1.0, 30)
    a.spine.to(f(4.5), dict(pitch=6), 30); a.hips.to(f(4.6), dict(pitch=4), 30); a.headadd.to(f(4.4), dict(pitch=0), 26)
    a.look(f(3.5), (-.1, -1.2, 1.30)); a.look(f(4.9), (-1.9, -.55, 1.40)); a.look(f(5.75), (.75, 1.9, 1.55)); a.headadd.to(f(6.1), dict(roll=5), 12); a.spine.to(f(6.1), dict(yaw=12), 14)       # the shelves; the window behind me
    a.look(f(6.9), (-.3, .15, 1.80)); a.headadd.to(f(7.2), dict(roll=0), 10); a.spine.to(f(7.2), dict(yaw=0), 12); a.petals.to(f(7.1), crown('curious'), 10); a.face.to(f(7.1), dict(surprised=.15), 6)
    a.blink(f(5.5), f(6.75))
    # the hand goes up, misses by a little, finds the chain
    import json; WV = json.load(open(os.path.join(FILM, 'wake_v.json'))) if os.path.exists(os.path.join(FILM, 'wake_v.json')) else dict(hy=.08, hp=11, hyw=6, hx=0.0, hz=0.0, sp=12, ln=2, sy=12); WV.update(S.v.get('wake', {}))
    a.hips.to(f(8.62), dict(y=WV['hy'], pitch=WV['hp'], yaw=WV['hyw'], x=WV['hx'], z=WV['hz']), 24); a.spine.to(f(8.62), dict(pitch=WV['sp'], lean=WV['ln'], yaw=WV['sy']), 24)        # leaning over the bench, upright enough to reach a lamp
    # thumb and index take the knob itself, pad against pad (tC12 found where both touch it and leave it without crossing it); the hand comes from below, open, so that the end of the chain slips in between them;
    # chain and hand go down and up by one and the same measure (`down`); up again, the two open, the hand sinks away from it, and only then, let go, the chain swings
    pull = f(9.30); S.click = pull; dn = Track(0.0).to(pull, -.013, 3, 'in').to(pull + 5, 0.0, 3, 'io'); down = dn.at; kn = lambda ip, *th: curl((ip, ip * 1.2, ip * .6), (ip + 10, ip * 1.2 + 24, 24), (ip + 16, ip * 1.2 + 36, 28), (ip + 18, ip * 1.2 + 40, 30), (48, *th))
    hp = dict(palm=(.978, -.188, .087), fingers=(-.180, -.560, .810)); g = lambda x=0, y=0, z=0: on(lambda q: Matrix.Translation((-.2605, .1520, 1.6320 + down(q))), (-.0408 + x, .0195 + y, -.0742 + z), **hp); shut, wide = kn(41.6, 11.7, 18, 30), kn(14, 0, 0, 0)
    a.fingers('right', f(7.6), 'open', 8); a.fingers('right', f(8.35), wide, 12); a.hand('right', f(8.55), g(-.062, .046, -.060), 24, arc=(0, .05, 0)); a.hand('right', f(8.98), g(), 9, 'io'); a.fingers('right', f(9.12), shut, 5)
    a.fingers('right', pull + 10, wide, 5, 'io'); a.hand('right', pull + 14, g(-.030, .030, -.080), 8, 'io'); a.hand('right', f(10.75), at((-.52, .46, 1.02), palm=(.3, -.2, -.9), fingers=(.2, -.95, .15)), 23, arc=(0, .06, 0)); a.fingers('right', f(10.6), 'relax', 10)
    def swing(S_):
        """the chain: with my hand while I hold it, then a small pendulum, first away from my palm"""
        ch = bpy.data.objects.get('lamp_chain')
        if ch is None or not S.real: return
        z0 = float(ch.get('rest_z', ch.location.z)); ch.animation_data_clear(); ch.rotation_euler = (0, 0, 0); let = pull + 7.5
        for q in range(pull - 4, f(12.0) + 1):
            t = max(0.0, (q - let) / 24); k = 3.2 * D2R * math.exp(-1.15 * t); ch.location.z = z0 + down(q); ch.keyframe_insert('location', index=2, frame=q); ch.rotation_euler.y = -k * math.sin(6.4 * t); ch.rotation_euler.x = .45 * k * math.sin(6.4 * t) * math.cos(.9 * t); ch.keyframe_insert('rotation_euler', index=0, frame=q); ch.keyframe_insert('rotation_euler', index=1, frame=q)
    S.after = [swing]
    # light: a flinch, then wonder
    a.petals.to(pull + 5, crown(60), 4, 'out').to(pull + 26, crown('happy'), 16, 'over'); a.face.to(pull + 4, dict(blink=.62, surprised=0), 3).to(pull + 20, dict(blink=0, happy=.35, surprised=.12), 10).to(f(11.6), dict(happy=.45, surprised=0), 10)
    a.headadd.to(pull + 5, dict(pitch=6, roll=-3), 5).to(pull + 24, dict(pitch=0, roll=0), 14); a.look(pull + 9, (-.3, -.6, 1.35)); a.look(f(10.1), (-2.3, -.2, 1.45)); a.spine.to(f(10.5), dict(yaw=-10, pitch=4, lean=0), 16); a.look(f(10.85), (1.9, .4, 1.6)); a.spine.to(f(11.2), dict(yaw=8), 14); a.look(f(11.5), (-.3, .45, 1.10)); a.spine.to(f(11.9), dict(yaw=0, pitch=9), 14); a.hips.to(f(10.5), dict(y=.03, pitch=4, yaw=0, x=0, z=0), 26)
    for s, m in (('left', 1), ('right', -1)): a.hand(s, f(12.0), at((-.3 + m * .115, .52, 1.13), palm=(-m * .25, .35, .9), fingers=(-m * .22, -.95, .20)), 16); a.fingers(s, f(11.9), 'relax', 10)
    a.blink(f(10.05), f(10.8), f(11.45))
    c1 = Cam(S.sc, (.16, -1.62, 1.34), (-.30, 1.0, 1.47), 50, 2.0, focus=lambda q: (-.3, .72, 1.50)).to(f(8.0), pos=(.06, -1.25, 1.38), at=(-.30, .95, 1.50), dur=170)
    c2 = Cam(S.sc, (.86, -.86, 1.47), (-.26, .50, 1.52), 38, 2.8, focus=lambda q: (-.3, .62, 1.52)).to(f(12.0), pos=(.70, -1.02, 1.42), at=(-.30, .55, 1.44), dur=92)
    S.cams = [(1, f(8.0) - 1, c1), (f(8.0), f(12.0) - 1, c2)]; S.range = (1, f(12.0) - 1); a.camera = lambda q: (c1 if q < f(8.0) else c2).pos(q)

def hands(S):
    """12 - 17 s: my own eyes, looking down: both hands in lamplight; one finger after another; and the fingertips meet: they fit"""
    a = S.a; a.place(-.3, .90, 0); f = F; a.hips.v0.update(y=.02, pitch=4); a.spine.v0.update(pitch=8); a.look(1, (-.3, .45, 1.12)); a.petals.v0 = crown('listening')
    def pose(k, t, x, y, z, palm, fing, dur, shape=None, arc=None):
        for s, m in (('left', 1), ('right', -1)):
            a.hand(s, f(t), at((-.3 + m * x, y, z), palm=(m * palm[0], palm[1], palm[2]), fingers=(m * fing[0], fing[1], fing[2])), dur, arc=arc)
            if shape: a.fingers(s, f(t), shape, max(4, dur - 4))
    pose(0, 11.0, .10, .50, 1.10, (-.20, .30, .92), (-.12, -.95, .20), 1, 'relax'); pose(1, 12.6, .095, .48, 1.13, (-.10, .34, .92), (-.10, -.93, .33), 20, 'open')
    base = dict(zip(('Index', 'Middle', 'Ring', 'Little'), range(4)))
    for s, t0 in (('right', 12.75), ('left', 13.05)):                                                             # the little finger first, a wave through the hand
        for k in range(4):
            q = {n: ((46, 58, 30) if 3 - i <= k else (3, 4, 2)) for n, i in base.items()}; a.fingers(s, f(t0 + .13 * k) + 5, curl(q['Index'], q['Middle'], q['Ring'], q['Little'], (24 if k == 3 else 8, 14, 12, 12)), 6)
        for k in range(4):
            q = {n: ((3, 4, 2) if i <= k else (46, 58, 30)) for n, i in base.items()}; a.fingers(s, f(t0 + .72 + .11 * k) + 5, curl(q['Index'], q['Middle'], q['Ring'], q['Little'], (6, 6, 6, 6)), 6)
    pose(2, 14.75, .115, .47, 1.13, (.10, .20, -.96), (-.12, -.96, -.18), 15, 'flat', arc=(0, 0, .03))                # over
    a.mirror = True; S.fit = f(15.72) + 2; C0 = curl((14, 20, 12), (16, 24, 14), (16, 22, 14), (10, 14, 10), (20, 8, 10, 10)); K0 = {s: (list(a.handp[s].keys), list(a.curls[s].keys)) for s in ('left', 'right')}; SD = (('left', 1), ('right', -1)); fit = {s: .0785 for s, m in SD}; C1 = {s: C0 for s, m in SD}
    for k in range(4):                                                                                            # a roof of index fingers over a floor of thumbs: together until the tips touch, not a hair further
        for s, m in SD:
            a.handp[s].keys, a.curls[s].keys = list(K0[s][0]), list(K0[s][1]); hp = dict(palm=(-m * .80, .12, -.35), fingers=(-m * .62, -.60, .52))
            a.hand(s, S.fit, at((-.3 + m * fit[s], .46, 1.13), **hp), 17); a.fingers(s, S.fit, C1[s], 12); a.hand(s, f(16.95), at((-.3 + m * fit[s], .457, 1.124), **hp), 16)
        if k == 3: break
        a.bake(f(12.0), f(17.0) - 1, key=False, verbose=False); q = S.fit + 14
        if k < 2:
            g = {s: a.plane_gap(s, q, -.3, C0, ('Index', 'Middle', 'Ring')) for s, m in SD}; fit = {s: fit[s] + .0006 - min(g[s].values()) for s, m in SD}
        else:
            C1 = {}
            for s, m in SD[:1]:
                C1[s] = dict(C0); C1['right'] = C1[s]
                for fn in ('Index', 'Middle', 'Ring', 'Little', 'Thumb'): c_, tip = a.tip_to_plane(s, q, -.3, C0, fn); C1[s][fn] = c_ if tip < .012 else C0[fn]; print('[acting] meet', s, fn, 'tip', round(1000 * tip, 1), 'mm from its partner\'s side', [round(x * R2D) for x in c_])
            fit = {s: x - .0018 for s, x in fit.items()}                                                      # a little nearer still: so the thumbs, which are the shortest, reach each other, and the long ones give way (meet)
    def meet(S_):
        """thumbs, index and middle fingers come to their partners all at the same moment, touch, and stay: solved in every frame from where my hands really are (they mirror each other; the plane between them sways a little with me)"""
        import numpy as np, feel; H = feel.Hand(a, 'left'); F0 = a.frames[0]['f']; Q = list(range(S.fit - 14, S.range[1] + 1)); NEAR = .00003; T0, T1 = C0['Thumb'], C1['left']['Thumb']; thumb = lambda s: tuple(x + (y - x) * s for x, y in zip(T0, T1)); C, way = {}, []
        for q in Q:
            H.at(a.frames[q - F0]); mid = (H.p.x + a.rig.bone_world(a.frames[q - F0], 'rightHand')[0].x) / 2; was = a.curls['left'].at(q); gap = lambda n, c: min(float(P[:, 0].min()) for P in H.links({n: c}, (n,)).values()) - mid; k = EASE['io'](min(1, max(0, (q - S.fit + 5) / 5))); C[q] = {}
            for n in ('Index', 'Middle'): g = gap(n, was[n]); C[q][n] = was[n] if k <= 0 and g > NEAR else feel.bent(was[n], feel.reach(lambda u: gap(n, feel.bent(was[n], u)), -14, 14, max(NEAR, g + (NEAR - g) * k)))
            way.append(feel.reach(lambda s: gap('Thumb', thumb(s)), 0.0, 1.6, max(NEAR, gap('Index', C[q]['Index'])), .04))
        way = np.array(way); soft = np.convolve(np.pad(way, 1, 'edge'), (.25, .5, .25), 'valid'); way = np.where(np.array(Q) < S.fit - 1, np.minimum(way, soft), way)
        for q, s in zip(Q, way):
            k = EASE['io'](min(1, (q - Q[0]) / 5)); c = dict(C[q], Thumb=tuple(x + (y - x) * k for x, y in zip(a.curls['left'].at(q)['Thumb'], thumb(s))))
            for sd in ('left', 'right'): feel.write(a, a.frames[q - F0], sd, c)
        feel.rekey(a, 'hands')
    S.after = [meet]
    c = Cam(S.sc, (-.30, .74, 1.55), (-.30, .43, 1.165), 40, 2.4, focus=lambda q: (-.3, .45, 1.14), breath=.004).to(f(17.0), pos=(-.30, .71, 1.48), at=(-.30, .44, 1.16), dur=115)
    S.cams = [(f(12.0), f(17.0) - 1, c)]; S.range = (f(12.0), f(17.0) - 1); S.pov = [S.range]
def flatcard(x, y, z, rz=180): return TR(x, y, z, rz=rz)
def facing(pos, eye, up=(0, 0, 1)):
    """a card at pos whose face looks at `eye`, its top toward `up`"""
    n = (Vector(eye) - Vector(pos)).normalized(); u = Vector(up); u = (u - n * u.dot(n)).normalized(); r = u.cross(n); return Matrix.Translation(Vector(pos)) @ Matrix((r, u, n)).transposed().to_4x4()
def propped():
    """how the letter waits for me: standing on the bench, leaning back on the pencil jar"""
    t = 17 * D2R; n = Vector((.10, math.cos(t), math.sin(t))).normalized(); u = Vector((0, 0, 1)); u = (u - n * u.dot(n)).normalized(); r = u.cross(n); return Matrix.Translation(Vector((-.12, .345, .8605)) + u * .0530) @ Matrix((r, u, n)).transposed().to_4x4()
def letter(S):
    """17 - 25 s: a card lies in the lamplight; I pick it up; I read; the last word stops me"""
    a = S.a; f = F; a.place(-.3, .84, 0); a.hips.v0.update(y=.02, pitch=5); a.spine.v0.update(pitch=9); a.petals.v0 = crown('listening'); a.headadd.v0.update(pitch=2)
    eye = Vector((-.30, .74, 1.56)); L = Move(propped()); held = facing((-.30, .455, 1.215), eye, (0, -1, .35))
    # The note moves only once I hold it. I lean in (it stands a hand's width further off than I can reach), the open thumb and finger come past its right edge, one before it, one behind it,
    # close on the folded paper where it really stands, a breath of contact, and it comes along; one grip from the first touch to the last word (tried inside the whole movement: 0 mm off, nothing through the paper)
    x1 = .0736; sheet = {(1, .026): .0092, (-1, -.018): .0095}; F_ = lambda c: {k: (tuple(x + d * D2R for x, d in zip(v, (8, 40, 24))) if k in ('Middle', 'Ring', 'Little') else v) for k, v in c.items()}; TURN = getattr(S, 'note_turn', None) or dict(right=((-.33, -.93, .17), (-.93, .30, -.21)), left=((.76, .02, .65), (.50, .80, -.33)))
    shut = {sd: pinch_curls(a, sd, dict(right=.0046, left=.0034)[sd]) for sd in ('right', 'left')}; wide = {sd: pinch_curls(a, sd, .034) for sd in ('right', 'left')}
    def hold_at(sd, out, curls):
        m, y = (1, .026) if sd == 'right' else (-1, -.018); return place_tip(a, sd, curls, (m * (x1 - .010 + out), y, sheet[(m, y)] + (.004 if out else getattr(S, 'note_deep', {}).get(sd, dict(right=-.0039, left=-.0025)[sd]))), *TURN[sd], 'pinch', L)
    a.hand('left', 1, at((.10, .56, .907), palm=(0, 0, -1), fingers=(-.2, -1, -.05)), 1); a.fingers('left', 1, 'relax', 1); a.hand('right', 1, at((-.55, .55, 1.0), palm=(.3, 0, -1), fingers=(.3, -1, 0)), 1); a.fingers('right', 1, 'open', 1)
    a.hips.to(f(17.66), dict(y=0, pitch=11), 16, 'io').to(f(18.98), dict(y=.02, pitch=5), 24, 'io'); a.spine.to(f(17.66), dict(pitch=20, yaw=8), 16, 'io').to(f(18.98), dict(pitch=9, yaw=0), 24, 'io')
    a.hand('right', f(17.62), hold_at('right', .062, wide['right']), 15, arc=(0, .02, .05)); a.fingers('right', f(17.50), F_(wide['right']), 9); a.hand('right', f(17.84), hold_at('right', 0, shut['right']), 6, 'io'); a.fingers('right', f(17.92), F_(shut['right']), 3)
    p0 = propped(); give = p0 @ Matrix.Translation((0, -.053, 0)) @ Matrix.Rotation(-1.4 * D2R, 4, 'Z') @ Matrix.Translation((0, .053, 0)); L.to(f(17.94), give, 3, 'io').to(f(18.26), Matrix.Translation((-.006, .034, .062)) @ p0, 8, 'in').to(f(18.98), held, 20).to(f(21.6), facing((-.30, .465, 1.20), eye + Vector((.01, 0, 0)), (0, -1, .35)), 58, 'io').to(f(24.9), facing((-.30, .47, 1.12), eye, (0, -1, .5)), 26); S.props = [('letter', L)]
    a.hand('left', f(18.22), at((.06, .53, 1.00), palm=(-.15, 0, -1), fingers=(-.3, -1, .15)), 12); a.fingers('left', f(18.60), F_(wide['left']), 9); a.hand('left', f(18.84), hold_at('left', .055, wide['left']), 13, arc=(.02, 0, .01)); a.hand('left', f(19.04), hold_at('left', 0, shut['left']), 5, 'io'); a.fingers('left', f(19.12), F_(shut['left']), 3)
    a.look(1, (-.12, .35, .92)); P = lambda x, y: (lambda q: L(q) @ Vector((x, y, 0)))
    a.look(f(18.5), P(0, .02))
    for t, x, y in ((20.3, -.05, .022), (20.75, -.01, .022), (21.1, .035, .022), (21.55, -.05, .002), (21.85, -.015, .002), (22.15, .03, .002), (22.6, -.05, -.018), (22.95, -.02, -.018), (23.2, .02, -.018)): a.look(f(t), P(x, y))
    a.petals.to(f(23.3), crown('curious'), 16).to(f(24.3), crown('happy'), 22); a.face.to(f(23.5), dict(relaxed=.30, happy=.22), 14).to(f(24.6), dict(happy=.42), 16); a.headadd.to(f(23.5), dict(roll=7, pitch=4), 16); a.blink(f(19.6), f(22.4)); a.face.to(f(24.02), dict(blink=1), 5).to(f(24.52), dict(blink=0), 7); a.spine.to(f(24.2), dict(pitch=6), 20); a.breath.to(f(23.8), 2.2, 8).to(f(24.8), 1.0, 16)
    down = lambda q: (lambda u: u * u * (3 - 2 * u))(min(max((q - f(19.75)) / 16, 0), 1)); c1 = Cam(S.sc, (-.22, .74, 1.34), (-.13, .35, .915), 50, 3.6, focus=lambda q: L(q) @ Vector((.022 * down(q), -.034 * down(q), .004)), breath=.003)                  # while I read, the lens goes down the lines with me, to the star at the end
    c1.to(f(17.8), pos=(-.225, .69, 1.33), at=(-.135, .352, .92), dur=19).to(f(18.98), pos=(-.29, .665, 1.455), at=(-.30, .457, 1.212), lens=54, dur=25).to(f(21.0), pos=(-.295, .64, 1.42), at=(-.30, .458, 1.213), dur=44)
    eyes_ = lambda q: tuple(float(np.interp(q, (504, 528, 552, 576, 600), v)) for v in ((-.290, -.286, -.275, -.299, -.295), (.5475, .5485, .5545, .5820, .5735), (1.464, 1.464, 1.466, 1.470, 1.478)))              # measured in the prepared scene: I lean, and the lens keeps to my eyes
    c2 = Cam(S.sc, (-.02, -.22, 1.34), (-.30, .70, 1.53), 66, 2.8, focus=eyes_).to(f(25.0), pos=(-.08, -.10, 1.37), at=(-.30, .70, 1.55), dur=98)
    S.cams = [(f(17.0), f(20.95) - 1, c1), (f(20.95), f(25.0) - 1, c2)]; S.range = (f(17.0), f(25.0) - 1); S.pov = [(f(17.0), f(20.95) - 1)]; a.camera = lambda q: c2.pos(q)

def book(S):
    """25 - 31.5 s: the book about me; my finger comes down the page and stops at the line"""
    a = S.a; f = F; a.place(-.3, .875, 0); a.hips.v0.update(y=.045, pitch=9); a.spine.v0.update(pitch=15); a.petals.v0 = crown('thinking'); B = lambda q: TR(-.35, .30, .86, rz=180); S.props = [('book_149', B)]
    pt = curl((5, 9, 6), (62, 66, 34), (68, 70, 36), (66, 66, 36), (26, 18, 26, 26)); tip = lambda x, y, z=.0195: place_tip(a, 'right', pt, (x, y, z), (-.30, .26, -.92), (-.42, .82, -.40), 'Index', B)
    a.hand('left', 1, on(B, (-.120, -.090, .0585), palm=(.17, 0, -1), fingers=(.33, 1, .02)), 1); a.fingers('left', 1, 'relax', 1); a.hand('right', 1, on(B, (.23, -.06, .12), palm=(-.2, .1, -1), fingers=(-.4, .9, -.2)), 1); a.fingers('right', 1, pt, 1)
    def rest(S_):
        """on the paper as it really lies, with its curve: my left hand stands on five fingertips, a little arched, every one bent until it touches; of the right hand whatever would be in the page is lifted off it, and what is near it touches it"""
        import numpy as np, feel; R = feel.page_relief(B(0)); F0 = a.frames[0]['f']; right = []; HL, HR = feel.Hand(a, 'left'), feel.Hand(a, 'right'); SL = curl((4, 16, 8), (6, 18, 9), (6, 18, 9), (4, 16, 8)); th = lambda s: tuple(x * D2R for x in (4 + 16 * s, 2 + 30 * s, 4 + 20 * s, 6 + 20 * s)); touch = .00005
        for q in range(S.range[0], S.range[1] + 1):
            rec = a.frames[q - F0]; HL.at(rec); c = {n: feel.bent(SL[n], feel.reach(lambda u: HL.clear(feel.bent(SL[n], u), n, R), -16, 46, touch)) for n in ('Index', 'Middle', 'Ring', 'Little')}; c['Thumb'] = th(feel.reach(lambda s: HL.clear(th(s), 'Thumb', R), 0, 1.4, touch, .05)); feel.write(a, rec, 'left', c)
            HR.at(rec); was = a.curls['right'].at(q); bend = {n: (lambda u, n=n: feel.bent(was[n], u)) if n != 'Thumb' else (lambda u: (was['Thumb'][0], was['Thumb'][1] + u * D2R, was['Thumb'][2] + .6 * u * D2R, was['Thumb'][3] + .5 * u * D2R)) for n in was}
            right.append({n: (feel.deepest if n in ('Index', 'Thumb') else lambda t, lo, hi, g, st: feel.free(t, g))(lambda u: HR.clear(bend[n](u), n, R), -30, 0, touch if n in ('Index', 'Thumb') else .0012, 1.0) for n in was})
        most = lambda A: np.array([A[max(0, i - 2):i + 3][int(np.argmax(abs(A[max(0, i - 2):i + 3])))] for i in range(len(A))]); soft = lambda A: np.convolve(np.pad(A, 2, 'edge'), (.1, .22, .36, .22, .1), 'valid')
        U = {n: np.array([r[n] for r in right]) for n in right[0]}; U = {n: (v if n in ('Index', 'Thumb') else soft(most(v))) for n, v in U.items()}
        for i, q in enumerate(range(S.range[0], S.range[1] + 1)):
            was = a.curls['right'].at(q); feel.write(a, a.frames[q - F0], 'right', {n: feel.bent(was[n], U[n][i]) if n != 'Thumb' else (was[n][0], was[n][1] + U[n][i] * D2R, was[n][2] + .6 * U[n][i] * D2R, was[n][3] + .5 * U[n][i] * D2R) for n in was})
        feel.rekey(a, 'book')
    S.after = [rest]
    PZ = .0325 if S.real else .0195; a.hand('right', f(27.45), tip(.134, .078, PZ), 30, arc=(0, 0, .02)); a.hand('right', f(28.6), tip(.133, .076, PZ), 14); a.hand('right', f(29.6), tip(.030, -.018, PZ), 22, 'io', arc=(0, 0, .010)); a.hand('right', f(31.1), tip(.1345, -.0195, PZ), 36, 'io'); a.hand('right', f(31.45), tip(.1345, -.0195, PZ + .004), 6)
    G_ = lambda x, y: (lambda q: B(q) @ Vector((x, y, .02))); a.look(1, G_(0, .05)); a.look(f(26.7), G_(.12, .08)); a.look(f(28.0), G_(.05, .02)); a.look(f(29.3), G_(.05, .005)); a.look(f(30.2), G_(.10, .005))
    c = Cam(S.sc, (-.10, .60, 1.22), (-.33, .32, .88), 44, 4.8, focus=(-.40, .30, .88), breath=.003).focus(f(30.5), (-.414, .3095, .8903), 40).to(f(27.6), pos=(-.36, .60, 1.24), at=(-.42, .285, .88), lens=58, dur=60).to(f(31.4), pos=(-.40, .49, 1.12), at=(-.428, .305, .878), lens=66, dur=74)
    S.cams = [(f(25.0), f(31.5) - 1, c)]; S.range = (f(25.0), f(31.5) - 1); S.pov = [S.range]

SH = -2.45                                                                                                    # the plane of the books' backs
class Fn:
    """a track that is a function of the frame"""
    def __init__(s, fn): s.fn, s.keys, s.v0 = fn, [], None
    def at(s, q, upto=None): return s.fn(q)
def glide(t0, ta, t1, tb, y0, y1):
    """one way from y0 to y1, softly begun at t0 (over ta seconds), softly ended from t1 on (over tb): where it is at a frame"""
    import numpy as np; T = np.arange(t0 - .1, t1 + tb + .1, 1 / 480); s = lambda u: np.clip(u, 0, 1) ** 2 * (3 - 2 * np.clip(u, 0, 1)); Y = np.cumsum(s((T - t0) / ta) * (1 - s((T - t1) / tb))); Y = y0 + (y1 - y0) * Y / Y[-1]; return lambda q: float(np.interp((q - 1) / 24, T, Y))
def shelf(S):
    """31.5 - 41 s: a finger along the backs of the books, over the gaps, to the one shaped like a letter; then my face, reading it"""
    import numpy as np, feel; from acting import HA
    a = S.a; f = F; g0, g1 = f(31.5), f(38.3) - 1; R = S.relief = feel.shelf_relief(); V = S.v.get('shelf', {}); ease = lambda t, a_, b_: EASE['io'](min(1, max(0, (t - a_) / (b_ - a_))))
    # one movement, three things in it: the fingertip, the camera (it settles a little before the finger does), and I, half a metre behind my hand and at the end a little more, so that I reach out for the gap
    tip = glide(31.30, 1.3, 35.40, 1.95, -.775, .0705); eye = glide(31.30, 1.3, 35.25, 1.90, -.700, .050); me_y = lambda q: tip(q) - .50 - .14 * ease((q - 1) / 24, 34.9, 37.3); y2 = me_y(g1 + 40) + .19
    a.place(-1.84, me_y(1), -90); a.rootp = Fn(lambda q: dict(x=-1.84, y=me_y(q), z=0.0, yaw=-90.0)); a.hips.v0.update(y=.02, pitch=2); a.spine.v0.update(pitch=3, yaw=8); a.petals.v0 = crown('thinking')
    for t, sd in ((31.95, 'right'), (32.55, 'left'), (33.25, 'right'), (33.85, 'left'), (34.5, 'right'), (35.1, 'left'), (35.75, 'right'), (36.45, 'left'), (37.15, 'right'), (37.6, 'left')): a.step(sd, f(t), (-1.84 + (.03 if sd == 'left' else -.01), me_y(f(t + .42)) + (.115 if sd == 'right' else -.115)), -90 + (6 if sd == 'left' else -7), 12, .04)
    # the hand: the index on the backs, the others half closed beside it; it leans the way it goes, and more at the end, so that nothing of it stands before the gap
    REST = curl((9, 17, 11), (50, 64, 36), (60, 72, 40), (64, 72, 40), (6, 2, 13, 17)); hm = a.hm['right']; T_ = tips(a, 'right', REST)['Index']
    def turn(q):
        t = (q - 1) / 24; k_ = ease(t, 34.9, 37.3); L, B, ro = (34 + 27 * k_ + 3.0 * math.sin(t * 2.3) * (1 - .8 * k_)) * D2R, 30 * D2R, (4 + 8 * k_ + 4.0 * math.sin(t * 2.9 + 1) * (1 - .7 * k_)) * D2R; d = Vector((-math.sin(B), math.cos(B) * math.sin(L), math.cos(B) * math.cos(L))); n = Vector((-math.cos(B), -math.sin(B) * math.sin(L), -math.sin(B) * math.cos(L))); return L, d, Quaternion(d, ro) @ n
    zt = lambda q: 1.440 + .010 * math.sin((q - 1) / 24 * 2.4) * (1 - ease((q - 1) / 24, 36.0, 37.3)) - .012 * ease((q - 1) / 24, 35.6, 37.3)
    fr = list(range(g0 - 30, g1 + 2)); H = feel.Hand(a, 'right'); NOT = ('Middle', 'Ring', 'Little', 'Thumb')
    import functools
    @functools.lru_cache(None)
    def pose(q, out=0.0, th=0.0):
        """my palm at frame q: `out` further off the books, turned by `th` round the wrist"""
        L, d, n = turn(q); c = Vector((SH + .0015 + out, tip(q), zt(q))) - frame_of((0, 0, 0), n, d).to_3x3() @ T_; M = frame_of(c, n, d)
        if th: w = c - a._turn('right', n, d) @ hm.palm_centre; M = Matrix.Translation(w) @ Matrix.Rotation(th, 4, 'X') @ Matrix.Translation(-w) @ M
        return M
    def stand(M): W = a._turn('right', Vector(M.col[2][:3]), Vector(M.col[0][:3])); H.p, H.W = M.translation - W @ hm.palm_centre, W; return H
    # how far off the books the palm goes: as near as the straight index and the others allow (over the upright all of it comes away and goes back), into a gap no more than a centimetre
    need = []
    for q in fr: stand(pose(q)); need.append(max(-.010, .0065 - min(min(float(R.over(P).min()) for P in H.links(REST, NOT).values()), H.palm(R)), .0005 - H.clear(REST['Index'], 'Index', R)))
    need = np.array(need); w = 4; top_ = np.array([need[max(0, i - w):i + w + 1].max() for i in range(len(need))]); k = np.hanning(2 * w + 3)[1:-1]; k /= k.sum(); off = np.convolve(np.pad(top_, w, 'edge'), k, 'valid')
    # each back's shoulder holds the fingertip for a moment, then it slips on to the next: a small mass on a spring, drawn over the real relief
    prof = np.array([max(float((R.H[j_, i_])) for j_ in range(int((1.434 - R.y0) / R.s), int((1.446 - R.y0) / R.s)) for i_ in (i,)) for i in range(R.H.shape[1])]); r_ = np.arange(-7, 8); cap_ = -(.0075 - np.sqrt(np.maximum(0, .0075 ** 2 - (r_ * R.s) ** 2))); con = np.max([np.roll(prof, -int(u)) + c_ for u, c_ in zip(r_, cap_)], 0); slope = np.clip(np.gradient(con, R.s), -.8, .8); s_, v_ = tip(fr[0]), 0.0; lag = []
    for q in fr:
        for j in range(40): y = tip(q - 1 + (j + 1) / 40); vy = (tip(q - 1 + (j + 1) / 40) - tip(q - 1 + j / 40)) * 960; acc = 961 * (y - s_) - 2 * .32 * 31 * (v_ - vy) - V.get('G', 11.0) * slope[int(np.clip((s_ - R.x0) / R.s, 0, len(slope) - 1))] * min(1, abs(vy) / .06) * max(0, 1 - float(np.interp(q, fr, off)) / .012); v_ += acc / 960; s_ += v_ / 960
        lag.append(s_ - tip(q))
    th = [-e / (.165 * math.cos(turn(q)[0])) for e, q in zip(lag, fr)]; at_ = lambda A, q: float(np.interp(q, fr, A)); S.shelf_dbg = dict(fr=fr, need=need, off=off, lag=lag)
    a.hand('right', 1, on(lambda q: pose(q, at_(off, q), at_(th, q)), (0, 0, 0), (0, 0, 1), (1, 0, 0)), 1); a.fingers('right', 1, REST, 1); a.hand('right', f(39.4), on('root', (-.25, -.16, .92), palm=(.85, .10, -.30), fingers=(-.05, -.45, -.90)), 20); a.fingers('right', f(39.4), 'relax', 14)
    def touch(S_):
        """from where my hand really is: the index bends until it rests on what is there, a little behind the relief's own speed; the others go along a little"""
        F0 = a.frames[0]['f']; Q = list(range(g0, g1 + 1)); lim = []
        for q in Q: H.at(a.frames[q - F0]); lim.append(feel.deepest(lambda u: H.clear(feel.bent(REST['Index'], u), 'Index', R), -16, 24, .0003))
        u = feel.eased(lim, 6.0, 6.5, [13 - 7 * min(1, max(0, at_(off, q) / .014)) for q in Q]); S.feel_u = (Q, lim, u); lag_ = lambda A, i, k: A[max(0, i - k)]
        for i, q in enumerate(Q):
            t = q / 24; al = .35 + .65 * min(1, abs(tip(q + 1) - tip(q)) / .005); c = {'Index': feel.bent(REST['Index'], u[i])}                                       # the others go along with it, each a little later and a little less, and are never quite still
            for k_, (n_, w_, sp_) in enumerate((('Middle', .50, 2.3), ('Ring', .38, 1.9), ('Little', .28, 1.6))): c[n_] = feel.bent(REST[n_], 1.7 * w_ * (float(np.mean(u[max(0, i - 2 - k_):max(1, i - k_)])) - 1.5) + 7.0 * al * math.sin(t * 1.6 * sp_ + 1.3 * k_))
            feel.write(a, a.frames[q - F0], 'right', c)
        feel.rekey(a, 'shelf')
    S.after = [touch]
    # after the cut I am where I stood; the camera and what I look at are set to my face
    gap = Vector((-2.46, .10 + y2, 1.43)); a.look(1, lambda q: (SH, tip(q) + .05, 1.44)); a.look(f(36.4), tuple(gap)); a.headadd.to(f(38.6), dict(roll=-6), 22).to(f(40.2), dict(roll=0, pitch=5), 5).to(f(40.6), dict(pitch=0), 8); a.spine.to(f(37.9), dict(pitch=8, yaw=14), 24); a.petals.to(f(37.9), crown('sad'), 26).to(f(40.3), crown('neutral'), 14); a.face.to(f(38.2), dict(sad=.22), 18).to(f(40.3), dict(sad=0, relaxed=.35), 12); a.blink(f(34.4), f(38.9), f(40.45))
    c1 = Cam(S.sc, (-1.74, 0, 1.47), (SH, 0, 1.43), 50, 2.8, focus=lambda q: (SH + .012, tip(q), 1.44), breath=.004); c1.p, c1.a = Fn(lambda q: Vector((-1.74, eye(q), 1.47))), Fn(lambda q: Vector((SH, eye(q), 1.43)))
    c2 = Cam(S.sc, (-2.36, .52 + y2, 1.50), (-1.94, -.14 + y2, 1.57), 46, 2.2, focus=lambda q: (-1.96, -.14 + y2, 1.57)).to(f(41.0), pos=(-2.36, .46 + y2, 1.51), at=(-1.95, -.14 + y2, 1.57), dur=64)
    S.cams = [(g0, g1, c1), (f(38.3), f(41.0) - 1, c2)]; S.range = (g0, f(41.0) - 1)

def lens(S):
    """41 - 47 s: seen from inside the gap: my face through a tall narrow I; then, to the lens, the punchline"""
    a = S.a; f = F; a.place(-1.72, .05, -90); a.hips.v0.update(y=.06, pitch=7, z=-.03); a.spine.v0.update(pitch=13); a.petals.v0 = crown('neutral'); a.look(1, (-2.62, .10, 1.43))
    a.hand('right', 1, at((-2.36, .20, 1.31), palm=(-1, -.1, -.2), fingers=(-.15, .2, 1)), 1); a.fingers('right', 1, 'relax', 1); a.headadd.v0.update(roll=3); a.headadd.to(f(42.6), dict(roll=-4), 26); a.blink(f(41.9)); a.eyes.to(f(42.1), dict(left=5), 3).to(f(42.7), dict(left=-4), 3).to(f(43.0), dict(left=0), 3)
    # out of the gap, round to the lens
    a.look(f(43.35), (-1.2, -.30, 1.50)); a.hips.to(f(44.4), dict(pitch=1, y=0, z=0), 26); a.spine.to(f(44.4), dict(pitch=2, yaw=18), 26); a.headadd.to(f(44.3), dict(roll=0), 20); a.step('right', f(44.0), (-1.66, .16), -62, 12); a.step('left', f(44.5), (-1.55, -.06), -40, 12); a.rootp.to(f(44.6), dict(x=-1.62, yaw=-52), 30); a.hand('right', f(44.6), hang('right'), 24); a.fingers('right', f(44.4), 'relax', 14)
    a.look(f(44.45), 'camera'); a.face.to(f(44.0), dict(happy=.45), 6).to(f(44.9), dict(happy=.30), 10).to(f(45.5), dict(happy=0, relaxed=.0), 7); a.petals.to(f(44.1), crown('happy'), 8).to(f(45.55), crown('neutral'), 8).to(f(46.62), crown(52), 3).to(f(47.0), crown('neutral'), 8); a.blink(f(43.4), f(46.55)); a.headadd.to(f(45.35), dict(pitch=3), 8)
    c1 = Cam(S.sc, (-2.66, .100, 1.425), (-1.9, .098, 1.50), 30, 4, focus=lambda q: (-1.98, .10, 1.50), breath=.0004); c2 = Cam(S.sc, (-.72, -.62, 1.50), (-1.62, .02, 1.50), 52, 2.2, focus=lambda q: (-1.62, .02, 1.55)).to(f(47.0), pos=(-.80, -.56, 1.51), at=(-1.62, .02, 1.53), dur=80)
    S.cams = [(f(41.0), f(43.5) - 1, c1), (f(43.5), f(47.0) - 1, c2)]; S.range = (f(41.0), f(47.0) - 1); a.camera = lambda q: c2.pos(q)

def both(S):
    """62.6 - 68.2 s: the newspaper in my hands; and me, over the top of it"""
    a = S.a; f = F; a.place(-.3, .84, 0); a.hips.v0.update(y=.02, pitch=4); a.spine.v0.update(pitch=8); a.petals.v0 = crown('sad'); a.face.v0 = dict(sad=.12); a.headadd.v0.update(roll=4)
    eye = Vector((-.30, .74, 1.56)); N1 = Move(facing((-.30, .43, 1.20), eye, (0, -1, .6))); N1.to(f(65.3), facing((-.30, .43, 1.17), eye, (0, -1, .6)), 40, 'io'); cut = f(64.35); io = lambda q, a_, b_: EASE['io'](min(1, max(0, ((q - 1) / 24 - a_) / (b_ - a_))))
    def N2(q):
        """seen from over there: I hold it up before my chest, nearly upright so that the lamp falls on its last page, its upper edge under my chin; it rises a little as the camera comes nearer, sinks when I look up from it, and is never quite still"""
        s = (q - 1) / 24; t = (15.0 - 1.4 * io(q, 65.1, 65.9) + .5 * math.sin(s * 1.9)) * D2R; n = Vector((.04, math.cos(t), math.sin(t))).normalized(); u = Vector((0, -math.sin(t), math.cos(t))); u = (u - n * u.dot(n)).normalized(); top = 1.427 + .022 * io(q, 64.35, 68.2) - .009 * io(q, 65.05, 65.7) + .0012 * math.sin(s * 1.53 + 1); return Matrix.Translation(Vector((-.245 + .0010 * math.sin(s * 1.1), .38, top)) - u * .149) @ Matrix((u.cross(n), u, n)).transposed().to_4x4()
    N = lambda q: N1(q) if q < cut else N2(q); S.props = [('newspaper', N)]
    for s, m in (('right', 1), ('left', -1)):
        p, c = nip(S, s, N1, (m * (.182 if S.real else .140), -.05, .0100 if S.real else 0), (-m * .55, .25, .80), (-m * .72, .62, -.30), .012 if S.real else .005); a.hand(s, 1, p, 1); a.fingers(s, 1, c, 1)
        # after the cut (tC20 found it): the hand beside the edge, four fingers behind the paper, bent at the knuckles until they lie on it, the thumb round the edge on my side
        a.hand(s, cut, on(N2, (m * .2129, .0551, -.0064), palm=(-m * .860, -.211, .464), fingers=(-m * .406, .833, -.375)), 1e-3); a.fingers(s, cut, curl((30, 18, 8), (46, 24, 11), (61, 30, 14), (81, 38, 18), (45, 10, 0, 0) if m > 0 else (60, 10, 0, 0)), 1e-3)
    whole = a.bake
    def halves(f0, f1, name='both', key=True, **k):
        """the two pictures are played one after the other: nothing of me has to get from its place in the first to its place in the second"""
        from acting import key_robot, key_face_track, face_track
        whole(f0, cut - 1, name, key=False, **k); one = a.frames; r = whole(cut, f1, name, key=False, **k); a.frames = one + a.frames
        if key: r['action'] = key_robot(a.h, a.frames, name); key_face_track(a.h, face_track(a.frames))
        return r
    a.bake = halves
    def tidy(S_):
        import feel; F0 = a.frames[0]['f']
        for s in ('left', 'right'):                                                                             # in the first picture: the thumb on the page, the index behind the last sheet, neither in the paper
            H = feel.Hand(a, s); was = a.curls[s].at(1); th = lambda u: (was['Thumb'][0], was['Thumb'][1] + u * D2R, was['Thumb'][2] + .6 * u * D2R, was['Thumb'][3] + .5 * u * D2R); seen = lambda u: float(R.over(H.links({'Thumb': th(u)}, ('Thumb',))[s + 'ThumbDistal']).min())
            for q in range(F0, cut): H.at(a.frames[q - F0]); R, L = feel.news_relief(N1(q)), feel.news_relief(N1(q), back=True); feel.write(a, a.frames[q - F0], s, {'Thumb': th(feel.free(seen, .0001, 9, .5)), 'Index': feel.bent(was['Index'], feel.free(lambda u: H.clear(feel.bent(was['Index'], u), 'Index', L), .0001, 24, 1.0))})
        feel.rekey(a, 'both'); feel.clean_cut(a.h.arm, cut); feel.clean_cut(bpy.data.objects['newspaper'], cut)
    S.after = [tidy]
    P = lambda x, y: (lambda q: N(q) @ Vector((x, y, 0))); a.look(1, P(0, .05)); a.look(f(63.1), P(.03, .03)); a.look(f(63.8), P(-.04, .06)); a.look(f(64.6), P(.0, -.02)); a.face.to(f(64.75), dict(sad=0, happy=.28), 12); a.petals.to(f(64.8), crown('happy'), 16); a.look(f(65.25), 'camera'); a.headadd.to(f(65.4), dict(roll=-3), 14); a.face.to(f(66.7), dict(happy=.10, relaxed=.2), 16); a.petals.to(f(67.2), crown('listening'), 18); a.headadd.to(f(67.5), dict(roll=5), 16); a.face.to(f(67.6), dict(sad=.10, happy=0), 14); a.blink(f(64.2), f(65.18), f(66.95)); a.breath.v0 = 1.3
    c1 = Cam(S.sc, (-.27, .80, 1.60), (-.30, .43, 1.21), 40, 2.4, focus=lambda q: N1(q).to_translation()).to(f(64.4), pos=(-.28, .74, 1.54), at=(-.30, .43, 1.21), dur=44); c2 = Cam(S.sc, (-.06, -.46, 1.44), (-.30, .72, 1.50), 62, 4.0, focus=lambda q: (-.28, .600, 1.54)).to(f(68.2), pos=(-.12, -.30, 1.46), at=(-.30, .72, 1.52), dur=92)       # on my eyes; stopped down so far that paper and fingers in front of them are still paper and fingers
    S.pov = [(f(62.6), f(64.35) - 1)]; S.cams = [(f(62.6), f(64.35) - 1, c1), (f(64.35), f(68.2) - 1, c2)]; S.range = (f(62.6), f(68.2) - 1); a.camera = lambda q: c2.pos(q)

def plank(S):
    """76 - 84 s: my hand comes down on a rough board and stays there; I look at it a while; I decide"""
    a = S.a; f = F; top = .86 + .045; a.place(-.36, .90, 6); a.hips.v0.update(y=.05, pitch=8); a.spine.v0.update(pitch=13); a.petals.v0 = crown('thinking')
    a.hand('left', 1, at((-.02, .62, top + .012), palm=(0, 0, -1), fingers=(.34, -.94, -.03)), 1); a.fingers('left', 1, 'flat', 1); a.hand('right', 1, at((-.47, .56, 1.125), palm=(0, 0, -1), fingers=(.90, -.43, -.10)), 1); a.fingers('right', 1, 'relax', 1)              # both where the wrists still have room when I turn: then nothing slides; the right one comes straight down from above, well clear of the pencils
    a.swivel['right'].v0 = -24.0; a.sure = ('right',)                                                          # the one elbow with which the wrist follows through the whole shot
    flatp = lambda x, y=.575, dz=.012: at((x, y, top + dz), palm=(0, 0, -1), fingers=(.87, -.49, -.02)); a.fingers('right', f(76.9), 'open', 10); a.hand('right', f(77.05), flatp(-.43), 24, arc=(0, 0, .03)); a.fingers('right', f(77.2), 'flat', 5)
    a.fingers('right', f(78.3), curl((5, 7, 4), (4, 6, 3), (4, 6, 3), (6, 8, 4), (4, 6, 6, 6)), 26, 'io'); a.fingers('right', f(79.3), 'flat', 22, 'io')                         # it lands and stays: only the fingers feel the wood once
    a.hand('right', f(82.02), flatp(-.43, dz=.035), 5); a.hand('right', f(82.22), flatp(-.43), 5, 'in'); 
    a.look(1, lambda q: a.handp['right'].at(q).pos if hasattr(a.handp['right'].at(q), 'pos') else (-.3, .5, top)); a.look(f(77.2), (-.25, .50, top)); a.look(f(78.9), (.25, .50, top)); a.look(f(80.3), (-.15, .50, top)); a.look(f(80.95), 'camera'); a.look(f(82.6), (-.1, .5, top))
    a.spine.to(f(79.4), dict(pitch=15, yaw=10, lean=-3), 46).to(f(81.0), dict(pitch=9, yaw=6, lean=0), 26); a.headadd.to(f(78.8), dict(roll=6), 24).to(f(81.0), dict(roll=0), 12); a.petals.to(f(80.9), crown('curious'), 12).to(f(82.15), crown('happy'), 8); a.face.to(f(80.9), dict(relaxed=.3), 10).to(f(82.2), dict(happy=.55), 8); a.blink(f(77.9), f(80.85), f(83.0))
    c1 = Cam(S.sc, (.62, .22, 1.02), (-.35, .505, .945), 72, 2.8, focus=(-.415, .338, .905)).focus(f(77.32), (-.40, .53, .92), 11).focus(f(80.4), (-.40, .68, 1.48), 16)
    c1.to(f(79.2), pos=(.60, .18, 1.06), at=(-.33, .54, .985), dur=76).to(f(80.9), pos=(.66, .02, 1.24), at=(-.36, .68, 1.43), lens=58, dur=38).to(f(84.0), pos=(.62, -.02, 1.26), at=(-.36, .68, 1.44), dur=74)
    S.cams = [(f(76.0), f(84.0) - 1, c1)]; S.range = (f(76.0), f(84.0) - 1); a.camera = lambda q: c1.pos(q)
    S.extra_props = [('plank', (1.55, .22, .045), (-.3, .50, .8825))]
SHOTS = {k: v for k, v in list(globals().items()) if callable(v) and getattr(v, '__module__', '') == __name__ and k not in ('F', 'flatcard', 'facing', 'nip', 'glide') and k[0].islower()}
