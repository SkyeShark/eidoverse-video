"""the Blender side: node helper, materials, and the ghost as one mesh with a keyed shape per pose"""
import bpy, os, sys, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); G = os.path.abspath(os.path.join(ROOT, '..', '..')); LIB = os.path.abspath(os.path.join(G, '..', '..', 'eidoverse', 'assets', 'cache', 'textures'))
for p in (os.path.join(G, '..', '..'), HERE, os.path.join(G, 'film')):
    if p not in sys.path: sys.path.insert(0, p)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
fr = lambda t: int(round(1 + 24 * t))

class NB:
    """nodes in a line of python. n = NB(material); every method gives back a socket"""
    def __init__(s, name=None, tree=None):
        if tree is None:
            s.m = bpy.data.materials.new(name); s.m.use_nodes = True; tree = s.m.node_tree
        s.t = tree; s.t.nodes.clear(); s.L = s.t.links
    def new(s, kind, **kw):
        n = s.t.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def put(s, sock, v):
        if v is None: return
        if isinstance(v, bpy.types.NodeSocket): s.L.new(v, sock)
        elif isinstance(v, (tuple, list)) and sock.type == 'RGBA' and len(v) == 3: sock.default_value = (*v, 1)
        else: sock.default_value = v
    def f(s, op, a, b=None, c=None, clamp=False):
        n = s.new('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)): s.put(n.inputs[i], v)
        return n.outputs[0]
    add = lambda s, a, b: s.f('ADD', a, b)
    sub = lambda s, a, b: s.f('SUBTRACT', a, b)
    mul = lambda s, a, b: s.f('MULTIPLY', a, b)
    def v(s, op, a, b=None, scale=None):
        n = s.new('ShaderNodeVectorMath', operation=op); s.put(n.inputs[0], a)
        if b is not None: s.put(n.inputs[1], b)
        if scale is not None: s.put(n.inputs['Scale'], scale)
        return n.outputs[1] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else n.outputs[0]
    def ss(s, a, b, x): n = s.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP', clamp=True); s.put(n.inputs[0], x); s.put(n.inputs[1], a); s.put(n.inputs[2], b); return n.outputs[0]
    def lin(s, x, a, b, c=0.0, d=1.0): n = s.new('ShaderNodeMapRange', clamp=True); s.put(n.inputs[0], x); s.put(n.inputs[1], a); s.put(n.inputs[2], b); s.put(n.inputs[3], c); s.put(n.inputs[4], d); return n.outputs[0]
    def mix(s, k, a, b, mode='MIX'):
        n = s.new('ShaderNodeMix', data_type='RGBA', blend_type=mode, clamp_factor=True); s.put(n.inputs[0], k); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def mixf(s, k, a, b): n = s.new('ShaderNodeMix', data_type='FLOAT', clamp_factor=True); s.put(n.inputs[0], k); s.put(n.inputs[2], a); s.put(n.inputs[3], b); return n.outputs[0]
    def noise(s, vec, scale, detail=4, rough=.55, dist=0.0, kind='FBM', dim='3D', w=None):
        n = s.new('ShaderNodeTexNoise', noise_dimensions=dim, noise_type=kind); s.put(n.inputs['Vector'], vec) if dim != '1D' else None; s.put(n.inputs['Scale'], scale); n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist
        if w is not None: s.put(n.inputs['W'], w)
        return n.outputs[0]
    def vor(s, vec, scale, feature='F1', out=0, rand=1.0): n = s.new('ShaderNodeTexVoronoi', feature=feature); s.put(n.inputs['Vector'], vec); s.put(n.inputs['Scale'], scale); n.inputs['Randomness'].default_value = rand; return n.outputs[out]
    def img(s, path, vec=None, data=True, proj='FLAT', blend=.25, ext='REPEAT'):
        im = bpy.data.images.load(path, check_existing=True); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; n = s.new('ShaderNodeTexImage', image=im, projection=proj, extension=ext); n.projection_blend = blend; s.put(n.inputs[0], vec) if vec is not None else None; return n.outputs[0]
    def sep(s, v): n = s.new('ShaderNodeSeparateXYZ'); s.put(n.inputs[0], v); return n.outputs
    def comb(s, x=0.0, y=0.0, z=0.0): n = s.new('ShaderNodeCombineXYZ'); [s.put(n.inputs[i], q) for i, q in enumerate((x, y, z))]; return n.outputs[0]
    def attr(s, name, out='Fac'): n = s.new('ShaderNodeAttribute', attribute_name=name); return n.outputs[out]
    def uv(s, name=None): n = s.new('ShaderNodeUVMap'); n.uv_map = name or ''; return n.outputs[0]
    def geo(s, out): return s.new('ShaderNodeNewGeometry').outputs[out]
    def obj(s): return s.new('ShaderNodeTexCoord').outputs['Object']
    def nmap(s, col, k=1.0): n = s.new('ShaderNodeNormalMap'); s.put(n.inputs[0], k); s.put(n.inputs[1], col); return n.outputs[0]
    def bump(s, h, dist, k=1.0, normal=None): n = s.new('ShaderNodeBump'); s.put(n.inputs['Strength'], k); s.put(n.inputs['Distance'], dist); s.put(n.inputs['Height'], h); s.put(n.inputs['Normal'], normal) if normal is not None else None; return n.outputs[0]
    def bsdf(s, **kw):
        n = s.new('ShaderNodeBsdfPrincipled')
        for k, v in kw.items(): s.put(n.inputs[k.replace('_', ' ')], v)
        return n.outputs[0]
    def shmix(s, k, a, b): n = s.new('ShaderNodeMixShader'); s.put(n.inputs[0], k); s.put(n.inputs[1], a); s.put(n.inputs[2], b); return n.outputs[0]
    def out(s, surf, thick=None, disp=None):
        n = s.new('ShaderNodeOutputMaterial'); s.L.new(surf, n.inputs[0]); s.put(n.inputs['Thickness'], thick) if thick is not None else None; s.put(n.inputs['Displacement'], disp) if disp is not None else None; return s.m

T = lambda f: os.path.join(ROOT, 'tex', f)
def sheer(n, base, normal, light, rough=.92, through=.42, inside=.05, sheen=.10, tint=(1.0, .93, .80)):
    """thin cloth: scatters on this side, glows from the other. Its shadow is whole: to let a part of the light through, EEVEE leaves out shadow points by chance, and the shadow turns to
    sand. The light that wanders about inside the tent is a faint even glow on the cloth's inner side instead (inside: the dial INSIDE)"""
    a = n.bsdf(Base_Color=base, Roughness=rough, Normal=normal, Sheen_Weight=sheen, Sheen_Roughness=.45, Specular_IOR_Level=.18); tl = n.new('ShaderNodeBsdfTranslucent'); n.put(tl.inputs[0], n.mix(1.0, n.mix(1.0, base, (*[c for c in tint],), 'MULTIPLY'), light, 'MULTIPLY')); n.put(tl.inputs[1], normal)
    sh = n.shmix(through, a, tl.outputs[0]); v = n.new('ShaderNodeValue', name='INSIDE', label='INSIDE'); v.outputs[0].default_value = inside; em = n.new('ShaderNodeEmission'); n.put(em.inputs[0], n.mix(1.0, base, (1.0, .66, .36), 'MULTIPLY')); n.put(em.inputs[1], n.mul(v.outputs[0], n.geo('Backfacing'))); ad = n.new('ShaderNodeAddShader'); n.L.new(sh, ad.inputs[0]); n.L.new(em.outputs[0], ad.inputs[1]); m = n.out(ad.outputs[0], thick=0.0); m.surface_render_method = 'DITHERED'; m.use_transparent_shadow = False
    if hasattr(m, 'thickness_mode'): m.thickness_mode = 'SLAB'
    return m
def eye_material(painted):
    """a black glass button. As clear glass it carried the whole room, and where a bright thing fell on its rim the eye looked bitten: so it gives back less than one part in a hundred, and only the lamp stays a point
    of light in it. painted: under the low sun of the last shot that point was so bright that every movement drew it out into a white scratch. There it is painted on the button, small and soft, and the dial GLINT lets it fade while the ghost flies"""
    n = NB('ghost_eye'); d = n.new('ShaderNodeBsdfDiffuse'); n.put(d.inputs[0], (.0052, .0046, .0050)); g = n.new('ShaderNodeBsdfAnisotropic'); n.put(g.inputs['Color'], (.012, .012, .012) if painted else (.0075, .0075, .0075)); g.inputs["Roughness"].default_value = .55 if painted else .11; a = n.new('ShaderNodeAddShader'); n.L.new(d.outputs[0], a.inputs[0]); n.L.new(g.outputs[0], a.inputs[1]); s_ = a.outputs[0]
    if painted:
        u = n.sep(n.uv('UVMap')); x, y = n.mul(n.sub(u[0], .5 - .26 / 2), 2 * .61), n.mul(n.sub(u[1], .5 + .30 / 2), 2.0); r = n.f('SQRT', n.add(n.mul(x, x), n.mul(y, y))); k = n.new('ShaderNodeValue', name='GLINT', label='GLINT'); k.outputs[0].default_value = 1.0
        e = n.new('ShaderNodeEmission'); n.put(e.inputs[0], (1.0, .87, .72)); n.put(e.inputs[1], n.mul(k.outputs[0], n.mul(n.ss(.22, .04, r), .72))); b = n.new('ShaderNodeAddShader'); n.L.new(s_, b.inputs[0]); n.L.new(e.outputs[0], b.inputs[1]); s_ = b.outputs[0]
    m = n.out(s_); m['flat'] = (.012, .011, .012, 0.); return m
def ghost_materials(painted=False):
    M = []
    for hem in (False, True):
        n = NB('ghost_hem' if hem else 'ghost_linen'); uv = n.uv('UVMap'); col = n.img(T('linen_color.png'), uv, False); nm = n.img(T('linen_normal.png'), uv); li = n.sep(n.img(T('linen_light.png'), uv))[0]; li = n.mul(li, 2.25)
        if hem: col = n.mix(1.0, col, (.93, .90, .86), 'MULTIPLY')
        M.append(sheer(n, col, n.nmap(nm, .52), li, through=.14 if hem else .37, inside=0. if hem else .05)); M[-1]['flat'] = (.85, .80, .70, 0.)
    def yarn(name, col, col2, twist=9.0):
        n = NB(name); u = n.sep(n.uv('UVMap')); w = n.f('SINE', n.mul(n.add(n.mul(u[0], twist), n.mul(u[1], 2.0)), math.pi)); h = n.add(n.mul(w, .5), .5); nz = n.noise(n.obj(), 2600, 2); c = n.mix(n.mul(n.sub(1.0, h), .55), col, col2); c = n.mix(n.lin(nz, .3, .75, 0, .35), c, col2); m = n.out(n.bsdf(Base_Color=c, Roughness=.72, Normal=n.bump(h, .00006, .8), Sheen_Weight=.15, Specular_IOR_Level=.3)); m['flat'] = (*col, 0.); return m
    M += [yarn('ghost_thread', (.42, .30, .18), (.25, .165, .095), 4.0), yarn('ghost_darn_blue', (.30, .405, .47), (.17, .245, .31)), yarn('ghost_darn_cream', (.74, .66, .52), (.52, .44, .32))]
    M.append(eye_material(painted)); return M
def fuzz(ob, every=.12, seed=4):
    """the down that old linen grows: short fibres standing off the surface, the same ones on every pose"""
    q = np.random.default_rng(seed); src = bpy.data.collections.new('ghost_fibres'); n = NB('ghost_fibre'); a = n.new('ShaderNodeBsdfDiffuse'); n.put(a.inputs[0], (.90, .87, .80)); b = n.new('ShaderNodeBsdfTranslucent'); n.put(b.inputs[0], (.92, .86, .74)); tr = n.new('ShaderNodeBsdfTransparent'); lp = n.new('ShaderNodeLightPath'); m = n.out(n.shmix(lp.outputs['Is Shadow Ray'], n.shmix(.55, a.outputs[0], b.outputs[0]), tr.outputs[0])); m.surface_render_method = 'DITHERED'; m.use_transparent_shadow = True; m['flat'] = (.85, .8, .7, 0.)                     # (thinner than any shadow map is fine: a fibre's shadow would be a speck)
    for k in range(7):
        t = np.linspace(0, 1, 7); w = q.uniform(2, 5); P = np.stack([.42 * t * q.uniform(.4, 1.5) + .10 * np.sin(w * t + q.uniform(0, 6)) * t, .14 * np.sin(w * 1.3 * t + q.uniform(0, 6)) * t, t - .35 * t * t * q.uniform(.2, 1.2)], 1) * .001; r = .0000085; V, F = [], []
        for i, p_ in enumerate(P): V += [tuple(p_ + r * (1 - .6 * t[i]) * np.array([math.cos(c), math.sin(c), 0])) for c in (0, 2.09, 4.19)]
        for i in range(6): F += [(i * 3 + j, i * 3 + (j + 1) % 3, i * 3 + 3 + (j + 1) % 3, i * 3 + 3 + j) for j in range(3)]
        me = bpy.data.meshes.new(f'ghost_fibre{k}'); me.from_pydata(V, [], F); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True] * len(F)); src.objects.link(bpy.data.objects.new(f'ghost_fibre{k}', me))
    g = bpy.data.node_groups.new('ghost_fuzz', 'GeometryNodeTree'); g.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); g.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); N = lambda k, **kw: (lambda x: ([setattr(x, a, b) for a, b in kw.items()], x)[1])(g.nodes.new(k)); L = g.links.new; gi, go = N('NodeGroupInput'), N('NodeGroupOutput'); rnd = N('FunctionNodeRandomValue', data_type='BOOLEAN'); rnd.inputs['Probability'].default_value = every; rnd.inputs['Seed'].default_value = seed; mi = N('GeometryNodeInputMaterialIndex'); cmp = N('FunctionNodeCompare', data_type='INT', operation='LESS_THAN'); L(mi.outputs[0], cmp.inputs[0]); cmp.inputs[1].default_value = 2; an = N('FunctionNodeBooleanMath', operation='AND'); L([o for o in rnd.outputs if o.type == 'BOOLEAN'][0], an.inputs[0]); L(cmp.outputs[0], an.inputs[1])
    cap = N('GeometryNodeCaptureAttribute', domain='FACE'); cap.capture_items.new('VECTOR', 'nrm'); L(gi.outputs[0], cap.inputs[0]); L(N('GeometryNodeInputNormal').outputs[0], cap.inputs[1]); mp = N('GeometryNodeMeshToPoints', mode='FACES'); L(cap.outputs[0], mp.inputs[0]); L(an.outputs[0], mp.inputs['Selection']); ci = N('GeometryNodeCollectionInfo'); ci.inputs[0].default_value = src; ci.inputs['Separate Children'].default_value = True; ip = N('GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value = True; L(mp.outputs[0], ip.inputs[0]); L(ci.outputs[0], ip.inputs['Instance'])
    al = N('FunctionNodeAlignRotationToVector', axis='Z'); L(cap.outputs[1], al.inputs['Vector']); rv = N('FunctionNodeRandomValue', data_type='FLOAT_VECTOR'); rv.inputs[0].default_value = (-1.25, -1.25, -3.1416); rv.inputs[1].default_value = (1.25, 1.25, 3.1416); er = N('FunctionNodeEulerToRotation'); L(rv.outputs[0], er.inputs[0]); rr = N('FunctionNodeRotateRotation', rotation_space='LOCAL'); L(al.outputs[0], rr.inputs[0]); L(er.outputs[0], rr.inputs[1]); L(rr.outputs[0], ip.inputs['Rotation']); sc = N('FunctionNodeRandomValue', data_type='FLOAT'); [setattr(i, 'default_value', v) for i, v in zip([i for i in sc.inputs if i.type == 'VALUE' and i.name in ('Min', 'Max')], (.18, 1.05))]; pw = N('ShaderNodeMath', operation='POWER'); L([o for o in sc.outputs if o.type == 'VALUE'][0], pw.inputs[0]); pw.inputs[1].default_value = 2.0; L(pw.outputs[0], ip.inputs['Scale']); jn = N('GeometryNodeJoinGeometry'); rz = N("GeometryNodeRealizeInstances"); L(ip.outputs[0], rz.inputs[0]); L(gi.outputs[0], jn.inputs[0]); L(rz.outputs[0], jn.inputs[0]); L(jn.outputs[0], go.inputs[0]); md = ob.modifiers.new('fuzz', 'NODES'); md.node_group = g; md.show_viewport = False; return md
def link(o, col): col.objects.link(o); return o
def coll(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name); p = parent or bpy.context.scene.collection
    if c.name not in [q.name for q in p.children]: p.children.link(c)
    return c
def set_interp(idb, how, path=None):
    ad = idb.animation_data
    if not ad or not ad.action: return
    for la in ad.action.layers:
        for st in la.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    if path and path not in fc.data_path: continue
                    for k in fc.keyframe_points: k.interpolation = how
def ghost_object(npz, name, col, step, levels=1):
    """the ghost, one mesh; its shape is keyed by the shape keys' evaluation time. step True: poses hold"""
    D = np.load(npz); V, F, M, UV, frames = D['V'], D['F'], D['M'], D['UV'], D['frames']; me = bpy.data.meshes.new(name); tri = F[:, 2] == F[:, 3]; faces = [tuple(f[:3]) if t else tuple(f) for f, t in zip(F.tolist(), tri)]; me.from_pydata(V[0].tolist(), [], faces); me.validate(verbose=False); uvl = me.uv_layers.new(name='UVMap'); lu = np.concatenate([u[:3] if t else u for u, t in zip(UV, tri)]) if tri.any() else UV.reshape(-1, 2); uvl.data.foreach_set('uv', lu.astype(np.float32).ravel()); me.polygons.foreach_set('material_index', M.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.update()
    for m in ghost_materials(painted=not step): me.materials.append(m)
    ob = link(bpy.data.objects.new(name, me), col); ob.shape_key_add(name='Basis', from_mix=False)
    for k in range(1, len(V)): kb = ob.shape_key_add(name=f'f{int(frames[k])}', from_mix=False); kb.data.foreach_set('co', V[k].ravel()); kb.interpolation = 'KEY_LINEAR'
    K = me.shape_keys; K.use_relative = False; K.key_blocks[0].interpolation = 'KEY_LINEAR'; at = [kb.frame for kb in K.key_blocks]
    for k, f in enumerate(frames):
        K.eval_time = at[k]
        if step or k in (0, len(V) - 1): K.keyframe_insert('eval_time', frame=int(f))
    set_interp(K, 'CONSTANT' if step else 'LINEAR'); s = ob.modifiers.new('smooth', 'SUBSURF'); s.levels = 0; s.render_levels = levels; s.boundary_smooth = 'PRESERVE_CORNERS'; fuzz(ob); return ob
