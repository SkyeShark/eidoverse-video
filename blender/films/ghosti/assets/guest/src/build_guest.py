"""build_guest.py (Blender, CPU): GUEST -> guest.blend. The figure on the bench, seen from behind. World space = the bench's (origin on the floor under the middle of the seat).
Dials on the rig (custom properties): lean 0..1, sip 0..1, breath 0..1, yaw (degrees, + = toward me), tip (degrees, + = chin down), roll (degrees, + = the head leans toward me)"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import body as B, hat as HT, yarn as Y, kgraph, mitten as MT, poses as PS, ksolve as Q
quick = '--quick' in argv; sc = fresh(); C = coll('GUEST'); X0 = B.X0; D2R = math.pi / 180
arm = bpy.data.armatures.new('guest_rig'); rig = bpy.data.objects.new('guest_rig', arm); C.objects.link(rig); bpy.context.view_layer.objects.active = rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb = arm.edit_bones
def bone(n, h, y, z, L, par=None): b = eb.new(n); b.head = h; b.tail = Vector(h) + Vector(y).normalized() * L; b.align_roll(Vector(z)); b.parent = eb[par] if par else None; return b
up, bk = (0, 0, 1), (0, -1, 0); bone('root', (X0, 0, .445), (0, -1, 0), up, .2)
for n, par, L in (('hips', 'root', .15), ('spine', 'hips', .16), ('chest', 'spine', .19), ('neck', 'chest', .08), ('head', 'neck', .20)): bone(n, B.pt(n), up, bk, L, par)
# the cup rides its own path from the lap to the mouth (body.cup_at); the hands and forearms go with it
zf = np.load(G + '/data/pose_offer.npz'); Wh = B.WH; cup_at = B.cup_at
def arms_at(u, M): cp = cup_at(u); return dict(cup=cp, **{n: B.arm(s, u, (M['sh_' + n] @ np.append(B.pt('sh', s), 1))[:3], cp) for s, n in ((1, 'L'), (-1, 'R'))})
A0 = arms_at(0, B.pose())
def frm(a, b): y = b - a; y = y / np.linalg.norm(y); z = np.array([0, -1., .2]); z -= y * (z @ y); z /= np.linalg.norm(z); M = np.eye(4); M[:3, :3] = np.stack([np.cross(y, z), y, z], 1); M[:3, 3] = a; return M
for s in 'LR':
    S, E, W = A0[s]; f1, f2 = frm(S, E), frm(E, W); bone('arm_' + s, S, f1[:3, 1], f1[:3, 2], np.linalg.norm(E - S), 'chest'); bone('fore_' + s, E, f2[:3, 1], f2[:3, 2], np.linalg.norm(W - E), 'arm_' + s)
bone('cup', A0['cup'][:3, 3], (0, 1, 0), up, .06, 'chest'); bpy.ops.object.mode_set(mode='OBJECT'); REST = {b.name: np.array(b.matrix_local) for b in arm.bones}; PAR = {b.name: b.parent.name if b.parent else None for b in arm.bones}
# ------------------------------------------------------------------------------------------------ the dials
DIAL = dict(lean=(0., 0., 1., 'the upper body leans toward me (-X)'), sip=(0., 0., 1., 'both hands bring the cup from the lap to the mouth'), breath=(0., 0., 1., 'breathing in'), yaw=(0., -70., 70., 'degrees: the head turns, + toward me'), tip=(0., -40., 40., 'degrees: the chin goes down (+) or up (-)'), roll=(0., -30., 30., 'degrees: the head leans toward me (+)'), puff=(0., 0., 1., 'the age of the last breath let out: key it 0 to 1, linear, over about 76 frames; 0 or 1 = nothing in the air'))
for n, (v, a, b, t) in DIAL.items(): rig[n] = v; rig.id_properties_ui(n).update(min=a, max=b, soft_min=a, soft_max=b, description=t)
def drive(owner, path, idx, expr):
    fc = owner.driver_add(path, idx) if idx is not None else owner.driver_add(path); d = fc.driver; d.type = 'SCRIPTED'
    for n in DIAL:
        if n in expr: v = d.variables.new(); v.name = n; v.targets[0].id = rig; v.targets[0].data_path = f'["{n}"]'
    d.expression = expr
LN = B.LEAN * D2R
for n in ('hips', 'spine', 'chest', 'neck', 'head'): rig.pose.bones[n].rotation_mode = 'ZXY'
for n in ('arm_L', 'arm_R', 'fore_L', 'fore_R', 'cup', 'root'): rig.pose.bones[n].rotation_mode = 'QUATERNION'
P = lambda n: rig.pose.bones[n]
drive(P('hips'), 'rotation_euler', 2, f'lean * {LN * .24:.5f}'); drive(P('hips'), 'location', 0, 'lean * -0.022'); drive(P('spine'), 'rotation_euler', 2, f'lean * {LN * .36:.5f}'); drive(P('spine'), 'rotation_euler', 0, f'sip * {1.2 * D2R:.5f}')
drive(P('chest'), 'rotation_euler', 2, f'lean * {LN * .42:.5f}'); drive(P('chest'), 'rotation_euler', 0, f'sip * {1.8 * D2R:.5f} - breath * {1.1 * D2R:.5f}'); drive(P('chest'), 'location', 1, 'breath * 0.0035')
drive(P('neck'), 'rotation_euler', 0, f'(tip * 0.35 + breath * 0.7 + sip * 5) * {D2R:.6f}'); drive(P('neck'), 'rotation_euler', 1, f'yaw * {-.35 * D2R:.6f}'); drive(P('neck'), 'rotation_euler', 2, f'roll * {.3 * D2R:.6f} - lean * {LN * .22:.5f}')
drive(P('head'), 'rotation_euler', 0, f'(tip * 0.65 + sip * 7) * {D2R:.6f}'); drive(P('head'), 'rotation_euler', 1, f'yaw * {-.65 * D2R:.6f}'); drive(P('head'), 'rotation_euler', 2, f'roll * {.7 * D2R:.6f} - lean * {LN * .10:.5f}')
# the arms: a baked path played by the dial
act = bpy.data.actions.new('g__arms_sip'); act.use_fake_user = True; rig.animation_data_create(); keep = rig.animation_data.action; rig.animation_data.action = act; last = {}
for f in range(0, 101, 4):
    u = f / 100; M = B.pose(sip=u); a = arms_at(u, M); mats = {'chest': M['chest'] @ REST['chest'], 'cup': a['cup'] @ REST['cup'] * 1.}; mats['cup'] = a['cup'].copy()
    for s in 'LR': S, E, W = a[s]; mats['arm_' + s] = frm(S, E); mats['fore_' + s] = frm(E, W)
    for b in ('arm_L', 'fore_L', 'arm_R', 'fore_R', 'cup'):
        p = PAR[b]; m = np.linalg.inv(np.linalg.inv(REST[p]) @ REST[b]) @ np.linalg.inv(mats[p]) @ mats[b]; l, q, _ = Matrix(m.tolist()).decompose()
        if b in last and last[b].dot(q) < 0: q.negate()
        last[b] = q; pb = P(b); pb.location, pb.rotation_quaternion = l, q; pb.keyframe_insert('location', frame=f); pb.keyframe_insert('rotation_quaternion', frame=f)
rig.animation_data.action = keep
for b in ('arm_L', 'fore_L', 'arm_R', 'fore_R', 'cup'):
    pb = P(b); pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0); c = pb.constraints.new('ACTION'); c.target = rig; c.action = act
    if hasattr(c, 'action_slot') and act.slots: c.action_slot = act.slots[0]
    c.use_eval_time = True; c.frame_start, c.frame_end = 0, 100; c.mix_mode = 'REPLACE' if 'REPLACE' in [q.identifier for q in c.bl_rna.properties['mix_mode'].enum_items] else 'BEFORE_FULL'; fc = c.driver_add('eval_time'); d = fc.driver; d.type = 'SCRIPTED'; v = d.variables.new(); v.name = 'sip'; v.targets[0].id = rig; v.targets[0].data_path = '["sip"]'; d.expression = 'sip'
def to_bone(o, b):
    """rigid parts: carried by a bone, authored in world space at rest"""
    o.parent = rig; o.parent_type = 'BONE'; o.parent_bone = b; L = arm.bones[b].length; T = np.eye(4); T[1, 3] = L; o.matrix_parent_inverse = Matrix(np.linalg.inv(REST[b] @ T).tolist())
# ------------------------------------------------------------------------------------------------ the body under it all: coat, trousers, boots
bz = np.load(G + f'/data/body_skin{B.TAG}.npz'); m_coat, m_trou, m_boot = coat_wool(), coat_wool('trouser_wool', (.045, .036, .030), (.085, .070, .058), 'poly_wool_herringbone'), coat_wool('boot_felt', (.050, .040, .032), (.095, .078, .060))
def skinned(name, V, F, W, bones_, mats, fm=None):
    o = mesh(name, V, F, C, dict(uvm=np.stack([np.arctan2(V[:, 1] - .05, np.abs(V[:, 0] - X0) + .02) * 160 + 400, V[:, 2] * 1000], 1)), mats, face_mat=fm)
    for i, b in enumerate(bones_):
        g = o.vertex_groups.new(name=str(b)); w = W[:, i]
        for j in np.where(w > .01)[0]: g.add([int(j)], float(w[j]), 'REPLACE')
    o.parent = rig; o.modifiers.new('rig', 'ARMATURE').object = rig; return o
skinned('guest_body', bz['V'], bz['F'], bz['W'], bz['bones'], [m_coat, m_trou, m_boot], bz['mat']); [skinned('guest_arm_' + n, bz['V_' + n], bz['F_' + n], bz['W_' + n], ('arm_' + n, 'fore_' + n), [m_coat]) for n in 'LR']
# the skirt of the coat over the knees, and its buttons
lz = np.load(G + f'/data/lap{B.TAG}.npz'); lo_ = mesh('guest_lap', lz['V'], lz['F'], C, {q: lz[q] for q in ('uvm', 'edge', 'seam', 'fold', 'inside')}, [m_coat]); lo_.parent = rig; horn = horn_mat(); bz_ = [(0, 2.2), (4.2, 2.0), (7.6, 2.3), (9.6, 3.1), (11.0, 3.2), (12.0, 2.5), (12.2, 1.4), (11.6, .2), (0, 0)]
for i, q in enumerate(lz['buttons']):
    n_, t_ = q[3:6], q[6:9]; a_ = np.linspace(0, 2 * np.pi, 40, endpoint=False); v = np.array([[r_ * np.cos(x), r_ * np.sin(x), z_] for r_, z_ in bz_ for x in a_]) * .001; m_ = len(bz_); f = np.array([(k * 40 + j, k * 40 + (j + 1) % 40, (k + 1) * 40 + (j + 1) % 40, (k + 1) * 40 + j) for k in range(m_ - 1) for j in range(40)]); R_ = np.stack([t_, np.cross(n_, t_), n_], 1); o = mesh(f'guest_button_{i}', v @ R_.T + q[:3], f[:, ::-1], C, {}, [horn]); o.parent = rig
    for hx, hy in ((2.1, 2.1), (-2.1, 2.1), (2.1, -2.1), (-2.1, -2.1)):                                              # the thread through its holes
        c_ = np.array([hx, hy, 2.35]) * .001; b_ = B.ball(np.zeros(3), .0009, 10); o = mesh(f'guest_button_{i}_thread', (b_[0] * (1, 1, .5) + c_) @ R_.T + q[:3], b_[1], C, {}, [m_coat]); o.parent = rig
# ------------------------------------------------------------------------------------------------ hat, brim, cowl, pompom
hz = np.load(G + '/data/hat.npz'); HO = np.array([X0, .023, 1.123]); hd = mesh('guest_head', *(lambda v, f: (v * .001 * np.array([.86, 1.03, 1.12]) + HO + np.array([0, .004, .052]), f))(*B.ball(np.zeros(3), 90.)), C, {}, [coat_wool('head_dark', (.020, .020, .022), (.03, .03, .032))]); to_bone(hd, 'head'); m_y, m_l, m_f = wool_yarn('hat_yarn', bump=.6), wool_liner('hat_inside'), wool_fibre('hat_fibre')
def piece(name, k, P0, bone_, w, nf, seed, purl=None, half=Y.HALF_LOW, around=7, fl=(2.2, 5.6)):
    N = Y.vnormals(P0, k.F); y = Y.loops(k, P0, w=w, half=half, around=around, seed=seed, purl=purl, pitch=7.5, base=.9, wear=np.full(len(k.S), .12)); y['V'] = Y.place(y, P0, N); W = lambda p: p * .001 + HO; f = [[q for i, q in enumerate(f) if q != f[i - 1]] for f in k.F]; col = np.array([s['col'] for s in k.S] + [1.] * (len(k.F) - len(k.S)), float); li = mesh(name + '_inside', W(P0 - N * .5), f, C, dict(col=col), [m_l]); to_bone(li, bone_)
    o = mesh(name, W(y['V']), y['F'], C, dict(yuv=y['yuv'] * (.75, 1), col=y['col'], rnd=y['rnd'], wear=y['wear'], darn=np.zeros(len(y['h']))), [m_y]); to_bone(o, bone_)
    if nf: h = Y.fibres(y, nf, seed=seed + 7, short=fl[0], long_=fl[1], rad=.030, lay=.45, share_long=.14); o = hair(name + '_fibres', h['sizes'], W(Y.place_fibres(h, P0, N)), h['rad'] * .001, dict(col=h['col'], darn=np.zeros(len(h['col']))), m_f, C); to_bone(o, bone_)
    print('NOTE', name, len(y['h']), 'points', nf, 'fibres', flush=True)
nf = 1 if not quick else .05; k = HT.crown(); piece('guest_hat', k, hz['crown'], 'head', HT.WS, int(70000 * nf), 21); k = HT.brim(X=hz['crown']); piece('guest_hat_brim', k, hz['brim'], 'head', HT.WS, int(34000 * nf), 22, purl=np.array([s['purl'] for s in k.S])); k = HT.cowl(); piece('guest_cowl', k, hz['cowl'], 'neck', 4.6, int(30000 * nf), 23)
rng = np.random.default_rng(8); n = int(52000 * nf); d = rng.normal(size=(n // 26, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d = np.repeat(d, 26, 0); n = len(d); tuft = np.repeat(rng.random(n // 26), 26); e = d + rng.normal(0, .085, d.shape); e /= np.linalg.norm(e, axis=1, keepdims=True); R = np.repeat(rng.normal(37, 2.0, n // 26), 26) * rng.normal(1, .035, n); K = 6; q = np.linspace(.12, 1, K); side = rng.normal(size=(n, 3)) * 2.6
PP = (d[:, None] * (1 - q[None, :, None] ** 2.2) + e[:, None] * q[None, :, None] ** 2.2) * (R[:, None] * q[None])[..., None] * np.array([1.04, 1.04, .96]) + side[:, None] * q[None, :, None] ** 2 + np.array([0, 6, 0]); top = hz['crown'][np.argmax(hz['crown'][:, 2])]; PP = PP + np.array([0, float(top[1]), float(top[2]) + 27]); o = hair('guest_pompom', np.full(n, K), (PP.reshape(-1, 3)) * .001 + HO, np.tile(np.interp(q, [0, .7, 1], [.070, .055, .024]), n) * .001, dict(col=np.repeat((tuft < .09).astype(float), K), darn=np.zeros(n * K)), m_f, C); to_bone(o, 'head')
core = mesh('guest_pompom_core', *(lambda v, f: (v * .001 + HO, f))(*B.ball(top + np.array([0, 6, 27.]), 25.)), C, dict(col=np.zeros(1)[:0]) if False else {}, [m_l]); to_bone(core, 'head')
# ------------------------------------------------------------------------------------------------ hands round a cup (the same mittens, lighter), carried by the cup's bone; and a socket for the cup
kM = kgraph.mitten(); m_low = wool_low('guest_mitten')
for s in 'LR':
    V = zf[f'offer_{s}_pose'] * .001; V = V @ Wh[s][:3, :3].T + Wh[s][:3, 3] + A0['cup'][:3, 3]; f = [[q for i, q in enumerate(f) if q != f[i - 1]] for f in kM.F]; f = f if s == 'L' else [q[::-1] for q in f]; o = mesh(f'guest_mitten_{s}', V, f, C, dict(col=np.array([q['col'] for q in kM.S] + [1.] * (len(kM.F) - len(kM.S)), float)), [m_low]); to_bone(o, 'cup')
# ------------------------------------------------------------------------------------------------ the blanket
bm = np.load(G + f'/data/blanket_mesh{B.TAG}.npz'); names = [str(n) for n in bm['names']]; m_b, m_n, m_fr = blanket_wool(), blanket_nap(), fringe_wool(); uv = bm['uvm']; H_ = float(uv[:, 1].max()); g = mesh('guest_blanket', bm['V_base'], bm['F'], C, dict(uvm=np.stack([uv[:, 0], H_ - uv[:, 1]], 1)), [m_b]); fr = mesh('guest_fringe', bm['R_base'], bm['FF'], C, dict(yuv=bm['fyuv'], rnd=bm['frnd']), [m_fr])
EX = {'breath': 'breath', 'lean_1': 'max(0, 1 - abs(lean - 0.34) / 0.34)', 'lean_2': 'max(0, 1 - abs(lean - 0.67) / 0.33)', 'lean_3': 'max(0, (lean - 0.67) / 0.33)', 'sip_1': 'max(0, 1 - abs(sip - 0.34) / 0.34)', 'sip_2': 'max(0, 1 - abs(sip - 0.67) / 0.33)', 'sip_3': 'max(0, (sip - 0.67) / 0.33)'}
for o, pre in ((g, 'V_'), (fr, 'R_')):
    o.shape_key_add(name='Basis', from_mix=False)
    for n in names[1:]: kb = o.shape_key_add(name=n, from_mix=False); kb.data.foreach_set('co', bm[pre + n].ravel()); drive(kb, 'value', None, EX[n])
    o.parent = rig
if nf:
    N_ = len(bm['n_sizes']); N_ = N_ if not quick else min(N_, 4000); c6 = 6 * N_; o = hair('guest_blanket_nap', bm['n_sizes'][:N_], bm['V_base'][bm['n_i'][:c6, 0]], bm['n_rad'][:c6], dict(h=np.zeros(N_), off=bm['n_off'][:c6], uvm=np.stack([bm['n_uvm'][:c6:6, 0], H_ - bm['n_uvm'][:c6:6, 1]], 1), **{f'i{q}': bm['n_i'][:c6:6, q] for q in range(4)}, **{f'w{q}': bm['n_w'][:c6:6, q] for q in range(4)}), m_n, C); seat(o, g, True); o.parent = rig
# ------------------------------------------------------------------------------------------------ the breath
me_ = bpy.data.meshes.new('guest_breath'); bo = bpy.data.objects.new('guest_breath', me_); C.objects.link(bo); mb = breath_mat(); me_.materials.append(mb); md = bo.modifiers.new('breath', 'NODES'); md.node_group = breath_group(); bo.visible_shadow = False
for q in md.node_group.interface.items_tree:
    if q.name == 'material': getattr(md.properties.inputs, q.identifier).value = mb
    if q.name == 'puff': fc = bo.driver_add(f'modifiers["breath"].properties.inputs.{q.identifier}.value'); d = fc.driver; d.type = 'SCRIPTED'; v = d.variables.new(); v.name = 'puff'; v.targets[0].id = rig; v.targets[0].data_path = '["puff"]'; d.expression = 'puff'
bo.matrix_world = Matrix.Identity(4); bo.location = (X0, -.098, 1.135); to_bone(bo, 'head')
# ------------------------------------------------------------------------------------------------ the actions
PUFF = 76
def fcurves(a):
    if hasattr(a, 'fcurves'):
        try: return list(a.fcurves)
        except Exception: pass
    return [fc for l in a.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
def puffs(*starts): return [(f + (.0 if q == 0 else PUFF), float(q)) for f in starts for q in (0, 1)]
def action(name, keys, n, cyc=False):
    a = bpy.data.actions.new(name); a.use_fake_user = True; rig.animation_data.action = a
    for d in DIAL:
        for f, v in keys.get(d, [(1, 0.)]): rig[d] = float(v); rig.keyframe_insert(f'["{d}"]', frame=f)
    for fc in fcurves(a):
        if 'puff' in fc.data_path:
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR' if kp.co[1] < .5 else 'CONSTANT'
    a.frame_range = (1, n) if hasattr(a, 'frame_range') and False else a.frame_range; return a
br = lambda n, per=84, a=1., f0=1: [(f0 + i * per * .5, (a if i % 2 else 0.)) for i in range(int(n / (per * .5)) + 2)]                       # in and out, slow, resting
acts = dict(g_sit=(dict(puff=puffs(36, 116, 198), breath=[(1, 0), (34, 1), (80, 0), (114, .92), (160, 0), (196, 1.), (241, 0)], yaw=[(1, 0), (70, 3), (130, -4), (190, -1), (241, 0)], tip=[(1, 3), (60, 1), (120, 4.5), (185, 2), (241, 3)], roll=[(1, 0), (90, 1.2), (170, -.8), (241, 0)]), 240),
            g_look_at_me=(dict(puff=puffs(44, 126), breath=br(150), yaw=[(1, 0), (9, -1), (30, 41), (36, 43), (60, 41.5), (96, 43), (104, 42), (132, 3), (140, 0)], tip=[(1, 3), (14, 6), (32, -2), (60, 0), (96, 2), (116, 5), (140, 3)], roll=[(1, 0), (32, 4), (96, 6), (140, 0)]), 150),
            g_lean=(dict(puff=puffs(66, 146), breath=br(170), lean=[(1, 0), (8, -.015), (48, .93), (62, 1.), (100, .985), (150, 1.)], yaw=[(1, 0), (40, 10), (90, 6), (150, 7)], tip=[(1, 3), (50, 5), (150, 4)], roll=[(1, 0), (30, 3), (64, 11), (150, 12)]), 150),
            g_sip=(dict(puff=puffs(92), breath=[(1, 0), (26, .4), (44, 0), (60, 1.), (100, 0), (134, 1), (170, 0)], sip=[(1, 0), (6, 0), (40, .84), (52, 1.), (74, 1.), (84, .92), (124, .04), (132, 0)], tip=[(1, 3), (38, 5), (52, -3), (72, -5), (90, 2), (128, 3)]), 144))
for n, (keys, L) in acts.items(): action(n, keys, L)
for d, v in DIAL.items(): rig[d] = v[0]
rig.animation_data.action = bpy.data.actions['g_sit']; sc.frame_set(1); save(G + ('/tmp/guest_quick.blend' if quick else f'/guest{B.TAG}.blend'))
