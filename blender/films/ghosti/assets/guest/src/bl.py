"""bl.py: what the Blender scripts of the guest share: meshes from arrays, the node group that seats yarn and fibres on a cage, the wool materials, a test stage"""
import math, os, sys, time
import bpy, numpy as np
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HERE); STUDIO = os.path.abspath(os.path.join(G, '..', '..', '..', '..', '..')); FILM = os.path.abspath(os.path.join(G, '..', '..', 'film'))
for p in (HERE, os.path.join(STUDIO, 'blender'), FILM):
    if p not in sys.path: sys.path.insert(0, p)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(k, d): return type(d)(argv[argv.index(k) + 1]) if k in argv else d
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = 24; sc.unit_settings.system = 'METRIC'; return sc
def coll(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in (parent or bpy.context.scene.collection).children: (parent or bpy.context.scene.collection).children.link(c)
    return c
KIND = {1: ('FLOAT', 'value'), 2: ('FLOAT2', 'vector'), 3: ('FLOAT_VECTOR', 'vector'), 4: ('FLOAT_COLOR', 'color')}
def attr(me, name, a, domain='POINT'):
    a = np.asarray(a)
    if a.dtype.kind in 'iu': d = me.attributes.new(name, 'INT', domain); d.data.foreach_set('value', a.astype(np.int32).ravel()); return
    k = 1 if a.ndim == 1 else a.shape[1]; t, f = KIND[k]; d = me.attributes.new(name, t, domain); d.data.foreach_set(f, a.astype(np.float32).ravel())
def mesh(name, V, F, col=None, attrs={}, mats=(), smooth=True, face_mat=None):
    """V in metres; F: an (n, 4) / (n, 3) array or a list of polygons"""
    me = bpy.data.meshes.new(name); V = np.asarray(V, np.float32); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    if isinstance(F, np.ndarray): n, q = F.shape; lv = F.ravel(); ls = np.arange(n) * q; lt = np.full(n, q)
    else: lt = np.array([len(f) for f in F]); lv = np.concatenate([np.asarray(f) for f in F]); ls = np.concatenate([[0], np.cumsum(lt)[:-1]]); n = len(F)
    me.loops.add(len(lv)); me.loops.foreach_set('vertex_index', lv.astype(np.int32)); me.polygons.add(n); me.polygons.foreach_set('loop_start', ls.astype(np.int32)); me.update(calc_edges=True)
    for k, a in attrs.items(): attr(me, k, a, 'FACE' if len(a) == n and len(a) != len(V) else 'POINT')
    if smooth: me.shade_smooth()
    if 'uvm' in attrs and isinstance(F, np.ndarray):                                                               # millimetres on the cloth -> a UV map in metres (for scanned cloth and its tangents); a tube's seam is unrolled
        c = np.asarray(attrs['uvm'], np.float32)[F]; w = c[..., 0]; c[..., 0] = np.where((w.max(1, keepdims=True) - w.min(1, keepdims=True) > 150) & (w < 150), w + 300, w); me.uv_layers.new(name='UVMap').data.foreach_set('uv', (c.reshape(-1, 2) * .001).astype(np.float32).ravel())
    for m in mats: me.materials.append(m)
    if face_mat is not None: me.polygons.foreach_set('material_index', np.asarray(face_mat, np.int32))
    o = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(o); return o

# ------------------------------------------------------------------------------------------------ geometry nodes: seat on a cage
class NG:
    def __init__(s, name): s.t = bpy.data.node_groups.new(name, 'GeometryNodeTree'); s.t.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); s.t.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); s.i = s.n('NodeGroupInput'); s.o = s.n('NodeGroupOutput')
    def n(s, t, **kw):
        q = s.t.nodes.new(t)
        for k, v in kw.items(): setattr(q, k, v)
        return q
    def l(s, a, b): s.t.links.new(a, b)
    def named(s, name, t='FLOAT'): q = s.n('GeometryNodeInputNamedAttribute', data_type=t); q.inputs['Name'].default_value = name; return next(o for o in q.outputs if o.enabled and o.name == 'Attribute')
    def vm(s, op, a, b=None, sc=None):
        q = s.n('ShaderNodeVectorMath', operation=op); s.put(q.inputs[0], a)
        if b is not None: s.put(q.inputs[1], b)
        if sc is not None: s.put(q.inputs['Scale'], sc)
        return q.outputs['Value'] if op in ('LENGTH', 'DOT_PRODUCT', 'DISTANCE') else q.outputs[0]
    def put(s, i, v):
        if hasattr(v, 'links'): s.l(v, i)
        else: i.default_value = v
    def sample(s, geo, field, idx, t='FLOAT_VECTOR', dom='POINT'):
        q = s.n('GeometryNodeSampleIndex', data_type=t, domain=dom); s.l(geo, q.inputs['Geometry']); s.l(field, q.inputs['Value']); s.l(idx, q.inputs['Index']); return q.outputs[0]
def seat_group(fibres=False, name=None):
    """every point = the blend of its cell's four corners (each pushed out along its normal by h); fibres also carry an offset (off) in the cell's own frame"""
    name = name or ('seat_fibres' if fibres else 'seat_yarn'); g = NG(name); s = g.t.interface.new_socket('Cage', in_out='INPUT', socket_type='NodeSocketObject'); oi = g.n('GeometryNodeObjectInfo', transform_space='RELATIVE'); g.l(g.i.outputs['Cage'], oi.inputs['Object']); geo = oi.outputs['Geometry']; pos, nor = g.n('GeometryNodeInputPosition').outputs[0], g.n('GeometryNodeInputNormal').outputs[0]
    h = g.named('h'); P, N = [], []; acc = None; nacc = None
    if not fibres:                                                                                            # yarn: its cell and its place in it; the cage's faces know their four corners (c0..c3)
        cell = g.named('cell', 'INT'); se = g.n('ShaderNodeSeparateXYZ'); g.l(g.named('uvc', 'FLOAT_VECTOR'), se.inputs[0]); u, v = se.outputs[0], se.outputs[1]
        def m(op, a, b):
            q = g.n('ShaderNodeMath', operation=op); g.put(q.inputs[0], a); g.put(q.inputs[1], b); return q.outputs[0]
        iu, iv = m('SUBTRACT', 1., u), m('SUBTRACT', 1., v); ws = [m('MULTIPLY', iu, iv), m('MULTIPLY', u, iv), m('MULTIPLY', iu, v), m('MULTIPLY', u, v)]
    for k in range(4):
        i, w = (g.named(f'i{k}', 'INT'), g.named(f'w{k}')) if fibres else (g.sample(geo, g.named(f'c{k}', 'INT'), cell, 'INT', 'FACE'), ws[k]); p, n = g.sample(geo, pos, i), g.sample(geo, nor, i); P.append(p); q = g.vm('SCALE', g.vm('ADD', p, g.vm('SCALE', n, sc=h)), sc=w); acc = q if acc is None else g.vm('ADD', acc, q); m = g.vm('SCALE', n, sc=w); nacc = m if nacc is None else g.vm('ADD', nacc, m)
    if fibres:
        n = g.vm('NORMALIZE', nacc); e1 = g.vm('SUBTRACT', g.vm('ADD', P[1], P[3]), g.vm('ADD', P[0], P[2])); e1 = g.vm('NORMALIZE', g.vm('SUBTRACT', e1, g.vm('SCALE', n, sc=g.vm('DOT_PRODUCT', e1, n)))); e2 = g.vm('CROSS_PRODUCT', n, e1); off = g.named('off', 'FLOAT_VECTOR'); sep = g.n('ShaderNodeSeparateXYZ'); g.l(off, sep.inputs[0])
        for e, c in zip((e1, e2, n), sep.outputs): acc = g.vm('ADD', acc, g.vm('SCALE', e, sc=c))
    sp = g.n('GeometryNodeSetPosition'); g.l(g.i.outputs[0], sp.inputs['Geometry']); g.l(acc, sp.inputs['Position']); g.l(sp.outputs[0], g.o.inputs[0]); return g.t
def seat(o, cage, fibres=False):
    name = 'seat_fibres' if fibres else 'seat_yarn'; t = bpy.data.node_groups.get(name) or seat_group(fibres); m = o.modifiers.new('seat', 'NODES'); m.node_group = t
    for q in t.interface.items_tree:
        if q.name == 'Cage':
            try: getattr(m.properties.inputs, q.identifier).value = cage
            except Exception: m[q.identifier] = cage
    return m
def cage_corners(cage, k, n):
    """the four corners every stitch's yarn hangs from, on the cage's faces"""
    c = np.array([(s['bl'], s['br'], s['tl'], s['tr']) for s in k.S]); c = np.concatenate([c, np.zeros((n - len(c), 4), int)])
    for q in range(4): attr(cage.data, f'c{q}', c[:, q], 'FACE')
def yarn_object(name, y, cage, mat, col, scale=.001):
    V = y['V'] * scale; at = dict(h=y['h'] * scale, yuv=y['yuv'], col=y['col'], rnd=y['rnd'], wear=y['wear']); 
    at.update(cell=y['cell'], uvc=np.concatenate([y['uvc'], np.zeros((len(V), 1))], 1)); o = mesh(name, V, y['F'], col, at, [mat]); seat(o, cage); return o
def hair(name, sizes, pos, radius, attrs, mat, col):
    c = bpy.data.hair_curves.new(name); c.add_curves([int(q) for q in sizes]) if not np.isscalar(sizes) else None; c.position_data.foreach_set('vector', np.asarray(pos, np.float32).ravel()); r = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.asarray(radius, np.float32))
    for k, a in attrs.items(): attr(c, k, a, 'CURVE' if len(a) == len(sizes) else 'POINT')
    c.materials.append(mat); o = bpy.data.objects.new(name, c); col.objects.link(o); o.visible_shadow = False; return o                      # hairs take light, they are too fine to darken anything

# ------------------------------------------------------------------------------------------------ materials
class SN:
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.n('ShaderNodeOutputMaterial')
    def n(s, t, **kw):
        q = s.t.nodes.new(t)
        for k, v in kw.items(): setattr(q, k, v)
        return q
    def l(s, a, b): s.t.links.new(a, b)
    def put(s, i, v):
        if hasattr(v, 'links'): s.l(v, i)
        else: i.default_value = (*v, 1) if isinstance(v, (tuple, list)) and len(v) == 3 and i.type == 'RGBA' else v
    def a(s, name, out='Fac', kind='GEOMETRY'): q = s.n('ShaderNodeAttribute', attribute_name=name, attribute_type=kind); return q.outputs[out]
    def m1(s, op, a, b=0., c=None, clamp=False):
        q = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); s.put(q.inputs[0], a); s.put(q.inputs[1], b)
        if c is not None: s.put(q.inputs[2], c)
        return q.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        q = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.put(q.inputs[0], f); s.put(q.inputs[6], a); s.put(q.inputs[7], b); return q.outputs[2]
    def rng(s, v, a, b, c=0., d=1., k='LINEAR'):
        q = s.n('ShaderNodeMapRange', interpolation_type=k); s.put(q.inputs[0], v); 
        for i, x in zip((1, 2, 3, 4), (a, b, c, d)): s.put(q.inputs[i], x)
        return q.outputs[0]
    def noise(s, vec, scale, detail=2., rough=.5, dim='3D', out='Factor'):
        q = s.n('ShaderNodeTexNoise', noise_dimensions=dim); 
        if vec is not None: s.l(vec, q.inputs['Vector'])
        q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; return q.outputs[0]
    def img(s, path, vec, data=True, interp='Linear', ext='REPEAT'):
        q = s.n('ShaderNodeTexImage', interpolation=interp, extension=ext); q.image = bpy.data.images.load(path, check_existing=True)
        if data: q.image.colorspace_settings.name = 'Non-Color'
        if vec is not None: s.l(vec, q.inputs[0])
        return q.outputs[0]
CREAM, CHAR = (.690, .605, .470), (.0205, .0212, .0245)
def wool_yarn(name='wool_yarn', L=16.0, cream=CREAM, char=CHAR, bump=.50, dist=.00010, tone=.88, sss=0.):
    """soft two-ply undyed wool: every stitch a little different; the plies are modelled, their fibres come from the baked yarn; a velvety edge"""
    s = SN(name); uv = s.a('yuv', 'Vector'); mp = s.n('ShaderNodeMapping'); s.l(uv, mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / L, 1, 1); H, T = s.img(G + '/textures/yarn_h.png', mp.outputs[0], interp='Cubic'), s.img(G + '/textures/yarn_t.png', mp.outputs[0])
    r = s.a('rnd'); wear = s.a('wear'); po = s.n('ShaderNodeTexCoord').outputs['Object']; dirt = s.noise(po, 38., 3.)
    c1 = s.mix(s.rng(r, 0, 1, 0, .22), cream, tuple(q * .80 for q in cream)); c1 = s.mix(s.rng(dirt, .45, .8, 0, .28), c1, (.44, .365, .265)); c1 = s.mix(s.m1('MULTIPLY', wear, .42), c1, (.45, .38, .29))
    c2 = s.mix(s.rng(r, 0, 1, 0, .8), char, (char[0] * 1.6, char[1] * 1.55, char[2] * 1.45)); c2 = s.mix(s.m1('MULTIPLY', wear, .5), c2, (.066, .060, .057))
    c = s.mix(s.a('col'), c1, c2); c3 = s.mix(s.rng(r, 0, 1, 0, .6), (.315, .195, .090), (.235, .150, .078)); c = s.mix(s.a('darn'), c, c3); c = s.mix(tone, c, s.mix(1., c, T, 'MULTIPLY'))
    p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); p.inputs['Roughness'].default_value = .82; p.inputs['Specular IOR Level'].default_value = .22; s.put(p.inputs['Sheen Weight'], s.mix(s.a('col'), (.32, .32, .32), (.06, .06, .06))); p.inputs['Sheen Roughness'].default_value = .5; s.put(p.inputs['Sheen Tint'], s.mix(s.a('col'), (1., .93, .82), (.80, .82, .88)))
    if sss: s.put(p.inputs['Subsurface Weight'], s.m1('MULTIPLY', s.m1('SUBTRACT', 1., s.a('col')), sss)); p.inputs['Subsurface Radius'].default_value = (1., .62, .38); p.inputs['Subsurface Scale'].default_value = .0008
    b = s.n('ShaderNodeBump'); b.inputs['Strength'].default_value = bump; b.inputs['Distance'].default_value = dist; s.l(H, b.inputs['Height']); s.l(b.outputs[0], p.inputs['Normal']); s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.5, .45, .4, 0.); return s.m
def wool_liner(name='wool_liner'):
    s = SN(name); c = s.mix(s.a('col'), tuple(q * .30 for q in CREAM), tuple(q * .5 for q in CHAR)); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); p.inputs['Roughness'].default_value = 1.; p.inputs['Specular IOR Level'].default_value = 0.; s.l(p.outputs[0], s.out.inputs[0]); return s.m
def wool_fibre(name='wool_fibre', cream=(.82, .75, .62), char=(.052, .052, .057)):
    """single hairs: light goes through them, so they burn at the edge against the sun"""
    s = SN(name); c = s.mix(s.a('col'), cream, char); c = s.mix(s.a('darn'), c, (.45, .27, .10)); d = s.n('ShaderNodeBsdfDiffuse'); s.put(d.inputs[0], c); t = s.n('ShaderNodeBsdfTranslucent'); s.put(t.inputs[0], c); a = s.n('ShaderNodeMixShader'); a.inputs[0].default_value = .62; s.l(d.outputs[0], a.inputs[1]); s.l(t.outputs[0], a.inputs[2]); g = s.n('ShaderNodeBsdfGlossy'); s.put(g.inputs[0], (.9, .85, .75)); g.inputs['Roughness'].default_value = .42; m = s.n('ShaderNodeMixShader'); m.inputs[0].default_value = .07; s.l(a.outputs[0], m.inputs[1]); s.l(g.outputs[0], m.inputs[2]); s.l(m.outputs[0], s.out.inputs[0]); s.m['flat'] = (.5, .45, .4, 0.); return s.m

def _scan(s, name, size=.274, strength=1., rot=0.):
    """a scanned cloth laid on the UV map (metres): its tone (0.5 = its own mean) and its normal"""
    uv = s.n('ShaderNodeUVMap'); uv.uv_map = 'UVMap'; mp = s.n('ShaderNodeMapping'); s.l(uv.outputs[0], mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / size, 1 / size, 1); mp.inputs['Rotation'].default_value = (0, 0, rot); t = s.img(G + f'/textures/{name}_tone.png', mp.outputs[0]); n = s.n('ShaderNodeNormalMap'); n.uv_map = 'UVMap'; n.inputs[0].default_value = strength; s.l(s.img(G + f'/textures/cc0/{name}_nor.jpg', mp.outputs[0]), n.inputs[1]); return t, n.outputs[0]
def coat_wool(name='coat_wool', c0=(.052, .070, .090), c1=(.082, .104, .126), scan='caban'):
    """melton, a coat's thick fulled wool: the nap is scanned, the dye uneven, the edges rubbed pale, lint on it"""
    s = SN(name); uv = s.a('uvm', 'Vector'); pos = s.n('ShaderNodeTexCoord').outputs['Object']; tn, nr = _scan(s, scan, strength=1.25); big = s.noise(pos, 11., 3.); mid = s.noise(pos, 46., 3.); fine = s.noise(uv, .55, 2., .7)
    c = s.mix(s.rng(big, .3, .7), c0, c1); c = s.mix(s.rng(mid, .35, .75, 0., .35), c, tuple(q * 1.35 for q in c1)); c = s.mix(1., c, s.m1('MULTIPLY', tn, 2.), 'MULTIPLY'); lint = s.m1('MULTIPLY', s.rng(fine, .72, .80), s.rng(tn, .5, .66)); c = s.mix(s.m1('MULTIPLY', lint, .6), c, (.33, .32, .30)); c = s.mix(s.m1('MULTIPLY', s.a('edge'), .30), c, (.20, .21, .22)); c = s.mix(s.m1('MULTIPLY', s.a('fold'), .30), c, tuple(q * .5 for q in c0)); c = s.mix(s.m1('MULTIPLY', s.a('inside'), .7), c, (.02, .022, .026)); c = s.mix(s.m1('MULTIPLY', s.a('seam'), .55), c, tuple(q * .35 for q in c0))
    p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); p.inputs['Roughness'].default_value = .92; p.inputs['Specular IOR Level'].default_value = .14; p.inputs['Sheen Weight'].default_value = .40; p.inputs['Sheen Roughness'].default_value = .5; s.put(p.inputs['Sheen Tint'], (.78, .86, 1.))
    h = s.m1('SUBTRACT', s.m1('MULTIPLY', mid, .8), s.m1('MULTIPLY', s.a('seam'), 1.3)); b = s.n('ShaderNodeBump'); b.inputs['Strength'].default_value = .6; b.inputs['Distance'].default_value = .0010; s.l(h, b.inputs['Height']); s.l(nr, b.inputs['Normal']); s.l(b.outputs[0], p.inputs['Normal']); s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.12, .16, .20, 0.); return s.m
def horn_mat(name='horn'):
    s = SN(name); pos = s.n('ShaderNodeTexCoord').outputs['Object']; mp = s.n('ShaderNodeMapping'); s.l(pos, mp.inputs[0]); mp.inputs['Scale'].default_value = (60, 260, 60); v = s.noise(mp.outputs[0], 1.6, 5., .6); c = s.mix(s.rng(v, .35, .68), (.045, .028, .017), (.24, .165, .095)); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); p.inputs['Roughness'].default_value = .34; p.inputs['Specular IOR Level'].default_value = .5; s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.14, .09, .05, 0.); return s.m
def coat_fibre(name='coat_fibre', c=(.16, .19, .22)):
    s = SN(name); r = s.n('ShaderNodeHairInfo') if False else None; d = s.n('ShaderNodeBsdfDiffuse'); s.put(d.inputs[0], c); t = s.n('ShaderNodeBsdfTranslucent'); s.put(t.inputs[0], c); a = s.n('ShaderNodeMixShader'); a.inputs[0].default_value = .5; s.l(d.outputs[0], a.inputs[1]); s.l(t.outputs[0], a.inputs[2]); s.l(a.outputs[0], s.out.inputs[0]); s.m['flat'] = (.12, .16, .20, 0.); return s.m

GROUND, ROSE, OCHRE, SKY = (.755, .680, .560), (.470, .180, .150), (.600, .365, .115), (.200, .285, .395)
def _band(s, uv):
    """which dyed thread lies here: 0 the undyed ground, 1 old rose, 2 ochre, 3 grey-blue (the border's drawing, one pixel a thread of 3.2 mm)"""
    mp = s.n('ShaderNodeMapping'); s.l(uv, mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / (3.2 * 30), 1 / (3.2 * 64), 1); im = s.img(G + '/textures/border.png', mp.outputs[0], interp='Closest', ext='REPEAT'); se = s.n('ShaderNodeSeparateXYZ'); s.l(uv, se.inputs[0]); inside = s.m1('LESS_THAN', se.outputs[1], 3.2 * 64 - .1); return s.m1('MULTIPLY', s.m1('MULTIPLY', im, 255 / 60.), inside)
def _dyes(s, k, uv):
    pos = s.n('ShaderNodeTexCoord').outputs['Object']; big = s.noise(pos, 5.5, 4.); m1 = s.n('ShaderNodeMapping'); s.l(uv, m1.inputs[0]); m1.inputs['Scale'].default_value = (.020, .30, 1); weft = s.noise(m1.outputs[0], 1., 3., .6); m2 = s.n('ShaderNodeMapping'); s.l(uv, m2.inputs[0]); m2.inputs['Scale'].default_value = (.30, .020, 1); warp = s.noise(m2.outputs[0], 1., 3., .6); g = s.mix(s.rng(weft, .30, .72), tuple(q * .78 for q in GROUND), tuple(min(1, q * 1.16) for q in GROUND)); g = s.mix(s.rng(warp, .3, .75, 0, .45), g, (.600, .530, .435)); g = s.mix(s.rng(big, .35, .75, 0, .40), g, (.630, .545, .415))
    fade = s.rng(s.noise(pos, 9., 3.), .25, .8, .08, .38); c = s.mix(s.m1('COMPARE', k, 1., .4), g, s.mix(fade, ROSE, GROUND)); c = s.mix(s.m1('COMPARE', k, 2., .4), c, s.mix(fade, OCHRE, GROUND)); return s.mix(s.m1('COMPARE', k, 3., .4), c, s.mix(fade, SKY, GROUND))
def blanket_wool(name='blanket_wool'):
    """an old heavy blanket: undyed grey-oat wool woven in twill and fulled until the threads almost close, with a faded band of rose, ochre and grey-blue near its edge"""
    s = SN(name); uv = s.a('uvm', 'Vector'); mp = s.n('ShaderNodeMapping'); s.l(uv, mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / 51.2, 1 / 51.2, 1); H, T = s.img(G + '/textures/weave_h.png', mp.outputs[0]), s.img(G + '/textures/weave_t.png', mp.outputs[0]); c = _dyes(s, _band(s, uv), uv); c = s.mix(.75, c, s.mix(1., c, T, 'MULTIPLY')); tn, nr = _scan(s, 'caban', strength=1.0, rot=1.571); c = s.mix(.8, c, s.mix(1., c, s.m1('MULTIPLY', tn, 2.), 'MULTIPLY')); pos = s.n('ShaderNodeTexCoord').outputs['Object']; se = s.n('ShaderNodeSeparateXYZ'); s.l(uv, se.inputs[0]); c = s.mix(s.rng(se.outputs[1], 70., 0., 0., .35), c, (.20, .175, .15))                                 # the hem has been on many floors
    p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); p.inputs['Roughness'].default_value = .93; p.inputs['Specular IOR Level'].default_value = .12; p.inputs['Sheen Weight'].default_value = .35; p.inputs['Sheen Roughness'].default_value = .5; s.put(p.inputs['Sheen Tint'], (1., .95, .87)); lump = s.noise(pos, 55., 3.); h = s.m1('ADD', H, s.m1('MULTIPLY', lump, .8)); b = s.n('ShaderNodeBump'); b.inputs['Strength'].default_value = .7; b.inputs['Distance'].default_value = .0011; s.l(h, b.inputs['Height']); s.l(nr, b.inputs['Normal']); s.l(b.outputs[0], p.inputs['Normal'])
    t = s.n('ShaderNodeBsdfTranslucent'); s.put(t.inputs[0], s.mix(1., c, (1., .72, .45), 'MULTIPLY')); m = s.n('ShaderNodeMixShader'); m.inputs[0].default_value = .06; s.l(p.outputs[0], m.inputs[1]); s.l(t.outputs[0], m.inputs[2]); s.l(m.outputs[0], s.out.inputs[0]); s.m['flat'] = (*GROUND, 0.); return s.m
def blanket_nap(name='blanket_nap'):
    s = SN(name); uv = s.a('uvm', 'Vector'); c = s.mix(.35, _dyes(s, _band(s, uv), uv), (.88, .80, .66)); d = s.n('ShaderNodeBsdfDiffuse'); s.put(d.inputs[0], c); t = s.n('ShaderNodeBsdfTranslucent'); s.put(t.inputs[0], c); a = s.n('ShaderNodeMixShader'); a.inputs[0].default_value = .68; s.l(d.outputs[0], a.inputs[1]); s.l(t.outputs[0], a.inputs[2]); s.l(a.outputs[0], s.out.inputs[0]); s.m['flat'] = (*GROUND, 0.); return s.m
def fringe_wool(name='fringe_wool'):
    s = SN(name); uv = s.a('yuv', 'Vector'); mp = s.n('ShaderNodeMapping'); s.l(uv, mp.inputs[0]); mp.inputs['Scale'].default_value = (1 / 16., .5, 1); H, T = s.img(G + '/textures/yarn_h.png', mp.outputs[0]), s.img(G + '/textures/yarn_t.png', mp.outputs[0]); c = s.mix(s.a('rnd'), tuple(min(.86, q * 1.02) for q in GROUND), tuple(min(.90, q * 1.32) for q in GROUND)); c = s.mix(.7, c, s.mix(1., c, T, 'MULTIPLY')); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); p.inputs['Roughness'].default_value = .9; p.inputs['Specular IOR Level'].default_value = .15; b = s.n('ShaderNodeBump'); b.inputs['Strength'].default_value = .7; b.inputs['Distance'].default_value = .0002; s.l(H, b.inputs['Height']); s.l(b.outputs[0], p.inputs['Normal']); s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (*GROUND, 0.); return s.m
def wool_low(name='wool_low'):
    """a mitten seen from far: one flat colour a stitch"""
    s = SN(name); c = s.mix(s.a('col'), CREAM, CHAR); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); p.inputs['Roughness'].default_value = .95; p.inputs['Specular IOR Level'].default_value = .1; p.inputs['Sheen Weight'].default_value = .3; s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.4, .36, .3, 0.); return s.m

def breath_mat(name='breath'):
    """a warm breath in frost: thin wisps the sun shines through"""
    s = SN(name); age, seed = s.a('age', 'Fac', 'INSTANCER'), s.a('seed', 'Fac', 'INSTANCER'); uv = s.n('ShaderNodeUVMap').outputs[0]; c = s.n('ShaderNodeVectorMath', operation='SUBTRACT'); s.l(uv, c.inputs[0]); c.inputs[1].default_value = (.5, .5, 0); ln = s.n('ShaderNodeVectorMath', operation='LENGTH'); s.l(c.outputs[0], ln.inputs[0])
    n1 = s.n('ShaderNodeTexNoise', noise_dimensions='4D'); s.l(c.outputs[0], n1.inputs['Vector']); s.l(s.m1('ADD', s.m1('MULTIPLY', seed, 40.), s.m1('MULTIPLY', age, .55)), n1.inputs['W']); n1.inputs['Scale'].default_value = 3.4; n1.inputs['Detail'].default_value = 5.; n1.inputs['Roughness'].default_value = .56; n1.inputs['Distortion'].default_value = .7
    rim = s.rng(s.m1('ADD', ln.outputs['Value'], s.m1('MULTIPLY', s.m1('SUBTRACT', n1.outputs[0], .5), .34)), .46, .06, 0., 1., 'SMOOTHERSTEP'); wis = s.rng(n1.outputs[0], .36, .72, 0., 1., 'SMOOTHSTEP'); al = s.m1('MULTIPLY', s.m1('MULTIPLY', rim, wis), s.a('dens', 'Fac', 'INSTANCER'), clamp=True)
    t = s.n('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (.95, .96, 1., 1); d = s.n('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.8, .85, .95, 1); m = s.n('ShaderNodeMixShader'); m.inputs[0].default_value = .30; s.l(t.outputs[0], m.inputs[1]); s.l(d.outputs[0], m.inputs[2]); tr = s.n('ShaderNodeBsdfTransparent'); x = s.n('ShaderNodeMixShader'); s.l(al, x.inputs[0]); s.l(tr.outputs[0], x.inputs[1]); s.l(m.outputs[0], x.inputs[2]); s.l(x.outputs[0], s.out.inputs[0]); s.m.surface_render_method = 'BLENDED'; s.m['flat'] = (.8, .85, .95, 0.); return s.m
def breath_group(name='guest_breath_nodes', n=16):
    """one exhaled breath: `puff` is its age, 0 (leaves the mouth) to 1 (gone). Local axes: -Y out of the mouth, Z up"""
    g = NG(name); g.t.interface.new_socket('puff', in_out='INPUT', socket_type='NodeSocketFloat'); mt = g.t.interface.new_socket('material', in_out='INPUT', socket_type='NodeSocketMaterial'); puff = g.i.outputs['puff']
    def M(op, a, b=0., c=None, clamp=False):
        q = g.n('ShaderNodeMath', operation=op, use_clamp=clamp); g.put(q.inputs[0], a); g.put(q.inputs[1], b)
        if c is not None: g.put(q.inputs[2], c)
        return q.outputs[0]
    def rnd(lo, hi, seed, vec=False):
        q = g.n('FunctionNodeRandomValue', data_type='FLOAT_VECTOR' if vec else 'FLOAT'); i = [x for x in q.inputs if x.enabled]; i[0].default_value = lo; i[1].default_value = hi; next(x for x in i if x.name == 'Seed').default_value = seed; return next(o for o in q.outputs if o.enabled)
    idx = g.n('GeometryNodeInputIndex').outputs[0]; ln = g.n('GeometryNodeMeshLine'); ln.inputs['Count'].default_value = n; pts = g.n('GeometryNodeMeshToPoints'); g.l(ln.outputs[0], pts.inputs[0])
    t0 = M('MULTIPLY', M('DIVIDE', idx, float(n)), .30); a = M('DIVIDE', M('SUBTRACT', puff, t0), M('SUBTRACT', 1., t0), clamp=True); fwd = M('MULTIPLY', M('SUBTRACT', 1., M('EXPONENT', M('MULTIPLY', a, -3.4))), rnd(.26, .46, 1)); up_ = M('ADD', M('MULTIPLY', a, .09), M('MULTIPLY', M('MULTIPLY', a, a), .30)); co = g.n('ShaderNodeCombineXYZ'); g.l(M('MULTIPLY', M('POWER', a, 1.25), rnd(-.40, -.22, 6)), co.inputs[0]); g.l(M('MULTIPLY', fwd, -1.), co.inputs[1]); g.l(up_, co.inputs[2]); sp = g.vm('SCALE', rnd((-1, -1, -.8), (1, 1, 1), 2, True), sc=M('ADD', .008, M('MULTIPLY', a, .085))); pos = g.vm('ADD', co.outputs[0], sp); st = g.n('GeometryNodeSetPosition'); g.l(pts.outputs[0], st.inputs['Geometry']); g.l(pos, st.inputs['Position'])
    size = M('ADD', .035, M('MULTIPLY', M('POWER', a, .72), rnd(.24, .40, 3))); cam = g.n('GeometryNodeInputActiveCamera'); oi = g.n('GeometryNodeObjectInfo', transform_space='RELATIVE'); g.l(cam.outputs[0], oi.inputs['Object']); rr = g.n('FunctionNodeAxisAngleToRotation'); rr.inputs['Axis'].default_value = (0, 0, 1); g.l(rnd(-3.14, 3.14, 4), rr.inputs['Angle']); ro = g.n('FunctionNodeRotateRotation', rotation_space='LOCAL'); g.l(oi.outputs['Rotation'], ro.inputs[0]); g.l(rr.outputs[0], ro.inputs[1])
    gr = g.n('GeometryNodeMeshGrid'); gr.inputs['Vertices X'].default_value = gr.inputs['Vertices Y'].default_value = 2; uvs = g.n('GeometryNodeStoreNamedAttribute', data_type='FLOAT2', domain='CORNER'); uvs.inputs['Name'].default_value = 'UVMap'; g.l(gr.outputs[0], uvs.inputs[0]); g.l(gr.outputs['UV Map'], next(x for x in uvs.inputs if x.enabled and x.name == 'Value')); sm = g.n('GeometryNodeSetMaterial'); g.l(uvs.outputs[0], sm.inputs[0]); g.l(g.i.outputs['material'], sm.inputs['Material']); io = g.n('GeometryNodeInstanceOnPoints'); g.l(st.outputs[0], io.inputs['Points']); g.l(sm.outputs[0], io.inputs['Instance']); g.l(ro.outputs[0], io.inputs['Rotation']); g.l(size, io.inputs['Scale'])
    cur = io.outputs[0]; dens = M('MULTIPLY', M('MULTIPLY', M('SMOOTH_MIN', 1., M('MULTIPLY', a, 16.), .01), M('POWER', M('SUBTRACT', 1., a), 1.7)), .85)
    for nm, v in (('age', a), ('dens', dens), ('seed', rnd(0., 1., 5))):                                                 # captured on the points, carried by the instances
        q = g.n('GeometryNodeStoreNamedAttribute', data_type='FLOAT', domain='POINT'); q.inputs['Name'].default_value = nm; src = st.outputs[0] if nm == 'age' else prev; g.l(src, q.inputs[0]); g.l(v, next(x for x in q.inputs if x.enabled and x.name == 'Value')); prev = q.outputs[0]
    g.l(prev, io.inputs['Points']); g.l(cur, g.o.inputs[0]); return g.t

def save(path):
    """pictures packed, their paths relative; nothing left over; then the file"""
    for im in bpy.data.images:
        if im.filepath and not im.packed_file and im.users: im.pack(); im.filepath_raw = '//textures/' + ('cc0/' if '/cc0/' in im.filepath.replace(os.sep, '/') else '') + os.path.basename(im.filepath)
    bpy.context.preferences.filepaths.save_version = 0; bpy.data.orphans_purge(do_recursive=True) if False else None; tmp = path[:-6] + '_writing.blend'; bpy.ops.wm.save_as_mainfile(filepath=tmp, compress=True); os.replace(tmp, path); print('FILM saved', os.path.basename(path), round(os.path.getsize(path) / 1e6), 'MB', len([i for i in bpy.data.images if i.packed_file]), 'pictures inside;', [a.name for a in bpy.data.actions], flush=True)

# ------------------------------------------------------------------------------------------------ the test stage
def camera(sc, pos, at, lens=85, fstop=None, focus=None, name='cam'):
    c = bpy.data.objects.new(name, bpy.data.cameras.new(name)); sc.collection.objects.link(c); c.data.lens = lens; c.data.sensor_width = 36; c.data.clip_start = .01; c.data.clip_end = 5000; c.location = pos; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = (Vector(at) - Vector(pos)).to_track_quat('-Z', 'Y'); sc.camera = c
    if fstop: c.data.dof.use_dof = True; c.data.dof.aperture_fstop = fstop; c.data.dof.focus_distance = (Vector(focus if focus is not None else at) - Vector(pos)).dot(c.rotation_quaternion @ Vector((0, 0, -1)))
    return c
def eevee(sc, res=(1920, 1080), samples=48, pct=100):
    from eidoblend.look.render_settings import apply_auto_enhance
    apply_auto_enhance(sc, 'film', resolution=res, samples=samples, exposure=0.0); sc.render.resolution_percentage = pct; sc.render.use_motion_blur = False; sc.render.film_transparent = False
def sun(sc, el, az, strength=4., kelvin=3300, name='sun', angle=.6):
    from eidoblend.look import lighting as L
    o = L.sun(sc, elevation_deg=el, azimuth_deg=az, strength=strength, kelvin_k=kelvin); o.data.angle = math.radians(angle); return o
def world(sc, top=(.10, .17, .34), low=(.30, .24, .24), k=1.0):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); o, b = t.nodes.new('ShaderNodeOutputWorld'), t.nodes.new('ShaderNodeBackground'); g = t.nodes.new('ShaderNodeTexCoord'); se = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = -.1; r.inputs[2].default_value = .6; m = t.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'; m.inputs[6].default_value = (*low, 1); m.inputs[7].default_value = (*top, 1); t.links.new(g.outputs['Generated'], se.inputs[0]); t.links.new(se.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], m.inputs[0]); t.links.new(m.outputs[2], b.inputs[0]); b.inputs[1].default_value = k; t.links.new(b.outputs[0], o.inputs[0]); return w
def still(sc, path, f=None):
    if "--dry" in argv: print("STILL (dry)", path); return
    if f is not None: sc.frame_set(f)
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('STILL', os.path.basename(path), round(time.time() - t, 2), 's', flush=True)
