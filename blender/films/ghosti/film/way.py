"""THE WAY OUT: what the shots between the shed and the bench need of their own (door, gate, ridge; and setdown, which looks back at the same house): no snow falls indoors, the ice over the window glints quietly,
the land behind the crest is the same valley, nothing sticks out of the snow on roof and wall, the door stands open as I left it, footprints in the shade are as blue as the snow round them, the moonlit edges of the thin rods are whole lines"""
from stage import *
import sys
import numpy as np
F = C.fr
SHED, CO, SI = (13.0, 27.0), math.cos(.4487233), math.sin(.4487233)                                          # the shed stands there, turned by so much: u along its front, v into it (its front wall at v = -2.2)
def shed_uv(x, y): x, y = x - SHED[0], y - SHED[1]; return CO * x - SI * y, SI * x + CO * y
def close_by(S, shot):
    """after the light, the air and the footprints"""
    calm_ice(S)
    if shot == 'door': dry_indoors(S); shaded_prints(S)
    else: stands_open(S)
    if shot == 'gate': shaded_prints(S); rods(S)
    if shot == 'setdown':                                                                                     # my last prints lie in the shade of the seat and of me
        import night; night.matte_petals(.72, .38); mine = crowns(S); all_ = S.snow_states; S.snow_states = mine; night.pits_in_shade(S, F(155.3)); S.snow_states = all_; night.pits_in_shade(S, S.range[1]); only_the_crown(mine + all_); [deeper(m.node_tree) for m in bpy.data.materials if 'in_shade' in m]
    if shot in ('door', 'gate'):
        import night; night.fine_shadows(S, .003, 4 if shot == 'door' else None)                             # the edge of the roof's shadow glides over my white back: more rays, no soot
    if shot == 'door': bpy.data.objects['hill_moon'].data.angle = .012                                        # and that edge no wider than it must be
    if shot in ('ridge', 'setdown'): own_air(shot); same_haze(); S.sc['air_fog'] = .60                        # the mist along the river stays darker than the snow of the hill
    if shot != 'door': whole_roof(S); stones_under_snow(S)
def own_air(shot):
    """the fog and the clouds were marched again for this camera: they travel inside the scene, so that no older copy of them is ever used"""
    for im in bpy.data.images:
        n = os.path.basename(im.filepath.replace('\\', '/'))
        if n in (shot + '_fog.exr', shot + '_sky.exr'): im.pack(); im.filepath = '//' + n; print('NOTE', n, 'is inside the scene', im.packed_file is not None, tuple(im.size), flush=True)
# ------------------------------------------------------------------------------------------------- the land behind the crest
def same_haze():
    """the quarter behind the crest lay under ten times the haze of the rest of the valley, for a sea of fog that is no longer there: now the air is the same all round"""
    for m in bpy.data.materials:
        if m.library is not None or m.node_tree is None or m.name.split('.')[0] != 'hill_land': continue
        for n in m.node_tree.nodes:
            if n.type == 'GROUP' and n.node_tree and n.node_tree.name.split('.')[0] == 'HILL Haze': [m.node_tree.links.remove(l) for l in list(n.inputs['Amount'].links)]; n.inputs['Amount'].default_value = 1.0; print('NOTE one haze over all the land', m.name, flush=True)
def east_woods(S):
    """the same quarter had no hedge and no tree: here are its own (places: film/tN2_east.py), quads like those of the other woods (assets/hill_woods/build/b_woods.py, plant), in the same materials. Call it before the air is put in"""
    import json
    W = os.path.join(ASSETS, 'hill_woods', 'data'); D = dict(np.load(os.path.join(W, 'places_east.npz'))); col = bpy.data.collections.new('woods_east'); S.sc.collection.children.link(col); far = next(c for c in S.sc.collection.children_recursive if c.name.split('.')[0] == 'woods_far'); mats = {sl.material.name.split('.')[0]: sl.material for o in far.all_objects for sl in o.material_slots if sl.material}; c = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1)], float)
    for nm in sorted(set(D['name'].tolist())):
        info = json.load(open(os.path.join(W, f'imp_{nm}.json'))); k = np.nonzero(D['name'] == nm)[0]; k = k[np.argsort(np.hypot(D['x'][k] + 38, D['y'][k] - 6))]; foot = np.column_stack([D[q][k] for q in 'xyz']); z = D['h'][k] / info['top']; n = len(k); a = np.arctan2(foot[:, 0], -foot[:, 1]); rt = np.column_stack([-np.cos(a), -np.sin(a), 0 * a]); mid = foot + np.column_stack([0 * a, 0 * a, z * info['mid']])
        V = mid[:, None] + rt[:, None] * (c[None, :, 0, None] * (z * D['build'][k] * info['E'] * info['wide'])[:, None, None]) + np.array([0, 0, 1.0]) * (c[None, :, 1, None] * (z * info['E'])[:, None, None]); me = bpy.data.meshes.new('woods_east_' + nm); me.vertices.add(4 * n); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(4 * n); me.loops.foreach_set('vertex_index', np.arange(4 * n, dtype=np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, 4 * n, 4, dtype=np.int32))
        for q, v in (('foot', foot), ('stand', np.column_stack([z, D['yaw'][k], D['build'][k]])), ('mix', np.column_stack([D[j][k] for j in ('snow', 'crowd', 'tone')]))): me.attributes.new(q, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.repeat(v, 4, 0).astype(np.float32).ravel())
        me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.tile(c * .5 + .5, (n, 1)).astype(np.float32).ravel()); me.update(calc_edges=True); me.materials.append(mats['woods_' + nm]); o = bpy.data.objects.new('woods_east_' + nm, me); o.visible_shadow = False; col.objects.link(o)
    print('NOTE', len(D['x']), 'trees and bushes stand behind the crest', flush=True)
# ------------------------------------------------------------------------------------------------- nothing sticks out of the snow
def own_mesh(S, coll, name):
    """an object of the set as the shot's own, its mesh too -> (object, its points)"""
    q = own_copy(S, coll, name)
    if q.data.library is not None: q.data = q.data.copy()
    V = np.empty(len(q.data.vertices) * 3, np.float32); q.data.vertices.foreach_get('co', V); return q, V.reshape(-1, 3).astype(float)
def whole_roof(S, ridge=3.55, eaves=2.64, half=2.2):
    """the lining of the house's two end walls ended square: near the eaves its upper corners came out through the snow on the roof. Now it follows the slope, under the boards"""
    q, V = own_mesh(S, 'hill_shed', 'shed_room'); lim = np.maximum(0, (ridge - .12 - V[:, 2]) * half / (ridge - eaves)); k = (np.abs(V[:, 0]) > 2.6) & (np.abs(V[:, 1]) > lim); V[k, 1] = np.sign(V[k, 1]) * lim[k]; q.data.vertices.foreach_set('co', V.astype(np.float32).ravel()); q.data.update(); print('NOTE', int(k.sum()), 'dots of the lining cut to the slope of the roof', flush=True)
def stones_under_snow(S):
    """some stones of the wall's top row stood up through the snow that lies along it, thin and torn: they end under it"""
    q, W = own_mesh(S, 'hill_wall', 'wall_stones'); sn = next(o for o in S.sc.objects if o.name.split('.')[0] == 'wall_snow'); V = np.empty(len(sn.data.vertices) * 3, np.float32); sn.data.vertices.foreach_get('co', V); N = under_snow(W, V.reshape(-1, 3).astype(float)); print('NOTE', int((np.abs(N - W).max(1) > .001).sum()), 'dots of stone put under the snow of the wall', flush=True); q.data.vertices.foreach_set('co', N.astype(np.float32).ravel()); q.data.update()
def under_snow(W, S, m=23, deep=.022):
    """the stones W (n, 3) of the wall, none of them higher than the snow S that lies along its top: S is laid in rows across the wall, m points over its back and m under it"""
    k = 2 * m; d = np.linalg.norm(np.diff(S[:, :2], axis=0), axis=1); cut = [i for i in range(k, len(S) - k) if d[i - 1] > 5]; A = S[:(cut[0] - 2) // k * k] if cut else S[:len(S) // k * k]; parts = [S[:(cut[0] - (cut[0] % k))], S[cut[0]:]] if cut else [S]; R = np.concatenate([p[:len(p) // k * k].reshape(-1, k, 3) for p in parts])
    up = R[:, :m]; c = (up[:, 0, :2] + up[:, -1, :2]) / 2; n = up[:, -1, :2] - up[:, 0, :2]; n /= np.linalg.norm(n, axis=1)[:, None]; lat = np.einsum('ijk,ik->ij', up[..., :2] - c[:, None], n); z = up[..., 2]; low = R[:, m:, 2].min(1)
    # the row nearest to each dot of stone near the top, by cells
    top = low.min() - .1; q = np.nonzero(W[:, 2] > top)[0]; cell = .12; key = lambda P: np.floor(P / cell).astype(int); G = {}
    for i, a in enumerate(map(tuple, key(c))): G.setdefault(a, []).append(i)
    near = np.full(len(q), -1); K = key(W[q, :2]); u, inv = np.unique(K, axis=0, return_inverse=True); inv = inv.ravel(); order = np.argsort(inv); b = np.r_[0, np.cumsum(np.bincount(inv))]
    for j, a in enumerate(u):
        L = [i for x in (-2, -1, 0, 1, 2) for y in (-2, -1, 0, 1, 2) for i in G.get((a[0] + x, a[1] + y), ())]
        if not L: continue
        L = np.array(L); w = order[b[j]:b[j + 1]]; P = W[q[w], :2]; near[w] = L[((P[:, None] - c[L][None]) ** 2).sum(-1).argmin(1)]
    ok = near >= 0; q, r = q[ok], near[ok]; l = ((W[q, :2] - c[r]) * n[r]).sum(1); h = W[q, 2]; a, e = lat[r, 0] + deep, lat[r, -1] - deep; t = np.clip((h - low[r] + .025) / .035, 0, 1); t = t * t * (3 - 2 * t); l1 = l + t * (np.clip(l, a, e) - l)
    f = np.clip((l1 - lat[r, 0]) / (lat[r, -1] - lat[r, 0]), 0, 1); X = (lat[r] - l1[:, None]); i = np.clip((X < 0).sum(1) - 1, 0, m - 2); x0, x1 = lat[r, i], lat[r, i + 1]; v = np.clip((l1 - x0) / np.maximum(x1 - x0, 1e-6), 0, 1); roof = z[r, i] * (1 - v) + z[r, i + 1] * v - deep; h1 = np.where(h > low[r], np.minimum(h, np.maximum(roof, low[r] + .004)), h); out = W.copy(); out[q, :2] = W[q, :2] + n[r] * (l1 - l)[:, None]; out[q, 2] = h1; return out
# ------------------------------------------------------------------------------------------------- the snow stays outside
def dry_indoors(S):
    """the falling snow is one box of flakes round the camera, and here the camera is in the room: no flake inside the walls, nor under the roof (its eaves reach 45 cm out over the front)"""
    g = bpy.data.objects['snowfall'].modifiers['Snowfall'].node_group; sm = next(n for n in g.nodes if n.bl_idname == 'GeometryNodeSetMaterial'); src = sm.inputs['Geometry'].links[0].from_socket; L = g.links.new
    def m(op, a, b=0.0):
        n = g.nodes.new('ShaderNodeMath'); n.operation = op
        for i, v in zip(n.inputs, (a, b)): L(v, i) if hasattr(v, 'is_output') else setattr(i, 'default_value', v)
        return n.outputs[0]
    p = g.nodes.new('ShaderNodeSeparateXYZ'); L(g.nodes.new('GeometryNodeInputPosition').outputs[0], p.inputs[0]); x, y, z = m('SUBTRACT', p.outputs[0], SHED[0]), m('SUBTRACT', p.outputs[1], SHED[1]), p.outputs[2]
    u, v = m('SUBTRACT', m('MULTIPLY', x, CO), m('MULTIPLY', y, SI)), m('ADD', m('MULTIPLY', x, SI), m('MULTIPLY', y, CO)); k = m('MULTIPLY', m('MULTIPLY', m('LESS_THAN', m('ABSOLUTE', u), 3.15), m('LESS_THAN', m('ABSOLUTE', v), 2.65)), m('LESS_THAN', z, 1.95))
    d = g.nodes.new('GeometryNodeDeleteGeometry'); d.domain = 'FACE'; L(src, d.inputs['Geometry']); L(m('GREATER_THAN', k, .5), d.inputs['Selection']); L(d.outputs[0], sm.inputs['Geometry']); print('NOTE no snow falls under the roof', flush=True)
# ------------------------------------------------------------------------------------------------- the house as I left it
def stands_open(S):
    """nobody has shut the door since I went through it"""
    import shots_d as D; S.HM.door(S.sc, D.OPEN * D2R); print('NOTE the door stands open at', D.OPEN, 'deg', flush=True)
def own_copy(S, coll, name):
    """one object of a linked collection as the shot's own; the rest of the collection stays linked"""
    c = next(k for k in S.sc.collection.children if k.name.split('.')[0] == coll); o = next(q for q in c.all_objects if q.name.split('.')[0] == name)
    if o.library is None: return o
    new = bpy.data.collections.new(c.name); S.sc.collection.children.link(new); [new.objects.link(q) for q in c.all_objects if q != o]; S.sc.collection.children.unlink(c); q = o.copy(); q.name = name; new.objects.link(q); return q
def calm_ice(S):
    """the icicles under the eaves were polished lenses in front of the lamp in the room: in each picture the lamp flashed up in other dots of them. Here they are what old icicles are, a little dull: one can see through them, their edges are pale, and what light they catch is broad and stays"""
    q = own_copy(S, 'hill_shed', 'shed_icicles'); m = bpy.data.materials.new('hill_icicle_calm'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N, L = nt.nodes.new, nt.links.new; out, mix, tr, b, lw = N('ShaderNodeOutputMaterial'), N('ShaderNodeMixShader'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeBsdfPrincipled'), N('ShaderNodeLayerWeight')
    tr.inputs[0].default_value = (.80, .88, .93, 1); b.inputs['Base Color'].default_value = (.62, .70, .77, 1); b.inputs['Roughness'].default_value = .42; b.inputs['IOR'].default_value = 1.31; lw.inputs['Blend'].default_value = .42; r = N('ShaderNodeMapRange'); r.inputs['To Min'].default_value = .46; r.inputs['To Max'].default_value = .88
    L(lw.outputs['Facing'], r.inputs[0]); L(r.outputs[0], mix.inputs[0]); L(tr.outputs[0], mix.inputs[1]); L(b.outputs[0], mix.inputs[2]); L(mix.outputs[0], out.inputs['Surface']); m.surface_render_method = 'BLENDED'; m.use_backface_culling = True; m.use_raytrace_refraction = False
    if hasattr(m, 'use_transparency_overlap'): m.use_transparency_overlap = False
    for sl in q.material_slots: sl.link = 'OBJECT'; sl.material = m
    q.visible_shadow = False; print('NOTE calm ice on', q.name, 'own' if q.library is None else 'linked', flush=True)
# ------------------------------------------------------------------------------------------------- the trodden snow
def deeper(nt):
    """a pit in the shade is a little darker than the shaded snow round it"""
    Nn, L = nt.nodes.new, nt.links.new; at_, pr = Nn('ShaderNodeAttribute'), Nn('ShaderNodeAttribute'); at_.attribute_name, pr.attribute_name = 'in_shade', 'press'; pb = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED')
    d = Nn('ShaderNodeMath'); d.operation = 'MULTIPLY'; L(at_.outputs['Fac'], d.inputs[0]); L(pr.outputs['Fac'], d.inputs[1]); d.use_clamp = True; c0 = pb.inputs['Base Color'].links[0].from_socket; mc = Nn('ShaderNodeMix'); mc.data_type = 'RGBA'; mc.blend_type = 'MULTIPLY'; L(d.outputs[0], mc.inputs[0]); L(c0, mc.inputs[6]); mc.inputs[7].default_value = (.66, .78, .92, 1); L(mc.outputs[2], pb.inputs['Base Color'])
def shaded_prints(S, reach=16.0):
    """the walls of a footprint that lies in the shade took light from below the horizon, as if a bright field lay all round it, and stood out pale. Which dots of the trodden snow the moon cannot reach is measured with rays; there the walls are lit as the flat snow beside them, and a little less, for a pit"""
    sc = S.sc; f0, f1 = S.range; sc.frame_set((f0 + f1) // 2); dg = bpy.context.evaluated_depsgraph_get(); q = bpy.data.objects['hill_moon'].evaluated_get(dg).matrix_world.to_3x3() @ Vector((0, 0, 1)); eye = sc.camera.evaluated_get(dg).matrix_world.translation if sc.camera else S.cams[0][2].pos(f0); mats, n, tot = set(), 0, 0; ME = ('claude', 'head_', 'face_', 'seat', 'crest', 'leg_', 'stretcher', 'spindle', 'key_', 'wedge_', 'snowfall', 'snow_path', 'hill_star', 'hill_moon', 'shed_panes', 'shed_smoke')
    def dark(p):
        for _ in range(12):
            hit, loc, nn, i, ob, mw = sc.ray_cast(dg, p, q, distance=120.0)
            if not hit: return 0.0
            if not ob.name.startswith(ME): return 1.0
            p = loc + q * .004
        return 0.0
    pm = bpy.data.objects['prints'].data; now = np.array([(*v.co[:2], q_.value) for v, q_ in zip(pm.vertices, pm.attributes['frame'].data)])
    for o, a, b in S.snow_states:
        me_ = o.data; N = len(me_.vertices); X = np.empty(N * 3, np.float32); me_.vertices.foreach_get('co', X); X = X.reshape(-1, 3); U = np.empty(N * 3, np.float32); me_.vertex_normals.foreach_get('vector', U); U = U.reshape(-1, 3); P_ = np.zeros(N, np.float32); k = me_.attributes.get('press'); (k.data.foreach_get('value', P_) if k and len(k.data) == N else None); s = np.zeros(N, np.float32); cell = {}
        T_ = now[now[:, 2] <= max(a, f0)][:, :2]; T_ = T_[np.hypot(T_[:, 0] - eye.x, T_[:, 1] - eye.y) < reach + .3]; w = np.zeros(N, np.float32)
        for t in T_: k = np.where((np.abs(X[:, 0] - t[0]) < .27) & (np.abs(X[:, 1] - t[1]) < .27))[0]; w[k] = np.maximum(w[k], 1 - np.clip((np.hypot(X[k, 0] - t[0], X[k, 1] - t[1]) - .16) / .10, 0, 1))      # round each print that is there by now, and fading into the snow about it: no edge
        w = w * w * (3 - 2 * w)
        for i in np.where(w > .01)[0]:
            c = (round(float(X[i, 0]) / .04), round(float(X[i, 1]) / .04))                                    # one ray for every 4 cm: the edge of a roof's shadow is wider than that
            if c not in cell: cell[c] = dark(Vector((float(X[i, 0]), float(X[i, 1]), float(X[i, 2]) + .10)))
            s[i] = cell[c] * w[i]
        at_ = me_.attributes.get('in_shade') or me_.attributes.new('in_shade', 'FLOAT', 'POINT'); at_.data.foreach_set('value', s); n += int((s > .5).sum()); tot += len(cell); mats |= {sl.material for sl in o.material_slots if sl.material}
    for mt in mats:
        nt = mt.node_tree; bp = [x for x in nt.nodes if x.type == 'BUMP']; pb = next((x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'), None)
        if 'in_shade' in mt or not bp or pb is None: continue
        mt['in_shade'] = 1; Nn, L = nt.nodes.new, nt.links.new; at_ = Nn('ShaderNodeAttribute'); at_.attribute_name = 'in_shade'; k = Nn('ShaderNodeMath'); k.operation = 'MULTIPLY'; L(at_.outputs['Fac'], k.inputs[0]); k.inputs[1].default_value = .92; g = Nn('ShaderNodeNewGeometry'); mx = Nn('ShaderNodeMix'); mx.data_type = 'VECTOR'; ii = [x for x in mx.inputs if x.enabled]; L(k.outputs[0], ii[0]); L(g.outputs['Normal'], ii[1]); ii[2].default_value = (0, 0, 1); nz = Nn('ShaderNodeVectorMath'); nz.operation = 'NORMALIZE'; L(next(x for x in mx.outputs if x.enabled), nz.inputs[0]); [L(nz.outputs[0], b.inputs['Normal']) for b in bp]
        deeper(nt)
    print('NOTE', n, 'dots of trodden snow lie in the shade,', tot, 'rays,', len(mats), 'material', flush=True)
# ------------------------------------------------------------------------------------------------- moonlight along the rods
def rods(S, r=.0075):
    """seen from below against the moon, only a hair of each rod is lit, a quarter of a picture dot wide and very bright: it broke into dots and combs that crawled. Here the wood of the rods is dull, and the moon draws the line itself: as far in from the rod's edge as one and a half dots of the picture, brighter where that edge faces the moon"""
    O = [o for o in S.sc.objects if o.name.startswith('spindle_')]; made = {}
    for o in O:
        for sl in o.material_slots:
            m0 = sl.material
            if m0 is None: continue
            if m0.name not in made:
                m = made[m0.name] = m0.copy(); m.name = m0.name.split('.')[0] + '_rod'; nt = m.node_tree; N, L = nt.nodes.new, nt.links.new; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output); ro = b.inputs['Roughness']
                def mt(op, a, c=None, clamp=False):
                    n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
                    for i, v in zip(n.inputs, (a, c)): (L(v, i) if hasattr(v, 'is_output') else setattr(i, 'default_value', v)) if v is not None else None
                    return n.outputs[0]
                L(mt('MAXIMUM', ro.links[0].from_socket if ro.links else ro.default_value, .72), ro); sp = b.inputs['Specular IOR Level']; L(mt('MULTIPLY', sp.links[0].from_socket if sp.links else sp.default_value, .35), sp)
                for nm in ('Coat Weight', 'Sheen Weight'):
                    if nm in b.inputs and not b.inputs[nm].links: b.inputs[nm].default_value = 0.0
                g = N('ShaderNodeNewGeometry'); vd = N('ShaderNodeVectorMath'); vd.operation = 'DOT_PRODUCT'; L(g.outputs['Normal'], vd.inputs[0]); L(g.outputs['Incoming'], vd.inputs[1]); nv = mt('MINIMUM', mt('ABSOLUTE', vd.outputs['Value']), .9999)
                prm = lambda n_, o_='Fac': (lambda a: (setattr(a, 'attribute_type', 'VIEW_LAYER'), setattr(a, 'attribute_name', n_), a.outputs[o_])[2])(N('ShaderNodeAttribute')); dot = mt('MULTIPLY', N('ShaderNodeCameraData').outputs['View Distance'], prm('px_ang'))
                inn = mt('DIVIDE', mt('MULTIPLY', mt('SUBTRACT', 1.0, mt('SQRT', mt('SUBTRACT', 1.0, mt('MULTIPLY', nv, nv)))), r), dot)                                    # how many dots of the picture in from the rod's edge
                ln = N('ShaderNodeMapRange'); ln.interpolation_type = 'SMOOTHSTEP'; ln.inputs['From Min'].default_value = 2.1; ln.inputs['From Max'].default_value = .5; L(inn, ln.inputs[0]); ld = N('ShaderNodeVectorMath'); ld.operation = 'DOT_PRODUCT'; L(g.outputs['Normal'], ld.inputs[0]); L(prm('key_dir', 'Vector'), ld.inputs[1]); up = N('ShaderNodeMapRange'); up.interpolation_type = 'SMOOTHSTEP'; up.inputs['From Min'].default_value = .0; up.inputs['From Max'].default_value = .48; L(ld.outputs['Value'], up.inputs[0])
                e = N('ShaderNodeEmission'); L(prm('key_col', 'Color'), e.inputs['Color']); L(mt('MULTIPLY', up.outputs[0], 2.4), e.inputs['Strength']); lit = N('ShaderNodeMapRange'); lit.interpolation_type = 'SMOOTHSTEP'; lit.inputs['From Min'].default_value = -.14; lit.inputs['From Max'].default_value = .03; L(ld.outputs['Value'], lit.inputs[0]); ad = N('ShaderNodeMixShader'); L(mt('MULTIPLY', ln.outputs[0], lit.outputs[0]), ad.inputs[0]); L(out.inputs['Surface'].links[0].from_socket, ad.inputs[1]); L(e.outputs[0], ad.inputs[2]); L(ad.outputs[0], out.inputs['Surface'])      # (there the lamp's own light is taken out, else its dots would show through)
            sl.material = made[m0.name]
        o.visible_shadow = False                                                                              # so thin a rod shaded itself in dots
    for o in [q for q in S.sc.objects if q.name in ('crest', 'seat_walnut', 'seat_ash')]:                      # the arrises of rail and seat, no wider than that, glittered the same way: a duller polish on them
        for sl in o.material_slots:
            m = sl.material
            if m is None or 'dull' in m: continue
            m['dull'] = 1; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
            for nm, op, v in (('Roughness', 'MAXIMUM', .52), ('Specular IOR Level', 'MULTIPLY', .5)):
                i = b.inputs[nm]; n = nt.nodes.new('ShaderNodeMath'); n.operation = op; n.inputs[1].default_value = v
                if i.links: nt.links.new(i.links[0].from_socket, n.inputs[0])
                else: n.inputs[0].default_value = i.default_value
                nt.links.new(n.outputs[0], i)
            made[m.name] = m
    print('NOTE the moon draws its line along', len(O), 'rods,', list(made), flush=True)
# ------------------------------------------------------------------------------------------------- the bench's legs in the snow
def only_the_crown(states):
    """the mark "in the shade" is for the walls of what was pressed into the snow; where the finer pieces round the legs are flat they are lit as the snow beside them"""
    for o, a, b in states:
        k, q = o.data.attributes.get('flat'), o.data.attributes.get('in_shade')
        if k is None or q is None: continue
        n = len(o.data.vertices); v, w = np.empty(n, np.float32), np.empty(n, np.float32); k.data.foreach_get('value', v); q.data.foreach_get('value', w); q.data.foreach_set('value', w * (1 - v))
def joined(o, parts):
    """the pieces become part of the ground `o`: one skin, through which the light in the snow passes"""
    M = [o.data] + [p.data for p in parts]; V, L, st, base, n0 = [], [], [], 0, 0; names = [x.name for x in o.data.attributes if x.data_type == 'FLOAT' and x.domain == 'POINT'] + ['flat']; A = {n: [] for n in names}
    for me in M:
        v = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', v); l = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', l); q = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', q); V.append(v); L.append(l + n0); st.append(q + base)
        for n in names: w = np.zeros(len(me.vertices), np.float32); k = me.attributes.get(n); (k.data.foreach_get('value', w) if k else None); A[n].append(w)
        n0 += len(me.vertices); base += len(me.loops)
    V, L, st = map(np.concatenate, (V, L, st)); new = bpy.data.meshes.new(o.data.name + '_whole'); new.vertices.add(len(V) // 3); new.vertices.foreach_set('co', V); new.loops.add(len(L)); new.loops.foreach_set('vertex_index', L); new.polygons.add(len(st)); new.polygons.foreach_set('loop_start', st); new.update(calc_edges=True); new.polygons.foreach_set('use_smooth', np.ones(len(st), bool)); [new.attributes.new(n, 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(w)) for n, w in A.items()]; slots = [(x.link, x.material) for x in o.material_slots]; [new.materials.append(m) for m in o.data.materials]; o.data = new
    for x, (l, m) in zip(o.material_slots, slots): x.link = l; x.material = m
def crowns(S, r=.0165, high=.0105, reach=.080, n=68, seed=9):
    """a leg that is pressed into the snow pushes up a crown round itself while it goes in, over four frames; and when I square the bench the crown stays where it is, the leg ploughs a short furrow through it and heaps snow up before itself. The ground's own
    snow, one small finished piece for every state, shown while it is true -> those pieces [(object, from, to)]"""
    for d in ('tea',): p = os.path.join(ASSETS, d); sys.path.insert(0, p) if p not in sys.path else None
    import snowon as SN
    from mathutils.bvhtree import BVHTree
    sc = S.sc; f0, f1 = S.range; T = SN._legs(sc, f0, f1); G = [o for o, a, b in S.snow_states]; g0 = G[0]; M = np.array(g0.matrix_world); V = np.empty(len(g0.data.vertices) * 3, np.float32); g0.data.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; q = np.empty(len(g0.data.loops), np.int32); g0.data.loops.foreach_get('vertex_index', q); st, tot = np.empty(len(g0.data.polygons), np.int32), np.empty(len(g0.data.polygons), np.int32); g0.data.polygons.foreach_get('loop_start', st); g0.data.polygons.foreach_get('loop_total', tot); made = []; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    col = g0.users_collection[0]; still = f0 + int(np.nonzero(np.linalg.norm(np.diff(T[:, :, :2], axis=0), axis=2).max(1) > .0003)[0].max()) + 2; first = min((a for o, a, b in S.snow_states if a > still), default=f1 + 60); done = []
    for k in range(4):
        P = T[:, k]; down = int(np.argmax(P[:, 2] < P[:, 2].min() + .004)); way_ = [P[down, :2]]; states = [(f0 + down - 1 + i, .0 + a, 1) for i, a in enumerate((.0, .30, .62, .86, 1.0))]                      # (from which frame, how high, how much of its way the leg has gone)
        for i in range(down + 1, len(P)):
            if np.linalg.norm(P[i, :2] - way_[-1]) > .0006: way_.append(P[i, :2]); states.append((f0 + i, 1.0, len(way_)))
        W = np.array(way_); c = (W.min(0) + W.max(0)) / 2; near = np.linalg.norm(V[:, :2] - c, axis=1) < reach * 1.7; F_ = [[q[a + j] for j in range(b)] for a, b in zip(st, tot) if near[q[a]]]; u = sorted({i for f in F_ for i in f}); re = {i: j for j, i in enumerate(u)}; tree = BVHTree.FromPolygons([Vector(V[i]) for i in u], [[re[i] for i in f] for f in F_]); x = np.linspace(-reach, reach, n); X, Y = np.meshgrid(c[0] + x, c[1] + x, indexing='ij')
        hit = lambda a, b: (lambda h: h[0].z if h[0] is not None else 0.0)(tree.ray_cast(Vector((a, b, 1.0)), Vector((0, 0, -1)), 3.0)); floor = np.array([hit(a, b) for a, b in zip(X.ravel(), Y.ravel())]).reshape(n, n); ed = np.maximum(np.abs(X - c[0]), np.abs(Y - c[1])); idx = np.arange(n * n).reshape(n, n); Q = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4); lob = np.clip(1 + .70 * SN._n2(X, Y, 26, seed + k) + .30 * SN._n2(X, Y, 80, seed + 5 + k), .50, 1.45); rough = SN._n2(X, Y, 260, seed + 9 + k)
        for i, (a, up, m) in enumerate(states):
            w = W[:m]; D = np.full((n, n), 9.0)
            for p0, p1 in zip(w[:-1] if m > 1 else w, w[1:] if m > 1 else w): e = p1 - p0; L2 = max(e @ e, 1e-12); t = np.clip(((X - p0[0]) * e[0] + (Y - p0[1]) * e[1]) / L2, 0, 1); D = np.minimum(D, np.hypot(X - p0[0] - t * e[0], Y - p0[1] - t * e[1]))
            go = w[-1] - w[0]; L = np.linalg.norm(go); ahead = np.clip(((X - w[-1][0]) * go[0] + (Y - w[-1][1]) * go[1]) / max(L, 1e-6) / np.maximum(np.hypot(X - w[-1][0], Y - w[-1][1]), 1e-6), 0, 1) if L > .002 else 0 * X; e = D - r - .0045
            rim = np.exp(-(e / np.where(e < 0, .0065, .0185)) ** 2) * lob * high * (1 + .4 * min(1.0, L / .02) * ahead ** 2) + rough * .0011 * np.exp(-((e - .004) / .014) ** 2); pit = 1 - ss(r - .0045, r + .0005, D); z = floor + up * (rim * (1 - pit) - .0095 * pit) - .0014 * ss(reach * .80, reach, ed); me = bpy.data.meshes.new(f'snow_path_crown_{k + 1}_{i:02d}'); me.from_pydata(np.stack([X, Y, z], -1).reshape(-1, 3).tolist(), [], Q.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); [me.attributes.new(nm, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32).ravel()) for nm, v in (('trod', 0 * X), ('dirt', 0 * X), ('press', up * pit * .8), ('flat', 1 - np.clip(up * np.abs(rim * (1 - pit) - .0095 * pit) / .004, 0, 1)))]; [me.materials.append(mt) for mt in list(g0.data.materials)[:1]]; o = bpy.data.objects.new(me.name, me); col.objects.link(o)
            if g0.material_slots: o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = g0.material_slots[0].material
            b = states[i + 1][0] if i + 1 < len(states) else first; a_ = f0 - 60 if i == 0 else a
            for f, hid in ((a_ - 1, True), (a_, False), (b, True)): o.hide_render = o.hide_viewport = hid; o.keyframe_insert('hide_render', frame=f); o.keyframe_insert('hide_viewport', frame=f)
            made.append((o, a_, b))
        done.append(o)
        for g in {o.data.name: o for o in G}.values():                                                       # the ground gives way under them, else it would fill the furrow
            N = np.empty(len(g.data.vertices) * 3, np.float32); g.data.vertices.foreach_get('co', N); N = N.reshape(-1, 3); d = np.maximum(np.abs(N[:, 0] - c[0]), np.abs(N[:, 1] - c[1])); N[:, 2] -= .018 * (1 - ss(reach * .62, reach * .86, d)); g.data.vertices.foreach_set('co', N.ravel()); g.data.update()
        print('NOTE leg', k + 1, 'touches the snow at', f0 + down, 'and is moved', round(float(np.linalg.norm(np.diff(W, axis=0), axis=1).sum()) * 1000) if len(W) > 1 else 0, 'mm until', states[-1][0], len(states), 'states', flush=True)
    for g, a, b in S.snow_states:
        if a >= first: joined(g, done)                                                                         # from my first step on
    print('NOTE the crowns belong to the ground from frame', first, 'on;', [(a, len(g.data.polygons)) for g, a, b in S.snow_states], flush=True)
    return made
