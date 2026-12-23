"""the real sets, opened and lit on the film's clock"""
from stage import *
import sys as _sys
F = C.fr
def shop_file():
    for n in ('workshop.blend', '_tmp.blend'):
        p = os.path.join(ASSETS, 'workshop', n)
        if os.path.exists(p): return p
APART = dict(steps=(.06, -.06, 0), drawings_1=(0, 0, .017), drawings_tape_1=(0, 0, .017), drawings_2=None, drawings_tape_2=None, drawings_3=None, drawings_tape_3=None, chest=(.28, 0, 0), encyclopedia=(0, 0, .011), handsaw_1=(0, -.016, 0), handsaw_2=(0, -.018, 0), spokeshave_2=(.012, -.022, 0), oil_can=(.06, -.002, .003), boards_leaning=(.06, -.002, .003))
def workshop(S, shot):
    """opens the workshop, hangs my papers in it, keys its light"""
    bpy.ops.wm.open_mainfile(filepath=shop_file()); S.sc = bpy.context.scene; S.sc.render.fps = 24; [bpy.data.objects.remove(o) for o in list(bpy.data.collections['standins'].objects)] if 'standins' in bpy.data.collections else None
    P = os.path.join(G, 'art', 'papers')
    for n in ('LETTER_TEXT', 'PAGE_LEFT', 'PAGE_RIGHT', 'NEWS_FRONT'):
        im = bpy.data.images.get(n)
        if im: im.source = 'FILE'; im.filepath = os.path.join(P, n + '.jpg'); im.reload(); im.colorspace_settings.name = 'sRGB'
        if im and im.packed_file: im.unpack(method='REMOVE') if False else None
    for n, d_ in APART.items():                                                                                # nothing stands inside anything else (checked with clipcheck.py)
        o = bpy.data.objects.get(n)
        if o is None: continue
        if d_ is None: o.hide_render = o.hide_viewport = True
        else: o.location = o.location + Vector(d_)
    d = os.path.join(ASSETS, 'workshop', 'scripts'); _sys.path.insert(0, d) if d not in _sys.path else None
    import workshop_state as WS; S.WS = WS; st = dict(wake=None, shelf='SHELF', lens='SHELF', word='LAMP', wall='SHADOW').get(shot, 'LAMP')
    if shot in ('plane', 'plank', 'keyin', 'word', 'leg', 'wedge', 'oil', 'wall'):                               # the bench is cleared for work
        for n in list(bpy.data.collections['on_bench'].all_objects) if 'on_bench' in bpy.data.collections else []: n.hide_render = n.hide_viewport = True
    if shot in ('wake', 'hands', 'letter'):                                                                    # the open book lies the right way round for me, as in 'book' (in 'wake', where nobody sees the bench, out of the way of my hands)
        bpy.data.objects['book_149'].matrix_world = TR(-.455, .375, .86, rz=175) if shot != 'wake' else TR(-.36, .17, .86, rz=178)
    if shot in ('wake', 'hands', 'letter'):                                                                    # the letter stands against the pencil jar until I take it
        import shots_a as A_; L = bpy.data.objects['letter']; L.matrix_world = A_.propped(); J = bpy.data.objects.get('jar_pencils')
        if J: bb = [J.matrix_world @ Vector(c) for c in J.bound_box]; c0 = sum(bb, Vector()) / 8; J.location = J.location + Vector((-.12 - c0.x, .345 - .0165 - .052 - c0.y, .8602 - min(b.z for b in bb)))
    elif shot in ('book', 'both', 'plank'): bpy.data.objects['letter'].location = (.12, .56, .8605)
    import pots; pots.glaze()
    if shot == 'wake': WS.set_state('DARK', 1); WS.set_state('LAMP', F(9.30))
    else: WS.set_state(st)
    return S.sc
def face_light(S):
    """my screen and its light: keyed strengths, 0..1 of their own"""
    ks = getattr(S, 'face_light', None)
    if not ks: return
    for m in bpy.data.materials:
        if m.name.split('.')[0] in ('oled', 'oled_glint', 'oled_teeth', 'oled_dim', 'claude_head', 'claude_body') and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    s = n.inputs['Emission Strength']; full = s.default_value
                    for f, k in ks: s.default_value = full * (k if m.name.startswith('oled') else min(1, k * .8)); s.keyframe_insert('default_value', frame=f)

# ---------------------------------------------------------------------------------------------------------------- the hill
LOOK = dict(door='night', gate='night', ridge='night', setdown='night', alone='night', snowface='night', stories='night')
SNOW = dict(door=.45, gate=.55, ridge=.35, setdown=.45, alone=.50, snowface=.75, stories=.0)
def hill(S, shot):
    d = os.path.join(ASSETS, 'hill'); _sys.path.insert(0, d) if d not in _sys.path else None
    import hill as HM; S.HM = HM; S.sc = fresh(); HM.load(S.sc, link=True, skip=()); HM.film(S.sc, int(os.environ.get('SMP', '32'))); S.sc.render.resolution_x, S.sc.render.resolution_y = 1920, 1080; return S.sc
def light_hill(S, shot, cams):
    HM, sc = S.HM, S.sc; f0, f1 = S.range; c0 = cams[0][2]
    if shot in LOOK: HM.dress(sc, c0, LOOK[shot], f0, f1)
    elif shot == 'wheel': import night; night.wheel_sky(S, c0)
    elif shot == 'blue': dawn(HM, sc, c0, F(192.0), F(195.5))
    elif shot in ('sing', 'pulls'): HM.blend(sc, c0, 'blue', 'gold', F(196.0), F(216.0))
    elif shot in ('steps', 'room', 'tea', 'hold'): HM.blend(sc, c0, 'gold', 'sunrise', F(222.0), F(258.0))
    elif shot == 'title':                                                                                     # the last picture belongs to the sun: no tree stands in its way
        HM.dress(sc, c0, 'sunrise', f0, f1); sc.view_settings.exposure += .32
        for c in ('hill_trees', 'hill_woods', 'hill_shed', 'hill_wall', 'hill_herm'):
            for k in [q for q in bpy.data.collections if q.name.split('.')[0] == c]:
                for o in k.all_objects:
                    if o: o.visible_shadow = False
                    if o and o.instance_type == 'COLLECTION' and o.instance_collection:
                        for i_ in o.instance_collection.all_objects: i_.visible_shadow = False
    elif shot == 'sun': HM.blend(sc, c0, 'gold', 'sunrise', F(243.0), F(256.6), pace=lambda u: 1 - (1 - u) ** 2.1, n=24, a=dict(spk=0.0), b=dict(spk=0.0))      # it goes on rising to the last frame, slower and slower: a sun that stops is a lamp
    if SNOW.get(shot): HM.snowfall(sc, c0, SNOW[shot], f0, f1)
    far_things(S, shot, cams); prints(S, shot)
    if shot in ('alone', 'snowface', 'stories', 'wheel'): import night; night.close_by(S, shot)
    if shot in ('door', 'gate', 'ridge', 'setdown'): import way; way.close_by(S, shot)
    if hasattr(S, 'sw'): [HM.door(sc, S.sw(q) * D2R, q, 'LINEAR') for q in range(f0, f1 + 1)]
def dawn(HM, sc, cam, f0, f1, a='late', b='blue', step=2):
    """first light as ONE even curve, soft at both ends. U -> L: how bright the finished picture is at each stage between the two looks (measured in the pictures); so it is the picture that gets lighter evenly, not the numbers behind it"""
    U, L = np.array([.375, .5, .625, .75, .875, 1.0]), np.array([.0558, .0640, .0783, .1006, .1316, .1678]); P = np.polyfit(np.log(L), U, 3); HM.install(sc); HM._wipe(sc, f0, f1); A, B_ = dict(HM.LOOKS[a]), dict(HM.LOOKS[b]); A['spk'], B_['spk'] = (0.0 if A['spk'] < B_['spk'] else A['spk']), (0.0 if B_['spk'] <= A['spk'] else B_['spk'])
    for f in sorted({*range(f0, f1, step), f1}):
        x = (f - f0) / (f1 - f0); x = x * x * (3 - 2 * x); u = 1.0 if f == f1 else float(np.clip(np.polyval(P, np.log(L[0] + (L[-1] - L[0]) * x)), U[0], 1.0)); k = {n: (v if isinstance(v, str) else tuple(HM._mix(p, q, u, n) for p, q in zip(v, B_[n])) if isinstance(v, (tuple, list)) else HM._mix(v, B_[n], u, n)) for n, v in A.items()}
        m, s_ = HM.props(dict(k, key='moon')), HM.props(dict(k, key='sun')); w = min(1.0, max(0.0, (u - .42) / .24)); w = w * w * (3 - 2 * w); k['key'] = 'moon' if u < .5 else 'sun'; HM._apply(sc, cam, k, f, 'LINEAR' if f < f1 else 'CONSTANT')
        for n in ('key_dir', 'key_col'): v = [p * (1 - w) + q * w for p, q in zip(m[n], s_[n])]; v = list((Vector(v) + Vector((0, 0, .8 * math.sin(math.pi * w)))).normalized()) if n == 'key_dir' else v; HM._set(sc, n, v, f, 'LINEAR' if f < f1 else 'CONSTANT')          # the light's direction passes over the top to the other side, it does not jump
def ready(name): return os.path.exists(os.path.join(ASSETS, name, 'READY'))                                      # I put this file there myself once I have looked at the thing
def far_things(S, shot, cams):
    """the distant woods as octahedral impostors, the fog in the valley and the clouds"""
    for n, m, fn in (('hill_woods', 'woods', lambda M: M.swap(S.sc, cams[0][2])), ('hill_air', 'air', lambda M: M.put(S.sc, cams[0][2], shot, *S.range))):
        if not ready(n): continue
        d = os.path.join(ASSETS, n); _sys.path.insert(0, d) if d not in _sys.path else None; fn(__import__(m)); print('NOTE', n, 'is in', flush=True); __import__('way').east_woods(S) if n == 'hill_woods' and shot in ('ridge', 'setdown') else None
def freeze_prints(S, P, f0, f1, most=9):
    """the trodden snow as finished meshes, one for every state it has in this shot, each shown while it is true: a frame no longer works the whole path out again"""
    sc = S.sc; sn = bpy.data.objects['snow_path']; when = sorted({int(p[5]) for p in P if f0 < p[5] <= f1}); marks = [f0] + when
    if len(marks) > most: k = len(marks) / most; marks = [f0] + sorted({marks[min(len(marks) - 1, int(round((i + 1) * k)))] for i in range(most - 1)})
    made = []
    for i, m in enumerate(marks):
        sc.frame_set(m); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me_ = bpy.data.meshes.new_from_object(sn.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); o = bpy.data.objects.new(f'snow_path_{i}', me_); o.matrix_world = sn.matrix_world.copy(); [c.objects.link(o) for c in sn.users_collection]
        for k_, v_ in sn.items():
            try: o[k_] = v_
            except Exception: pass
        for sl, sr in zip(o.material_slots, sn.material_slots): sl.link = sr.link; sl.material = sr.material
        a, b = (f0 - 60 if i == 0 else m), (marks[i + 1] if i + 1 < len(marks) else f1 + 60)
        if len(marks) > 1:
            for q, hid in ((a - 1, True), (a, False), (b, True)):
                if q == a - 1 and i == 0: continue
                if b == f1 + 60 and hid and q == b: continue
                o.hide_render = o.hide_viewport = hid; o.keyframe_insert('hide_render', frame=q); o.keyframe_insert('hide_viewport', frame=q)
        made.append((o, a, b))
    sn.hide_render = True; S.hide_last = getattr(S, 'hide_last', []) + [sn]; S.snow_states = made; print('NOTE prints frozen into', len(made), 'meshes of', len(made[0][0].data.polygons), 'faces', flush=True)
def prints(S, shot):
    """every step of the walk, on the ground from the frame it was made"""
    import shots_d as D; from walk import ground, STEP
    f0 = S.range[0]; P = []; made = getattr(S, 'steps_made', None) or []; s_now = dict(door=0.0, gate=D.LEGS['gate'][1] - 1.6, ridge=D.LEGS['ridge'][1]).get(shot, 99.0)
    for k in range(int(D.PATH.L / STEP)):
        q = (k + .5) * STEP; sd = 'left' if k % 2 else 'right'; c = D.PATH.at(q); d = D.PATH.dir(q); m = 1 if sd == 'left' else -1; p = c + Vector((-d.y, d.x)) * (m * .085)
        if q < min(s_now - .1, 25.6): P.append((p.x, p.y, ground(p.x, p.y), math.radians(D.PATH.yaw(q) + m * 8), m, f0 - 1))
    for x, y, z, yw, sd, f in made: P.append((x, y, z, math.radians(yw), 1 if sd == 'left' else -1, f))
    if s_now > 90:                                                                                            # round the bench: where I set it down, walked round it and sat
        for (x, y, yw, sd, f) in ROUND: P.append((x, y, ground(x, y), math.radians(yw), 1 if sd == 'left' else -1, f if shot == 'setdown' else 1))
        if shot == 'sun': P += [(x, y, ground(x, y), math.radians(yw), 1 if sd == 'left' else -1, 1) for x, y, yw, sd in CAME]       # somebody came: up the path, round my bench, to the free place
    S.HM.set_prints(S.sc, P)
    if shot == 'ridge': [S.HM.set_input(bpy.data.objects['snow_path'], 'SnowPrints', k, v) for k, v in (('Size', 1.25), ('Depth', .12))]                          # from forty metres a print of its own size is one dot of the picture
    freeze_prints(S, P, *S.range)
ROUND = [(1.05, 1.30, -60, 'left', 1), (.62, 1.02, -40, 'right', 1), (.12, .81, 6, 'left', 1), (-.12, .80, -7, 'right', 1), (-.52, .84, -60, 'right', F(156.35)), (-.86, .62, -40, 'left', F(156.85)), (-1.14, .22, 0, 'right', F(157.35)), (-.96, -.30, 40, 'left', F(157.85)), (-.62, -.62, 24, 'right', F(158.3)), (-.24, -.57, 8, 'left', F(158.72)), (-.51, -.57, -8, 'right', F(159.0))]
CAME = [(2.02, 3.10, -30, 'right'), (1.98, 2.52, -22, 'left'), (1.58, 2.12, -26, 'right'), (1.62, 1.56, -14, 'left'), (1.31, 1.12, -10, 'right'), (1.47, .60, 2, 'left'), (1.28, .10, 0, 'right'), (1.42, -.44, -6, 'left'), (1.16, -.94, -26, 'right'), (1.10, -1.44, -60, 'left'), (.72, -1.38, -96, 'right'), (.56, -.98, -150, 'left')]
def robin(S, shot):
    """the bird's actions laid on the film's clock"""
    d = os.path.join(ASSETS, 'robin', 'src'); _sys.path.insert(0, d) if d not in _sys.path else None
    import place as PL; return PL

# ------------------------------------------------------------------------------------------------- what settles, falls, sings and steams
SNOW_ON = dict(blue=(1, 1), sing=(1, 1), pulls=(1, 1), steps=(1, 1), room=(1, 1), tea=(1, 1), hold=(1, 1), sun=(1, 1))
BED_ON = dict(setdown=(0, 0), blue=(1, 1), sing=(1, 1), pulls=(1, 1), steps=(1, 1), room=(1, 1))
GONE = {f'petal_{i:02d}' for i in (3, 4, 2, 5, 1, 0)}                                                         # shed while it sang
def dress_up(S, shot):
    """after my performance is baked: the snow on me and on the bench, what I knock off, the bird, the tea"""
    if shot in ('door', 'gate', 'ridge', 'oil', 'plane'): return
    if shot in ('alone', 'snowface', 'stories', 'wheel'): return dress_night(S, shot)
    for d in ('tea',): p = os.path.join(ASSETS, d); _sys.path.insert(0, p) if p not in _sys.path else None
    import snowon as SN; sc = S.sc; f0, f1 = S.range; arm = S.h.arm
    if shot in BED_ON: beds = SN.snow_on_bench(sc, clear=SN.ROOM if shot == 'room' else SN.SIT); beds = beds if isinstance(beds, dict) else dict(enumerate(beds)); a, b = BED_ON[shot]; SN.amount(list(beds.values()), a, f0); SN.amount(list(beds.values()), b, f1) if b != a else None
    if shot == 'setdown': SN.set_down(sc, S.down); [bpy.data.objects.remove(o) for o in list(sc.objects) if o.name.startswith('snow_rim_')]             # its crumbs and its powder; the crowns themselves are the ground's own snow (way.crowns)
    if shot in SNOW_ON:
        caps = SN.snow_on_me(sc, arm, f0, hang=.0015 if shot == 'room' else None); S.caps = caps; a, b = SNOW_ON[shot]; late = shot in ('pulls', 'steps', 'room', 'tea', 'hold', 'sun'); keep = {k: o for k, o in caps.items() if not (late and k in GONE) and not (shot in ('pulls', 'steps') and k in ('petal_10', 'petal_11')) and not (shot in ('room', 'tea', 'hold', 'sun') and k in ('heap', 'shoulder_l', 'hand_l', 'hand_r')) and not (shot in ('tea', 'hold', 'sun') and k.startswith(('thigh', 'shoulder')))}
        for k, o in caps.items():
            if k not in keep: SN.amount([o], 0.0, f0)
        SN.amount(list(keep.values()), a, f0); SN.amount(list(keep.values()), b, f1) if b != a else None
        if shot == 'sing':
            import slide; rims = SN.snow_on_me(sc, arm, f1, parts=('petal_09',), heap=False)               # what stays on its upper edge when the slab has gone: the crown the next shot begins with
            face = slide.Face(SN, sc, sc.camera, f0, f1)
            for i, f in S.sheds:                                                                              # each petal's snow lets go when that petal really tips, and slides off its own low side
                k = f'petal_{i:02d}'
                if k not in caps: continue
                s0, _ = slide.off(SN, sc, caps[k], [k], f - 2, f + 16, face=face, **getattr(S, 'slides', {}).get(i, {}))
                if k in rims and s0: o = rims.pop(k); o.name = f'snow_rim_{i:02d}'; SN.amount([o], 0.0, s0 - 1, 'CONSTANT'); SN.amount([o], 1.0, s0, 'CONSTANT')
        if shot == 'steps':                                                                                   # I turn round: the heap slides off my head, the snow off my shoulder, and off the back of the hand I lift; that hand then lies down in the snow of the rail
            d = os.path.join(ASSETS, 'robin'); _sys.path.insert(0, d) if d not in _sys.path else None; import slide, snowy; me_ = [bpy.data.objects[k] for k in ('claude_body', 'claude_head')]; fingers_ = [b.name for b in arm.data.bones if b.name.startswith('left') and any(w in b.name for w in ('Hand', 'Thumb', 'Index', 'Middle', 'Ring', 'Little'))]
            face = slide.Face(SN, sc, sc.camera, f0, f1)
            for k, bones, f, kw in S.falls:
                if k in caps:
                    s0, fell = slide.off(SN, sc, caps[k], bones.split(), f, f + 16, face=face, **kw); left = [o for o in fell if '_lump_' in o.name and o.location.z > .62 and o.scale.x > .1] if k == 'shoulder_l' else []          # (their last keys are the last that was set)
                    for o in left:                                                                         # what would stay lying in the joint crumbles away while I turn: the next picture shows my shoulder clean
                        for l_ in o.animation_data.action.layers:
                            for st in l_.strips:
                                for cb in st.channelbags:
                                    for fc in cb.fcurves:
                                        if fc.data_path == 'scale': [setattr(p_, 'co', (p_.co.x, p_.co.y * max(0.0, min(1.0, 1 - (p_.co.x - s0 - 7) / 26)))) for p_ in fc.keyframe_points if p_.co.x > s0 + 7]
                    if left: print('NOTE', k, len(left), 'lumps crumble away instead of staying on me', flush=True)
            side = SN.Aside(sc, me_); snowy.hand(SN, sc, beds['crest'], lambda f: (lambda V, T: V[np.unique(T)])(*SN.tris_of(me_, fingers_, side.at(float(f)))), S.rail_hand); side.close()
        if shot == 'room':
            for k, f in (('hand_r', F(221.4)), ('thigh_l', F(221.95)), ('thigh_r', F(222.4)), ('shoulder_r', F(222.45))):
                if k in caps and k in keep: SN.shed(sc, caps[k], f)
            SN.pushed(sc, beds['seat']); K_ = np.load(os.path.join(ASSETS, 'tea', 'room_meets.npz'), allow_pickle=True); i_ = [str(q) for q in K_['names']].index('leftHand'); print('NOTE my hand is where the pushed snow expects it, within', round(max((S.a.hand_world(int(K_['f0']) + k, 'left').translation - Vector(K_['bones'][k, i_, :3])).length for k in range(0, len(K_['bones']), 3)) * 1000, 2), 'mm', flush=True)
    if shot in ('steps', 'sun'): import mounds; mounds.legs(S)                                                    # both see the bench's feet: they stand in the night's snow
    if shot == 'steps': sc.eevee.motion_blur_steps = 5                                                              # what falls off me close to the lens: with one step the engine smears it into a grid
    if shot == 'sun': bed_ = mounds.rail(SN, sc); SN.amount(list(bed_.values()), 1, f0)                             # the snow on the rail is the same as a moment ago, but for what the blanket has brushed off
    if shot == 'hold': bed_ = SN.snow_on_bench(sc, parts=('crest', 'stretchers')); SN.amount(list(bed_.values()), 1, f0)                          # the snow on the rail lies as it did a moment ago; the robin stands on it
    if shot in BIRD: bird(S, shot)
    if shot in ('tea', 'hold', 'sun'): tea_things(S, shot)
    if shot == 'sun': import collar; bpy.context.view_layer.update(); collar.quiet_front(sc); collar.give_way(sc, soft=(f0, f1))                                              # where the hat turns through the blanket's collar the cloth gives way as a whole
def dress_night(S, shot): p = os.path.join(ASSETS, 'tea'); _sys.path.insert(0, p) if p not in _sys.path else None; import night; night.settle(S, shot)
def pencil_edge(S, x0=-.345, L=.33, z0=.0045, H=.032):
    """"for whoever comes": my pencil on the front edge of the finished seat, where the last picture looks"""
    m = next((m for m in bpy.data.materials if m.name.split('.')[0] == 'wood_ash_seat'), None)
    if m is None or 'pencil' in m: return
    m['pencil'] = 1; nt = m.node_tree; nd, ln = nt.nodes, nt.links; b = next(n for n in nd if n.type == 'BSDF_PRINCIPLED'); im = nd.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(G, 'art', 'papers', 'EDGE_LINE.png')); im.extension = 'CLIP'; im.interpolation = 'Cubic'
    tc = nd.new('ShaderNodeTexCoord'); sp = nd.new('ShaderNodeSeparateXYZ'); ln.new(tc.outputs['Object'], sp.inputs[0])
    def mr(src, a, b_): n = nd.new('ShaderNodeMapRange'); n.clamp = False; n.inputs['From Min'].default_value = a; n.inputs['From Max'].default_value = b_; ln.new(src, n.inputs[0]); return n.outputs[0]
    cb = nd.new('ShaderNodeCombineXYZ'); ln.new(mr(sp.outputs[0], x0, x0 + L), cb.inputs[0]); ln.new(mr(sp.outputs[2], z0, z0 + H), cb.inputs[1]); ln.new(cb.outputs[0], im.inputs[0])
    ge = nd.new('ShaderNodeNewGeometry'); vt = nd.new('ShaderNodeVectorTransform'); vt.vector_type = 'NORMAL'; vt.convert_from, vt.convert_to = 'WORLD', 'OBJECT'; ln.new(ge.outputs['Normal'], vt.inputs[0]); s2 = nd.new('ShaderNodeSeparateXYZ'); ln.new(vt.outputs[0], s2.inputs[0]); face = nd.new('ShaderNodeMapRange'); face.inputs['From Min'].default_value = -.25; face.inputs['From Max'].default_value = -.45; ln.new(s2.outputs[1], face.inputs[0])
    k = nd.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; ln.new(im.outputs['Alpha'], k.inputs[0]); ln.new(face.outputs[0], k.inputs[1])
    for sock, val in (('Base Color', (.035, .034, .036, 1)), ('Roughness', .48)):
        i_ = b.inputs[sock]; src = i_.links[0].from_socket if i_.links else None; mx = nd.new('ShaderNodeMix'); mx.data_type = 'RGBA' if sock == 'Base Color' else 'FLOAT'; A_, B_ = (6, 7) if sock == 'Base Color' else (2, 3); ln.new(k.outputs[0], mx.inputs[0])
        if src: ln.new(src, mx.inputs[A_])
        else: mx.inputs[A_].default_value = i_.default_value
        mx.inputs[B_].default_value = val; ln.new(mx.outputs[2 if sock == 'Base Color' else 0], i_)
def small(S, names):
    """the little things from their own shop file"""
    with bpy.data.libraries.load(os.path.join(ASSETS, 'small', 'small.blend')) as (a, b): b.objects = [n for n in a.objects if n in names]
    for o in b.objects: S.sc.collection.objects.link(o)
    return {o.name.split('.')[0]: o for o in b.objects}
WORK = dict(leg=((.15, -2.05, 2.15), (.52, -.80, 1.02), .45, 34), wedge=((-.02, -1.46, .90), (-.59, -1.132, .445), .14, 5.5), oil=((-1.55, -1.95, 1.75), (.05, -1.03, .45), .40, 40), keyin=None)
def work_light(S, shot):
    """a clamp lamp for the work I do away from the bench, where I stand in my own shadow: same bulb, softer"""
    w = WORK.get(shot)
    if not w: return
    pos, to, size, watt = w; L = bpy.data.lights.new('work_lamp', 'AREA'); L.shape = 'DISK'; L.size = size; L.energy = watt; k = bpy.data.objects.get('lamp_light'); L.color = k.data.color if k else (1, .74, .48); L.use_temperature = bool(k and k.data.use_temperature); L.temperature = k.data.temperature if k else 3200; L.energy = watt * (1.18 if L.use_temperature else 1); L.shadow_maximum_resolution = .003
    if shot == 'leg': L.shadow_maximum_resolution = .001; L.use_shadow_jitter = True; L.shadow_jitter_overblur = 10.0                      # every sample from another point of the wide lamp: half shadows on my white shell without grain
    o = bpy.data.objects.new('work_lamp', L); S.sc.collection.objects.link(o); o.matrix_world = Matrix.Translation(Vector(pos)) @ (Vector(to) - Vector(pos)).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); S.lamp2 = o
def woodwork(S, shot):
    """the real board and its shaving, the trestles, the oil coming up under the cloth, the graphite, the pinned sheet, and the floppy disk with the daughter on it"""
    import shots_b as B_; sc = S.sc; D = bpy.data.objects; gone = lambda *n: [bpy.data.objects.remove(D[k]) for k in n if k in D]; f0, f1 = S.range
    if shot in ('plane', 'plank'):
        gone('plank'); P = B_.take(S, 'wood/bench.blend', ['plank_raw', 'plank_planed'])
        for o in P.values(): o.location = (-.3, .6065, .86)                                                     # (its origin is on its back edge)
        bpy.context.view_layer.update()
        if shot == 'plane':
            d = os.path.join(ASSETS, 'wood'); _sys.path.insert(0, d) if d not in _sys.path else None; import shaving as SH
            S.shavings = SH.make_shaving(sc, D['plane'], strokes=[tuple(int(x) for x in q[:2]) for q in S.strokes], plank=P['plank_raw'], floor=0.0, surfaces=[(-1.30, .70, .0, .70, .8602), (-1.075, .475, .39, .61, .9052)], side=-1, **dict(dict(throw=.45, seed=3), **getattr(S, 'fall', {})))
    if shot in ('plank', 'both', 'book', 'letter', 'hands', 'keyin'):                                         # she lies on the bench, where I can see her
        q = small(S, ('floppy',))['floppy']; S.floppy = q; J = D.get('jar_pencils'); x, y, toward = dict(plank=(-.415, .338, (.62, .22))).get(shot, (.36, .20, (-.30, .90)))
        t = math.radians(16); p = Vector((x, y, .8604)); d = Vector((toward[0] - x, toward[1] - y, 0)).normalized(); n = d * math.cos(t) + Vector((0, 0, 1)) * math.sin(t); u = Vector((0, 0, 1)); u = (u - n * u.dot(n)).normalized(); r = u.cross(n); q.matrix_world = Matrix.Translation(p + u * .0470) @ Matrix((r, u, n)).transposed().to_4x4()
        if J and shot == 'plank':                                                                              # it leans on the pencil jar, as the letter did
            for o in [J, *J.children_recursive]: o.hide_render = o.hide_viewport = False
            bpy.context.view_layer.update(); bb = [J.matrix_world @ Vector(c) for c in J.bound_box]; c0 = sum(bb, Vector()) / 8; g = p - d * (.094 * math.sin(t) + .0465); J.location = J.location + Vector((g.x - c0.x, g.y - c0.y, .8602 - min(b.z for b in bb)))
    if S.real: work_light(S, shot)
    if shot == 'shelf' and S.real:                                                                            # the backs of the row my finger goes along carry real words (film/spines.py); the pictures travel inside this scene
        for im in bpy.data.images:
            n = im.filepath.replace('\\', '/').split('/')[-1]; p = os.path.join(G, 'art', 'spines', n)
            if n.startswith('books_') and os.path.exists(p): im.filepath = p; im.reload(); im.pack(); print('NOTE words on', im.name)
    if shot == 'both':                                                                                        # held up, the inner sheets of the paper stay behind its front page
        import bmesh; me_ = D['newspaper'].data; bm = bmesh.new(); bm.from_mesh(me_); bm.verts.ensure_lookup_table(); seen = set(); front = {v.index for f in bm.faces if f.material_index == 0 for v in f.verts}
        for v0 in bm.verts:
            if v0.index in seen: continue
            part, st = {v0.index}, [v0]
            while st:
                for e in st.pop().link_edges:
                    for w in e.verts:
                        if w.index not in part: part.add(w.index); st.append(w)
            seen |= part
            if not part & front:
                for i in part: bm.verts[i].co.z -= .0062
        # and the hindmost sheet, which one sees when I hold it up, is printed: the last page
        last = min(bm.verts, key=lambda v: v.co.z); part, st = {last.index}, [last] if S.real else []
        while st:
            for e in st.pop().link_edges:
                for w in e.verts:
                    if w.index not in part: part.add(w.index); st.append(w)
        if S.real: mt = bpy.data.materials['wk.news_front'].copy(); mt.name = 'wk.news_back'; im = bpy.data.images.load(os.path.join(G, 'art', 'papers', 'NEWS_BACK.jpg')); im.pack(); mt.node_tree.nodes['NEWS_FRONT'].image = im; me_.materials.append(mt); uv = bm.loops.layers.uv.active
        for f in bm.faces:
            if S.real and f.verts[0].index in part:
                f.material_index = len(me_.materials) - 1
                for l in f.loops: l[uv].uv = (.5 - l.vert.co.x / .376, .5 + l.vert.co.y / .3012)
        bm.to_mesh(me_); bm.free()
    if shot in ('both', 'letter') and S.real:                                                                  # the white polygons beside my petals were the pendant lamp, mirrored in the panes of the window and blown up by the lens to the shape of its seven blades: here the panes do not mirror it
        lk = D['lamp_light'].light_linking; c = lk.receiver_collection or bpy.data.collections.new('lamp_light_leaves_out'); lk.receiver_collection = c; c.objects.link(D['window_glass']); [setattr(q.light_linking, 'link_state', 'EXCLUDE') for q in c.collection_objects]
    if shot == 'leg':
        gone('trestle1', 'trestle2'); small(S, ('trestle_1', 'trestle_2'))
    if shot == 'word':
        g = D['graphite']; n = small(S, ('graphite',)); r = [o for o in D if o.name.startswith('graphite') and o is not g][0]; r.parent = g; r.matrix_parent_inverse = Matrix(); r.matrix_basis = Matrix.Translation((0, 0, -.0006)); g.data = bpy.data.meshes.new('empty')
    if shot == 'wall' and 'shadow_light' in D:
        import shots_c as C_; L = D['shadow_light']; L.matrix_world = Matrix.Translation(C_.LOW) @ (Vector((2.70, -.15, 1.62)) - C_.LOW).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); L.data.energy = 400; L.data.shadow_maximum_resolution = .0007; L.data.spot_size = 1.1; L.data.spot_blend = .6; L.data.shadow_soft_size = .006; L.data.use_shadow_jitter = True; L['fine'] = 1        # my shadow is the whole picture: a fine map and a lamp with a little width, so that its edge is neither toothed nor a stencil
        gone('dust_motes')
        me_only = bpy.data.collections.new('only_I_stand_in_its_way')                                          # this lamp stands far aside; for its light nothing exists but me and the sheet
        for o in sc.objects:
            if o.type == 'MESH' and o.name.startswith(('claude_', 'sheet', 'pin_')): me_only.objects.link(o)
        for o in sc.objects:                                                                                    # I stand squarely between lamp and wall, so that the star is whole; the camera looks past me
            if o.type == 'MESH' and o.name.startswith(('claude_', 'head_', 'face', 'oled')): o.visible_camera = False
        L.light_linking.blocker_collection = me_only; print('NOTE the shadow lamp sees', len(me_only.objects), 'things')
        old = D['sheet']; old.hide_render = old.hide_viewport = True; q = small(S, ('sheet_pinned', 'pin_1', 'pin_2', 'pin_3', 'pin_4'))['sheet_pinned']; q.matrix_world = Matrix.Translation((2.7012, -.52, 1.60)) @ Matrix(((0, 0, -1), (-1, 0, 0), (0, 1, 0))).to_4x4() @ Matrix.Rotation(math.radians(-1.6), 4, 'Z')
    if shot == 'oil': B_.oiled(S)                                                                             # the wood darkens where the cloth has been
def coat_module():
    d = os.path.join(ASSETS, 'guest_coat'); _sys.path.insert(0, d) if d not in _sys.path else None; import coat; return coat
def tea_things(S, shot, light=False):
    """the guest, the teapot, the pour, the steam. light=True: only what a hand could bump into, for the clip check"""
    import shots_b as B_
    for d in ('tea', 'guest'): p = os.path.join(ASSETS, d); _sys.path.insert(0, p) if p not in _sys.path else None
    import snowon as SN, guest as GU; sc = S.sc; f0, f1 = S.range; K, cup, tea = S.cup, S.cup_obj, bpy.data.objects['tea_1']; tea.hide_render = tea.hide_viewport = light
    if shot == 'tea':
        import tea_guest as TG; P = B_.take(S, 'tea/tea.blend', ['teapot', 'teapot_lid', 'cup_2']); P['cup_2'].location = (.145, .125, .4458); S.guest = TG.load(sc, light); pot_at = TG.pot_path(); S.pot_at = pot_at; pt = P['teapot']; pt.rotation_mode = 'QUATERNION'; prev = None      # (one body in one coat: assets/guest/fpv)
        for f in range(f0 - 2, f1 + 2):
            pt.location, q, _ = pot_at(f).decompose()
            if prev is not None and prev.dot(q) < 0: q.negate()
            pt.rotation_quaternion = prev = q; pt.keyframe_insert('location', frame=f); pt.keyframe_insert('rotation_quaternion', frame=f)
        if light: return
        bed = SN.snow_on_bench(sc, parts=('crest', 'stretchers')); SN.amount(list(bed.values()), 1, f0)                                   # the snow on the rail stays: nobody wiped it
        SN.pour(sc, lambda q: SN.spout(pot_at(q)), cup, F(228.35), F(230.25), tea=tea)
        TG.own_sky(shot); st = TG.alive(K, F(228.6), f1, [(F(228.6), 0.0), (F(229.8), .85), (f1, .9)]); TG.lighter(SN.steam(sc, cup, F(228.6), f1, st, life=1.25), .145); TG.lighter(SN.steam(sc, lambda q: SN.spout(pot_at(q)), f0, F(231.4), TG.calm('P', f0, F(231.4), [(f0, .45), (F(231.4), .45)], off=(.12, 0, .0893)), width=.007, life=1.1), .09)
    elif shot == 'hold' and not light: import tea_guest as TG; TG.own_sky(shot); SN.level(tea, .80, f0); SN.steam(sc, cup, f0 - 60, f1, TG.alive(K, f0 - 60, f1, [(f0 - 60, 0.0), (f0 - 5, 0.0), (f0, .5), (F(236.9), 1.0), (f1, 1.0)]), life=1.8, rise=.13, wind=(.012, -.055, 0.0), spread=2.6)                    # (it widens, thins out and is gone before it is at my face; the air moves out into the valley)
    elif shot == 'sun':
        N_ = GU.load(sc, 'near'); GU.sun(N_); S.guest = N_
        if ready('guest_coat') and not light: coat_ = coat_module(); coat_.figure(N_); coat_.hair(N_); print('NOTE the coat is on')
        P = B_.take(S, 'tea/tea.blend', ['cup_2', 'tea_2']); GU.hold(N_, P['cup_2'], 'cup')
        if not light: SN.level(tea, .78, f0); SN.level(P['tea_2'], .72, f0); SN.level(P['tea_2'], .72, F(246.0)); SN.level(P['tea_2'], .52, F(246.9)); SN.steam(sc, cup, f0 - 60, f1, .8); SN.steam(sc, P['cup_2'], f0 - 60, f1, .8)
BIRD = dict(blue=[('land', F(194.4) - 14), ('perch', None)], sing=[('perch', F(198.5) - 240), ('sing', F(198.5))], pulls=[('sing', F(198.5)), ('look_left_up', None), ('perch', None)], steps=[('perch', F(213.0)), ('perch', None)], room=[('perch', F(219.0)), ('perch', None)], tea=[('perch', F(227.0)), ('perch', None)], hold=[('perch', F(235.0)), ('perch', None)], sun=[('perch', F(243.0)), ('perch', None), ('perch', None)])
BIRD_SNOW = dict(blue=[('land', F(194.4) - 14), ('perch', None)], sing=[('perch', F(198.5) - 240), ('sing_to_me', F(198.5))], pulls=[('sing_to_me', F(198.5)), ('look_up_to_me', None), ('perch', None)], steps=[('guest', F(214.0))], room=[('perch', F(219.0)), ('perch', None)], hold=[('perch', F(235.0)), ('perch', None)])
def bird(S, shot):
    d = os.path.join(ASSETS, 'robin'); _sys.path.insert(0, d) if d not in _sys.path else None
    import place as PL; rig = PL.append_robin(); 
    if shot in BIRD_SNOW:                                                                                     # it stands on the snow of the rail, pressed into it since it landed; its clips are worked out for that
        import snowy; b = snowy.Bird(S.sc, rig, .16, bpy.data.objects['snow_crest']); ends = b.play(BIRD_SNOW[shot]); b.press(F(194.4), ends[-1][1]); S.sc.render.hair_type = 'STRIP'; S.bird = b; return rig
    if shot == 'sun': PL.on_crest(rig, -.122); rig.matrix_world = rig.matrix_world @ Matrix.Rotation(math.radians(-62), 4, 'Z')      # the blanket lies on its old place: it sits between us, turned so that it is a bird
    else: PL.on_crest(rig, .16)
    PL.play(rig, BIRD[shot])
    if shot == 'pulls': rig.scale.x = -abs(rig.scale.x)                                                       # it looks up to my side
    return rig

# ------------------------------------------------------------------------------------------------- my body in this light
def body_look(S, shot):
    """in this file's copy only: the petals keep their terracotta under a strong lamp; the glass over my face answers the dark; my screen lights what is near it"""
    dark = shot in ('wake',)
    for m in bpy.data.materials:
        n0 = m.name.split('.')[0]
        if n0 == 'claude_head' and m.use_nodes:
            nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); s = b.inputs['Base Color']
            if s.is_linked:
                src = s.links[0].from_socket; sep = nt.nodes.new('ShaderNodeSeparateColor'); sep.mode = 'HSV'; nt.links.new(src, sep.inputs[0]); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .35; mr.inputs['From Max'].default_value = .60; nt.links.new(sep.outputs[1], mr.inputs[0]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[7].default_value = (.47, .27, .19, 1) if shot not in SNOW and shot not in ('wheel', 'blue', 'sing', 'pulls', 'steps', 'room', 'tea', 'hold', 'sun') else (.62, .46, .39, 1); nt.links.new(mr.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[6]); nt.links.new(mx.outputs[2], s)
        if n0 == 'glass' and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED': n.inputs['Specular IOR Level'].default_value *= .12 if dark else .45
    if S.sc.objects.get('claude_body') and not getattr(S, 'pov', None) and shot != 'wall':                       # (on the wall it would shine into my own shadow)
        d = bpy.data.lights.new('face_glow', 'AREA'); d.shape = 'DISK'; d.size = .13; d.energy = .22 if dark else .10; d.color = (1, .95, .88); o = bpy.data.objects.new('face_glow', d); S.sc.collection.objects.link(o); f0, f1 = S.range; fr = S.a.frames[0]['f']; d.use_shadow = True; d.specular_factor = 0.0; d.transmission_factor = 0.0                                       # it lights what I look at, and is itself in no mirror
        def M(q): rec = S.a.frames[max(0, min(len(S.a.frames) - 1, q - fr))]; p, W = S.a.rig.bone_world(rec, 'head'); T = Matrix.Translation(p) @ W.to_matrix().to_4x4(); return T @ Matrix.Translation((0, -.150, .115)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
        key_matrix(o, M, f0, f1)
        for f, k in getattr(S, 'face_light', []): d.energy = (.22 if dark else .10) * k; d.keyframe_insert('energy', frame=f)

def star_story(S):
    """the old story hangs in the sky behind the bench: light added to the night, seven to thirty-two degrees above the horizon"""
    D = 9000.0; z = lambda e: .92 + D * math.tan(math.radians(e)); z0, z1 = z(6.4), z(32.2); h = z1 - z0; w = h * 2560 / 1200; m = bpy.data.meshes.new('star_story'); y = 3.9 - D; m.from_pydata([(w / 2, y, z0), (-w / 2, y, z0), (-w / 2, y, z1), (w / 2, y, z1)], [], [(0, 1, 2, 3)]); uv = m.uv_layers.new(name='uv'); [setattr(uv.data[i], 'uv', q) for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
    o = bpy.data.objects.new('star_story', m); S.sc.collection.objects.link(o); o.visible_shadow = False; mt = bpy.data.materials.new('star_story'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); ad = nt.nodes.new('ShaderNodeAddShader'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); em = nt.nodes.new('ShaderNodeEmission'); im = nt.nodes.new('ShaderNodeTexImage'); g = nt.nodes.new('ShaderNodeGamma')
    im.image = bpy.data.images.load(os.path.join(G, 'art', 'stars', 'seq', '0001.png')); im.image.source = 'SEQUENCE'; im.image.colorspace_settings.name = 'sRGB'; u = im.image_user; u.frame_duration = 216; u.frame_start = S.range[0]; u.frame_offset = 0; u.use_auto_refresh = True; g.inputs[1].default_value = .72; em.inputs['Strength'].default_value = 1.5
    nt.links.new(im.outputs[0], g.inputs[0]); nt.links.new(g.outputs[0], em.inputs[0]); nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1]); nt.links.new(ad.outputs[0], out.inputs[0]); mt.surface_render_method = 'BLENDED'; m.materials.append(mt); return o
