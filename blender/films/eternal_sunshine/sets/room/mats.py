"""the materials of the room, in layers: bare wood, old blue-green paint, off-white paint, yellow and soot, dust. Node trees written by a small helper"""
import os, bpy
HERE = os.path.dirname(os.path.abspath(__file__)); TEX = os.path.join(HERE, 'tex')
def image(name, data=False):
    i = bpy.data.images.get(name)
    if i is None: i = bpy.data.images.load(os.path.join(TEX, name)); i.name = name; i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return i
class Net:
    """n = Net('name'); every call takes sockets or numbers and gives back a socket"""
    def __init__(s, name):
        s.m = bpy.data.materials.get(name) or bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial'); s.seen = {}
    def node(s, kind, inputs=None, **props):
        n = s.t.nodes.new('ShaderNode' + kind); [setattr(n, k, v) for k, v in props.items()]
        for k, v in (inputs or {}).items(): s.put(n.inputs[k], v)
        return n
    def put(s, sock, v):
        if v is None: return
        if hasattr(v, 'is_output'): s.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and hasattr(sock, 'default_value') and sock.type == 'RGBA': sock.default_value = (*v[:3], 1)
        else: sock.default_value = v
    def math(s, op, a, b=None, c=None, clamp=False): return s.node('Math', {i: v for i, v in enumerate((a, b, c)) if v is not None}, operation=op, use_clamp=clamp).outputs[0]
    def add(s, a, b, clamp=False): return s.math('ADD', a, b, clamp=clamp)
    def sub(s, a, b, clamp=False): return s.math('SUBTRACT', a, b, clamp=clamp)
    def mul(s, a, b, clamp=False): return s.math('MULTIPLY', a, b, clamp=clamp)
    def inv(s, a): return s.math('SUBTRACT', 1.0, a, clamp=True)
    def step(s, x, a, b, lo=0.0, hi=1.0): return s.node('MapRange', {0: x, 1: a, 2: b, 3: lo, 4: hi}, interpolation_type='SMOOTHSTEP').outputs[0]
    def ramp(s, x, a, b, lo=0.0, hi=1.0): return s.node('MapRange', {0: x, 1: a, 2: b, 3: lo, 4: hi}, clamp=True).outputs[0]
    def mix(s, f, a, b, how='MIX'): return s.node('Mix', {0: f, 6: a, 7: b}, data_type='RGBA', blend_type=how, clamp_factor=True).outputs[2]
    def blend(s, f, a, b): return s.node('Mix', {0: f, 2: a, 3: b}, data_type='FLOAT', clamp_factor=True).outputs[0]
    def uv(s, name):
        if name not in s.seen: s.seen[name] = s.node('UVMap', uv_map=name).outputs[0]
        return s.seen[name]
    def scaled(s, vec, k, shift=(0, 0, 0)): return s.node('Mapping', {0: vec, 1: shift, 3: (k, k, 1) if not isinstance(k, tuple) else (*k, 1)}).outputs[0]
    def tex(s, name, vec, data=False, ext='REPEAT'): n = s.node('TexImage', {0: vec}, extension=ext); n.image = image(name, data); return n
    def split(s, col): n = s.node('SeparateColor', {0: col}); return n.outputs
    def attr(s, name, kind='GEOMETRY'):
        k = 'a_' + name
        if k not in s.seen: s.seen[k] = s.node('Attribute', attribute_name=name, attribute_type=kind)
        return s.seen[k]
    def noise(s, vec, scale, detail=3.0, rough=.55): return s.node('TexNoise', {'Vector': vec, 'Scale': scale, 'Detail': detail, 'Roughness': rough}).outputs[0]
    def normal(s, col, strength, uv='grain'): return s.node('NormalMap', {0: strength, 1: col}, uv_map=uv).outputs[0]
    def bump(s, height, dist, strength=1.0, normal=None): return s.node('Bump', {'Strength': strength, 'Distance': dist, 'Height': height, 'Normal': normal}).outputs[0]
    def flat(s, a, b, k):
        """two normal maps laid over one another before they are bent into place: a + (b - .5) * k"""
        return s.node('Mix', {0: k, 6: a, 7: b}, data_type='RGBA', blend_type='OVERLAY', clamp_factor=True).outputs[2]
    def surface(s, **k):
        names = dict(col='Base Color', rough='Roughness', metal='Metallic', nor='Normal', spec='Specular IOR Level', ior='IOR', alpha='Alpha', emit='Emission Color', power='Emission Strength', coat='Coat Weight', coat_rough='Coat Roughness', sheen='Sheen Weight', sheen_rough='Sheen Roughness', sub='Subsurface Weight', sub_r='Subsurface Radius', trans='Transmission Weight')
        b = s.node('BsdfPrincipled', {names[a]: v for a, v in k.items()}); s.t.links.new(b.outputs[0], s.out.inputs['Surface']); s.b = b; return s.m
GRAIN = 1.9                                                                                 # metres of old boards in one tile of the wood photograph
def wood_colour(n, dark=.80, grey=.30, scale=1 / GRAIN):
    c = n.tex('wood_c.jpg', n.scaled(n.uv('grain'), scale)).outputs[0]; h = n.node('HueSaturation', {'Saturation': 1 - grey, 'Value': dark, 'Color': c}).outputs[0]; return h
def painted(name, top=(.74, .72, .665), under=(.36, .50, .465), mapped=None, wear=0.0, soot=.35, yellow=(.585, .515, .385), gloss=.42, relief=1.0, edges=.42, scale=1.0, wood=(.80, .30), groove=.62, old=True, dust=0.0, chips=1.0, deep=.30, cracks=.50):
    """paint on wood. mapped = map of its own (red: kept clean, green: worn, blue: soot). 'w' on the mesh: red = outer edge, green = joint, blue = chance. Dents, scratches and the outlines of the flakes come from photographs of old painted boards (maps.py plank, flakes)"""
    n = Net(name); w = n.split(n.attr('w').outputs[0]); edge, joint, chance = w[0], w[1], w[2]; g = n.uv('grain')
    if mapped: m = n.split(n.tex(mapped, n.uv('map'), True, 'EXTEND').outputs[0]); pale, worn, smoke = m[0], n.add(m[1], wear), m[2]
    else: pale, worn, smoke = 0.0, wear, soot
    pv = n.scaled(g, (1 / 1.46, 1 / 1.9)); pd = n.split(n.tex('plank_d.jpg', pv, True).outputs[0]); fine, wide = n.mul(pd[0], 2.0), n.mul(pd[1], 2.0); big = n.noise(g, 3.1, 2.0); herd = n.step(n.noise(g, 1.35, 3.0, .6), .42, .74, .15, 1.30)
    fl = n.split(n.tex('flakes.png', n.scaled(g, scale), True).outputs[0]); worn = n.mul(n.add(worn, n.add(n.mul(edge, edges), n.mul(joint, .12))), herd); e = n.add(n.sub(fl[0], .5), n.math('MINIMUM', n.mul(n.sub(n.mul(worn, chips), fl[1]), 5.0), .07))        # every spot comes off as a whole when its time has come
    bare_top = n.step(e, -.010, .014); e2 = n.sub(e, n.add(deep, n.mul(fl[2], .24)) if old else .03); bare_all = n.step(e2, -.010, .016)
    smoke = n.math('MULTIPLY', smoke, n.sub(1.0, n.mul(pale, .92)), clamp=True); smoke = n.add(smoke, n.mul(n.sub(chance, .5), .10))
    tone = n.mul(n.add(1.0, n.mul(n.sub(fine, 1.0), 2.4)), n.add(1.0, n.mul(n.sub(wide, 1.0), .8))); col = n.mix(n.mul(smoke, 1.05), top, yellow); col = n.mix(n.mul(n.math('POWER', smoke, 2.5), .50), col, tuple(c * .42 for c in yellow)); col = n.mix(1.0, col, n.node('CombineColor', {0: tone, 1: n.math('POWER', tone, 1.12), 2: n.math('POWER', tone, 1.30)}).outputs[0], 'MULTIPLY')
    col = n.mix(n.mul(joint, groove), col, tuple(c * .26 for c in yellow)); gr = n.split(n.tex('grime.png', n.scaled(g, 1 / 1.2, (.37, .11, 0)), True).outputs[0]); col = n.mix(n.mul(gr[0], .16), col, tuple(c * .30 for c in yellow)); col = n.mix(n.mul(gr[1], cracks), col, tuple(c * .30 for c in yellow)); col = n.mix(n.mul(gr[2], .10), col, tuple(c * .45 for c in yellow))
    rim = n.mul(n.step(e, -.105, -.018), .62); col = n.mix(rim, col, tuple(min(.92, c * 1.16 + .03) for c in top)); inner = n.mul(n.step(e, .15, .0), .42)                                                                 # the broken edge of the paint is fresh and pale, in the hole beside it sits dirt
    lower = n.mix(n.mul(fl[2], .6), under, tuple(c * .74 for c in under)); lower = n.mix(inner, lower, tuple(c * .36 for c in under)); col = n.mix(bare_top, col, lower); wc = n.mix(n.mul(n.step(e2, .14, .0), .35), wood_colour(n, *wood), (.10, .075, .05)); col = n.mix(bare_all, col, wc)
    rough = n.add(gloss, n.add(n.mul(smoke, .22), n.mul(n.sub(pd[2], .5), .30))); rough = n.blend(bare_top, rough, .66); rough = n.blend(bare_all, rough, .80)
    wn = n.tex('wood_n.jpg', n.scaled(g, 1 / GRAIN), True).outputs[0]; flatn = (.5, .5, 1.0); base = n.mix(n.blend(bare_all, .16 * relief, .95), flatn, wn); base = n.flat(base, n.tex('plank_n.jpg', pv, True).outputs[0], n.blend(bare_top, .85 * relief, .25)); nor = n.normal(base, 1.0)
    step_ = n.add(n.add(n.mul(bare_top, .55), n.mul(bare_all, .45)), n.mul(gr[1], cracks * .5)); nor = n.bump(step_, -.00055, 1.0, nor)
    if dust: up = n.split(n.node('NewGeometry').outputs['Normal'])[2]; col, rough, nor, cover = dust_over(n, col, rough, nor, n.mul(n.step(up, .55, .98), dust), 8.3); return n.surface(col=col, rough=rough, nor=nor, spec=n.blend(cover, .45, .1))
    return n.surface(col=col, rough=rough, nor=nor, spec=.45)
def floor():
    """grey-white floor paint over wood; map: red = walked on, green = dirt, blue = dust"""
    n = Net('floor'); g = n.uv('grain'); m = n.split(n.tex('floor.png', n.uv('map'), True, 'EXTEND').outputs[0]); worn, dirt, dust = m[0], m[1], m[2]; w = n.split(n.attr('w').outputs[0]); edge, joint, chance = w[0], w[1], w[2]; pd = n.split(n.tex('plank_d.jpg', n.scaled(g, (1 / 1.46, 1 / 1.9), (.21, .037, 0)), True).outputs[0]); fine, wide = n.mul(pd[0], 2.0), n.mul(pd[1], 2.0)
    fibre = n.tex('brush_h.jpg', n.scaled(g, 2.0), True).outputs[0]; big = n.noise(g, 2.3, 3.0); field = n.tex('chip.png', n.scaled(g, .8), True).outputs[0]; wt = n.tex('wood_c.jpg', n.scaled(g, 1 / 2.12)); wl = n.split(wt.outputs[0])[1]; fl = n.split(n.tex('flakes.png', n.scaled(g, .8), True).outputs[0])
    field = n.add(field, n.add(n.mul(n.sub(fibre, .5), .26), n.add(n.mul(n.sub(big, .5), .46), n.mul(n.sub(wl, .42), .55))))                                                     # the soft early wood loses its paint first, the hard rings keep it
    v = n.node('SeparateXYZ', {0: g}).outputs[1]; side = n.math('ABSOLUTE', n.sub(n.math('FRACT', n.add(n.mul(v, 12 / 2.12), .5)), .5)); by_joint = n.mul(n.step(side, .355, .492), n.ramp(n.noise(g, 13.0, 4.0, .65), .30, .70))                                     # dirt gathers along the joints, here more, there less
    worn = n.add(worn, n.add(n.mul(edge, .34), n.mul(n.sub(chance, .5), .10))); limit = n.sub(1.05, n.mul(worn, 1.22)); e = n.sub(field, limit); thin = n.step(e, -.16, .05); bare = n.math('MAXIMUM', n.step(e, -.004, .026), n.step(n.add(n.sub(fl[0], .5), n.math('MINIMUM', n.mul(n.sub(n.mul(worn, .85), fl[1]), 5.0), .05)), -.010, .014))
    tone = n.mul(n.add(1.0, n.mul(n.sub(fine, 1.0), 3.4)), n.add(1.0, n.mul(n.sub(wide, 1.0), 1.1))); paint = n.mix(n.mul(big, .45), (.50, .49, .455), (.43, .42, .385)); paint = n.mix(1.0, paint, n.node('CombineColor', {0: tone, 1: n.math('POWER', tone, 1.08), 2: n.math('POWER', tone, 1.2)}).outputs[0], 'MULTIPLY'); paint = n.mix(n.mul(thin, .40), paint, (.33, .29, .235)); rim = n.mul(n.mul(n.step(e, -.040, -.008), n.sub(1.0, bare)), .45); paint = n.mix(rim, paint, (.60, .585, .54))
    wc = n.node('HueSaturation', {'Saturation': .62, 'Value': .62, 'Color': wt.outputs[0]}).outputs[0]; wc = n.mix(n.mul(worn, .35), wc, n.mix(.5, wc, (.16, .115, .075))); wc = n.mix(n.mul(n.mul(n.step(e, .070, .015), bare), .40), wc, (.060, .043, .028))
    col = n.mix(bare, paint, wc); col = n.mix(n.mul(dirt, .55), col, (.115, .092, .066)); col = n.mix(n.mul(by_joint, .42), col, (.105, .083, .060)); col = n.mix(n.mul(joint, .9), col, (.022, .017, .012)); lint = n.tex('dust_h.jpg', n.scaled(g, 6.0), True).outputs[0]; dm = n.math('MULTIPLY', dust, n.step(lint, .35, .75, .35, 1.0), clamp=True); col = n.mix(n.mul(dm, .62), col, (.42, .39, .345))
    rough = n.blend(bare, n.add(.34, n.add(n.mul(fibre, .10), n.mul(n.sub(pd[2], .5), .35))), n.ramp(worn, .2, 1.0, .74, .46)); rough = n.blend(n.mul(dm, .8), rough, .95); rough = n.add(rough, n.add(n.mul(dirt, .12), n.mul(by_joint, .18)))
    base = n.mix(n.blend(bare, .34, .9), (.5, .5, 1.0), n.tex('wood_n.jpg', n.scaled(g, 1 / 2.12), True).outputs[0]); base = n.flat(base, n.tex('plank_n.jpg', n.scaled(g, (1 / 1.46, 1 / 1.9), (.21, .037, 0)), True).outputs[0], n.blend(bare, .85, .15)); nor = n.bump(bare, -.0005, 1.0, n.normal(base, 1.0))
    return n.surface(col=col, rough=rough, nor=nor, spec=.45)
def nail():
    n = Net('nail'); w = n.split(n.attr('w').outputs[0]); a = n.noise(n.uv('grain'), 700.0, 3.0); c = n.mix(n.step(n.add(w[2], n.mul(n.sub(a, .5), .5)), .50, .62), (.085, .058, .040), (.36, .345, .315)); c = n.mix(w[1], c, (.030, .022, .016)); return n.surface(col=c, rough=.72, spec=.3)
def dust_over(n, col, rough, nor, amount, uv_scale, seen=(.43, .405, .365), uv='grain'):
    """a coat of dust over anything: an even pale film, grainy from near, here and there a bright crumb; matt. amount 0..1"""
    g = n.uv(uv); h = n.tex('dust_h.jpg', n.scaled(g, uv_scale), True).outputs[0]; coarse = n.tex('dust_h.jpg', n.scaled(g, uv_scale * .37, (.31, .77, 0)), True).outputs[0]; mid = n.noise(g, 620.0, 2.0, .7); lint = n.mul(n.step(n.tex('lint.jpg', n.scaled(g, uv_scale * 2.3, (.17, .63, 0)), True).outputs[0], .30, .95), n.step(n.noise(g, 9.0, 3.0), .46, .66)); crumb = n.mul(n.math('MAXIMUM', n.mul(n.step(coarse, .84, .95), .7), n.mul(lint, .45)), n.step(amount, .12, .40))
    film = n.mul(amount, n.add(.24, n.add(n.mul(n.ramp(mid, .25, .75), .17), n.mul(n.ramp(h, .35, .75), .14)))); cover = n.math('ADD', film, n.mul(crumb, .42), clamp=True); dn = n.tex('dust_n.jpg', n.scaled(g, uv_scale), True).outputs[0]
    tone = n.mix(n.math('MAXIMUM', crumb, n.mul(n.ramp(h, .5, .9), .5)), seen, tuple(min(1, c * 1.32) for c in seen)); return n.mix(cover, col, tone), n.blend(n.math('POWER', cover, .5), rough, 1.0), n.node('Mix', {0: n.mul(cover, .9), 4: nor, 5: n.normal(dn, .8, uv)}, data_type='VECTOR', clamp_factor=True).outputs[1], cover
def desk(name='desk', dusty=False):
    n = Net(name); g = n.uv('grain'); w = n.split(n.attr('w').outputs[0]); edge, joint, chance = w[0], w[1], w[2]; s = 1 / .95; ct = n.tex('desk_c.jpg', n.scaled(g, s)); col = n.node('HueSaturation', {'Saturation': 1.0, 'Value': .50 if dusty else .60, 'Color': ct.outputs[0]}).outputs[0]; fibre = n.tex('brush_h.jpg', n.scaled(g, 1.6), True).outputs[0]; big = n.noise(g, 5.0, 3.0)
    if dusty: m = n.split(n.tex('desk_dust.png', n.uv('map'), True, 'EXTEND').outputs[0]); lay, rings, worn = m[0], m[1], m[2]
    else: lay, rings, worn = 0.0, 0.0, .12
    worn = n.add(worn, n.add(n.mul(edge, .55), n.mul(n.sub(fibre, .5), .5))); light = n.step(worn, .42, .75); raw = n.mix(big, (.225, .130, .066), (.150, .084, .042)); col = n.mix(n.mul(light, .70), col, raw); col = n.mix(n.mul(joint, .85), col, (.012, .008, .005)); col = n.mix(n.mul(rings, .72), col, (.018, .011, .007))
    rough = n.add(n.tex('desk_r.jpg', n.scaled(g, s), True).outputs[0], n.mul(light, .18)); rough = n.ramp(rough, .2, .9, .30, .66); rough = n.sub(rough, n.mul(rings, .08)); nor = n.normal(n.tex('desk_n.jpg', n.scaled(g, s), True).outputs[0], .38)
    if dusty: col, rough, nor, cover = dust_over(n, col, rough, nor, n.math('MULTIPLY', lay, n.sub(1.0, n.mul(rings, .75)), clamp=True), 8.3); return n.surface(col=col, rough=n.add(rough, .10), nor=nor, spec=n.blend(cover, .20, .04))
    return n.surface(col=col, rough=rough, nor=nor, spec=.40)
def shelf_top():
    n = Net('shelf_top'); painted('shelf_top', top=(.115, .185, .178), under=(.34, .33, .27), wear=.10, soot=.22, yellow=(.085, .11, .10), gloss=.36, edges=.5, old=False, cracks=.10, relief=.45)
    s = Net.__new__(Net); s.m = n.m; s.t = n.m.node_tree; s.seen = {}; s.out = next(q for q in s.t.nodes if q.bl_idname == 'ShaderNodeOutputMaterial'); b = next(q for q in s.t.nodes if q.bl_idname == 'ShaderNodeBsdfPrincipled'); src = lambda k: b.inputs[k].links[0].from_socket
    m = s.split(s.tex('shelf_dust.png', s.uv('map'), True, 'EXTEND').outputs[0]); up = s.split(s.node('NewGeometry').outputs['Normal'])[2]; amount = s.mul(m[0], s.step(up, .6, .97)); col, rough, nor, cover = dust_over(s, src('Base Color'), src('Roughness'), src('Normal'), amount, 8.3)
    for k, v in (('Base Color', col), ('Roughness', rough), ('Normal', nor), ('Specular IOR Level', s.blend(cover, .40, .05))): s.t.links.new(v, b.inputs[k])
    return s.m
def metal(name, col, rough=.32, tarnish=(.12, .085, .05), amount=.35, green=0.0, size=9.0):
    """bare metal ('w' red = edge, green = corner, blue = touched): a brown film with photographed blotches where nobody touches it, bright and scratched on its edges and where fingers push; green: verdigris in the corners"""
    n = Net(name); g = n.uv('grain'); w = n.split(n.attr('w').outputs[0]); edge, joint, touch = w[0], w[1], w[2]; tr = n.split(n.tex('traces.jpg', n.scaled(g, size), True).outputs[0]); tr2 = n.split(n.tex('traces.jpg', n.scaled(g, size * .31, (.4, .2, 0)), True).outputs[0]); scr, blot, print_ = tr[0], n.add(n.mul(tr[1], .15), n.mul(tr2[1], .85)), tr[2]
    keep = n.math('MAXIMUM', n.mul(edge, .9), n.step(n.add(touch, n.mul(n.sub(tr2[1], .5), .35)), .28, .80)); film = n.math('MULTIPLY', n.add(n.mul(n.step(blot, .18, .92, .50, 1.05), amount), n.mul(joint, .7)), n.sub(1.0, n.mul(keep, .93)), clamp=True)
    c = n.mix(n.mul(film, .88), col, tarnish); c = n.mix(n.mul(scr, .16), c, tuple(min(1, q * 1.12 + .04) for q in col)); r = n.add(n.blend(film, rough, rough + .30), n.add(n.mul(n.sub(print_, .3), .05), n.mul(scr, .10))); r = n.sub(r, n.mul(keep, rough * .42)); met = n.blend(film, 1.0, .80)
    if green: v = n.mul(n.step(n.add(joint, n.mul(blot, .45)), .72, .98), green); c = n.mix(v, c, (.16, .27, .20)); r = n.blend(v, r, .92); met = n.mul(met, n.sub(1.0, v))
    return n.surface(col=c, rough=r, metal=met, nor=n.bump(n.add(scr, n.mul(blot, .8)), .00005, .7))
def enamel(name, col, rough=.24, chip=.10, lit=0.0):
    """glassy paint on steel, black where it is knocked off. lit: the inside of a shade, lamp level in the object's colour"""
    n = Net(name); g = n.uv('grain'); w = n.split(n.attr('w').outputs[0]); a = n.noise(g, 30.0, 4.0); k = n.step(n.add(a, n.mul(w[0], .16)), .80 - chip * .6, .82 - chip * .6); c = n.mix(k, n.mix(n.mul(n.noise(g, 7.0), .25), col, tuple(q * .7 for q in col)), (.030, .022, .018)); d = n.math('MULTIPLY', w[1], .6)
    c = n.mix(d, c, (.10, .08, .055)); up = n.split(n.node('NewGeometry').outputs['Normal'])[2]; du = n.mul(n.step(up, .3, .95), .30); c = n.mix(du, c, (.40, .37, .32)); r = n.blend(du, n.blend(k, n.add(rough, n.mul(a, .14)), .7), .9); kw = dict(col=c, rough=r, nor=n.bump(k, -.0002))
    if lit: lv = n.split(n.node('ObjectInfo').outputs['Color'])[0]; kw.update(emit=(1.0, .71, .43), power=n.mul(lv, lit))
    return n.surface(**kw)
def bulb():
    n = Net('bulb'); lv = n.split(n.node('ObjectInfo').outputs['Color'])[0]; return n.surface(col=(.75, .72, .66), rough=.12, emit=(1.0, .70, .41), power=n.mul(lv, 34.0))
def glass():
    """old window glass: seen through, wavy, with salt dried on the outside"""
    n = Net('glass'); m = n.split(n.tex('glass.png', n.uv('map'), True, 'EXTEND').outputs[0]); salt, w1, w2 = m[0], m[1], m[2]; nor = n.bump(n.add(w1, w2), .010, .35); gl = n.node('BsdfGlossy', {'Roughness': .02, 'Normal': nor, 'Color': (1, 1, 1)}).outputs[0]; tr = n.node('BsdfTransparent', {'Color': (.93, .96, .94)}).outputs[0]; fr = n.node('Fresnel', {'IOR': 1.45, 'Normal': nor}).outputs[0]
    a = n.node('MixShader', {0: n.math('MULTIPLY', fr, .9), 1: tr, 2: gl}).outputs[0]; s = n.node('AddShader', {0: n.node('BsdfDiffuse', {'Color': (.62, .64, .64)}).outputs[0], 1: n.node('BsdfTranslucent', {'Color': (.55, .57, .57)}).outputs[0]}).outputs[0]; f = n.node('MixShader', {0: n.mul(salt, .30), 1: a, 2: s}).outputs[0]
    n.t.links.new(f, n.out.inputs['Surface']); n.m.surface_render_method = 'BLENDED'; n.m.use_transparent_shadow = False; n.m.use_backface_culling = False; return n.m
def cloth(name, tex_, col, scale=6.0, sheen=.3, bump=.8, rough=.9, stripe=None):
    n = Net(name); g = n.uv('grain'); t = n.tex(f'{tex_}_c.jpg', n.scaled(g, scale)).outputs[0]; l = n.node('RGBToBW', {0: t}).outputs[0]; f = n.ramp(l, .05, .6, .55, 1.25); big = n.noise(g, 4.0, 3.0); c = n.mix(1.0, col, n.node('CombineColor', {0: f, 1: f, 2: f}).outputs[0], 'MULTIPLY'); c = n.mix(n.mul(big, .22), c, tuple(q * .62 for q in col))
    if stripe: v = n.node('SeparateXYZ', {0: g}).outputs[0]; k = n.mul(n.step(n.math('PINGPONG', n.mul(v, 1.0), stripe[1]), stripe[2], stripe[2] + .002), .85); c = n.mix(k, c, stripe[0])
    return n.surface(col=c, rough=rough, nor=n.normal(n.tex(f'{tex_}_n.jpg', n.scaled(g, scale), True).outputs[0], bump), sheen=sheen, sheen_rough=.45)
def books():
    n = Net('book_cloth'); g = n.uv('grain'); c0 = n.attr('col').outputs[0]; w = n.split(n.attr('w').outputs[0]); m = n.node('SeparateXYZ', {0: n.uv('map')}).outputs; u, v = m[0], m[1]; ln = n.tex('linen_n.jpg', n.scaled(g, 22.0), True).outputs[0]; l = n.node('RGBToBW', {0: n.tex('linen_c.jpg', n.scaled(g, 22.0)).outputs[0]}).outputs[0]
    a = n.noise(g, 26.0, 4.0); fade = n.mul(w[2], .30); c = n.mix(fade, c0, n.mix(.55, c0, (.42, .37, .28))); c = n.mix(n.mul(n.sub(l, .3), .5), c, tuple([0, 0, 0])); rub = n.step(n.add(n.mul(w[0], .55), n.mul(a, .55)), .62, .80); c = n.mix(n.mul(rub, .7), c, (.44, .38, .29)); c = n.mix(n.mul(w[1], .6), c, (.05, .04, .03))
    gilt = n.attr('gilt').outputs[2]; rough = n.blend(gilt, n.add(.72, n.mul(a, .12)), .38); worn = n.step(a, .30, .55); c = n.mix(n.mul(gilt, worn), c, (.52, .38, .16)); return n.surface(col=c, rough=rough, metal=n.mul(n.mul(gilt, worn), .85), nor=n.normal(ln, .55), sheen=.15)
def paper():
    n = Net('book_pages'); g = n.uv('grain'); s = n.node('SeparateXYZ', {0: g}).outputs; line = n.node('TexNoise', {'Vector': n.node('CombineXYZ', {0: n.mul(s[0], 2600.0), 1: n.mul(s[1], 6.0)}).outputs[0], 'Scale': 1.0, 'Detail': 1.0}).outputs[0]; return n.surface(col=n.mix(line, (.34, .27, .175), (.55, .47, .34)), rough=.95, nor=n.bump(line, .0004, .6))
def pin():
    n = Net('pin_hole'); t = n.tex('pin.png', n.uv('map'), False, 'EXTEND'); t.image.colorspace_settings.name = 'Non-Color'; n.m.surface_render_method = 'DITHERED'; n.m.use_transparent_shadow = False; return n.surface(col=t.outputs[0], alpha=t.outputs[1], rough=.8, nor=n.normal(n.tex('pin_n.png', n.uv('map'), True, 'EXTEND').outputs[0], 1.0, 'map'))
def rug():
    n = Net('rug'); m = n.uv('map'); c = n.tex('rug_c.jpg', m).outputs[0]; big = n.noise(n.uv('grain'), 3.0, 3.0); c = n.mix(n.mul(big, .3), c, (.16, .13, .10)); return n.surface(col=c, rough=.95, nor=n.bump(n.noise(n.uv('grain'), 420.0, 2.0), .0006, .5, n.normal(n.tex('rug_n.jpg', m, True).outputs[0], 1.4, 'map')), sheen=.25)
def plain(name, col, rough=.6, metal_=0.0, spot=.2, **k):
    n = Net(name); g = n.uv('grain'); a = n.noise(g, 20.0, 4.0); w = n.split(n.attr('w').outputs[0]); c = n.mix(n.mul(a, spot), col, tuple(q * .55 for q in col)); c = n.mix(n.mul(w[1], .5), c, tuple(q * .25 for q in col)); return n.surface(col=c, rough=n.add(rough, n.mul(n.sub(a, .5), .2)), metal=metal_, **k)
def jar():
    n = Net('jar_glass'); fr = n.node('LayerWeight', {0: .35}).outputs[1]; tr = n.node('BsdfTransparent', {'Color': (.90, .95, .93)}).outputs[0]; gl = n.node('BsdfGlossy', {'Roughness': .05, 'Color': (.9, .95, .93)}).outputs[0]; n.t.links.new(n.node('MixShader', {0: n.ramp(fr, 0, 1, .06, .8), 1: tr, 2: gl}).outputs[0], n.out.inputs['Surface']); n.m.surface_render_method = 'BLENDED'; n.m.use_transparent_shadow = False; return n.m
def haze(density=.035):
    n = Net('haze'); v = n.node('VolumeScatter', {'Color': (.86, .90, 1.0), 'Density': density, 'Anisotropy': .25}).outputs[0]; n.t.links.new(v, n.out.inputs['Volume']); return n.m
def raw(name, value=.42, grey=.55, dust=.8, tone=(.36, .335, .295)):
    """sawn timber nobody was meant to see: grey with age, the teeth of the saw across it, dust on whatever looks up"""
    n = Net(name); g = n.uv('grain'); w = n.split(n.attr('w').outputs[0]); c = wood_colour(n, value, grey, 1 / 1.1); saw = n.tex('brush_h.jpg', n.scaled(g, (9.0, .8)), True).outputs[0]; big = n.noise(g, 6.0, 3.0); c = n.mix(n.mul(n.ramp(saw, .62, .3), .34), c, (.045, .035, .025)); c = n.mix(n.mul(big, .35), c, (.12, .10, .08)); c = n.mix(n.mul(w[1], .8), c, (.02, .015, .011)); c = n.mix(n.mul(w[0], .22), c, (.34, .27, .19)); rough = n.add(.78, n.mul(saw, .14)); nor = n.bump(saw, .0004, .6, n.normal(n.tex('wood_n.jpg', n.scaled(g, 1 / 1.1), True).outputs[0], .8))
    if dust: up = n.split(n.node('NewGeometry').outputs['Normal'])[2]; a = n.mul(n.mul(n.step(up, .55, .97), dust), n.ramp(n.noise(g, 17.0, 4.0), .15, .75, .45, 1.0)); c, rough, nor, _ = dust_over(n, c, rough, nor, a, 8.3, tone)
    return n.surface(col=c, rough=rough, nor=nor, spec=.3)
def dial():
    n = Net('dial'); a = n.noise(n.uv('grain'), 60.0, 3.0); return n.surface(col=n.tex('dial.jpg', n.uv('map'), ext='EXTEND').outputs[0], rough=n.add(.13, n.mul(a, .12)), spec=.5)
def plaster():
    n = Net('plaster'); g = n.uv('grain'); w = n.split(n.attr('w').outputs[0]); a = n.noise(g, 130.0, 5.0, .7); big = n.noise(g, 21.0, 3.0); c = n.mix(n.mul(big, .45), (.60, .575, .52), (.44, .41, .36)); c = n.mix(n.mul(n.ramp(a, .55, .25), .55), c, (.30, .27, .23)); c = n.mix(n.mul(w[1], .30), c, (.16, .14, .115)); return n.surface(col=c, rough=.95, nor=n.bump(a, .0022, .9), spec=.2)
def all_():
    raw('raw_top', .40, .60, .92); raw('raw_old', .36, .50, .45); raw('raw_clean', .82, .22, .10); raw('board_end', .55, .35, .30); plaster(); dial(); nail(); plain('dust_bits', (.40, .37, .32), .95, spot=.5)
    [painted('wall_' + k, mapped=f'wall_{k}.png', chips=1.9) for k in 'snew']; floor()
    painted('ceiling', top=(.74, .71, .64), wear=.04, soot=.42, chips=.9); painted('trim', top=(.74, .72, .665), wear=.12, soot=.18, gloss=.30, edges=.34, relief=.8); painted('sill', top=(.74, .72, .665), wear=.34, soot=.20, gloss=.32, edges=.36, relief=1.0, dust=.30)
    painted('door', top=(.66, .665, .61), under=(.28, .42, .40), wear=.15, soot=.26, gloss=.30, edges=.40); painted('shelf', top=(.115, .185, .178), under=(.34, .33, .27), wear=.10, soot=.22, yellow=(.085, .11, .10), gloss=.36, edges=.5, old=False, cracks=.30); shelf_top()
    desk('desk'); desk('desk_top', True); metal('brass', (.89, .66, .32), .27, (.34, .215, .095), amount=.62, green=.75); metal('steel', (.48, .46, .43), .36, (.10, .075, .055), .55); metal('tin', (.62, .60, .56), .30, (.20, .18, .15), .45); plain('black', (.012, .012, .013), .45); plain('cord', (.11, .085, .055), .85); plain('iron', (.40, .38, .325), .42, spot=.30); plain('core', (.10, .085, .07), .9)
    enamel('shade_out', (.045, .098, .080)); enamel('shade_in', (.74, .71, .64), .30, .04, 1.15); enamel('mug', (.70, .68, .62), .20, .16); bulb(); glass(); books(); paper(); pin(); rug(); jar(); haze()
    cloth('sheet', 'linen', (.72, .70, .655), 9.0, .15, .55); cloth('ticking', 'linen', (.60, .56, .48), 9.0, .1, .5, stripe=((.13, .16, .22), .022, .016)); cloth('blanket', 'wool', (.105, .135, .150), 5.0, .55, 1.0, stripe=((.42, .39, .32), .62, .585)); cloth('coat', 'herring', (.080, .078, .074), 9.0, .45, 1.0); plain('shell', (.62, .54, .45), .42, spot=.5); plain('stone', (.20, .195, .185), .7, spot=.6); plain('pencil', (.42, .20, .06), .4)
