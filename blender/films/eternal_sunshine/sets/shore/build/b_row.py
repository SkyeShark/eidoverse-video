"""THE ROW OF i: thin iron posts in the still pool behind the bar; over each, touching nothing, a globe of milk glass as big as a head -> parts/row.blend, collection `i_row`
i_globe_00 .. i_globe_30 (property `level`), i_halo_.., i_light_.., i_posts (one mesh), pool_mirror (a plane that mirrors the pool exactly; used when shore.mirror is on)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import ground as G
HIGH = 1.50; GAP = .095; RG = .118                                                                        # post over the water, the gap, the globe
def globe_z(): return G.STILL + HIGH + GAP + RG
def m_post():
    """wrought iron that has stood in the sea: dark, scaled, rust running down, weed and barnacles where the water stands"""
    from b_house import geo, bump, principled
    m, N, o = material('i_iron'); P, Nn = geo(N); z = N.sep(P)[2]; a = N.noise(P * (1.0, 1.0, .5), 14.0, 5.0, .65); b = N.noise(P, 90.0, 3.0, .65); r = N.ss(.50, .62, a); c = N.mix(N.xyz(.030, .031, .033), N.mix((.085, .034, .015), (.20, .085, .034), b), r); wet = N.ss(G.STILL + .30, G.STILL + .02, z + (a - .5) * .25); weed = N.ss(G.STILL + .11, G.STILL - .02, z + (a - .5) * .14); c = N.mix(c, c * .5, wet); c = N.mix(c, N.mix((.014, .022, .008), (.040, .050, .016), b), weed * .9)
    principled(N, o, c, N.mix(N.mix(.62, .85, r), .25, wet), bump(N, a * .6 + b * .4, .0022), metal=(1.0 - r) * (1.0 - weed) * .8, spec=.4); return m
def m_milk():
    """milk glass with a lamp in it: even, a little warmer and dimmer toward its rim; white and cold when it is out"""
    from b_house import geo, bump, principled
    m, N, o = material('i_milk'); P, Nn = geo(N); L = N.attr('level', 'OBJECT'); g = N.node('ShaderNodeNewGeometry'); f = N.sat(N.dot(E(N, g.outputs['Incoming'], True), Nn)); a = N.noise(P, 30.0, 3.0, .6); core = N.mix(.30, 1.0, N.m('POWER', f, .75)); col = N.mix((1.0, .64, .33), (1.0, .89, .70), N.ss(.0, .75, f)); low = N.ss(-.9, .2, N.sep(Nn)[2], .86, 1.0)
    from b_ground import finish
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], N.xyz(.80, .81, .79) * (a * .08 + .94)); b.inputs['Roughness'].default_value = .14; N.put(b.inputs['Emission Color'], col * (L * core * low * 2.7)); b.inputs['Emission Strength'].default_value = 1.0; t = N.node('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (.92, .90, .85, 1); mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], .46 * (1.0 - L)); N.t.links.new(b.outputs[0], mx.inputs[1]); N.t.links.new(t.outputs[0], mx.inputs[2]); finish(N, o, mx.outputs[0]); return m
def m_halo():
    m, N, o = material('i_halo'); tc = N.node('ShaderNodeTexCoord'); P = E(N, tc.outputs['Object'], True); q = N.node('ShaderNodeNewGeometry'); vt = N.node('ShaderNodeVectorTransform', vector_type='VECTOR', convert_from='WORLD', convert_to='OBJECT'); N.t.links.new(q.outputs['Incoming'], vt.inputs[0]); v = N.norm(E(N, vt.outputs[0], True)); al = N.dot(P, v); h = N.sqrt(N.mx(N.dot(P, P) - al * al, 0.0)); em = N.node('ShaderNodeEmission'); em.inputs[0].default_value = (1.0, .74, .44, 1); L = N.attr('level', 'OBJECT'); f = N.ss(1.0, .0, h); D = E(N, N.node('ShaderNodeCameraData').outputs['View Distance']); N.put(em.inputs[1], f * f / (h * 5.0 + .22) * L * .060 * N.exp(D / N.prm('sh_hzl') * -1.0) * (1.0 - E(N, q.outputs['Backfacing']))); tr = N.node('ShaderNodeBsdfTransparent'); ad = N.node('ShaderNodeAddShader'); N.t.links.new(em.outputs[0], ad.inputs[0]); N.t.links.new(tr.outputs[0], ad.inputs[1]); N.t.links.new(ad.outputs[0], o.inputs['Surface']); m.surface_render_method = 'BLENDED'; m.use_transparent_shadow = False; return m
def ball(name, mat, col, ru=36, rv=20):
    a = np.linspace(-math.pi / 2 + .02, math.pi / 2 - .02, rv + 1); u = np.arange(ru) / ru * 2 * math.pi; V = [(math.cos(p) * math.cos(q), math.cos(p) * math.sin(q), math.sin(p)) for p in a for q in u]; F = [[i * ru + j, i * ru + (j + 1) % ru, (i + 1) * ru + (j + 1) % ru, (i + 1) * ru + j] for i in range(rv) for j in range(ru)]; q = len(V); V += [(0, 0, -1), (0, 0, 1)]; F += [[q, (j + 1) % ru, j, j] for j in range(ru)] + [[q + 1, rv * ru + j, rv * ru + (j + 1) % ru, rv * ru + (j + 1) % ru] for j in range(ru)]; return mesh_np(name, V, F, mat=mat, col=col)
def build():
    import b_ground
    from b_house import Bag
    sc = reset(); b_ground.air_group(); col = collection('i_row'); mm, mh = m_milk(), m_halo(); r = np.random.RandomState(12); B = Bag(); me_g = me_h = None
    for k, x in enumerate(G.ROW):
        y = float(G.row_y(x)) + r.normal(0, .06); z0 = float(G.land(x, y)); lean = r.normal(0, .007, 2); t = G.STILL + HIGH + r.normal(0, .012); H = np.array([z0 - .15, G.STILL - .05, G.STILL + .02, G.STILL + .4, G.STILL + .9, t - .050, t - .046, t - .030, t - .026, t - .004, t, t + .0005]); R_ = np.array([.030, .029, .028, .0255, .0240, .0225, .0300, .0300, .0230, .0230, .0205, .0004]) * .76; n = 16; an = np.arange(n) / n * 2 * math.pi
        V = [(x + lean[0] * (h - G.STILL) + q * math.cos(a), y + lean[1] * (h - G.STILL) + q * math.sin(a), h) for h, q in zip(H, R_) for a in an]; F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(H) - 1) for i in range(n)]; B.add(V, F, [(v[2], 0) for v in V], r.uniform(-1, 1)); c = (x + lean[0] * (HIGH + GAP + RG), y + lean[1] * (HIGH + GAP + RG), t + GAP + RG + r.normal(0, .006))
        g = ball('i_globe_%02d' % k, mm, col) if me_g is None else bpy.data.objects.new('i_globe_%02d' % k, me_g); me_g = g.data; h = ball('i_halo_%02d' % k, mh, col, 28, 14) if me_h is None else bpy.data.objects.new('i_halo_%02d' % k, me_h); me_h = h.data
        for ob, s in ((g, RG), (h, .95)):
            if ob.name not in col.objects: col.objects.link(ob)
            ob.location = c; ob.scale = (s, s, s); ob['level'] = 1.0; ob.visible_shadow = False
        h.visible_diffuse = False; l = bpy.data.lights.new('i_light_%02d' % k, 'POINT'); l.energy = 11.0; l.color = (1.0, .78, .50); l.shadow_soft_size = RG; l.use_shadow = False; l.specular_factor = 0.0; l.use_custom_distance = True; l.cutoff_distance = 12.0; o = bpy.data.objects.new('i_light_%02d' % k, l); col.objects.link(o); o.location = c; o['full'] = l.energy
    B.mesh('i_posts', m_post(), col, True); p = bpy.data.lightprobes.new('pool_mirror', 'PLANE'); o = bpy.data.objects.new('pool_mirror', p); col.objects.link(o); o.location = (8, 19.8, G.STILL); o.scale = (46, 4.4, 1); p.influence_distance = .03; p.clip_start = .01; o.hide_render = o.hide_viewport = True; a, b = 13.4, 16.7; za, zb = float(G.land(3.0, a)), float(G.land(3.0, b)); q = bpy.data.lightprobes.new('sand_mirror', 'PLANE'); w = bpy.data.objects.new('sand_mirror', q); col.objects.link(w); w.location = (4, (a + b) / 2, (za + zb) / 2 + .004); w.rotation_euler = (math.atan2(zb - za, b - a), 0, 0); w.scale = (20, (b - a) / 2 / math.cos(w.rotation_euler.x), 1); q.influence_distance = .06; q.clip_start = .02; w.hide_render = w.hide_viewport = True; print('NOTE probe', [a for a in dir(p) if 'res' in a or 'clip' in a or 'infl' in a or 'fall' in a]); save('row.blend'); print('SAVED parts/row.blend', len(G.ROW), 'lamps')
if __name__ == '__main__': build()
