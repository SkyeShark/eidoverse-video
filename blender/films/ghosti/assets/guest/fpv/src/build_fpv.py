"""build_fpv.py (Blender, CPU): the guest as they see themselves -> fpv.blend, collection GUEST_FPV: one coat with its two sleeves, the knitted mittens, trousers and boots, on cages that move as solved (absolute shape keys, one per frame,
the key's own clock runs on the film's frames 5473-5664). World space of the bench: nothing to place, nothing to parent."""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); FPV = os.path.dirname(HERE); GUEST = os.path.dirname(FPV); CO = os.path.join(GUEST, '..', 'guest_coat'); sys.path.insert(0, os.path.join(CO, 'src'))
from build import *
F0, F1 = 5473, 5664; z = dict(np.load(FPV + '/data/parts.npz')); sc = fresh(); C = coll('GUEST_FPV')
def moving(o, X):
    """the cage takes these places, one key a frame, and nothing else moves it"""
    o.modifiers.clear(); o.parent = None; o.vertex_groups.clear(); o.animation_data_clear(); o.matrix_world = Matrix.Identity(4); me = o.data
    if me.shape_keys: o.shape_key_clear()
    me.vertices.foreach_set('co', X[0].ravel()); [setattr(o, '__dummy', 0) for _ in ()]
    for i, x in enumerate(X): kb = o.shape_key_add(name=f'f{F0 + i}', from_mix=False); kb.data.foreach_set('co', np.asarray(x, np.float32).ravel()); kb.interpolation = 'KEY_LINEAR'
    k = me.shape_keys; k.use_relative = False; a, b = k.key_blocks[0].frame, k.key_blocks[-1].frame
    for f, v in ((F0, a), (F1, b)): k.eval_time = v; k.keyframe_insert('eval_time', frame=f)
    for l in k.animation_data.action.layers:
        for st in l.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    for p in fc.keyframe_points: p.interpolation = 'LINEAR'
    print('NOTE cage', o.name, len(me.vertices), 'points', len(X), 'keys, clock', round(a, 2), '-', round(b, 2), flush=True); o.hide_render = True; o.display_type = 'WIRE'; return o
def take(path, names, prefix=False):
    with bpy.data.libraries.load(path, link=False) as (a, b): b.objects = [n for n in a.objects if (any(n.startswith(q) for q in names) if prefix else n in names)]
    for o in b.objects: C.objects.link(o)
    return {o.name.split('.')[0]: o for o in b.objects}
def free(o): o.parent = None; o.matrix_parent_inverse = Matrix.Identity(4); o.matrix_world = Matrix.Identity(4); [o.modifiers.remove(m) for m in list(o.modifiers) if m.type == 'ARMATURE']; return o
# ---- the mittens: the real loops, seated on the solved knitting
K = take(os.path.join(GUEST, 'hands.blend'), ('mitt_L_cage', 'mitt_R_cage', 'mitt_L_yarn', 'mitt_R_yarn', 'mitt_L_fibres', 'mitt_R_fibres'))
for s in 'LR':
    for n in ('yarn', 'fibres'): free(K[f'mitt_{s}_{n}'])
    c = K[f'mitt_{s}_cage']; X = z['X_mitt_' + s]; assert len(c.data.vertices) == X.shape[1], (len(c.data.vertices), X.shape); moving(c, X); c.hide_render = False                          # (the cage is also the mitten's inside: dark wool behind the loops)
tick('mittens')
# ---- the sleeves
S = take(os.path.join(CO, 'coat.blend'), tuple(f'sleeve_{s}{q}' for s in 'LR' for q in ('_cage', '', '_trim', '_fuzz')))
for s in 'LR':
    X = z['X_sleeve_' + s]; gone = z['above_' + s] > 1.4; c = S[f'sleeve_{s}_cage']; assert len(c.data.vertices) == X.shape[1]; moving(c, X)
    for q in ('', '_trim'):
        o = free(S[f'sleeve_{s}{q}']); me = o.data; I = np.stack([np.empty(len(me.vertices), np.int32) for _ in range(3)], 1)
        for k in range(3): v = np.empty(len(me.vertices), np.int32); me.attributes[f'i{k}'].data.foreach_get('value', v); I[:, k] = v
        bad = np.where(gone[I].any(1))[0]
        if len(bad):
            import bmesh; bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.verts[int(i)] for i in bad], context='VERTS'); bm.to_mesh(me); bm.free()
        print('NOTE sleeve', s, q or 'cloth', 'cut at the shoulder:', len(bad), 'points', flush=True)
    h = free(S[f'sleeve_{s}_fuzz']); cu = h.data; n = len(cu.curves); I = np.empty((n, 3), np.int32)
    for k in range(3): v = np.empty(n, np.int32); cu.attributes[f'i{k}'].data.foreach_get('value', v); I[:, k] = v
    bad = np.where(gone[I].any(1))[0].tolist()
    if bad: cu.remove_curves(indices=bad)
tick('sleeves')
# ---- the body of the coat, whole
far, lin, thread, horn = MT.melton('coat_melton_far', maps=False), MT.lining('coat_lining_far'), MT.thread(), MT.horn(); base = z['X_coat'][0]; cage = mesh('guest_fpv_cage', base, z['T'], C, {}, []); moving(cage, z['X_coat'])
seated('guest_fpv_coat', z, 'body_', z['body_F'], base, C, [far, lin], z['body_P'], cage, dict(UVMap=z['body_U']), dict(edge=z['body_rim'], fold=np.zeros(len(z['body_i']))))
seated('guest_fpv_trim', z, 'trim_', z['trim_F'], base, C, [far, thread, horn], z['trim_M'], cage, dict(UVMap=z['trim_U'])); tick('coat')
for s in 'LR': j = mesh(f'guest_fpv_jumper_{s}', z['X_jumper_' + s][0], z['jumper_F'], C, {}, [MT.jumper()]); moving(j, z['X_jumper_' + s]); j.hide_render = False; j.display_type = 'TEXTURED'
V = z['legs_V']; mesh('guest_fpv_legs', V, z['legs_F'], C, dict(uvm=np.stack([np.arctan2(V[:, 1] + .2, np.abs(V[:, 0] - V[:, 0].mean()) + .02) * 160 + 400, V[:, 2] * 1000 - V[:, 1] * 700], 1)), [MT.trousers(), MT.felt()], face_mat=z['legs_M'])
# ---- the knitted scarf round their neck, riding the chest
ac = np.load(FPV + '/data/act.npz'); i0 = F0 - int(ac['frames'][0]); nk = bpy.data.objects.new('guest_fpv_neck', None); C.objects.link(nk); nk.rotation_mode = 'QUATERNION'; pq = None
for f in range(F0, F1 + 1):
    nk.location, q, _ = Matrix(ac['M_chest'][f - F0 + i0].tolist()).decompose()
    if pq is not None and pq.dot(q) < 0: q.negate()
    nk.rotation_quaternion = pq = q; nk.keyframe_insert('location', frame=f); nk.keyframe_insert('rotation_quaternion', frame=f)
for n, o in take(os.path.join(GUEST, 'guest.blend'), ('guest_cowl', 'guest_cowl_inside', 'guest_cowl_fibres')).items(): o.parent = nk; o.parent_type = 'OBJECT'; o.matrix_parent_inverse = Matrix.Identity(4); o.matrix_basis = Matrix.Translation((0, .055, -.045))                              # (it has sunk onto the collar: the lens sits behind their real eyes, and must not look into the wool)
tick('scarf')
for o in C.objects:
    if o.name.startswith('sleeve_'): o.name = 'guest_fpv_' + o.name                                      # (the film's renderer keeps what is called guest_.. or mitt_..)
for m in bpy.data.materials:                                                                      # the blue wool a little lighter than under the blanket: in the blue hour its folds must still show
    if m.name.startswith('coat_melton') and m.node_tree and 'k_light' in m.node_tree.nodes: m.node_tree.nodes['k_light'].outputs[0].default_value = 1.45
for b in (bpy.data.armatures, bpy.data.actions):
    for x in list(b):
        if not x.users or (b is bpy.data.actions and x.name.startswith(('mitt_', 'g_', 'shot_'))): b.remove(x)
print('NOTE objects', sorted(o.name for o in C.objects)); save(FPV + '/fpv.blend'); tick('saved')
