"""THE LONG NIGHT: what the four shots from behind and the one of my face need of their own (alone, snowface, stories, wheel): the first flakes on dry wood, the marks the bench and I leave in the snow,
clean shadows close to the lens, the sky whose stars leave their places and come back, and the sky that turns."""
from stage import *
import json
import numpy as np
F = C.fr
sm = lambda x: x * x * (3 - 2 * x)
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
def nodes(nt):
    """a few words for making nodes: attribute of the scene, attribute of the mesh, arithmetic"""
    N = lambda k, **p: (lambda n: ([setattr(n, a, b) for a, b in p.items()], n)[1])(nt.nodes.new(k))
    def put(i, v): nt.links.new(v, i) if hasattr(v, 'is_output') else setattr(i, 'default_value', v)
    def m(op, a, b=None, clamp_=False): n = N('ShaderNodeMath', operation=op, use_clamp=clamp_); put(n.inputs[0], a); (put(n.inputs[1], b) if b is not None else None); return n.outputs[0]
    at_ = lambda name, kind='GEOMETRY': N('ShaderNodeAttribute', attribute_type=kind, attribute_name=name).outputs['Fac']
    def soft(x): return m('MULTIPLY', m('MULTIPLY', x, x), m('SUBTRACT', 3.0, m('MULTIPLY', x, 2.0)))                # 0..1 eased
    return N, m, at_, soft, put
def on_the_wood(a): a.hips.v0.update(z=a.hips.v0['z'] + .004); return a                                     # my hip shells rest on the seat (they stood 6 mm in it)
# ------------------------------------------------------------------------------------------------- the moon close by
def fine_shadows(S, res=.002, rays=None):
    """the moon's shadow map had 8 mm dots, half as wide as a spindle: its shadow on my back broke into blotches. 2 mm close to the lens (the engine itself takes coarser dots farther away); how soft the moon is stays as it was"""
    d = bpy.data.objects['hill_moon'].data; d.shadow_maximum_resolution = res
    if rays: S.sc.eevee.shadow_ray_count = rays                                                            # a low moon shines through the trees behind me: more rays, less grain on the white shell
    print('NOTE the moon draws with', round(d.shadow_maximum_resolution * 1000, 1), 'mm dots,', S.sc.eevee.shadow_ray_count, 'rays', flush=True)
# ------------------------------------------------------------------------------------------------- the trodden snow
WENT = [(-.40, .905, -62, 'right'), (-.77, .61, -45, 'left'), (-1.24, .31, -30, 'right'), (-1.06, -.13, 16, 'left'), (-.88, -.70, 26, 'right'), (-.25, -.56, 9, 'left'), (-.51, -.56, -9, 'right')]       # where my feet came down in setdown
def went_round(S):
    if S.real: import real; real.ROUND = real.ROUND[:4] + [(x, y, yw, sd, 1) for x, y, yw, sd in WENT]
def pits_in_shade(S, f):
    """a footprint that lies in the shade of the bench and of me sees only shaded snow, not the bright field far off, which the sky's simple light takes to be all round it: there the walls of the pit get the sky's light as the
    flat snow beside them does. Which dots of the trodden snow lie in the shade is measured with rays toward the moon"""
    from mathutils.bvhtree import BVHTree
    sc = S.sc; sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get(); q = bpy.data.objects['hill_moon'].evaluated_get(dg).matrix_world.to_3x3() @ Vector((0, 0, 1)); P, Q = [], []
    for o in sc.objects:
        if o.type != 'MESH' or o.hide_render or not o.name.startswith(('claude_', 'seat', 'crest', 'leg_', 'stretcher', 'spindle')): continue
        e = o.evaluated_get(dg); me_ = e.to_mesh(); W = e.matrix_world; k = len(P); P += [W @ v.co for v in me_.vertices]; Q += [tuple(i + k for i in p.vertices) for p in me_.polygons]; e.to_mesh_clear()
    T = BVHTree.FromPolygons(P, Q); side = q.orthogonal().normalized(); up = q.cross(side); D = [(q + side * a * .012 + up * b * .012).normalized() for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))]; mats = set(); n = 0
    for o, a, b in S.snow_states:
        me_ = o.data; N = len(me_.vertices); V = np.empty(N * 3, np.float32); me_.vertices.foreach_get('co', V); V = V.reshape(-1, 3); U = np.empty(N * 3, np.float32); me_.vertex_normals.foreach_get('vector', U); M = np.array(o.matrix_world); X = V @ M[:3, :3].T + M[:3, 3]; s = np.zeros(N, np.float32)
        for i in np.where((np.abs(X[:, 0] + .5) < 2.0) & (np.abs(X[:, 1] + .2) < 1.9) & (U.reshape(-1, 3)[:, 2] < .990))[0]: p = Vector(X[i]) + q * .006; s[i] = sum(T.ray_cast(p, d, 6.0)[0] is not None for d in D) / 5       # (flat snow has nothing to bend)
        at_ = me_.attributes.get('in_shade') or me_.attributes.new('in_shade', 'FLOAT', 'POINT'); at_.data.foreach_set('value', s); n += int((s > .5).sum()); mats |= {sl.material for sl in o.material_slots if sl.material}
    for mt in mats:
        nt = mt.node_tree; bp = [x for x in nt.nodes if x.type == 'BUMP']
        if 'in_shade' in mt or not bp: continue
        mt['in_shade'] = 1; N, m, at_, soft, put = nodes(nt); g = N('ShaderNodeNewGeometry'); mx = N('ShaderNodeMix', data_type='VECTOR'); i = [x for x in mx.inputs if x.enabled]; put(i[0], m('MULTIPLY', at_('in_shade'), .92)); put(i[1], g.outputs['Normal']); i[2].default_value = (0, 0, 1); nz = N('ShaderNodeVectorMath', operation='NORMALIZE'); nt.links.new(next(x for x in mx.outputs if x.enabled), nz.inputs[0]); [nt.links.new(nz.outputs[0], b.inputs['Normal']) for b in bp]
    print('NOTE', n, 'dots of trodden snow lie in the shade', len(mats), 'material', [x.name for x in mats], flush=True)
# ------------------------------------------------------------------------------------------------- the first flakes
def powder(S, sit=(-.62, -.14), cover=.115, seed=31):
    """dry wood under light snow: single flakes a millimetre or two across. Each lies where it fell from the moment it fell; none grows, none joins another. By the end of the shot they hide `cover` of the wood"""
    from mathutils.bvhtree import BVHTree
    f0, f1 = S.range; dg = bpy.context.evaluated_depsgraph_get(); r = np.random.default_rng(seed); O = bpy.data.objects; V, FA, C_, B_ = [], [], [], []; nv = 0; tot = 0
    def tree(names):
        P, Q, k = [], [], 0
        for n in names:
            if n not in O: continue
            e = O[n].evaluated_get(dg); me_ = e.to_mesh(); W = e.matrix_world; P += [W @ v.co for v in me_.vertices]; Q += [tuple(i + k for i in p.vertices) for p in me_.polygons]; k = len(P); e.to_mesh_clear()
        A = np.array([p[:] for p in P]); return BVHTree.FromPolygons(P, Q), A.min(0), A.max(0)
    for names, steep, dens in ((('seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3'), .75, 1.0), (('crest',), .55, 1.0), (('stretcher_left',), .5, .8), (('stretcher_mid',), .5, .8), (('stretcher_right',), .5, .8)):
        t, lo, hi = tree(names); area = (hi[0] - lo[0]) * (hi[1] - lo[1]); n = int(area * cover * dens / 1.93e-6 * 1.06); tot += n
        for x, y, rad, born in zip(r.uniform(lo[0], hi[0], n), r.uniform(lo[1], hi[1], n), .00052 * np.exp(r.normal(0, .42, n)) + .00028, r.random(n)):
            if names[0] == 'seat_ash':                                                                         # where I sit nothing falls; toward my sides less and less
                d = max(sit[0] - x, x - sit[1]); 
                if d < .02 or r.random() > min(1.0, (d - .02) / .07) ** .7: continue
            h = t.ray_cast(Vector((x, y, hi[2] + .05)), Vector((0, 0, -1)), .2)
            if h[0] is None or h[1].z < steep: continue
            n_ = (h[1] + Vector((r.normal(0, .10), r.normal(0, .10), 0))).normalized(); a = n_.orthogonal().normalized(); b = n_.cross(a); c = h[0] + h[1] * .0002; k = 6; w = r.uniform(0, 6.28); R = rad * r.uniform(.62, 1.30, k); T = np.arange(k) * 6.2832 / k + w + r.uniform(-.3, .3, k)
            V.append(c + n_ * rad * .42); V.extend(c + a * (R[i] * math.cos(T[i])) + b * (R[i] * math.sin(T[i])) for i in range(k)); FA.extend((nv, nv + 1 + i, nv + 1 + (i + 1) % k) for i in range(k)); C_.extend([tuple(c)] * (k + 1)); B_.extend([born] * (k + 1)); nv += k + 1
    import snowon as SN
    ob = SN.mesh('snow_powder', np.array([tuple(v) for v in V]), np.array(FA), dict(ctr=np.array(C_), born=np.array(B_)), (SN.snow_mat(),), SN.home(S.sc, 'snow_on_bench')); g = bpy.data.node_groups.get('first_flakes')
    if g is None:
        g = bpy.data.node_groups.new('first_flakes', 'GeometryNodeTree'); g.is_modifier = True; g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Fallen', in_out='INPUT', socket_type='NodeSocketFloat'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N = g.nodes.new; gi, go = N('NodeGroupInput'), N('NodeGroupOutput'); L = g.links.new
        a = N('GeometryNodeInputNamedAttribute'); a.data_type = 'FLOAT'; a.inputs[0].default_value = 'born'; c = N('FunctionNodeCompare'); c.data_type = 'FLOAT'; c.operation = 'GREATER_THAN'; L(next(o for o in a.outputs if o.enabled), next(i for i in c.inputs if i.enabled and i.name == 'A')); L(gi.outputs['Fallen'], next(i for i in c.inputs if i.enabled and i.name == 'B')); d = N('GeometryNodeDeleteGeometry'); d.domain = 'POINT'; L(gi.outputs['Geometry'], d.inputs[0]); L(c.outputs[0], d.inputs[1]); L(d.outputs[0], go.inputs[0])
    md = ob.modifiers.new('Fallen', 'NODES'); md.node_group = g; [SN.put(ob, 'Fallen', 'Fallen', v, q) for v, q in ((0.0, f0), (1.0, f1))]; print('NOTE', nv // 7, 'of', tot, 'flakes lie on the bench at the end', flush=True); return ob
def veil(S, sit=(-.62, -.14), most=.82):
    """the first snow on the dry bench has no height yet, only whiteness: what faces the sky pales, evenly, a little sooner here than there, and towards me it runs out softly over a hand's breadth. It grows through the whole shot"""
    sc = S.sc; f0, f1 = S.range
    for v, q in ((0.0, f0 - 1), (1.0, f1)): sc['veil'] = v; sc.keyframe_insert('["veil"]', frame=q)
    for cb, fc in _air()._fcurves(sc):
        if fc.data_path == '["veil"]': [setattr(k, 'interpolation', 'LINEAR') for k in fc.keyframe_points]
    made = {}
    for o in [o for o in sc.objects if o.name in ('seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3', 'crest', 'stretcher_left', 'stretcher_mid', 'stretcher_right') or o.name.startswith(('leg_', 'wedge'))]:                                 # (the ends of the legs show in the seat)
        for sl in o.material_slots:
            m0 = sl.material
            if m0 is None: continue
            if m0.name not in made:
                c = made[m0.name] = m0.copy(); c.name = m0.name.split('.')[0] + '_veiled'; nt = c.node_tree; N, m, at_, soft, put = nodes(nt); L = nt.links.new; g = N('ShaderNodeNewGeometry'); P = N('ShaderNodeSeparateXYZ'); L(g.outputs['Position'], P.inputs[0]); U = N('ShaderNodeSeparateXYZ'); L(g.outputs['Normal'], U.inputs[0]); x, y, z = P.outputs
                def noise(scale, detail=2.0): n = N('ShaderNodeTexNoise'); L(g.outputs['Position'], n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; return n.outputs[0]
                wide, mid, fine = noise(7.0), noise(38.0), noise(260.0, 1.0); step = lambda v, a, b: soft(m('DIVIDE', m('SUBTRACT', v, a), b - a, True)); far = m('MAXIMUM', m('SUBTRACT', sit[0], x), m('SUBTRACT', x, sit[1]))
                near_me = m('MAXIMUM', step(m('ADD', far, m('MULTIPLY', m('SUBTRACT', mid, .5), .10)), -.01, .24), m('GREATER_THAN', z, .60)); under = m('ADD', .45, m('MULTIPLY', m('GREATER_THAN', z, .40), .55))                                    # (the rail is above me; the stretchers lie half under the seat)
                late = m('ADD', m('ADD', m('MULTIPLY', m('SUBTRACT', wide, .5), .55), m('MULTIPLY', m('SUBTRACT', mid, .5), .34)), m('MULTIPLY', m('SUBTRACT', fine, .5), .16)); k = step(m('SUBTRACT', m('MULTIPLY', at_('veil', 'VIEW_LAYER'), 1.10), late), -.02, 1.05); k = m('MULTIPLY', m('MULTIPLY', m('MULTIPLY', k, step(U.outputs[2], .50, .86)), m('MULTIPLY', near_me, under)), most)
                out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output); w = out.inputs['Surface'].links[0].from_socket; b = N('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (.84, .87, .92, 1); b.inputs['Roughness'].default_value = .62; b.inputs['Specular IOR Level'].default_value = .30; mx = N('ShaderNodeMixShader'); L(k, mx.inputs[0]); L(w, mx.inputs[1]); L(b.outputs[0], mx.inputs[2]); L(mx.outputs[0], out.inputs['Surface'])
            sl.material = made[m0.name]
    print('NOTE a veil of snow grows on', list(made), flush=True)
# ------------------------------------------------------------------------------------------------- the story's stars are the sky's own
def stars_away(S):
    """each bright star of the old story is one of the sky's: from the moment it lights up for the story until it is home again (art/stars/homes.json, written by starfig.py) its place in the sky is empty"""
    H = json.load(open(os.path.join(G, 'art', 'stars', 'homes.json'))); ob = bpy.data.objects['hill_stars']; me_ = ob.data; n = len(me_.vertices); a, b = np.full(n, 1e6, np.float32), np.full(n, 1e6, np.float32)
    for v in H.values(): k = v['star']; a[4 * k:4 * k + 4] = v['leaves']; b[4 * k:4 * k + 4] = v['back']
    for nm, w in (('leaves', a), ('back', b)): me_.attributes.new(nm, 'FLOAT', 'POINT').data.foreach_set('value', w)
    nt = ob.material_slots[0].material.node_tree; N, m, at_, soft, put = nodes(nt); t = at_('air_t', 'VIEW_LAYER'); u = lambda nm, d: soft(m('DIVIDE', m('SUBTRACT', t, at_(nm)), d, True)); there = m('SUBTRACT', 1.0, m('MULTIPLY', u('leaves', .22), m('SUBTRACT', 1.0, u('back', .30)))); dim(nt, there, m); print('NOTE', len(H), 'stars leave their places for the story', flush=True)
def dim(nt, k, m):
    """all the light of the stars times k"""
    s = next(n for n in nt.nodes if n.type == 'ATTRIBUTE' and n.attribute_name == 'st_seen'); to = [l.to_socket for l in s.outputs['Fac'].links]; v = m('MULTIPLY', s.outputs['Fac'], k); [nt.links.new(v, i) for i in to]
# ------------------------------------------------------------------------------------------------- the sky that turns
def gone_by(S, q):
    """how much of the five hours has gone by at frame q, 0..1. It begins at rest, as the picture before left it, and has caught up with an even pace after two and a half seconds"""
    f0, f1 = S.range; u = clamp((q - f0) / (f1 - f0)); x = u / .3; return .3 * (2 * x * x - x ** 3) if u < .3 else u
def times(S): f0, f1 = S.range; return [f0 + i for i in range(0, 58, 2)] + [f0 + i for i in range(58, f1 - f0, 8)] + [f1]
def wheel_sky(S, cam, hours=5.0):
    """the time lapse. Its first picture is the last one of the story before it: the same stars at the same places, the same moon, the same light. From there every star that can be seen draws its line, faint ones faint lines;
    the points at the heads of the lines fade while the lines grow. Moon, light, lamps in the valley, clouds and fog all run by the same clock"""
    HM, sc = S.HM, S.sc; f0, f1 = S.range; HM.install(sc); HM._wipe(sc, f0, f1); A, B = dict(HM.LOOKS['night']), dict(HM.LOOKS['late']); T = times(S); el0 = A['moon_el']
    for q in T:
        t = gone_by(S, q); k = dict(A); el = el0 * (1 - t) ** 1.15 - 3.0 * t; m = max(0.0, math.sin(math.radians(max(el, 0.0))) / math.sin(math.radians(el0))) ** .55 * min(1.0, max(0.0, el / 3.0)); u = (q - f0) / (f1 - f0)
        k.update(moon_el=el, moon=A['moon'] * m, mn_gain=A['mn_gain'] * m, moon_col=tuple(a * m + b * (1 - m) for a, b in zip(A['moon_col'], (1.0, .72, .46))), sk_floor=tuple(HM._mix(a, b, t, 'sk_floor') for a, b in zip(A['sk_floor'], B['sk_floor'])), glow=tuple(HM._mix(a, b, t, 'glow') for a, b in zip(A['glow'], B['glow'])),
                 village=30.0 - 28.0 * t, st_gain=.80 - .25 * sm(clamp(u / .13)), amb=A['amb'] + .4 * sm(clamp(t / .10)) + 4.2 * t, spk=1.0 - sm(clamp(t / .02)), st_lst=A['st_lst'] + hours * t); e = 'LINEAR' if q < f1 else 'CONSTANT'; HM._apply(sc, cam, k, q, e)
        HM._set(sc, 'st_head', 1.0 - .88 * sm(clamp((u - .08) / .34)), q, e); HM._set(sc, 'st_faint', 1.0 - .62 * sm(clamp((u - .15) / .75)), q, e)
    st, tr = HM._obj(sc, 'hill_stars'), HM._obj(sc, 'hill_star_trails'); [(setattr(o, 'hide_render', False), HM._key(o, 'hide_render', q)) for q in T for o in (st, tr)]; n = lines(S, HM, st, tr, A['st_lst'], hours, cam); HM.set_input(tr, 'Trails', 'From hour', A['st_lst'], f0); HM.set_input(tr, 'Trails', 'Pixel', sc['px_ang'], f0)
    [HM.set_input(tr, 'Trails', 'To hour', A['st_lst'] + hours * gone_by(S, q), q, 'LINEAR') for q in T]; print('NOTE', n, 'stars draw their lines', flush=True)
def lines(S, HM, st, tr, h0, hours, cam):
    """a line for every star that comes into this picture during the night: bright ones as they were drawn before, the faint ones (from magnitude 5.5) thinner in light the fainter they are"""
    D = np.load(os.path.join(ASSETS, 'hill', 'data', 'stars.npz')); eq, mag, tint = D['eq'], D['mag'], D['col']; la, nn = HM.LAT, HM.NORTH; no, up, we = np.array([math.cos(nn), math.sin(nn), 0]), np.array([0, 0, 1.0]), np.array([-math.sin(nn), math.cos(nn), 0]); p, mm = no * math.cos(la) + up * math.sin(la), -no * math.sin(la) + up * math.cos(la)
    M = np.array(S.cams[0][2].matrix(S.range[0]).to_3x3()) if hasattr(S.cams[0][2], 'matrix') else np.array(cam.matrix_world.to_3x3()); l = cam.data.lens; tx, ty = 18.0 / l * 1.03, 18.0 / l * 9 / 16 * 1.04; seen = np.zeros(len(eq), bool); behind = np.zeros(len(eq), bool)
    for h in np.linspace(h0, h0 + hours, 61): th = h * math.pi / 12; c, s = math.cos(th), math.sin(th); a, b = eq[:, 0] * c + eq[:, 1] * s, eq[:, 0] * s - eq[:, 1] * c; d = eq[:, 2:3] * p + a[:, None] * mm + b[:, None] * we; q = d @ M; z = -q[:, 2]; seen |= (z > .05) & (np.abs(q[:, 0]) < tx * z) & (np.abs(q[:, 1]) < ty * z) & (d[:, 2] > 0); behind |= (z > .05) & (np.hypot(q[:, 0] - .099 * z, q[:, 1] + .116 * z) < .080 * z)
    was = mag; mag = np.where(behind & (mag < 3.3), 3.3, mag); print('NOTE stars that pass behind my crown draw a thin line:', [(int(i), round(float(was[i]), 1)) for i in np.nonzero(behind & (was < 2.6) & seen)[0]], flush=True)      # the brightest line of the sky began at the edge of my head, like a rod
    V, F_, E = [], [], dict(eq=[], corner=[], mag=[], tint=[], trail=[], along=[], tf=[], fa=[]); k0 = 0
    for lo, hi, K in ((-9, 5.5, 64), (5.5, 7.0, 36), (7.0, 99, 24)):
        i = np.where(seen & (mag >= lo) & (mag < hi))[0]; n = len(i); R = lambda v: np.repeat(v, 2 * K, 0); m_ = R(mag[i]); s = np.linspace(0, 1, K); a, j = np.meshgrid(np.arange(n), np.arange(K - 1), indexing='ij'); q = (a * 2 * K + 2 * j + k0).ravel(); F_.append(np.stack([q, q + 2, q + 3, q + 1], 1)); N = 2 * K * n; k0 += N; V.append(R(eq[i]) * 19500.0)
        fa = np.clip((m_ - 5.3) / 1.2, 0, 1)
        for nm, v in (('eq', R(eq[i])), ('corner', np.column_stack([np.zeros(N), np.tile([-1.0, 1.0], n * K), np.zeros(N)])), ('mag', m_), ('tint', R(tint[i])), ('trail', np.ones(N)), ('along', np.tile(np.repeat(s, 2), n)), ('tf', 10 ** (-.165 * np.maximum(0, m_ - 5.5))), ('fa', fa * fa * (3 - 2 * fa))): E[nm].append(v)
    me_ = bpy.data.meshes.new('hill_star_lines'); V, F_ = np.concatenate(V).astype(np.float32), np.concatenate(F_).astype(np.int32); me_.vertices.add(len(V)); me_.vertices.foreach_set('co', V.ravel()); me_.loops.add(F_.size); me_.loops.foreach_set('vertex_index', F_.ravel()); me_.polygons.add(len(F_)); me_.polygons.foreach_set('loop_start', np.arange(0, F_.size, 4, dtype=np.int32))
    for nm, v in E.items(): v = np.concatenate(v).astype(np.float32); me_.attributes.new(nm, 'FLOAT_VECTOR' if v.ndim == 2 else 'FLOAT', 'POINT').data.foreach_set('vector' if v.ndim == 2 else 'value', v.ravel())
    me_.update(calc_edges=True); mt = tr.material_slots[0].material; m2 = mt.copy(); m2.name = 'hill_star_line'; me_.materials.append(m2); tr.data = me_
    for sl in tr.material_slots: sl.link = 'DATA'
    N, m, at_, soft, put = nodes(m2.node_tree); faint = m('ADD', 1.0, m('MULTIPLY', at_('fa'), m('SUBTRACT', at_('st_faint', 'VIEW_LAYER'), 1.0))); dim(m2.node_tree, m('MULTIPLY', at_('tf'), faint), m)
    m1 = st.material_slots[0].material; N, m, at_, soft, put = nodes(m1.node_tree); dim(m1.node_tree, at_('st_head', 'VIEW_LAYER'), m); return int(seen.sum())
def night_clock(S):
    """the clouds and the fog by the same clock (air_t: film seconds as the air was computed for them). In these hours the bank on the horizon goes by to the left (its wind stands in assets/hill_air/tex/wheel_sky.json) and wears thin"""
    sc = S.sc; A = _air(); A._still(sc, 'air_t', 0.0); T = times(S); f0, f1 = S.range
    for q in [f0 - 60] + T + [f1 + 60]: t = gone_by(S, q); sc['air_t'] = (f0 - 1) / 24 + ((f1 - f0 + 1) / 24) * t if f0 <= q <= f1 else (q - 1) / 24; A._key(sc, 'air_t', q); A.strength(sc, 1.0, 1.0 - .30 * t, q)
    for cb, fc in A._fcurves(sc):
        if fc.data_path in ('["air_t"]', '["air_cloud"]', '["air_fog"]'): [setattr(k, 'interpolation', 'LINEAR') for k in fc.keyframe_points]
def _air(): import air; return air
# ------------------------------------------------------------------------------------------------- what settles on me and on the bench
def matte_petals(least=.62, shine=.55):
    """the moon stood mirrored in the petals' lacquer: one after the other went white while I lifted them. In my close-up their paint is duller, so that the red shows through the light"""
    for mt in bpy.data.materials:
        if mt.name.split('.')[0] != 'claude_head' or not mt.use_nodes: continue
        nt = mt.node_tree; N, m, at_, soft, put = nodes(nt); b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); col, ro = b.inputs['Base Color'].links[0].from_socket, b.inputs['Roughness'].links[0].from_socket; sp = N('ShaderNodeSeparateColor', mode='HSV'); nt.links.new(col, sp.inputs[0])
        red = m('DIVIDE', m('SUBTRACT', sp.outputs[1], .35), .25, True); nt.links.new(m('ADD', ro, m('MULTIPLY', red, m('MAXIMUM', m('SUBTRACT', least, ro), 0.0))), b.inputs['Roughness']); nt.links.new(m('MULTIPLY', b.inputs['Specular IOR Level'].default_value, m('SUBTRACT', 1.0, m('MULTIPLY', red, 1 - shine))), b.inputs['Specular IOR Level'])
NIGHT = ('alone', 'snowface', 'stories', 'wheel'); SNOW_ME = dict(alone=(.0, .09), snowface=(.09, .28), stories=(.34, .46), wheel=(.46, 1.0)); SNOW_BED = dict(stories=(.22, .32), wheel=(.32, 1.0))      # how deep it lies at the first and the last picture, 1 = the deepest
def close_by(S, shot):
    """after the light, the air and the footprints"""
    fine_shadows(S, rays=4 if shot == 'wheel' else None); f0, f1 = S.range
    if shot == 'wheel': night_clock(S)
    if shot != 'snowface': pits_in_shade(S, (f0 + f1) // 2 if shot == 'alone' else f1 if shot == 'stories' else f0)
def grow(S, SN, obs, a, b): [SN.amount(list(obs), a + (b - a) * (gone_by(S, q) if len(S.sky_times) > 2 else (q - S.range[0]) / (S.range[1] - S.range[0])), q) for q in S.sky_times]
def flying(obs):
    """what falls gets names of its own, the object and its node group. film/steady.py makes finished meshes of the snow that lies still, tells it by its group's name (snowon) and by its mesh, and what flies has none: crumbs and
    powder were gone. film/trim.py leaves out what is not in the picture at the last frame: so were the pieces, which lie on the ground by then"""
    for o in obs:
        for m in o.modifiers:
            if m.type == 'NODES' and m.node_group and m.node_group.name.startswith('snowon'): g = m.node_group.copy(); g.name = 'flying_' + g.name[7:]; m.node_group = g
        o.name = 'snowfall_' + o.name
def settle(S, shot):
    """the snow on me and on the bench. It lies for the pose I have where two pictures meet, so that it is the same snow on both sides of the cut"""
    import snowon as SN, real; sc = S.sc; f0, f1 = S.range; arm = S.h.arm; S.sky_times = times(S) if shot == 'wheel' else [f0, f1]; SN.set_down(sc, f0 - 60, powder=False)                                   # the crowns of pushed-up snow round the bench's feet, as setdown left them
    if shot == 'alone': veil(S)
    if shot in SNOW_BED: beds = SN.snow_on_bench(sc); grow(S, SN, beds.values(), *SNOW_BED[shot])
    caps = SN.snow_on_me(sc, arm, dict(alone=f0, snowface=F(174.3), stories=f1, wheel=f0)[shot]); S.caps = caps; a, b = SNOW_ME[shot]
    if shot == 'snowface':                                                                                     # one folded petal faces the sky and has snow on its front: it slides off when the petal rises. From then on snow gathers on the upper edges only, on all petals alike
        P = {k: o for k, o in caps.items() if k.startswith('petal_')}; grow(S, SN, [o for k, o in caps.items() if k not in P], a, b); up = F(172.1); [SN.amount(list(P.values()), v, q) for v, q in ((.02, f0), (.05, up), (.34, f1))]
        import slide; matte_petals(); old = SN.snow_on_me(sc, arm, f0, parts=['petal_11'], heap=False); face = slide.Face(SN, sc, sc.camera, f0, f1)
        for k, o in old.items(): o.name = 'snow_folded_' + k[-2:]; [SN.amount([o], v, q) for v, q in ((.44, f0), (.58, S.lifts - 8))]; slide.off(SN, sc, o, [k], S.lifts - 6, S.lifts + 14, face=face, lean=(-5, 1, 0))       # it lies there thick enough to be seen, and lets go when the petal is too steep for it; past the side of my head, never across my face
    else: grow(S, SN, caps.values(), a, b)
    if shot == 'stories': real.star_story(S); stars_away(S)
