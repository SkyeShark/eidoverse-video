"""the last shot, inside Blender: the ghost, the falling star, a little snow, and where the letters stand on their beam"""
from bl import *; from mathutils import Matrix, Vector
SUN = (-.34, -.94, .01)                                                                     # where the sun of the last shot stands, seen from the crystal (film/real.py lays that light)
def materials():
    D = {}
    # ice, thin and bright. It is a whole surface, never see-through: EEVEE's depth of field and motion blur read one depth a pixel, and a transparent crystal
    # would be blurred with the hill behind it. NOTHING IN IT IS TRACED: a mirror on forms of a pixel's size is a different picture in every sample and boils. Instead the crystal is
    # made of facets of 0.9 mm (three pixels) and 1.5 mm, each with one direction of its own that belongs to the crystal. What a facet shows is reckoned from its direction: the sky, the low sun and
    # the snow it mirrors, the blurred hillside that shines through it, bent. So it glitters like cut ice, and while crystal, camera and sun stand still, not one spark moves.
    # Rims and ribs are frosted, white, and lit like everything else
    n = NB('title_ice'); u = n.sep(n.uv('UVMap')); p = n.obj(); V_ = n.v('NORMALIZE', n.geo('Incoming')); N_ = n.v('NORMALIZE', n.geo('Normal')); L_ = lambda c, k: n.v('SCALE', c, scale=k)
    def facet(scale, tilt, shift):
        q = n.new('ShaderNodeTexVoronoi', feature='F1'); n.put(q.inputs['Vector'], n.v('ADD', p, shift)); n.put(q.inputs['Scale'], scale); vt = n.new('ShaderNodeVectorTransform', vector_type='VECTOR', convert_from='OBJECT', convert_to='WORLD'); n.put(vt.inputs[0], L_(n.v('SUBTRACT', q.outputs['Color'], (.5, .5, .5)), 2.0)); return n.v('NORMALIZE', n.v('ADD', N_, L_(vt.outputs[0], tilt)))
    def air(d):
        """what a facet mirrors: snow below, sky above, warmer and brighter toward the sun, the sun"""
        up = n.sep(d)[2]; s_ = n.f('MAXIMUM', n.v('DOT_PRODUCT', d, SUN), 0.0); e = n.mix(n.ss(-.10, .06, up), (.27, .27, .33), n.mix(n.ss(-.02, .65, up), (.46, .38, .37), (.17, .24, .38)))
        e = n.v('ADD', e, L_((1.0, .56, .27), n.mul(n.f('POWER', s_, 7.0), .85))); return n.v('ADD', e, L_((1.0, .82, .60), n.mul(n.ss(.950, .988, s_), 5.0)))
    def hill(d): return n.mix(n.ss(.43, .57, n.noise(d, 3.4, 1)), (.030, .034, .018), (.52, .43, .38))
    def glass(nf):
        k = n.f('ABSOLUTE', n.v('DOT_PRODUCT', nf, V_)); r_ = n.v('SUBTRACT', L_(nf, n.mul(k, 2.0)), V_); d = n.v('NORMALIZE', n.v('SUBTRACT', L_(V_, -1.0), L_(n.v('SUBTRACT', nf, L_(V_, k)), .55))); fr = n.add(.34, n.mul(n.f('POWER', n.sub(1.0, k), 3.0), .9)); return n.mix(fr, hill(d), air(r_))
    e = n.v('ADD', L_(glass(facet(1150.0, .66, (0, 0, 0))), .62), L_(glass(facet(660.0, .42, (.031, .017, .023))), .38)); frost = n.f('MINIMUM', n.add(n.mul(n.f('POWER', u[0], .8), .52), n.mul(n.ss(.50, .72, n.noise(p, 420, 2)), .16)), .72)
    a = n.new('ShaderNodeBsdfDiffuse'); n.put(a.inputs[0], n.mix(frost, (.30, .34, .40), (.90, .92, .96))); em = n.new('ShaderNodeEmission'); n.put(em.inputs[0], e); gw = n.new('ShaderNodeValue', name='GLOW', label='GLOW'); gw.outputs[0].default_value = 1.0; n.put(em.inputs[1], n.mul(gw.outputs[0], n.sub(1.0, frost)))
    tr = n.new('ShaderNodeBsdfTranslucent'); n.put(tr.inputs[0], (.80, .88, .98)); body = n.shmix(n.mixf(frost, .30, .85), n.shmix(.5, a.outputs[0], tr.outputs[0]), a.outputs[0]); ad = n.new('ShaderNodeAddShader'); n.L.new(n.shmix(n.mixf(frost, .30, .92), n.new('ShaderNodeEmission').outputs[0], body), ad.inputs[0]); n.L.new(em.outputs[0], ad.inputs[1])
    for q in n.t.nodes:
        if q.type == 'EMISSION' and not q.inputs[0].is_linked: q.inputs[1].default_value = 0.0                      # (the clear part gives back less light of its own: it shows what is behind and around it)
    m = n.out(ad.outputs[0]); m.surface_render_method = 'DITHERED'; m.use_transparent_shadow = False; m['flat'] = (.62, .74, .85, 0.); D['ice'] = m
    n = NB('title_snow'); p = n.obj(); a = n.noise(p, 900, 2); b = n.noise(p, 420, 3); sp = n.ss(.86, .93, n.vor(p, 1700, out=0)); m = n.out(n.bsdf(Base_Color=n.mix(b, (.80, .85, .92), (.90, .93, .97)), Roughness=n.mixf(sp, .72, .42), Normal=n.bump(n.add(a, b), .00028, .8), Subsurface_Weight=.35, Subsurface_Radius=(.9, 1.0, 1.15), Subsurface_Scale=.0022)); m['flat'] = (.78, .83, .90, 0.); D['snow'] = m
    return D
def build(root, col, X, mesh_object):
    X.update(np.load(os.path.join(ROOT, 'sim', 'x2.npz'))); mats = materials()
    g = ghost_object(os.path.join(ROOT, 'sim', 'g2.npz'), 'ghost_title', col, False); g.parent = root; hide(g, [(6145, True), (6162, False)]); nt = next(m for m in g.data.materials if m.name.startswith('ghost_eye')).node_tree; lv = nt.nodes['GLINT'].outputs[0]
    for f, v in zip(X['glint|f'].tolist(), X['glint|v'].tolist()): lv.default_value = v; lv.keyframe_insert('default_value', frame=f)          # the point of light in its eyes
    set_interp(nt, 'LINEAR')
    st = mesh_object('title_star', 'star', mats, col); st.parent = root; st.rotation_mode = 'QUATERNION'; pq = None; F = X['star|f'].tolist()
    for f, Mx in zip(F, X['star|M'].tolist()):
        l, q, s = Matrix(Mx).decompose()
        if pq and pq.dot(q) < 0: q.negate()
        pq = q; st.location, st.rotation_quaternion = l, q; st.keyframe_insert('location', frame=f); st.keyframe_insert('rotation_quaternion', frame=f)
    set_interp(st, 'LINEAR'); hide(st, [(6145, True), (F[0], False)])
    sn = mesh_object('title_snow', 'snow', mats, col); sn.parent = root
    V, Fq, gf = X['grains|V'], X['grains|F'], X['grains|f'].tolist(); me = bpy.data.meshes.new('title_grains'); me.from_pydata(V[0].tolist(), [], [tuple(f[:3]) for f in Fq.tolist()]); me.materials.append(mats['ice']); me.uv_layers.new(name='UVMap'); gr = link(bpy.data.objects.new('title_grains', me), col); gr.parent = root; gr.shape_key_add(name='Basis', from_mix=False)
    for k in range(1, len(V)): kb = gr.shape_key_add(name=f'f{gf[k]}', from_mix=False); kb.data.foreach_set('co', V[k].ravel()); kb.interpolation = 'KEY_LINEAR'
    K = me.shape_keys; K.use_relative = False; at = [q.frame for q in K.key_blocks]
    for k in (0, len(V) - 1): K.eval_time = at[k]; K.keyframe_insert('eval_time', frame=gf[k])
    set_interp(K, 'LINEAR'); hide(gr, [(6145, True), (gf[0], False)])
    import beam; beam.lay(coll('TITLE_LETTER_STANDINS'))                                                          # the film's own beam and letters, to see the thing whole
    for ch in X['letters'].tolist():
        at = X[f'at|{ch}'].tolist(); e = link(bpy.data.objects.new(f'place_{ch}', None), col); e.location = at; e.parent = root; e.empty_display_size = .02; e['size_mm'] = [float(q) for q in X[f'size|{ch}']]
    e = link(bpy.data.objects.new('place_star', None), col); e.location = X['star|M'][-1][:3, 3].tolist(); e.parent = root; e.empty_display_size = .0225; return g
def hide(o, keys):
    for f, h in keys: o.hide_render = o.hide_viewport = h; o.keyframe_insert('hide_render', frame=f); o.keyframe_insert('hide_viewport', frame=f)
    set_interp(o, 'CONSTANT', 'hide')
