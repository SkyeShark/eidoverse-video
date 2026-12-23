"""mats.py: the coat's materials. Cloth lies on two maps: `UVMap` (metres on the pattern: the melton's fibres, 68 mm a tile) and `atlas` (the sleeve's own relief: seams, puckers, hem, the strap's dent, pills)"""
from bl import *
TILE = .06827
DYE0, DYE1 = (.082, .101, .126), (.128, .151, .180)                                              # slate blue, where it is deep and where years have paled it
def knob(s, name, v):
    """a number one can turn later by its name (look_tea.py --vary)"""
    n = s.n('ShaderNodeValue'); n.name = n.label = name; n.outputs[0].default_value = v; return n.outputs[0]
def _tiled(s, name, vec, scale, data=True): mp = s.n('ShaderNodeMapping'); s.l(vec, mp.inputs[0]); mp.inputs['Scale'].default_value = (scale, scale, 1); return s.img(G + '/textures/' + name, mp.outputs[0], data=data)
def _uv(s, name): u = s.n('ShaderNodeUVMap'); u.uv_map = name; return u.outputs[0]
def _bump(s, h, dist, strength, normal=None):
    b = s.n('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = dist; s.l(h, b.inputs['Height'])
    if normal is not None: s.l(normal, b.inputs['Normal'])
    return b.outputs[0]
def _dye(s, uv, pos):
    """the wool's own colour: dark, slate and pale fibres carded together, so that it is never one blue: a heather at the scale of a millimetre or two, every fibre its shade under that, the cloth uneven from years of weather"""
    t = _tiled(s, 'melton_t.png', uv, 1 / TILE, data=False); big = s.noise(pos, 7., 3.); mid = s.noise(pos, 31., 3., .6); c = s.mix(s.rng(big, .30, .72), DYE0, DYE1); c = s.mix(s.rng(mid, .38, .75, 0., .45), c, tuple(q * 1.18 for q in DYE1))
    mp = s.n('ShaderNodeMapping'); s.l(uv, mp.inputs[0]); mp.inputs['Scale'].default_value = (1., .42, 1.); q = mp.outputs[0]; n1, n2 = s.noise(q, 430., 2., .5), s.noise(q, 1250., 2., .5); k = knob(s, 'k_heather', .5); v = s.m1('ADD', s.m1('MULTIPLY', s.m1('SUBTRACT', n1, .5), 3.2), s.m1('MULTIPLY', s.m1('SUBTRACT', n2, .5), 2.2)); f = s.m1('ADD', 1., s.m1('MULTIPLY', v, k)); f = s.m1('MAXIMUM', f, .32)
    c = s.mix(1., c, s.n_rgb(f), 'MULTIPLY'); fl = s.m1('MULTIPLY', s.m1('MULTIPLY', s.rng(n2, .60, .70), s.rng(n1, .46, .60)), s.m1('MULTIPLY', k, .42)); c = s.mix(s.m1('MINIMUM', fl, 1.), c, (.30, .325, .35)); c = s.mix(1., c, s.mix(1., t, (2., 2., 2.), 'MULTIPLY'), 'MULTIPLY'); return s.mix(1., c, s.n_rgb(knob(s, 'k_light', 1.)), 'MULTIPLY'), big, mid
def melton(name='coat_melton', maps=True, sheen=.16):
    s = SN(name); s.n_rgb = lambda v: _grey(s, v); uv, pos = _uv(s, 'UVMap'), s.n('ShaderNodeTexCoord').outputs['Object']; c, big, mid = _dye(s, uv, pos); h = _tiled(s, 'melton_h.png', uv, 1 / TILE); fold = s.a('fold'); nr = None
    c = s.mix(s.rng(fold, .05, .9, 0., .36), c, tuple(q * .55 for q in DYE0)); c = s.mix(s.rng(fold, -.15, -1., 0., .26), c, (.185, .210, .235))             # dark in the old creases, rubbed pale on their ridges
    if maps:
        at = _uv(s, 'atlas'); m = s.n('ShaderNodeSeparateColor'); s.l(s.img(G + '/textures/sleeve_m.png', at, ext='EXTEND'), m.inputs[0]); cav, edge, pill = m.outputs; fine = s.noise(uv, 420., 2., .6); worn = s.m1('MULTIPLY', edge, s.rng(fine, .30, .70, .30, 1.)); c = s.mix(s.m1('MULTIPLY', worn, .34), c, (.205, .230, .255)); c = s.mix(s.m1('MULTIPLY', cav, .62, clamp=True), c, tuple(q * .38 for q in DYE0)); c = s.mix(s.m1('MULTIPLY', pill, .45, clamp=True), c, (.21, .235, .26)); nm = s.n('ShaderNodeNormalMap'); nm.uv_map = 'atlas'; nm.inputs[0].default_value = .85; s.l(s.img(G + '/textures/sleeve_n.png', at, ext='EXTEND'), nm.inputs[1]); nr = nm.outputs[0]
    lint = s.m1('MULTIPLY', s.rng(s.noise(uv, 950., 2., .7), .73, .79), s.rng(mid, .5, .7)); c = s.mix(s.m1('MULTIPLY', lint, .50), c, (.42, .42, .41)); dust = s.noise(pos, 16., 4.); c = s.mix(s.rng(dust, .5, .85, 0., .14), c, (.21, .205, .195))
    p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); s.put(p.inputs['Roughness'], 1.); p.inputs['Specular IOR Level'].default_value = .06; s.l(knob(s, 'k_sheen', sheen), p.inputs['Sheen Weight']); p.inputs['Sheen Roughness'].default_value = .62; s.put(p.inputs['Sheen Tint'], (.62, .70, .82))
    n = _bump(s, h, .00055, 1., nr); s.l(n, p.inputs['Normal']); s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.115, .138, .168, 0.); return s.m
def _grey(s, v): c = s.n('ShaderNodeCombineColor'); [s.put(i, v) for i in c.inputs[:3]]; return c.outputs[0]
def nap(name='coat_nap'):
    """single hairs of the brushed wool: the sun goes through them"""
    s = SN(name); r = s.n('ShaderNodeHairInfo') if False else None; uv = s.a('uvm', 'Vector'); v = s.noise(uv, 900., 1.); c = s.mix(s.rng(v, .3, .7), (.17, .20, .235), (.36, .39, .42)); d = s.n('ShaderNodeBsdfDiffuse'); s.put(d.inputs[0], c); t = s.n('ShaderNodeBsdfTranslucent'); s.put(t.inputs[0], c); a = s.n('ShaderNodeMixShader'); a.inputs[0].default_value = .5; s.l(d.outputs[0], a.inputs[1]); s.l(t.outputs[0], a.inputs[2]); s.l(a.outputs[0], s.out.inputs[0]); s.m['flat'] = (.12, .16, .20, 0.); return s.m
def lining(name='coat_lining', c=(.335, .285, .220)):
    """undyed cotton twill, gone soft"""
    s = SN(name); uv, pos = _uv(s, 'UVMap'), s.n('ShaderNodeTexCoord').outputs['Object']; t = _tiled(s, 'twill_t.png', uv, 50., data=False); h = _tiled(s, 'twill_h.png', uv, 50.); b = s.noise(pos, 24., 3.); col = s.mix(s.rng(b, .3, .75, 0., .5), c, tuple(q * .70 for q in c)); col = s.mix(1., col, s.mix(1., t, (2., 2., 2.), 'MULTIPLY'), 'MULTIPLY'); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], col); p.inputs['Roughness'].default_value = .78; p.inputs['Specular IOR Level'].default_value = .25; s.l(_bump(s, h, .00012, .8), p.inputs['Normal']); s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (*c, 0.); return s.m
def thread(name='coat_thread', c=(.098, .118, .143)):
    """three-ply waxed thread, the cloth's own shade"""
    s = SN(name); uv = _uv(s, 'UVMap'); se = s.n('ShaderNodeSeparateXYZ'); s.l(uv, se.inputs[0]); w = s.m1('SINE', s.m1('MULTIPLY', s.m1('ADD', s.m1('MULTIPLY', se.outputs[0], 1.55), se.outputs[1]), 6.2832)); h = s.rng(w, -1., 1.); col = s.mix(h, tuple(q * .45 for q in c), c); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], col); p.inputs['Roughness'].default_value = .52; p.inputs['Specular IOR Level'].default_value = .35; s.l(_bump(s, h, .00010, .8), p.inputs['Normal']); s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.15, .18, .22, 0.); return s.m
def horn(name='coat_horn'):
    """buffalo horn, turned and polished, dulled by gloves: nearly black, with honey clouds deep in it"""
    s = SN(name); uv = _uv(s, 'UVMap'); mp = s.n('ShaderNodeMapping'); s.l(uv, mp.inputs[0]); mp.inputs['Scale'].default_value = (.055, .15, 1); mp.inputs['Rotation'].default_value = (0, 0, .5); v = s.noise(mp.outputs[0], 1.6, 3., .45); v2 = s.noise(mp.outputs[0], 7., 3., .5); q = s.m1('ADD', v, s.m1('MULTIPLY', s.m1('SUBTRACT', v2, .5), .14)); c = s.mix(s.rng(q, .40, .60), (.020, .013, .009), (.085, .046, .022)); c = s.mix(s.rng(q, .57, .76), c, (.26, .155, .070)); sc = s.noise(uv, 3.1, 5., .75); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], c); s.put(p.inputs['Roughness'], s.rng(sc, .35, .7, .22, .42)); p.inputs['Specular IOR Level'].default_value = .5; p.inputs['Subsurface Weight'].default_value = .12; p.inputs['Subsurface Radius'].default_value = (1., .45, .2); p.inputs['Subsurface Scale'].default_value = .0014; s.l(_bump(s, sc, .00005, .4), p.inputs['Normal']); s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.10, .06, .03, 0.); return s.m
def ice(name='coat_snow'):
    s = SN(name); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], (.86, .90, .96)); p.inputs['Roughness'].default_value = .28; p.inputs['Specular IOR Level'].default_value = .5; p.inputs['Subsurface Weight'].default_value = .3; p.inputs['Subsurface Scale'].default_value = .0006; s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.8, .85, .92, 0.); return s.m
def water(name='coat_drops'):
    """melted: a bead that shows the wet cloth under it"""
    s = SN(name); p = s.n('ShaderNodeBsdfPrincipled'); s.put(p.inputs['Base Color'], (.022, .031, .043)); p.inputs['Roughness'].default_value = .04; p.inputs['Specular IOR Level'].default_value = .55; s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.05, .06, .08, 0.); return s.m
def trousers(name='coat_trousers'):
    """a brown herringbone, seen only at the knees"""
    from bl import coat_wool as cw
    m = cw(name, (.045, .036, .030), (.085, .070, .058), 'caban'); return m
def felt(name='coat_boots'):
    from bl import coat_wool as cw
    m = cw(name, (.050, .040, .032), (.095, .078, .060), 'caban'); return m
def hair(name='guest_hair', c0=(.052, .030, .016), c1=(.150, .092, .050)):
    """an ordinary mid brown; the low sun goes through its edge"""
    s = SN(name); c = s.mix(s.rng(s.a('tone'), -1., 1.), c0, c1); h = s.n('ShaderNodeBsdfHairPrincipled') if False else None; d = s.n('ShaderNodeBsdfDiffuse'); s.put(d.inputs[0], c); t = s.n('ShaderNodeBsdfTranslucent'); s.put(t.inputs[0], s.mix(1., c, (2.2, 1.7, 1.2), 'MULTIPLY')); a = s.n('ShaderNodeMixShader'); a.inputs[0].default_value = .45; s.l(d.outputs[0], a.inputs[1]); s.l(t.outputs[0], a.inputs[2]); g = s.n('ShaderNodeBsdfGlossy'); s.put(g.inputs[0], (.9, .78, .62)); g.inputs['Roughness'].default_value = .34; m = s.n('ShaderNodeMixShader'); m.inputs[0].default_value = .10; s.l(a.outputs[0], m.inputs[1]); s.l(g.outputs[0], m.inputs[2]); s.l(m.outputs[0], s.out.inputs[0]); s.m['flat'] = (.12, .075, .04, 0.); return s.m
def jumper(name='coat_jumper'):
    """the jumper under the coat: dark rib, only ever a shadow in the sleeve's mouth"""
    m = bpy.data.materials.get(name)
    if m: return m
    s = SN(name); p = s.n('ShaderNodeBsdfPrincipled'); g = s.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X'); g.inputs['Scale'].default_value = 60; p.inputs['Roughness'].default_value = .9; s.put(p.inputs['Base Color'], s.mix(s.rng(g.outputs['Color'], 0, 1), (.022, .020, .019), (.052, .047, .043))); p.inputs['Specular IOR Level'].default_value = .1; s.l(p.outputs[0], s.out.inputs[0]); s.m['flat'] = (.04, .036, .033, 0.); return s.m
