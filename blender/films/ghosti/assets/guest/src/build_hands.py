"""build_hands.py (Blender, CPU): GUEST_HANDS -> hands.blend. The rig, two knitted mittens (cage > yarn > fibres), the coat's sleeves, the poses as actions.
Rig space: the origin is the seat's face under the guest; they look along -Y; their right is -X"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import kgraph, yarn as Y, ksolve as Q, mitten as MT, poses as PS, sleeve as SL
FIB = arg('--fib', 280000); FUZ = arg('--fuzz', 130000); quick = '--quick' in argv
sc = fresh(); C = coll('GUEST_HANDS'); k = kgraph.mitten(); X0 = np.load(G + '/data/mitten_rest.npz')['X']; Rv, Fv, Uv = PS.R, PS.F, PS.U
Z = {n: dict(np.load(f'{G}/data/pose_{n}.npz')) for n in ('rest', 'hold_pot', 'offer', 'open')}; WG = Z['offer']['W']; KEYS = ('rest', 'hold_pot', 'offer', 'open', 'hold_pot_l')
for s in 'LR': Z['rest'][f'elbow_{s}'] = Z['rest'][f'elbow_{s}'] + np.array([0, 0, .055])                                 # the forearms lie on the coat, not in it
mx = np.diag([-1., 1, 1, 1]); z0 = Z['hold_pot']; zl = dict(z0)                                                    # hold_pot_l: the handle in the LEFT mitten, the right one on the lid; the spout away to the right
for s, o in (('L', 'R'), ('R', 'L')): zl[f'M_{s}'] = mx @ z0[f'M_{o}']; zl[f'p_{s}'] = z0[f'p_{o}']; zl[f'fore_{s}'] = z0[f'fore_{o}']; zl[f'elbow_{s}'] = z0[f'elbow_{o}'] * (-1, 1, 1); zl[f'hold_pot_l_{s}'] = z0[f'hold_pot_{o}']
zl['prop_M'] = mx @ z0['prop_M'] @ np.diag([1., -1, 1, 1]); Z['hold_pot_l'] = zl
W0 = {s: PS.frame(s, Fv, Uv, Rv * m * .13 + Fv * .12 + Uv * .20, (0, 0, 0)) for s, m in (('L', -1), ('R', 1))}
R0 = Q.bones(MT.REST); tx = lambda a: a / np.linalg.norm(a); T1 = tx(np.array(Q.J['thumb2'], float) - Q.J['thumb1']); T2 = tx(np.array([18.5, 51, -4.])); ax = dict(hand=(0, 1, 0), block1=(0, 1, 0), block2=(0, 1, 0), thumb1=T1, thumb2=T2, fore=(0, -1, 0)); LEN = dict(hand=.088, block1=.044, block2=.048, thumb1=.046, thumb2=.056, fore=.25)
# ------------------------------------------------------------------------------------------------ the rig
arm = bpy.data.armatures.new('guest_hands_rig'); rig = bpy.data.objects.new('guest_hands_rig', arm); C.objects.link(rig); bpy.context.view_layer.objects.active = rig; rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); eb = arm.edit_bones; REST = {}
def bone(name, head, y, z, length, parent=None, deform=False):
    b = eb.new(name); b.head = head; b.tail = Vector(head) + Vector(y) * length; b.align_roll(Vector(z)); b.use_deform = deform
    if parent: b.parent = eb[parent]
    return b
bone('root', (0, 0, 0), Fv, Uv, .20); bone('grip', Fv * .24 + Uv * .20, Fv, Uv, .12, 'root'); [bone(n, Fv * .24 + Uv * .20, (0, 1, 0), Uv, .05, 'grip') for n in ('socket_cup', 'socket_pot')]                       # their axes are the world's: a prop child of one, at zero, sits right
for s, m in (('L', -1), ('R', 1)):
    bone('elbow_' + s, Rv * m * .22 - Fv * .10 + Uv * .16, Fv, Uv, .05, 'root'); w = W0[s]
    for b in ('hand', 'block1', 'block2', 'thumb1', 'thumb2', 'fore'):
        r, t = R0.get(b, (np.eye(3), np.zeros(3))); jp = np.zeros(3) if b in ('hand', 'fore') else r @ np.array(Q.J[b], float) + t; bone(f'{b}_{s}', (w @ np.append(jp * .001, 1))[:3], w[:3, :3] @ r @ np.array(ax[b], float), w[:3, :3] @ r @ np.array([0, 0, 1.]), LEN[b], dict(hand='grip', block1=f'hand_{s}', block2=f'block1_{s}', thumb1=f'hand_{s}', thumb2=f'thumb1_{s}', fore=f'hand_{s}')[b], True)
bpy.ops.object.mode_set(mode='OBJECT'); REST = {b.name: np.array(b.matrix_local) for b in arm.bones}; PAR = {b.name: b.parent.name if b.parent else None for b in arm.bones}
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
for s in 'LR': c = rig.pose.bones['fore_' + s].constraints.new('DAMPED_TRACK'); c.target = rig; c.subtarget = 'elbow_' + s; c.track_axis = 'TRACK_Y'
for n in KEYS:
    for s in 'LR': rig[f'{n}_{s}'] = 0.0; rig.id_properties_ui(f'{n}_{s}').update(min=0., max=1., description=f'how much of the cloth solved for the hold {n} the {dict(L="left", R="right")[s]} mitten wears')
arm.display_type = 'STICK'
# ------------------------------------------------------------------------------------------------ materials and the knit
m_yarn, m_line, m_fib = wool_yarn('mitt_yarn'), wool_liner('mitt_inside'), wool_fibre('mitt_fibre'); T, _ = __import__('view').tri(k.F); N0 = Y.vnormals(X0, k.F); S = k.S; col = np.array([s['col'] for s in S], float); part = np.array([s['part'] for s in S]); row = np.array([s['row'] for s in S]); cc = np.array([s['c'] for s in S])
def knit(side, seed):
    wear = np.zeros(len(S)); t = part == 6; wear[t] = np.clip((row[t] - 107) / 13, 0, 1) * (.95 if side == 'R' else .7); f = np.isin(part, (1, 2, 3, 5)); wear[f] = np.maximum(wear[f], np.clip((row[f] - 70) / 16, 0, 1) * .55); wear[part == 3] = np.maximum(wear[part == 3], .22); wear += np.random.default_rng(seed).normal(0, .06, len(S)); wear = wear.clip(0, 1); c = col.copy(); v = np.zeros(len(S))
    if side == 'R':                                                                                                    # the mend: a worn spot gone over, stitch by stitch, with what wool there was
        e = ((cc - 6.2) / 4.3) ** 2 + ((row - 117.2) / 3.4) ** 2 + np.random.default_rng(4).normal(0, .16, len(S)); v[(part == 6) & (e < 1)] = 1
    y = Y.loops(k, X0, seed=seed, wear=wear); y['darn'] = np.repeat(v, len(y['h']) // len(S)); return y, wear
for s, seed in (('L', 11), ('R', 12)):
    w = W0[s]; place_ = lambda P: (P * .001) @ w[:3, :3].T + w[:3, 3]; flip = s == 'R'; faces = [f[::-1] for f in k.F] if flip else k.F; faces = [[q for i, q in enumerate(f) if q != f[i - 1]] for f in faces]; fcol = np.concatenate([col, np.ones(len(k.F) - len(S))])
    cage = mesh(f'mitt_{s}_cage', place_(X0), faces, C, dict(col=fcol), [m_line]); cage_corners(cage, k, len(faces)); cage.shape_key_add(name='Basis', from_mix=False)
    for n in KEYS:
        q = cage.shape_key_add(name=n, from_mix=False); q.data.foreach_set('co', place_(X0 + Z[n][f'{n}_{s}']).astype(np.float32).ravel()); q.slider_max = 1.; d = q.driver_add('value').driver; d.type = 'SUM'; va = d.variables.new(); va.name = 'v'; va.targets[0].id = rig; va.targets[0].data_path = f'["{n}_{s}"]'
    for i, b in enumerate(PS.BONES + ('fore',)):
        g = cage.vertex_groups.new(name=f'{b}_{s}'); ok = np.where(WG[:, i] > 0)[0]
        for j in ok: g.add([int(j)], float(WG[j, i]), 'REPLACE')
    cage.parent = rig; md = cage.modifiers.new('rig', 'ARMATURE'); md.object = rig; md.use_deform_preserve_volume = False
    y, wear = knit(s, seed); y['V'] = Y.place(y, X0, N0); y2 = dict(y, V=place_(y['V']) * 1000.); y2['F'] = y['F'][:, ::-1] if flip else y['F']; o = yarn_object(f'mitt_{s}_yarn', y2, cage, m_yarn, C); attr(o.data, 'darn', y['darn']); o.parent = rig
    if FIB:
        f = Y.fibres(y, FIB, seed=seed + 30); P = Y.place_fibres(f, X0, N0); e = f['pts']; at = dict(h=f['h'][::e] * .001, off=f['off'] * .001 * ((1, -1, 1) if flip else (1, 1, 1)), col=f['col'][::e], darn=y['darn'][f['root']])
        for q in range(4): at[f'i{q}'] = f['i'][::e, q]; at[f'w{q}'] = f['w'][::e, q]
        o = hair(f'mitt_{s}_fibres', f['sizes'], place_(P), f['rad'] * .001, at, m_fib, C); seat(o, cage, True); o.parent = rig
    print('NOTE', s, len(y['h']), 'yarn points', len(y['F']), 'faces', FIB, 'fibres', flush=True)
# ------------------------------------------------------------------------------------------------ the sleeves
m_coat, m_cf = coat_wool(), coat_fibre()
for s, seed in (('L', 3), ('R', 4)):
    w = W0[s]; zz = dict(np.load(f'{G}/data/sleeve_{s}.npz')); V, F = zz.pop('V'), zz.pop('F'); at = zz; flip = s == 'R'; o = mesh(f'sleeve_{s}', (V * .001) @ w[:3, :3].T + w[:3, 3], F[:, ::-1] if not flip else F, C, at, [m_coat]); g = o.vertex_groups.new(name=f'fore_{s}'); g.add(range(len(V)), 1., 'REPLACE'); o.parent = rig; md = o.modifiers.new('rig', 'ARMATURE'); md.object = rig; md = o.modifiers.new('round', 'SUBSURF'); md.levels = md.render_levels = 1
    if FUZ:
        q = F[F[:, 0] > 168 * 10]; sz, P, r, fi = SL.fuzz(V, q[:, ::-1], FUZ, np.random.default_rng(seed), mask=np.where(V[q[:, 0], 1] > -230, 1., .10), rad=.017, lmean=2.1); h = hair(f'sleeve_{s}_fuzz', sz, (P * .001) @ w[:3, :3].T + w[:3, 3], r * .001, {}, m_cf, C); h.parent = rig; h.parent_type = 'BONE'; h.parent_bone = f'fore_{s}'; B = REST[f'fore_{s}']; TT = np.eye(4); TT[1, 3] = LEN['fore']; h.matrix_parent_inverse = Matrix(np.linalg.inv(B @ TT).tolist())
# ------------------------------------------------------------------------------------------------ the poses
def pose_mats(n, grip, tip=None):
    """armature-space matrices of every bone for the solved pose n, the grip's frame at `grip` (4x4: held thing -> rig space)"""
    z = Z[n]; out = {'root': REST['root'], 'grip': grip @ np.block([[REST['grip'][:3, :3], np.zeros((3, 1))], [np.zeros((1, 3)), np.ones((1, 1))]])}
    ident = np.eye(4); ident[:3, :3] = REST['grip'][:3, :3]; out['socket_cup'] = grip; pm = z['prop_M'] if n.startswith('hold_pot') else Z['hold_pot']['prop_M']; out['socket_pot'] = grip @ pm
    for s in 'LR':
        p = dict(zip(PS.ANG, z[f'p_{s}'])); M_ = Q.bones(p); w = grip @ z[f'M_{s}']; w0i = np.linalg.inv(W0[s])
        for b in PS.BONES: Rr, tr = R0[b]; Rp, tp = M_[b]; D = np.eye(4); D[:3, :3] = Rp @ Rr.T; D[:3, 3] = (tp - D[:3, :3] @ tr) * .001; out[f'{b}_{s}'] = w @ D @ w0i @ REST[f'{b}_{s}']
        e = REST['elbow_' + s].copy(); e[:3, 3] = (grip @ np.append(z[f'elbow_{s}'], 1))[:3]; out['elbow_' + s] = e; out[f'fore_{s}'] = w @ w0i @ REST[f'fore_{s}']
    return out
def basis(mats):
    out = {}
    for b, m in mats.items(): p = PAR[b]; out[b] = np.linalg.inv(REST[b]) @ m if p is None else np.linalg.inv(np.linalg.inv(REST[p]) @ REST[b]) @ np.linalg.inv(mats[p]) @ m
    return out
def action(name, stops):
    """stops: [(frame, matrices, {shape: value})]"""
    a = bpy.data.actions.new(name); a.use_fake_user = True; rig.animation_data_create(); rig.animation_data.action = a; last = {}
    for f, mats, vals in stops:
        for b, m in basis(mats).items():
            if b.startswith('fore'): continue
            pb = rig.pose.bones[b]; l, q, _ = Matrix(m.tolist()).decompose(); 
            if b in last and last[b].dot(q) < 0: q.negate()
            last[b] = q; pb.location, pb.rotation_quaternion = l, q; pb.keyframe_insert('location', frame=f); pb.keyframe_insert('rotation_quaternion', frame=f)
        for n in KEYS:
            for s in 'LR': rig[f'{n}_{s}'] = float(vals.get(n, 0.)); rig.keyframe_insert(f'["{n}_{s}"]', frame=f)
    return a
def grip_at(p, yaw=0., tip=None):
    """the held thing's frame in rig space; yaw: degrees turned to the guest's right; tip: (axis, degrees, pivot) in its own frame"""
    A = np.eye(4); A[:3, :3] = Q.rot((0, 0, 1), -yaw); A[:3, 3] = p
    if tip: ax_, dg, pv = tip; B = np.eye(4); B[:3, :3] = Q.rot(ax_, dg); B[:3, 3] = np.asarray(pv) - B[:3, :3] @ np.asarray(pv); A = A @ B
    return A
# where the held thing stands in rig space
GR = dict(rest=grip_at(Fv * .285 + Uv * .177), hold_pot=grip_at(Fv * .30 + Uv * .235 + Rv * .02), offer=grip_at(Rv * .15 + Fv * .40 + Uv * .335, 22), open=grip_at(Rv * .15 + Fv * .40 + Uv * .335, 22))
pm = Z['hold_pot']['prop_M']; GR['pour'] = grip_at(Fv * .30 + Uv * .275 + Rv * .02, 0, (pm[:3, 1], 40., (pm @ np.array([-.02, 0, .07, 1]))[:3]))
GR['hold_pot_l'] = grip_at(Fv * .30 + Uv * .235 - Rv * .02); pl = Z['hold_pot_l']['prop_M']; GR['pour_l'] = grip_at(Fv * .30 + Uv * .275 - Rv * .02, 0, (pl[:3, 1], 40., (pl @ np.array([-.02, 0, .07, 1]))[:3])); of = {'pour': 'hold_pot', 'pour_l': 'hold_pot_l'}
POSE = {n: pose_mats(of.get(n, n), GR[n]) for n in GR}; VAL = {n: {of.get(n, n): 1.} for n in GR}
import json; json.dump({n: dict(L=Z[n]['M_L'].tolist(), R=Z[n]['M_R'].tolist(), prop=Z[n]['prop_M'].tolist()) for n in KEYS}, open(G + '/holds.json', 'w'))                                    # where the wrists are, in the frame of what is held
for n in ('rest', 'hold_pot', 'pour', 'offer', 'open', 'hold_pot_l', 'pour_l'): action('mitt_' + n, [(1, POSE[n], VAL[n])])
# two small performances made of them. The hands are alive: a breath of drift on the grip
def fcurves(a): return [fc for l in a.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]
def living(a, amp=.0011, rot=.006, scale=26.):
    for fc in fcurves(a):
        if fc.data_path == 'pose.bones["grip"].location': m = fc.modifiers.new('NOISE'); m.strength, m.scale, m.phase, m.depth = amp * 2, scale, 10. * fc.array_index + 3, 1
        elif fc.data_path == 'pose.bones["grip"].rotation_quaternion' and fc.array_index: m = fc.modifiers.new('NOISE'); m.strength, m.scale, m.phase, m.depth = rot * 2, scale * 1.2, 10. * fc.array_index + 57, 1
def pot_at(p, tip): return grip_at(p, 0, (pm[:3, 1], tip, (pm @ np.array([-.02, 0, .07, 1]))[:3]))
P0 = Fv * .30 + Uv * .235 + Rv * .02; seq = [(1, P0, 0), (12, P0 + Uv * .006, 1.5), (34, P0 + Uv * .046 - Rv * .012 + Fv * .01, 9), (46, P0 + Uv * .052 - Rv * .018 + Fv * .014, 34), (54, P0 + Uv * .050 - Rv * .018 + Fv * .014, 40), (84, P0 + Uv * .056 - Rv * .016 + Fv * .016, 44.5), (96, P0 + Uv * .050 - Rv * .012 + Fv * .012, 12), (103, P0 + Uv * .046 - Rv * .008 + Fv * .01, -2.5), (112, P0 + Uv * .034 + Fv * .006, 0), (128, P0, 0)]
living(action('mitt_pour_tea', [(f, pose_mats('hold_pot', pot_at(p, t)), {'hold_pot': 1.}) for f, p, t in seq]))
def cup_g(R_, F_, U_, yaw, back=0.): return grip_at(Rv * R_ + Fv * F_ + Uv * U_, yaw)
def mix_open(g, u, away=0.):
    """between holding the cup (u 0) and open hands (u 1), then drawn back by `away` metres"""
    a, b = pose_mats('offer', g), pose_mats('open', g); m = {}
    for k in a: la, qa, _ = Matrix(a[k].tolist()).decompose(); lb, qb, _ = Matrix(b[k].tolist()).decompose(); m[k] = np.array(Matrix.LocRotScale(la.lerp(lb, u), qa.slerp(qb, u), None))
    if away:
        d = g[:3, :3] @ (Uv * -.35 - Fv) * away
        for k in m:
            if k not in ('root', 'grip', 'socket_cup', 'socket_pot'): m[k][:3, 3] += d * (.55 if k.startswith('elbow') else 1.)
    return m, {'offer': 1 - u, 'open': u}
near, out_ = cup_g(.02, .30, .215, 2), cup_g(.15, .40, .335, 22); st = [(1, *mix_open(near, 0)), (16, *mix_open(cup_g(.022, .302, .222, 3), 0)), (46, *mix_open(cup_g(.146, .404, .344, 21), 0)), (56, *mix_open(out_, 0)), (92, *mix_open(cup_g(.152, .403, .333, 22), 0)), (99, *mix_open(out_, .12)), (110, *mix_open(out_, 1.)), (124, *mix_open(out_, 1., .035)), (150, *mix_open(out_, 1., .115))]
living(action('mitt_give', st), .0009, .005)
rig.animation_data.action = bpy.data.actions['mitt_offer']; sc.frame_set(1)
np.savez(G + '/data/hands_rest.npz', **{f'REST_{b}': m for b, m in REST.items()})
for o in C.objects: o.select_set(False)
save(G + ('/tmp/hands_quick.blend' if quick else '/hands.blend'))
