"""THE ROBIN'S MATERIALS (EEVEE). All procedural: no image files to pack."""
import bpy
from nodes import N
from robin_geo import srgb

_made = {}


def once(f):
    """one material however often it is asked for"""
    def g():
        if f.__name__ not in _made: _made[f.__name__] = f()
        return _made[f.__name__]
    return g


def new(name):
    m = bpy.data.materials.new(name)
    if m.node_tree is None: m.use_nodes = True
    n = N(m.node_tree); out = n('ShaderNodeOutputMaterial'); m.use_transparent_shadow = False; return m, n, out


def world_normal(n, name):
    v = n('ShaderNodeVectorTransform', {'Vector': n.attr(name)}, vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD'); return n.v('NORMALIZE', v)


@once
def plumage():
    """contour feathers: each barb shaded with the lie of its feather, letting some of the light behind it through"""
    m, n, out = new('robin_plumage'); c = n.attr('col', 'Color'); nr = world_normal(n, 'nrm')
    hs = n('ShaderNodeHueSaturation', {'Color': c, 'Saturation': 1.0, 'Value': 1.0}, name='tune').outputs[0]
    p = n('ShaderNodeBsdfPrincipled', {'Base Color': hs, 'Roughness': .72, 'Specular IOR Level': .22, 'Sheen Weight': .10, 'Sheen Roughness': .45, 'Normal': nr}, name='main')
    t = n('ShaderNodeBsdfTranslucent', {'Color': n.mix(1.0, hs, (1.0, .93, .82), blend='MULTIPLY'), 'Normal': nr}); mx = n('ShaderNodeMixShader', {0: .26, 1: p, 2: t}, name='through')
    # at the bird's outline (by the skin's own lie, not each feather's) the plumage is a few barbs thick and light comes through
    inc = n('ShaderNodeNewGeometry').outputs['Incoming']; edge = n.step(.46, .04, n.m('ABSOLUTE', n.v('DOT_PRODUCT', world_normal(n, 'bn'), inc))); t2 = n('ShaderNodeBsdfTranslucent', {'Color': n.mix(.42, hs, (.92, .84, .72)), 'Normal': inc})
    n.put(out, 'Surface', n('ShaderNodeMixShader', {0: n.m('MULTIPLY', edge, .44), 1: mx, 2: t2}, name='rim'))
    return m


@once
def skin():
    m, n, out = new('robin_skin'); p = n('ShaderNodeBsdfPrincipled', {'Base Color': n.attr('col', 'Color'), 'Roughness': .95, 'Specular IOR Level': .05}); n.put(out, 'Surface', p); return m


@once
def blade():
    """a flight feather: barbs run out from the shaft, hook into a vane, part here and there; a pale fringe outside"""
    m, n, out = new('robin_blade'); m.use_transparent_shadow = True; x, s, rnd = n.xyz(n.attr('fuv'))[:3]; wo, wi, L = n.xyz(n.attr('fw'))[:3]; ew, tip = n.xyz(n.attr('fk'))[:2]
    ax = n.m('ABSOLUTE', x); outer = n.m('LESS_THAN', x, 0.0); w = n.mix(outer, wi, wo, 'FLOAT'); e = n.m('DIVIDE', ax, n.m('MAXIMUM', w, .05))
    c = n.m('ADD', n.m('SUBTRACT', s, n.m('MULTIPLY', ax, n.mix(outer, 1.05, 1.9, 'FLOAT'))), n.m('MULTIPLY', n.m('MULTIPLY', ax, ax), .05)); cr = n.m('ADD', c, n.m('MULTIPLY', rnd, 137.0)); cs = n.m('ADD', cr, n.m('MULTIPLY', outer, 61.0))
    cell = n.m('DIVIDE', cs, .30); wave = n.m('SINE', n.m('MULTIPLY', cell, 6.2832)); idn = n('ShaderNodeTexWhiteNoise', {'W': n.m('FLOOR', cell)}, noise_dimensions='1D').outputs['Value']
    slow = n.noise(None, .55, 3.0, .6, w=cs, dim='1D')
    # partings in the vane, wider toward the edge
    vo = n('ShaderNodeTexVoronoi', {'W': cs, 'Scale': .16, 'Randomness': 1.0}, voronoi_dimensions='1D', feature='DISTANCE_TO_EDGE').outputs[0]; dep = n('ShaderNodeTexWhiteNoise', {'W': n.m('FLOOR', n.m('MULTIPLY', cs, .16))}, noise_dimensions='1D').outputs['Value']
    gap = n.m('GREATER_THAN', n.m('MULTIPLY', n.m('SUBTRACT', e, n.mix(dep, .55, 1.15, 'FLOAT')), .055), vo); fray = n.m('GREATER_THAN', e, n.m('SUBTRACT', 1.02, n.m('MULTIPLY', idn, .075))); al = n.m('SUBTRACT', 1.0, n.m('MAXIMUM', gap, fray), clamp=True)
    fr = n.step(n.m('SUBTRACT', n.m('SUBTRACT', w, ew), .22), n.m('ADD', n.m('SUBTRACT', w, ew), .12), n.m('ADD', ax, n.m('MULTIPLY', n.m('SUBTRACT', slow, .5), .35))); fr = n.m('MULTIPLY', fr, n.mix(outer, .22, .95, 'FLOAT'))
    tp = n.step(n.m('SUBTRACT', L, n.m('ADD', n.m('MULTIPLY', tip, 1.7), .55)), n.m('SUBTRACT', L, .1), n.m('ADD', s, n.m('MULTIPLY', ax, n.mix(outer, -.25, .35, 'FLOAT')))); tp2 = n.m('MULTIPLY', tp, n.m('ADD', n.m('MULTIPLY', tip, .75), .22))
    col = n.mix(fr, n.attr('fc', 'Color'), n.attr('fe', 'Color')); col = n.mix(tp2, col, n.mix(n.m('GREATER_THAN', tip, .1), n.attr('fe', 'Color'), tuple(srgb('#cfae72'))))
    k = n.m('MULTIPLY', n.m('ADD', .80, n.m('MULTIPLY', idn, .22)), n.m('ADD', .93, n.m('MULTIPLY', wave, .07))); k = n.m('MULTIPLY', k, n.m('ADD', .74, n.m('MULTIPLY', slow, .5))); col = n.mix(1.0, col, n('ShaderNodeCombineColor', {0: k, 1: k, 2: k}), blend='MULTIPLY')
    shaft = n.m('SUBTRACT', 1.0, n.step(.07, .20, ax)); col = n.mix(n.m('MULTIPLY', shaft, .85), col, tuple(srgb('#2a2019')))
    back = n('ShaderNodeNewGeometry').outputs['Backfacing']; col = n.mix(n.m('MULTIPLY', back, .55), col, tuple(srgb('#8b8377')))
    hgt = n.m('ADD', n.m('MULTIPLY', wave, .5), n.m('MULTIPLY', slow, 2.2)); bp = n('ShaderNodeBump', {'Height': hgt, 'Strength': .32, 'Distance': .00006})
    p = n('ShaderNodeBsdfPrincipled', {'Base Color': col, 'Roughness': n.mix(shaft, .52, .32, 'FLOAT'), 'Specular IOR Level': .32, 'Sheen Weight': .06, 'Normal': bp}); t = n('ShaderNodeBsdfTranslucent', {'Color': n.mix(1.0, col, (1.3, 1.1, .85), blend='MULTIPLY')})
    mx = n('ShaderNodeMixShader', {0: n.mix(shaft, .36, .02, 'FLOAT'), 1: p, 2: t}); tr = n('ShaderNodeBsdfTransparent'); n.put(out, 'Surface', n('ShaderNodeMixShader', {0: al, 1: tr, 2: mx})); n.put(out, 'Thickness', 0.0); m.surface_render_method = 'DITHERED'; return m


@once
def horn():
    m, n, out = new('robin_bill'); a = n.attr('along', 'Fac'); g = n('ShaderNodeNewGeometry'); po = n('ShaderNodeTexCoord').outputs['Object']
    st = n.noise(n.v('MULTIPLY', po, (1400, 160, 1400)), 1.0, 3.0, .55); base = n.mix(n.step(4.5, -1.5, a), tuple(srgb('#1d1a18')), tuple(srgb('#4a3b2e'))); base = n.mix(n.m('MULTIPLY', st, .5), base, tuple(srgb('#3a322b')))
    bp = n('ShaderNodeBump', {'Height': st, 'Strength': .12, 'Distance': .00005}); p = n('ShaderNodeBsdfPrincipled', {'Base Color': base, 'Roughness': n.m('ADD', .36, n.m('MULTIPLY', st, .22)), 'Specular IOR Level': .38, 'Normal': bp}); n.put(out, 'Surface', p); return m


@once
def mouth():
    m, n, out = new('robin_mouth'); a = n.attr('along', 'Fac'); c = n.mix(n.step(-7.0, 1.0, a), tuple(srgb('#5c1d14')), tuple(srgb('#e08a4c'))); c = n.mix(n.step(2.0, 7.5, a), c, tuple(srgb('#7a4a32')))
    p = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .28, 'Specular IOR Level': .5, 'Subsurface Weight': .25, 'Subsurface Radius': (.004, .0015, .0008), 'Subsurface Scale': .12}); n.put(out, 'Surface', p); return m


@once
def globe():
    """the iris, a very dark brown, round a black pupil, sunk behind the cornea"""
    m, n, out = new('robin_iris'); e = n.xyz(n.attr('eyeco')); r = n.m('SQRT', n.m('ADD', n.m('MULTIPLY', e[0], e[0]), n.m('MULTIPLY', e[1], e[1]))); th = n.m('ARCTAN2', e[1], e[0])
    fib = n.noise(n('ShaderNodeCombineXYZ', {0: n.m('MULTIPLY', n.m('COSINE', th), 3.0), 1: n.m('MULTIPLY', n.m('SINE', th), 3.0), 2: n.m('MULTIPLY', r, .8)}), 6.0, 3.0, .6); iris = n.mix(fib, tuple(srgb('#120905')), tuple(srgb('#35200f')))
    c = n.mix(n.step(.455, .485, r), (0.0006, .0005, .0005), iris); c = n.mix(n.step(.60, .66, r), c, (.0012, .001, .001)); p = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .45, 'Specular IOR Level': .1}); n.put(out, 'Surface', p); return m


@once
def cornea():
    m, n, out = new('robin_cornea'); f = n('ShaderNodeFresnel', {'IOR': 1.46}); f = n.m('MINIMUM', f, .050); g = n('ShaderNodeBsdfAnisotropic', {'Color': (1, 1, 1), 'Roughness': .015}); t = n('ShaderNodeBsdfTransparent'); n.put(out, 'Surface', n('ShaderNodeMixShader', {0: f, 1: t, 2: g})); m.surface_render_method = 'BLENDED'; m.use_transparent_shadow = True; return m


@once
def rim():
    m, n, out = new('robin_eyerim'); po = n('ShaderNodeTexCoord').outputs['Object']; k = n.noise(po, 6500.0, 3.0, .6); bp = n('ShaderNodeBump', {'Height': k, 'Strength': .25, 'Distance': .00004})
    p = n('ShaderNodeBsdfPrincipled', {'Base Color': n.mix(k, tuple(srgb('#0f0d0c')), tuple(srgb('#241e1a'))), 'Roughness': .46, 'Specular IOR Level': .3, 'Normal': bp}); n.put(out, 'Surface', p); return m


@once
def lid():
    """the closed lid: thin buff skin, finely wrinkled round the ball, with a dark margin where the two lids meet"""
    m, n, out = new('robin_lid'); po = n('ShaderNodeTexCoord').outputs['Object']; a = n.attr('along', 'Fac'); k = n.noise(po, 1100.0, 4.0, .6); wr = n.m('ADD', .5, n.m('MULTIPLY', .5, n.m('SINE', n.m('ADD', n.m('MULTIPLY', a, 1.25), n.m('MULTIPLY', k, 9.0)))))
    c = n.mix(n.m('ADD', n.m('MULTIPLY', k, .75), n.m('MULTIPLY', wr, .25)), tuple(srgb('#7c6651')), tuple(srgb('#b0916f'))); c = n.mix(n.m('MULTIPLY', n.step(45.0, 51.5, a), .9), c, tuple(srgb('#191310'))); bp = n('ShaderNodeBump', {'Height': n.m('ADD', wr, k), 'Strength': .30, 'Distance': .00005})
    p = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .58, 'Specular IOR Level': .3, 'Subsurface Weight': .15, 'Subsurface Radius': (.003, .0014, .0008), 'Subsurface Scale': .1, 'Normal': bp}); n.put(out, 'Surface', p); return m


@once
def leg():
    m, n, out = new('robin_leg'); po = n('ShaderNodeTexCoord').outputs['Object']; a = n.noise(po, 420.0, 3.0, .6); b = n('ShaderNodeTexVoronoi', {'Vector': po, 'Scale': 1500.0}, feature='DISTANCE_TO_EDGE').outputs[0]
    c = n.mix(a, tuple(srgb('#3d2a22')), tuple(srgb('#7b5846'))); c = n.mix(n.step(.10, .0, b), c, tuple(srgb('#2a1d18'))); bp = n('ShaderNodeBump', {'Height': n.step(0.0, .16, b), 'Strength': .35, 'Distance': .00005})
    p = n('ShaderNodeBsdfPrincipled', {'Base Color': c, 'Roughness': .42, 'Specular IOR Level': .45, 'Subsurface Weight': .12, 'Subsurface Radius': (.003, .0012, .0008), 'Subsurface Scale': .1, 'Normal': bp}); n.put(out, 'Surface', p); return m


@once
def claw():
    m, n, out = new('robin_claw'); p = n('ShaderNodeBsdfPrincipled', {'Base Color': tuple(srgb('#2b2320')), 'Roughness': .3, 'Specular IOR Level': .5}); n.put(out, 'Surface', p); return m
