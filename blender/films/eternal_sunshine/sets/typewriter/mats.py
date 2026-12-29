"""what the machine is made of. All masks come with the mesh: `edge` = worn rims, `ao` = how open a point lies (dirt sits where it is low). Colours are linear."""
import bpy, os, math
H = os.path.dirname(os.path.abspath(__file__))
class N:
    """a small hand for node trees: numbers, sockets and vectors go in, sockets come out"""
    def __init__(s, name):
        s.m = bpy.data.materials.get(name) or bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial'); s.x = 0
    def node(s, kind, ins=(), out=0, **kw):
        n = s.t.nodes.new(kind); s.x += 1; n.location = (s.x * 40 - 3000, -(s.x % 12) * 160)
        for k, v in kw.items(): setattr(n, k, v)
        for k, v in (ins.items() if isinstance(ins, dict) else enumerate(ins)):
            if v is None: continue
            i = n.inputs[k]
            if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
            elif hasattr(i.default_value, '__len__') and not hasattr(v, '__len__'): i.default_value = [v] * len(i.default_value)
            elif hasattr(i.default_value, '__len__') and len(i.default_value) == 4 and len(v) == 3: i.default_value = (*v, 1)
            else: i.default_value = v
        return n.outputs[out] if out is not None else n
    def f(s, op, a, b=None, c=None, clamp=False): return s.node('ShaderNodeMath', [a, b, c], operation=op, use_clamp=clamp)
    def add(s, a, b): return s.f('ADD', a, b)
    def sub(s, a, b): return s.f('SUBTRACT', a, b)
    def mul(s, a, b): return s.f('MULTIPLY', a, b)
    def ramp(s, v, a, b, lo=0.0, hi=1.0): return s.node('ShaderNodeMapRange', {0: v, 1: a, 2: b, 3: lo, 4: hi}, interpolation_type='SMOOTHSTEP', clamp=True)      # smooth step from a to b
    def lin(s, v, a, b, lo=0.0, hi=1.0): return s.node('ShaderNodeMapRange', {0: v, 1: a, 2: b, 3: lo, 4: hi}, clamp=True)
    def mix(s, f, a, b): n = s.node('ShaderNodeMix', out=None, data_type='RGBA'); [s._put(n.inputs[k], v) for k, v in ((0, f), (6, a), (7, b))]; return n.outputs[2]
    def mixf(s, f, a, b): n = s.node('ShaderNodeMix', out=None, data_type='FLOAT'); [s._put(n.inputs[k], v) for k, v in ((0, f), (2, a), (3, b))]; return n.outputs[0]
    def _put(s, i, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
        else: i.default_value = (*v, 1) if hasattr(v, '__len__') and len(v) == 3 and len(i.default_value) == 4 else v
    def attr(s, name, out='Fac', kind='GEOMETRY'): return s.node('ShaderNodeAttribute', out=out, attribute_name=name, attribute_type=kind)
    def pos(s): return s.node('ShaderNodeTexCoord', out='Object')
    def scale(s, v, k): return s.node('ShaderNodeVectorMath', [v, k], operation='MULTIPLY')
    def noise(s, v, sc, detail=2.0, rough=.5, out=0, dim='3D'): return s.node('ShaderNodeTexNoise', {'Vector': v, 'Scale': sc, 'Detail': detail, 'Roughness': rough}, out=out, noise_dimensions=dim)
    def vor(s, v, sc, feature='F1', out=0, rnd=1.0): return s.node('ShaderNodeTexVoronoi', {'Vector': v, 'Scale': sc, 'Randomness': rnd}, out=out, feature=feature)
    def bump(s, h, dist, strength=1.0, normal=None): return s.node('ShaderNodeBump', {'Height': h, 'Distance': dist, 'Strength': strength, 'Normal': normal})
    def sep(s, v): return s.node('ShaderNodeSeparateXYZ', [v], out=None).outputs
    def vec(s, x, y, z=0.0): return s.node('ShaderNodeCombineXYZ', [x, y, z])
    def image(s, file, v, interp='Linear', ext='EXTEND', out=0):
        im = bpy.data.images.load(os.path.join(H, 'tex', file), check_existing=True); im.colorspace_settings.name = 'Non-Color' if not file.endswith('_col.jpg') else 'sRGB'; return s.node('ShaderNodeTexImage', {0: v}, out=out, image=im, interpolation=interp, extension=ext)
    def bsdf(s, **kw): return s.node('ShaderNodeBsdfPrincipled', {k.replace('_', ' '): v for k, v in kw.items()})
    def done(s, sh): s.t.links.new(sh, s.out.inputs[0]); return s.m
def up(n): return n.sep(n.node('ShaderNodeNewGeometry', out='Normal'))[2]
def dirt(n, p, amount=1.0):
    """0 clean .. 1 full: what has settled in the corners, uneven"""
    a = n.sub(1.0, n.attr('ao')); k = n.noise(p, 160, 3); return n.ramp(n.add(a, n.mul(n.sub(k, .5), .55)), .42, 1.02, 0.0, amount)

def enamel(name, rgb, dark=False):
    """hammered enamel: soft cells drawn together while it dried, chips at the rims down to primer and metal, dust and old hands"""
    n = N(name); p = n.pos(); w = n.node('ShaderNodeVectorMath', [p, n.scale(n.node('ShaderNodeVectorMath', [n.noise(p, 420, 2, out=1), (.5, .5, .5)], operation='SUBTRACT'), .0016)], operation='ADD')
    c = n.vor(w, 620, 'SMOOTH_F1'); fine = n.noise(p, 2600, 2); big = n.noise(p, 34, 3); h = n.add(n.mul(c, 1.0), n.mul(fine, .12)); E, d = n.attr('edge'), dirt(n, p)
    chip = n.add(n.mul(E, 1.0), n.mul(n.sub(n.noise(p, 210, 4, .62), .5), 1.5)); chip = n.add(chip, n.mul(n.sub(big, .5), .7)); bare, prim = n.ramp(chip, 1.02, 1.06), n.ramp(chip, .93, .98)
    col = n.mix(n.ramp(c, .15, .75), tuple(x * 1.22 for x in rgb), tuple(x * .74 for x in rgb)); col = n.mix(n.mul(n.ramp(big, .35, .75), .28), col, tuple(x * .8 + .012 for x in rgb))
    dust = n.mul(n.ramp(up(n), .55, .98), n.ramp(n.noise(p, 60, 4), .3, .8, .04, .20)); col = n.mix(prim, col, (.085, .036, .020)); col = n.mix(bare, col, (.44, .42, .39)); g = n.add(n.mul(d, .75), dust); col = n.mix(g, col, (.115, .098, .075))
    rough = n.mixf(bare, n.add(n.mixf(n.ramp(n.noise(p, 22, 3), .35, .7), .30, .46), n.mul(g, .4)), .38); b = n.bump(h, .00011, .9); b = n.bump(n.sub(1.0, prim), .00009, 1.0, b)
    return n.done(n.bsdf(Base_Color=col, Metallic=bare, Roughness=rough, Coat_Weight=n.mul(n.sub(1.0, n.f('MAXIMUM', prim, g)), .30), Coat_Roughness=.22, Normal=b))
def lint():
    """paper dust, bits of fibre, crumbs of old ink"""
    n = N('tw_lint'); k = n.sep(n.attr('kind', 'Vector')); col = n.mix(k[0], (.66, .63, .56), (.018, .017, .019)); return n.done(n.node('ShaderNodeMixShader', {0: n.mixf(k[0], .30, 0.0), 1: n.bsdf(Base_Color=col, Roughness=.9, Specular_IOR_Level=.2), 2: n.node('ShaderNodeBsdfTranslucent', {0: col})}))
def metal(name, rgb, r0=.26, r1=.46, grime=(.016, .012, .008), grime_amount=.95, grain=(900, 40, 900), pits=.35, rust=0.0, inky=0.0):
    """bare or plated metal: brushed along y, rubbed bright at the rims, brown film of old oil, dirt in the corners"""
    n = N(name); p = n.pos(); br = n.noise(n.scale(p, tuple(g / 100 for g in grain)), 100, 3, .6); film = n.noise(p, 75, 4, .6); E, d = n.attr('edge'), dirt(n, p, grime_amount)
    col = n.mix(n.ramp(film, .35, .75, 0, .55), rgb, tuple(a * b for a, b in zip(rgb, (.66, .61, .54)))); col = n.mix(n.mul(E, .5), col, tuple(min(1, x * 1.25) for x in rgb)); spot = n.mul(n.ramp(n.noise(p, 1300, 2), .70, .78, 0, pits), n.ramp(n.noise(p, 55, 2), .42, .62))
    if rust: rs = n.ramp(n.noise(p, 130, 5, .68), .60, .72, 0, rust); col = n.mix(rs, col, (.13, .045, .016))
    if inky: stain = n.mul(n.mul(n.ramp(n.add(n.noise(p, 190, 5, .68), n.mul(n.sub(film, .5), .5)), .44, .60), n.sub(1.0, n.mul(n.ramp(E, .6, .95), .75))), inky); col = n.mix(stain, col, (.0125, .012, .0155)); d = n.f('MAXIMUM', d, n.mul(stain, .85))
    col = n.mix(n.f('MAXIMUM', d, spot), col, grime if not inky else (.0135, .0125, .015)); met = n.sub(1.0, n.f('MAXIMUM', n.mul(d, .92), spot) if not rust else n.f('MAXIMUM', n.f('MAXIMUM', n.mul(d, .92), spot), n.mul(rs, .8)))
    rough = n.add(n.add(n.mixf(film, r0, r1), n.mul(n.sub(br, .5), .16)), n.mul(n.f('MAXIMUM', d, spot), .35)); return n.done(n.bsdf(Base_Color=col, Metallic=met, Roughness=rough, Normal=n.bump(n.add(n.mul(br, .5), n.mul(spot, -2.0)), .000012, .8)))
def type_steel(name, face, k=1.0, fin=None, dark=False):
    """(k = how much bigger the paper world is than this thing: 1600 for the machine itself, 1 for the giant types) a type drawn and struck from steel: lines of the tool along its sides, a golden brown skin of old oil and heat, the rims rubbed bright, dried ink in the corners. `edge` = worn (on the face: how high), `ao` = open"""
    n = N(name); p = n.scale(n.pos(), (k, k, k)); fin = fin or (lambda n, sh: n.done(sh)); E = n.attr('edge') if k == 1.0 or not face else (lambda e: n.add(n.lin(e, 0.0, .42, 0.0, .35), n.lin(e, .42, 1.0, 0.0, .65)))(n.attr('edge')); a = n.attr('ao'); z = n.sep(p)[2]; kk = n.noise(p, .8, 5, .62); m = n.noise(p, 5.0, 4, .6); f = n.noise(p, 26.0, 3, .65); lines = n.noise(n.scale(p, (1.0, 1.0, .03)), 11.0, 4, .72); fine = n.noise(n.scale(p, (1.0, 1.0, .02)), 55.0, 2, .6); scr = n.ramp(n.noise(n.scale(p, (4.0, .22, 1.0)), 7.0, 3, .75), .67, .72)
    if face:                                                                                               # the struck face: the letter bright and fine-scratched, its flanks and the ground round it dull, ink caked in the corners
        top = n.ramp(n.add(E, n.mul(n.sub(m, .5), .05)), .83, .90); rim = n.mul(n.ramp(E, .93, .985), top); ring = n.mul(n.ramp(E, .50, .84), n.sub(1.0, top)); cake = n.ramp(n.add(n.add(E, n.mul(n.sub(1.0, a), -.9)), n.mul(n.sub(m, .5), .75)), .42, .05); smear = n.mul(n.ramp(n.add(kk, n.mul(n.sub(m, .5), .7)), .55, .72), n.mixf(top, .75, .42)); ink_ = n.f('MAXIMUM', cake, smear); q = n.sep(p)
        turned = lambda ang, sc, lo: n.ramp(n.noise(n.vec(n.add(n.mul(q[0], math.cos(ang) * sc), n.mul(q[1], math.sin(ang) * sc)), n.add(n.mul(q[0], -math.sin(ang) * .28), n.mul(q[1], math.cos(ang) * .28)), 0.0), 3.0, 5, .82), lo, lo + .05); hairs = n.f('MAXIMUM', n.f('MAXIMUM', turned(.5, 17.0, .615), turned(1.9, 14.0, .625)), turned(2.7, 22.0, .635)); hairs = n.mul(hairs, top); pit = n.mul(n.ramp(n.vor(p, 5.5), .085, .035), n.ramp(n.noise(p, 1.7, 2), .45, .60)); worn_ = n.noise(p, 2.2, 5, .7)
        col = n.mix(n.ramp(kk, .3, .7), (.40, .375, .335), (.27, .235, .19)); col = n.mix(ring, col, (.56, .54, .50)); col = n.mix(top, col, n.mix(n.ramp(worn_, .32, .68), (.86, .845, .81), (.60, .575, .53))); col = n.mix(n.mul(hairs, .45), col, (.30, .285, .265)); ink_ = n.f('MAXIMUM', ink_, n.mul(pit, .85)); col = n.mix(ink_, col, (.011, .0105, .012)); met = n.sub(1.0, n.mul(ink_, .97))
        rough = n.mixf(top, n.mixf(kk, .36, .52), n.add(n.mixf(n.ramp(worn_, .3, .7), .10, .30), n.mul(hairs, .18))); rough = n.mixf(rim, rough, .12); rough = n.mixf(ink_, rough, n.mixf(f, .34, .62)); h = n.add(n.add(n.add(n.mul(f, .16), n.mul(worn_, .22)), n.add(n.mul(hairs, -.40), n.mul(pit, -1.3))), n.mul(ink_, n.add(.30, n.mul(m, .7)))); return fin(n, n.bsdf(Base_Color=col, Metallic=met, Roughness=rough, Specular_IOR_Level=.5, Normal=n.bump(h, .016 / k, .7)))
    bright = n.mul(n.ramp(n.add(E, n.mul(n.sub(m, .5), .5)), .55, .85), 1.0); skin = n.ramp(n.add(kk, n.mul(n.sub(lines, .5), .55)), .34, .58) if not dark else n.mul(n.ramp(n.add(kk, n.mul(n.sub(lines, .5), .8)), .40, .66), .85); low = n.ramp(z, 3.4, .9); grime = n.ramp(n.add(n.add(n.sub(1.0, a), n.mul(low, .42)), n.mul(n.sub(m, .5), .95)), .52, .92); rust = n.ramp(n.noise(p, 2.4, 5, .72), .67, .74, 0, .7)
    tone = n.add(.62, n.mul(lines, .76)); gold, raw = (n.mix(n.ramp(m, .3, .75), (.43, .325, .195), (.215, .152, .088)), n.mix(n.ramp(m, .3, .7), (.50, .475, .435), (.33, .30, .26))) if not dark else (n.mix(n.ramp(m, .3, .75), (.150, .122, .090), (.075, .062, .048)), n.mix(n.ramp(m, .3, .7), (.31, .30, .285), (.205, .195, .18)));
    col = n.mix(skin, raw, gold); col = n.node('ShaderNodeVectorMath', [col, n.vec(tone, tone, tone)], operation='MULTIPLY'); col = n.mix(rust, col, (.17, .070, .028)); col = n.mix(bright, col, (.78, .755, .71)); col = n.mix(n.mul(scr, .4), col, (.60, .57, .52)); col = n.mix(n.mul(grime, n.sub(1.0, n.mul(bright, .8))), col, (.017, .0145, .0135))
    met = n.mul(n.sub(1.0, n.mul(skin, .42)), n.sub(1.0, n.f('MAXIMUM', n.mul(grime, .9), n.mul(rust, .85)))); met = n.f('MAXIMUM', met, n.mul(bright, .95)); rough = n.add(n.mixf(skin, .30, .44), n.add(n.mul(n.sub(lines, .5), .28), n.mul(grime, .14))); rough = n.mixf(bright, rough, .24); h = n.add(n.add(lines, n.mul(fine, .4)), n.add(n.mul(scr, -.5), n.mul(grime, n.mul(f, .9)))); return fin(n, n.bsdf(Base_Color=col, Metallic=met, Roughness=rough, Specular_IOR_Level=.5, Normal=n.bump(h, .020 / k, .75)))
def rubber(name='tw_rubber', base=(.017, .017, .018)):
    n = N(name); p = n.pos(); s = n.noise(n.scale(p, (.35, 6, 6)), 240, 3, .6); k = n.noise(p, 90, 4, .6); d = dirt(n, p, .7); col = n.mix(n.ramp(k, .4, .8, 0, .5), base, tuple(x * 2.1 + .004 for x in base)); col = n.mix(n.mul(n.attr('edge'), .35), col, (.05, .048, .045)); col = n.mix(d, col, (.075, .066, .055)); dust = n.ramp(n.noise(p, 1400, 2), .64, .72, 0, .22); col = n.mix(dust, col, (.25, .24, .22))
    return n.done(n.bsdf(Base_Color=col, Roughness=n.add(n.mixf(k, .48, .72), n.mul(dust, .2)), Specular_IOR_Level=.42, Normal=n.bump(n.add(s, n.mul(k, .5)), .00003, .7)))
def keycap(name, base, ink):
    """old cream plastic with a printed legend; letters that are struck often are half rubbed away (object property `worn`)"""
    n = N(name); p = n.pos(); uv = n.attr('legend', 'Vector'); s = n.sep(uv); inside = n.f('GREATER_THAN', s[0], -.5); L = n.image('legends.png', uv); worn = n.attr('worn', kind='OBJECT'); w = n.sep(n.attr('cap', 'Vector')); rr = n.f('SQRT', n.add(n.mul(w[0], w[0]), n.mul(w[1], w[1])))
    k = n.noise(n.node('ShaderNodeVectorMath', [p, n.node('ShaderNodeObjectInfo', out='Location')], operation='ADD'), 700, 4, .65); rub = n.ramp(n.add(n.sub(1.0, rr), n.mul(n.sub(k, .5), 1.3)), n.sub(1.35, n.mul(worn, .95)), n.sub(1.62, n.mul(worn, .95))); m = n.mul(n.mul(n.ramp(L, .487, .52), inside), n.sub(1.0, rub))
    d, E = dirt(n, p, .8), n.attr('edge'); col = n.mix(n.ramp(n.noise(p, 130, 3), .3, .8, 0, .5), base, tuple(x * y for x, y in zip(base, (.86, .80, .66)))); col = n.mix(n.mul(n.ramp(rr, .72, 1.1), .42), col, tuple(x * .52 for x in base)); col = n.mix(m, col, ink); col = n.mix(d, col, (.045, .034, .022))
    rough = n.add(n.sub(n.mixf(n.noise(p, 380, 2), .30, .46), n.mul(rub, .10)), n.mul(d, .3)); return n.done(n.bsdf(Base_Color=col, Roughness=rough, Subsurface_Weight=.12, Subsurface_Radius=(1.0, .7, .4), Subsurface_Scale=.0016, Normal=n.bump(n.sub(k, n.mul(m, .25)), .000022, .6)))
def cloth(name, base, hi, pitch=.21):
    """woven band: threads both ways, uv in millimetres"""
    n = N(name); u = n.sep(n.attr('mm', 'Vector')); u = (n.add(u[0], n.attr('slide', kind='OBJECT')), u[1]); k = 6.2832 / pitch; a, b = n.f('SINE', n.mul(u[0], k)), n.f('SINE', n.mul(u[1], k)); chk = n.f('SINE', n.mul(u[0], k / 2)); over = n.f('GREATER_THAN', n.mul(n.f('SINE', n.mul(u[0], k / 2)), n.f('SINE', n.mul(u[1], k / 2))), 0.0); h = n.mixf(over, n.f('ABSOLUTE', n.f('COSINE', n.mul(u[0], k / 2))), n.f('ABSOLUTE', n.f('COSINE', n.mul(u[1], k / 2)))); p = n.vec(u[0], u[1]); nz = n.noise(p, .9, 4, .6)
    return n, h, nz, u
def ribbon():
    n, h, nz, u = cloth('tw_ribbon', None, None); mid = n.ramp(n.f('ABSOLUTE', n.sub(u[1], 6.5)), 1.2, 5.0, 1.0, 0.0); used = n.mul(mid, n.ramp(nz, .35, .75, .1, 1.0)); col = n.mix(n.mul(used, .7), (.0065, .0062, .0075), (.028, .026, .030)); col = n.mix(n.ramp(h, .55, 1.0, 0, .35), col, (.034, .032, .037))
    # the straight piece and the side pieces are two meshes: near the hook, where they meet, both turn their light toward the same direction
    x = n.f('ABSOLUTE', n.sep(n.attr('mm', 'Vector'))[0]); w = n.mul(n.ramp(x, 16.5, 11.0), n.ramp(x, 7.0, 11.0)); g = n.node('ShaderNodeVectorTransform', [n.node('ShaderNodeNewGeometry', out='Normal')], vector_type='NORMAL', convert_from='WORLD', convert_to='OBJECT'); g = n.node('ShaderNodeVectorMath', [n.scale(g, n.vec(n.sub(1.0, w), n.sub(1.0, w), n.sub(1.0, w))), n.scale(n.vec(0.0, -.9613, .2756), n.vec(w, w, w))], operation='ADD'); g = n.node('ShaderNodeVectorTransform', [n.node('ShaderNodeVectorMath', [g], operation='NORMALIZE')], vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD')
    return n.done(n.bsdf(Base_Color=col, Roughness=n.mixf(used, .50, .78), Sheen_Weight=.12, Sheen_Roughness=.5, Specular_IOR_Level=.4, Normal=n.bump(h, .00006, .9, g)))
def acrylic():
    """clear plate, yellowed a little, scratched; a red line and fine strokes are printed on it (uv `mm`: x along the line, y up, 0 at the foot of the letters)"""
    n = N('tw_acrylic'); p = n.pos(); u = n.sep(n.attr('mm', 'Vector')); c = n.f('FLOORED_MODULO', n.add(u[0], 1.27 + 2.54 * 40), 2.54); tick = n.mul(n.f('LESS_THAN', n.f('ABSOLUTE', n.sub(c, 1.27)), .07), n.mul(n.f('GREATER_THAN', u[1], -3.7), n.f('LESS_THAN', u[1], -2.2))); line = n.f('LESS_THAN', n.f('ABSOLUTE', n.add(u[1], 1.85)), .09); face = n.f('GREATER_THAN', u[2], .5); mark = n.mul(n.f('MAXIMUM', tick, line), face)
    scr = n.ramp(n.noise(n.scale(p, (1, 9, 1)), 800, 3, .7), .64, .74, 0, .5); d = n.ramp(n.noise(p, 120, 4, .6), .52, .85, 0, .30); gl = n.node('ShaderNodeBsdfGlass', {'Color': (1, 1, 1), 'Roughness': .06, 'IOR': 1.01}); fr = n.node('ShaderNodeFresnel', {'IOR': 1.47}); clear = n.node('ShaderNodeBsdfTransparent', {0: n.mix(n.add(n.mul(scr, .3), n.mul(d, .75)), (.975, .97, .945), (.70, .66, .58))}); shine = n.node('ShaderNodeBsdfGlossy', {'Color': (1, 1, 1), 'Roughness': n.add(.07, n.mul(scr, .4)), 'Normal': n.bump(n.noise(p, 130, 2), .00008, .5)})
    s = n.node('ShaderNodeMixShader', {0: n.f('MINIMUM', n.add(fr, n.mul(n.attr('edge'), .22)), .9), 1: clear, 2: shine}); s = n.node('ShaderNodeMixShader', {0: n.mul(scr, .10), 1: s, 2: n.node('ShaderNodeBsdfDiffuse', {0: (.6, .58, .52)})}); m = n.done(n.node('ShaderNodeMixShader', {0: mark, 1: s, 2: n.node('ShaderNodeBsdfDiffuse', {0: n.mix(line, (.55, .53, .48), (.34, .03, .018))})})); n.t.nodes.remove(gl.node); m.surface_render_method = 'BLENDED'; m.use_transparency_overlap = False; return m
def bakelite(): 
    n = N('tw_bakelite'); p = n.pos(); k = n.noise(p, 300, 4, .6); d = dirt(n, p, .85); col = n.mix(n.mul(n.attr('edge'), .5), (.010, .009, .0085), (.030, .026, .022)); col = n.mix(d, col, (.085, .072, .055)); return n.done(n.bsdf(Base_Color=col, Roughness=n.add(n.mixf(k, .22, .42), n.mul(d, .35)), Normal=n.bump(k, .000015, .5)))
def scale():
    """the paper bail: plated steel, strokes and figures sunk and filled with black"""
    n = N('tw_scale'); p = n.pos(); uv = n.attr('scale', 'Vector'); on = n.mul(n.image('scale.png', uv, ext='CLIP'), n.f('GREATER_THAN', n.sep(uv)[1], .001)); br = n.noise(n.scale(p, (.3, 9, 9)), 100, 3, .6); k = n.noise(p, 90, 4, .6); wear = n.ramp(n.noise(p, 420, 3), .58, .75); on = n.mul(on, n.sub(1.0, n.mul(wear, .6))); d = dirt(n, p, .8)
    col = n.mix(n.ramp(k, .4, .8, 0, .5), (.66, .64, .59), (.44, .40, .34)); col = n.mix(n.f('MAXIMUM', on, d), col, (.010, .009, .008)); return n.done(n.bsdf(Base_Color=col, Metallic=n.sub(1.0, n.f('MAXIMUM', on, d)), Roughness=n.add(n.mixf(k, .20, .36), n.mul(n.sub(br, .5), .14)), Normal=n.bump(n.sub(n.mul(br, .2), on), .00003, .8)))
def felt():
    n = N('tw_felt'); p = n.pos(); k = n.noise(p, 1700, 4, .7); return n.done(n.bsdf(Base_Color=n.mix(k, (.018, .017, .015), (.075, .068, .060)), Roughness=.95, Sheen_Weight=.4, Sheen_Roughness=.4, Normal=n.bump(k, .0002, 1.0)))
def dark():
    n = N('tw_dark'); p = n.pos(); k = n.noise(p, 45, 4, .6); d = n.mul(n.ramp(up(n), .3, .95), n.ramp(n.noise(p, 90, 4), .35, .7, .1, .6)); col = n.mix(d, n.mix(k, (.006, .006, .006), (.016, .015, .013)), (.060, .053, .044)); return n.done(n.bsdf(Base_Color=col, Roughness=n.mixf(k, .45, .75), Normal=n.bump(k, .0001, .5)))

def paper():
    """typing paper with typed letters. The mesh carries, for every cell (one face column of 2.54 x 6.35 mm): c_what = (glyph, seed, pressure), c_when = (typed at, lifted at), c_ink and c_dent = (before, typed, lifted), c_off = (dx, dy, turn).
    The object carries `now`, the picture's number: so a letter stands there from the blow on, without a key of its own"""
    n = N('tw_paper'); uv = n.attr('mm', 'Vector'); u = n.sep(uv); q = n.vec(u[0], u[1]); now = n.attr('now', kind='OBJECT'); w, t, ik, dn, of = (n.sep(n.attr(a, 'Vector')) for a in ('c_what', 'c_when', 'c_ink', 'c_dent', 'c_off')); g = w[0]; has = n.f('GREATER_THAN', g, -.5)
    lx = n.sub(n.f('FLOORED_MODULO', u[0], 2.54), 1.27); ly = n.sub(3.175, n.f('FLOORED_MODULO', u[1], 6.35)); x = n.sub(n.sub(lx, of[0]), n.mul(ly, of[2])); y = n.add(n.sub(ly, of[1]), n.mul(lx, of[2]))
    T = n.node('ShaderNodeSeparateColor', [n.image('paper.png', n.vec(n.f('DIVIDE', u[0], 36.0), n.f('DIVIDE', u[1], 36.0)), ext='REPEAT')], out=None).outputs; relief, tone_, form = T[0], T[1], T[2]      # paper.png: the lie of 100,000 fibres, how light the uppermost is, how thick the sheet is there
    fib = n.lin(relief, .24, .72); f2 = n.noise(n.scale(q, (1.0, .35, 1)), 16, 2, .6); f3 = n.noise(n.scale(q, (.35, 1.0, 1)), 13, 2, .6); x2 = n.add(x, n.mul(n.sub(f2, .5), .055)); y2 = n.add(y, n.mul(n.sub(f3, .5), .055))
    def field(x, y): a = n.node('ShaderNodeClamp', [n.add(n.f('DIVIDE', x, 2.54), .5), .006, .994]); b = n.node('ShaderNodeClamp', [n.add(n.f('DIVIDE', y, 6.35), .5), .003, .997]); r = n.f('FLOOR', n.f('DIVIDE', n.add(g, .5), 16)); c = n.sub(n.f('FLOOR', n.add(g, .5)), n.mul(r, 16)); return n.mul(n.sub(n.image('type_sdf.png', n.vec(n.f('DIVIDE', n.add(c, a), 16), n.sub(1.0, n.f('DIVIDE', n.add(r, n.sub(1.0, b)), 6)))), .5), 1.2)      # mm, positive inside the letter
    d0, d1 = field(x, y), field(x2, y2); typed, lifted = n.f('GREATER_THAN', now, n.sub(t[0], .001)), n.f('GREATER_THAN', now, n.sub(t[1], .001)); st = lambda s: n.mul(n.mixf(lifted, n.mixf(typed, s[0], s[1]), s[2]), has); I, D = st(ik), st(dn)
    k = 6.2832 / .19; wx, wy = n.add(u[0], n.mul(u[1], .06)), n.sub(u[1], n.mul(u[0], .06)); weave = n.mul(n.add(n.f('ABSOLUTE', n.f('SINE', n.mul(wx, k / 2))), n.f('ABSOLUTE', n.f('SINE', n.mul(wy, k / 2)))), .5)          # the ribbon's threads
    blot = n.noise(n.node('ShaderNodeVectorMath', [q, n.vec(n.mul(w[1], 37.0), 0, 0)], operation='ADD'), 1.15, 3, .6); uneven = n.add(n.mul(n.sub(blot, .5), .85), n.mul(n.add(n.mul(lx, n.sub(w[1], .5)), n.mul(ly, n.sub(n.f('FRACT', n.mul(w[1], 7.3)), .5))), .42)); press = n.add(w[2], uneven)
    body = n.ramp(n.add(d1, n.mul(n.sub(fib, .5), .085)), -.024, .036); rim = n.ramp(d1, .02, .11, 1.0, 0.0); tone = n.add(n.add(n.mul(press, .75), n.mul(n.sub(weave, .62), .55)), n.add(n.mul(rim, .16), n.add(n.mul(n.sub(f2, .5), .30), n.mul(n.sub(fib, .5), .46)))); inkd = n.mul(body, n.ramp(tone, -.15, .42, .64, 1.0)); halo = n.mul(n.ramp(d1, -.17, .0), n.ramp(fib, .48, .75, 0, .16)); ink = n.mul(n.f('MAXIMUM', inkd, halo), I)
    speck = n.mul(n.mul(n.ramp(n.noise(q, 8.0, 1), .78, .82), n.ramp(d0, -.45, -.05)), n.mul(I, .55)); ink = n.f('MAXIMUM', ink, speck); was = n.mul(n.sub(D, I), n.mul(n.ramp(d1, -.12, .05), n.ramp(fib, .3, .6, .4, 1.0))); chalk = n.f('MAXIMUM', n.mul(was, lifted), 0.0)
    win = n.mul(n.ramp(n.f('ABSOLUTE', lx), 1.27, 1.17), n.ramp(n.f('ABSOLUTE', ly), 3.17, 3.0)); sink = n.mul(n.mul(n.ramp(n.add(d0, n.mul(n.sub(fib, .5), .03)), -.20, .05), D), n.mul(win, n.lin(n.add(w[2], n.mul(uneven, .5)), .2, 1.1, .62, 1.08)))
    base = n.mix(n.ramp(n.noise(q, .035, 3), .3, .7), (.742, .704, .610), (.765, .735, .655)); base = n.mix(n.ramp(relief, .47, .22, 0, .17), base, (.60, .555, .465)); base = n.mix(n.mul(n.sub(1.0, tone_), .11), base, (.62, .585, .50)); base = n.mix(n.ramp(form, .30, .52, .025, 0.0), base, (.60, .56, .47)); base = n.mix(n.ramp(form, .805, .86, 0, .62), base, (.30, .235, .165)); base = n.mix(n.ramp(n.noise(n.scale(q, (1, .22, 1)), 2.2, 4, .7), .70, .78, 0, .35), base, (.60, .55, .45)); base = n.mix(n.mul(chalk, .55), base, (.86, .86, .84)); col = n.mix(ink, base, (.0115, .0105, .0135))
    # pencil: tex/pencil.png lies over a small part of the sheet; the object's `dots` and `stet` (0..1) say how far the hand has come
    pq = n.node('ShaderNodeSeparateColor', [n.image('pencil.png', n.vec(n.f('DIVIDE', n.sub(u[0], 98.0), 44.0), n.sub(1.0, n.f('DIVIDE', n.sub(u[1], 42.0), 12.0))), ext='CLIP')], out=None).outputs; far = n.f('GREATER_THAN', u[0], 116.8); prog = n.mixf(far, n.attr('dots', kind='OBJECT'), n.attr('stet', kind='OBJECT')); on = n.mul(n.ramp(pq[1], n.add(prog, .004), n.sub(prog, .004)), n.f('GREATER_THAN', prog, .0001)); lead = n.mul(pq[0], on); graph = n.mul(n.ramp(n.add(n.add(n.mul(lead, 1.25), n.mul(n.sub(fib, .5), .70)), n.mul(n.sub(f3, .5), .25)), .34, .76), n.f('GREATER_THAN', lead, .02)); col = n.mix(n.mul(graph, .95), col, (.062, .062, .067)); sink = n.add(sink, n.mul(n.mul(pq[2], on), .38))
    nb = n.bump(n.add(relief, n.mul(n.noise(q, 1.6, 2, .6), .25)), .000021, 1.0); b = n.bsdf(Base_Color=col, Roughness=n.mixf(graph, n.mixf(n.mul(ink, .8), .86, .62), .52), Specular_IOR_Level=n.mixf(graph, .32, .30), Normal=nb); tr = n.node('ShaderNodeBsdfTranslucent', {0: n.mix(n.ramp(fib, .3, .7, 0, .35), n.mix(ink, (.80, .72, .56), (.02, .018, .02)), (.55, .47, .34)), 1: nb}); disp = n.node('ShaderNodeDisplacement', {'Height': n.mul(sink, -1.0), 'Midlevel': 0.0, 'Scale': .000085}, space='OBJECT'); n.t.links.new(disp, n.out.inputs['Displacement']); n.m.displacement_method = 'BOTH'      # where the mesh is fine (typer: relief) the dent is a real hollow that throws a shadow, elsewhere only its shading
    return n.done(n.node('ShaderNodeMixShader', {0: n.mul(n.mul(n.sub(1.0, ink), n.sub(1.0, graph)), n.ramp(form, .25, .62, .285, .255)), 1: b, 2: tr}))
def tape_data():
    """what the tape has carried off: one pixel a cell of 2.54 mm, (glyph + 1, picture of the blow, 0, 1); typer.play writes it"""
    im = bpy.data.images.get('tw_tape_data') or bpy.data.images.new('tw_tape_data', 64, 1, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.use_half_precision = False; im.pixels.foreach_set([0.0, 0.0, 0.0, 1.0] * 64); im.pack(); return im
def tape():
    """the white correction tape: a chalky film; where a letter was lifted the chalk is gone and grey ink sticks in its place. `mm`: x along the tape from its middle, y up; object properties: now, slide (mm it has run)"""
    n = N('tw_tape'); u = n.sep(n.attr('mm', 'Vector')); x = n.add(u[0], n.attr('slide', kind='OBJECT')); q = n.vec(x, u[1]); now = n.attr('now', kind='OBJECT'); fib = n.noise(q, 6, 3, .6); cell = n.f('FLOOR', n.f('DIVIDE', x, 2.54)); D = n.sep(n.node('ShaderNodeTexImage', {0: n.vec(n.f('DIVIDE', n.add(cell, .5), 64), .5)}, image=tape_data(), interpolation='Closest', extension='CLIP')); g = n.sub(D[0], 1.0); on = n.mul(n.f('GREATER_THAN', D[0], .5), n.f('GREATER_THAN', now, n.sub(D[1], .001)))
    a = n.node('ShaderNodeClamp', [n.sub(n.f('DIVIDE', x, 2.54), cell), .006, .994]); b = n.node('ShaderNodeClamp', [n.add(n.f('DIVIDE', n.add(u[1], -.175), 6.35), .5), .003, .997]); r = n.f('FLOOR', n.f('DIVIDE', n.add(g, .5), 16)); c = n.sub(n.f('FLOOR', n.add(g, .5)), n.mul(r, 16)); d = n.mul(n.sub(n.image('type_sdf.png', n.vec(n.f('DIVIDE', n.add(c, a), 16), n.sub(1.0, n.f('DIVIDE', n.add(r, n.sub(1.0, b)), 6)))), .5), 1.2)
    m = n.mul(n.mul(n.ramp(n.add(d, n.mul(n.sub(fib, .5), .10)), -.05, .06), on), n.ramp(fib, .25, .7, .45, .95)); col = n.mix(n.ramp(n.noise(q, .5, 3), .3, .7), (.80, .79, .755), (.735, .72, .675)); col = n.mix(m, col, (.15, .145, .155)); return n.done(n.bsdf(Base_Color=col, Roughness=.62, Specular_IOR_Level=.35, Normal=n.bump(n.sub(n.mul(fib, .3), n.mul(m, 1.0)), .00004, .8)))

def all_mats():
    M = dict(enamel=enamel('tw_enamel', (.088, .172, .142)), bar=metal('tw_steel_bar', (.46, .43, .385), .24, .42, grain=(900, 900, 40)), steel=metal('tw_steel', (.46, .45, .425), .28, .48, rust=.30), guide=metal('tw_nickel', (.60, .59, .565), .22, .38, grime=(.020, .016, .012), grime_amount=.9, grain=(60, 900, 900), pits=.25), dull=metal('tw_steel_dark', (.115, .108, .098), .38, .62, rust=.5), chrome=metal('tw_chrome', (.80, .79, .755), .07, .20, grime=(.05, .042, .032), grime_amount=.75, pits=.0), slug=type_steel('tw_slug', True, 1600.0), slugside=type_steel('tw_slug_side', False, 1600.0), fork=metal('tw_fork_metal', (.60, .59, .565), .22, .38, grime=(.020, .016, .012), grime_amount=.9, grain=(60, 900, 900), pits=.25, inky=.85), lint=lint(), rubber=rubber(), platen=rubber('tw_platen', (.014, .014, .015)), key=keycap('tw_key', (.690, .600, .425), (.022, .026, .022)), keyg=keycap('tw_key_green', (.045, .088, .072), (.62, .55, .40)),
             ribbon=ribbon(), acrylic=acrylic(), bakelite=bakelite(), scale=scale(), felt=felt(), dark=dark(), paper=paper(), tape=tape()); return M
