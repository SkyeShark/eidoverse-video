"""build.py (Blender, CPU): data/*.npz -> coat.blend. Collections GUEST_COAT_HANDS, GUEST_COAT_FIGURE, GUEST_HAIR. Nothing in the file points at the guest's rigs: coat.py ties it on"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import mats as MT
quick = '--quick' in argv; TT = time.time()
def tick(w): print('NOTE time', w, round(time.time() - TT, 1), 's', flush=True)
# ------------------------------------------------------------------------------------------------ seat: a point = its triangle's corners blended (bulged like the cloth between them) + an offset in the cloth's own frame
def seat_group(name='coat_seat'):
    g = NG(name); g.t.interface.new_socket('Cage', in_out='INPUT', socket_type='NodeSocketObject'); oi = g.n('GeometryNodeObjectInfo', transform_space='RELATIVE'); g.l(g.i.outputs['Cage'], oi.inputs['Object']); geo = oi.outputs['Geometry']; pos, nor = g.n('GeometryNodeInputPosition').outputs[0], g.n('GeometryNodeInputNormal').outputs[0]; se = g.n('ShaderNodeSeparateXYZ'); g.l(g.named('w', 'FLOAT_VECTOR'), se.inputs[0]); W = se.outputs; P, N = [], []
    for k in range(3): i = g.named(f'i{k}', 'INT'); P.append(g.sample(geo, pos, i)); N.append(g.sample(geo, nor, i))
    def lin(vs, ws):
        a = None
        for v, w in zip(vs, ws): q = g.vm('SCALE', v, sc=w); a = q if a is None else g.vm('ADD', a, q)
        return a
    p, n = lin(P, W), g.vm('NORMALIZE', lin(N, W)); cur = p
    for k in range(3): d = g.vm('DOT_PRODUCT', g.vm('SUBTRACT', p, P[k]), N[k]); q = g.n('ShaderNodeMath', operation='MULTIPLY'); g.l(d, q.inputs[0]); r = g.n('ShaderNodeMath', operation='MULTIPLY'); g.l(W[k], r.inputs[0]); r.inputs[1].default_value = -.75; g.l(r.outputs[0], q.inputs[1]); cur = g.vm('ADD', cur, g.vm('SCALE', N[k], sc=q.outputs[0]))
    ac = g.n('ShaderNodeSeparateXYZ'); g.l(g.named('ac', 'FLOAT_VECTOR'), ac.inputs[0]); eu = g.vm('ADD', g.vm('SCALE', g.vm('SUBTRACT', P[1], P[0]), sc=ac.outputs[0]), g.vm('SCALE', g.vm('SUBTRACT', P[2], P[0]), sc=ac.outputs[1])); eu = g.vm('SUBTRACT', eu, g.vm('SCALE', n, sc=g.vm('DOT_PRODUCT', eu, n))); eu = g.vm('NORMALIZE', eu); ev = g.vm('CROSS_PRODUCT', n, eu); of = g.n('ShaderNodeSeparateXYZ'); g.l(g.named('off', 'FLOAT_VECTOR'), of.inputs[0])
    for e, c in zip((eu, ev, n), of.outputs): cur = g.vm('ADD', cur, g.vm('SCALE', e, sc=c))
    sp = g.n('GeometryNodeSetPosition'); g.l(g.i.outputs[0], sp.inputs['Geometry']); g.l(cur, sp.inputs['Position']); g.l(sp.outputs[0], g.o.inputs[0]); return g.t
def seat(o, cage):
    t = bpy.data.node_groups.get('coat_seat') or seat_group(); m = o.modifiers.new('seat', 'NODES'); m.node_group = t; q = next(x for x in t.interface.items_tree if x.name == 'Cage'); getattr(m.properties.inputs, q.identifier).value = cage; return m
def seat_attrs(z, p, per=1): i = z[p + 'i'][::1]; return dict(i0=i[:, 0], i1=i[:, 1], i2=i[:, 2], w=z[p + 'w'], ac=np.concatenate([z[p + 'ac'], np.zeros((len(i), 1))], 1))
def corner_uv(o, name, uv): o.data.uv_layers.new(name=name).data.foreach_set('uv', np.asarray(uv, np.float32).reshape(-1, 2).ravel())
def tent(o, kb, var, a, b, d, off=''):
    """the shape is whole at b, gone at a and d (None: it holds past that end)"""
    dr = kb.driver_add('value').driver; dr.type = 'SCRIPTED'; v = dr.variables.new(); v.name = 'c'; v.targets[0].id = o; v.targets[0].data_path = f'["{var}"]'; up = '1' if a is None else f'(c-{a:g})/{b - a:g}'; dn = '1' if d is None else f'({d:g}-c)/{d - b:g}'; dr.expression = f'(c>0)*max(0,min(1,{up},{dn}))'
# ------------------------------------------------------------------------------------------------ the sleeves for hands.blend
def hands():
    C = coll('GUEST_COAT_HANDS'); wool, lining, fib, thread, horn, ice, water = MT.melton(), MT.lining(), MT.nap(), MT.thread(), MT.horn(), MT.ice(), MT.water()
    for s in 'LR':
        z = dict(np.load(f'{G}/data/hands_{s}.npz')); names = [str(n) for n in z['names']]; base = 'offer' if 'offer' in names else names[0]; T = z['T'] if s == 'R' else z['T']; T = T[:, ::-1] if s == 'X' else T
        cage = mesh(f'sleeve_{s}_cage', z[f'K_{base}'][0], T, C, {}, [wool]); cage.hide_render = True; cage.display_type = 'WIRE'; cage.shape_key_add(name='Basis', from_mix=False); clips = [n for n in names if f't_{n}' in z and len(z[f't_{n}']) > 1]
        for c in clips: cage[c] = 0.0; cage.id_properties_ui(c).update(min=0., max=1e5, description=f'the clock of the performance {c}: its frame number; 0 = off')
        for h in [n for n in names if n not in ('pour', 'pour_l')]:
            K = z[f'K_{h}']; t = z[f't_{h}']
            for i, P in enumerate(K):
                kb = cage.shape_key_add(name=h if len(K) == 1 else f'{h}_{int(t[i]):04d}', from_mix=False); kb.data.foreach_set('co', P.ravel()); kb.slider_max = 1.; kb.value = 0.
                if h in clips: tent(cage, kb, h, None if i == 0 else float(t[i - 1]), float(t[i]), None if i == len(K) - 1 else float(t[i + 1]))
        g = cage.vertex_groups.new(name=f'fore_{s}'); g.add(range(len(cage.data.vertices)), 1., 'REPLACE'); m = cage.modifiers.new('rig', 'ARMATURE')
        o = mesh(f'sleeve_{s}', np.zeros((len(z['c_i']), 3)) + z[f'K_{base}'][0][z['c_i'][:, 0]], z['F'], C, dict(seat_attrs(z, 'c_'), off=z['c_off'], fold=z['fold']), [wool, lining], face_mat=(z['part'] > 0).astype(int)); corner_uv(o, 'UVMap', z['UV'] + z['who'][:, None, None] * np.array([.6, 0])); corner_uv(o, 'atlas', z['AT']); seat(o, cage); x = mesh(f'sleeve_{s}_trim', np.zeros((len(z['x_i']), 3)) + z[f'K_{base}'][0][z['x_i'][:, 0]], z['t_F'], C, dict(seat_attrs(z, 'x_'), off=z['x_off']), [wool, thread, horn, ice, water], face_mat=z['t_M']); corner_uv(x, 'UVMap', z['t_U']); corner_uv(x, 'atlas', z['t_A']); seat(x, cage)
        n, p = int(z['h_n']), int(z['h_pts']); at = seat_attrs(z, 'h_'); hh = hair(f'sleeve_{s}_fuzz', np.full(n, p), np.repeat(z[f'K_{base}'][0][z['h_i'][:, 0]], p, 0), z['h_rad'], dict(at, off=z['h_off'], uvm=z['h_uv']), fib, C); seat(hh, cage)
        # the jumper's sleeve, deep inside: what one would see past the lining
        H_ = np.load(G + '/data/poses.npz')['bone|hand_' + s]; a = np.linspace(0, 2 * np.pi, 28, endpoint=False); ys = np.linspace(-.052, -.150, 14); J = np.array([[(np.cos(t) * np.interp(y, (-.150, -.12, -.052), (.030, .032, .0315)), y, np.sin(t) * np.interp(y, (-.150, -.12, -.052), (.026, .027, .0180))) for t in a] for y in ys]).reshape(-1, 3) @ H_[:3, :3].T + H_[:3, 3]; q = np.array([(i * 28 + j, i * 28 + (j + 1) % 28, (i + 1) * 28 + (j + 1) % 28, (i + 1) * 28 + j) for i in range(13) for j in range(28)]); ju = mesh(f'sleeve_{s}_jumper', J, q if s == 'R' else q[:, ::-1], C, {}, [MT.jumper()]); g = ju.vertex_groups.new(name=f'fore_{s}'); g.add(range(len(J)), 1., 'REPLACE'); ju.modifiers.new('rig', 'ARMATURE')
        print('NOTE', s, len(cage.data.shape_keys.key_blocks), 'shapes', len(o.data.vertices), 'points', len(z['F']), '+', len(z['t_F']), 'triangles', n, 'hairs', flush=True)
def seated(name, z, p, F, base, C, mats, face_mat, cage, uvs, extra={}):
    o = mesh(name, base[z[p + 'i'][:, 0]], F, C, dict(seat_attrs(z, p), off=z[p + 'off'], **extra), mats, face_mat=face_mat); [corner_uv(o, k, v) for k, v in uvs.items()]; seat(o, cage); return o
def cage_of(name, base, T, shapes, C):
    c = mesh(name, base, T, C, {}, []); c.hide_render = True; c.display_type = 'WIRE'; c.shape_key_add(name='Basis', from_mix=False)
    for k, P in shapes: kb = c.shape_key_add(name=k, from_mix=False); kb.data.foreach_set('co', np.asarray(P, np.float32).ravel()); kb.slider_max = 1.; kb.value = 0.
    return c
def figure():
    C = coll('GUEST_COAT_FIGURE'); z = dict(np.load(G + '/data/fig_parts.npz')); far, lin, thread, horn = MT.melton('coat_melton_far', maps=False), MT.lining('coat_lining_far'), bpy.data.materials.get('coat_thread') or MT.thread(), bpy.data.materials.get('coat_horn') or MT.horn(); base = z['X_base']; cage = cage_of('guest_lap_cage', base, z['T'], [(k, z['X_' + k]) for k in ['lean_1', 'lean_2', 'lean_3', 'breath', 'sip_1', 'sip_2', 'sip_3', 'tea'] + sorted(k[2:] for k in z if k.startswith('X_tea_'))], C); n = 0
    for nm in ('body', 'lap'): o = seated(f'guest_{nm}_coat', z, nm + '_', z[nm + '_F'], base, C, [far, lin], z[nm + '_P'], cage, dict(UVMap=z[nm + '_U']), dict(edge=z[nm + '_rim'])); n += len(z[nm + '_F'])
    for nm, q in (('guest_lap_trim', ~z['trim_hi']), ('guest_body_trim', z['trim_hi'])):        # the two upper buttons go with the chest
        fq = z['trim_F'][q]; u_, inv = np.unique(fq, return_inverse=True); seated(nm, {'trim_' + k: z['trim_' + k][u_] for k in ('i', 'w', 'ac', 'off')}, 'trim_', inv.reshape(-1, 3), base, C, [far, thread, horn], z['trim_M'][q], cage, dict(UVMap=z['trim_U'][q])); n += len(fq)
    for s in 'LR':
        X = z[f'arm{s}_X']; u = z[f'arm{s}_u']; c = cage_of(f'guest_arm_{s}_cage', X[0], z[f'arm{s}_T'], [(f'sip_{float(q):.3f}', P) for q, P in zip(u, X)][1:], C); g = c.vertex_groups.new(name=f'fore_{s}'); g.add(range(len(X[0])), 1., 'REPLACE'); c.modifiers.new('rig', 'ARMATURE')
        seated(f'guest_arm_{s}_coat', z, f'arm{s}_', z[f'arm{s}_F'], X[0], C, [far, lin], (z[f'arm{s}_P'] > 0).astype(int), c, dict(UVMap=z[f'arm{s}_U'] + z[f'arm{s}_who'][:, None, None] * np.array([.6, 0]))); seated(f'guest_arm_{s}_trim', z, f'atr{s}_', z[f'atr{s}_F'], X[0], C, [far, thread, horn], z[f'atr{s}_M'], c, {}); n += len(z[f'arm{s}_F']) + len(z[f'atr{s}_F'])
    V = z['legs_V']; o = mesh('guest_lap_legs', V, z['legs_F'], C, dict(uvm=np.stack([np.arctan2(V[:, 1] + .2, np.abs(V[:, 0] - .27) + .02) * 160 + 400, V[:, 2] * 1000 - V[:, 1] * 700], 1)), [MT.trousers(), MT.felt()], face_mat=z['legs_M']); n += len(z['legs_F']); print('NOTE figure', n, 'triangles', flush=True)
def hair_(): 
    C = coll('GUEST_HAIR'); z = np.load(G + '/data/hair.npz'); P = z['P']; n, p = P.shape[:2]; o = hair('guest_hair', np.full(n, p), P.reshape(-1, 3) * .001, z['R'].ravel() * .001, dict(tone=z['tone']), MT.hair(), C); o.visible_shadow = True; print('NOTE hair', n, 'strands', flush=True)
if __name__ == '__main__':
    sc = fresh(); W = arg('--what', 'hands,figure,hair')
    if 'hands' in W: hands(); tick('sleeves')
    if 'figure' in W: figure(); tick('figure')
    if 'hair' in W: hair_(); tick('hair')
    for o in list(bpy.data.objects): o.select_set(False)
    save(G + ('/tmp/coat_quick.blend' if quick else '/coat.blend')); tick('saved')
