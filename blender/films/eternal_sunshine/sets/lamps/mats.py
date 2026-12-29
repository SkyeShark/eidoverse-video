"""mats.py: enamel, brass, steel, felt, bakelite, braided cord, the slots the light gets out of, cloth tape. The enamel's colour is the object's own colour (Object > Viewport Display > Color), so every lamp shares one material;
object property 'level' says how bright its screen burns (its light falls on the lobes: point attribute 'glow', worked out in parts.py)."""
import os
import bpy
import numpy as np
import glass as GL
from glass import S, vec

GAIN = 0.92                                               # the dish round the screen: 1 = as bright as worked out in parts.py
def base(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); return m, t, b
def attr(t, name, kind='GEOMETRY', out='Fac'): n = t.nodes.new('ShaderNodeAttribute'); n.attribute_type = kind; n.attribute_name = name; return S(t, n.outputs[out])
def coords(t):
    """object space, shifted by the object's own random number: no two pieces are worn alike"""
    c = t.nodes.new('ShaderNodeTexCoord'); o = t.nodes.new('ShaderNodeObjectInfo'); return vec(t, 'ADD', c.outputs['Object'], vec(t, 'SCALE', (3.1, 5.7, 2.3), scale=o.outputs['Random'])), o
def noise(t, v, scale, detail=3, rough=.5, dist=0.0, out=0):
    n = t.nodes.new('ShaderNodeTexNoise'); t.links.new(v, n.inputs['Vector'])
    for k, q in (('Scale', scale), ('Detail', detail), ('Roughness', rough), ('Distortion', dist)): n.inputs[k].default_value = q
    return S(t, n.outputs[out])
def voro(t, v, scale, rnd=1.0, feature='F1', out='Distance'):
    n = t.nodes.new('ShaderNodeTexVoronoi'); n.feature = feature; t.links.new(v, n.inputs['Vector']); n.inputs['Scale'].default_value = scale; n.inputs['Randomness'].default_value = rnd; return n
def step(x, a, b): return np.clip((x - a) * (1 / (b - a)), 0, 1)
def blend(t, f, a, b, mode='MIX'):
    n = t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode
    for i, q in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], b)):
        if isinstance(q, S): t.links.new(q.o, i)
        elif isinstance(q, bpy.types.NodeSocket): t.links.new(q, i)
        else: i.default_value = q if isinstance(q, (int, float)) else (*q, 1)[:4]
    return n.outputs[2]
def put(t, b, **k):
    for n, v in k.items():
        i = b.inputs[n.replace('_', ' ')]
        if isinstance(v, S): t.links.new(v.o, i)
        elif isinstance(v, bpy.types.NodeSocket): t.links.new(v, i)
        else: i.default_value = v
def bump(t, b, h, dist, strength=1.0, prev=None):
    n = t.nodes.new('ShaderNodeBump'); n.inputs['Strength'].default_value = strength; n.inputs['Distance'].default_value = dist; t.links.new(h.o, n.inputs['Height'])
    if prev is not None: t.links.new(prev, n.inputs['Normal'])
    t.links.new(n.outputs[0], b.inputs['Normal']); return n.outputs[0]

def enamel(name='lamp_enamel', maps='b'):
    """glass melted on iron: the shades carry the painted wear of paint.py (their points have rim < .5), everything else is worn by noise"""
    m, t, b = base(name); v, o = coords(t); wear, rim, glow, lv = attr(t, 'wear'), attr(t, 'rim'), attr(t, 'glow'), attr(t, 'level', 'OBJECT'); up = t.nodes.new('ShaderNodeNewGeometry'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(up.outputs['Normal'], sx.inputs[0]); nz = S(t, sx.outputs[2]); L = t.links; edge, ao = attr(t, 'edge'), attr(t, 'ao')
    big, mid, fine = noise(t, v, 14, 3), noise(t, v, 95, 5, .62), noise(t, v, 420, 4, .6); on = 1 - step(rim, .45, .5)
    uv = t.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; ro = t.nodes.new('ShaderNodeVectorRotate'); ro.rotation_type = 'Z_AXIS'; ro.inputs['Center'].default_value = (.5, .5, 0); L.new(uv.outputs[0], ro.inputs['Vector']); rnd = S(t, o.outputs['Random'])
    if maps == 'b': L.new((rnd.m('FLOOR', rnd * 12) * 0.5235988).o, ro.inputs['Angle'])                          # each of the many has the same picture turned by some lobes
    def img(n):
        i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex', f'{n}_{maps}.png'), check_existing=True); i.image.colorspace_settings.name = 'Non-Color'; i.extension = 'EXTEND'; L.new(ro.outputs[0], i.inputs['Vector']); k = t.nodes.new('ShaderNodeSeparateColor'); L.new(i.outputs[0], k.inputs[0]); return [S(t, q) for q in k.outputs]
    iron_p, ground_p, stain_p = img('wear'); sx_, sy_, rough_p = img('skin')
    zone = step(big * .5 + mid * .5, .53, .80); reach = zone * (fine * .7 + mid * .5) * .0024 + fine * .00020 - .00005                                     # how far the enamel has gone from the edges: a hair everywhere, up to three millimetres where it was knocked
    c1 = step(reach - edge, 0, .00010); warp = t.nodes.new('ShaderNodeVectorMath'); warp.operation = 'MULTIPLY_ADD'; nn = t.nodes.new('ShaderNodeTexNoise'); L.new(v, nn.inputs['Vector']); nn.inputs['Scale'].default_value = 210; nn.inputs['Detail'].default_value = 3; L.new(nn.outputs[1], warp.inputs[0]); warp.inputs[1].default_value = (.0085,) * 3; L.new(v, warp.inputs[2])
    vo = voro(t, warp.outputs[0], 27); vd = S(t, vo.outputs['Distance']); vc = t.nodes.new('ShaderNodeSeparateColor'); L.new(vo.outputs['Color'], vc.inputs[0]); lone = S(t, vc.outputs[0]); size = np.clip(lone - .80, 0, 1) * .42; here = step(lone, .80, .801); spot = (1 - step(vd, size, size + .010)) * here
    dv = vd - size; iron_n = np.maximum(step(reach - edge, .00042, .00060), (1 - step(vd, size - .020, size - .010)) * here); chip = np.maximum(c1, spot); ground_n = np.clip(chip - iron_n, 0, 1); stain_n = np.clip(np.exp(np.maximum(dv, 0) * -22) * here * .55 + step(reach * 2.0 - edge, 0, .0022) * .34 + step(big * .5 + mid * .5, .60, .85) * .14, 0, 1)
    pick = lambda p, n: p * on + n * (1 - on); iron, ground, stain = pick(iron_p, iron_n), pick(ground_p, ground_n), pick(stain_p, stain_n)
    age = blend(t, step(big * .6 + mid * .4, .30, .78) * .22, o.outputs['Color'], (.74, .60, .38), 'MULTIPLY'); dirt = np.clip((1 - ao) * 1.7 - .22, 0, 1) * (mid * .8 + .35) * (1 - on * .88); stain = np.clip(stain + dirt * .60, 0, 1); c = blend(t, np.clip(stain * .92, 0, 1), age, blend(t, step(mid, .35, .65), (.34, .175, .062), (.20, .125, .070))); c = blend(t, ground, c, (.020, .021, .026)); c = blend(t, iron, c, blend(t, step(fine, .38, .66), (.050, .030, .020), (.185, .080, .032)))
    st = lambda sc_: noise(t, vec(t, 'MULTIPLY', v, sc_), 1.0, 3, .55); scuff = step(np.maximum(st((1500, 1500, 34)), st((60, 1300, 1300))), .70, .80) * step(mid, .40, .62) * (1 - on); c = blend(t, scuff * .42, c, (.30, .255, .185))          # fine rubs, along the arm and across it
    dust = np.clip(nz * 1.3 - .35, 0, 1) * step(noise(t, v, 60, 5, .7), .34, .72) * .30; col = blend(t, dust, c, (.34, .31, .265)); sha = np.clip(ao * 1.25 + on * .25, 0, 1) * .55 + .45; col = blend(t, 1.0, col, S(t, sha.o), 'MULTIPLY'); smear = noise(t, v, 34, 5, .65, 1.4)
    rn = step(smear, .42, .74) * .15 + .11 + iron * .60 + ground * .12 + stain * .20 + scuff * .30; put(t, b, Base_Color=col, Roughness=np.clip(pick(rough_p, rn) + dust * .9, .04, 1), IOR=1.52)
    h1 = bump(t, b, (1 - chip) * (1 - on) + fine * iron_n * .4, .00028, .9); h1 = bump(t, b, noise(t, v, 260, 2), .00003, .8, h1); nm = t.nodes.new('ShaderNodeNormalMap'); nm.uv_map = 'uv'; cc = t.nodes.new('ShaderNodeCombineColor'); L.new(((sx_ - .5) * .8 + .5).o, cc.inputs[0]); L.new(((sy_ - .5) * .8 + .5).o, cc.inputs[1]); cc.inputs[2].default_value = 1; L.new(cc.outputs[0], nm.inputs['Color'])
    mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'VECTOR'; L.new(on.o, mx.inputs[0]); L.new(h1, mx.inputs[4]); L.new(nm.outputs[0], mx.inputs[5]); L.new(vec(t, 'NORMALIZE', mx.outputs[1]), b.inputs['Normal'])
    e = blend(t, 1.0, col, GL.WARM, 'MULTIPLY'); put(t, b, Emission_Color=e, Emission_Strength=glow * lv * GL.BRIGHT * GAIN); return m
def metal(name, lo, hi, dark, r0, r1, spots=.0):
    m, t, b = base(name); v, o = coords(t); wear, ao = attr(t, 'wear'), attr(t, 'ao'); big, mid, fine = noise(t, v, 60, 4, .6), noise(t, v, 240, 5, .65), noise(t, v, 1100, 3, .6); rub = np.clip(wear * .75 + step(mid, .52, .74) * .45, 0, 1); old = np.clip(step(big, .34, .62) * .95 - rub * .62 + .22 + (1 - ao) * (1 - wear * .85) * 1.1, 0, 1)
    c = blend(t, old, blend(t, rub, lo, hi), dark); n = noise(t, v, 520, 4, .7); s = step(n, .67 - spots * .1, .73 - spots * .1) * (1 if spots else .35); c = blend(t, s, c, (.055, .030, .016) if spots else (.075, .080, .045))
    c = blend(t, 1.0, c, S(t, (np.clip(ao * 1.2 + wear * .4, 0, 1) * .6 + .4).o), 'MULTIPLY'); put(t, b, Base_Color=c, Metallic=1 - s * .8, Roughness=np.clip(old * (r1 - r0) + r0 + (fine - .5) * .16 + s * .35, .08, 1)); bump(t, b, fine * .5 + mid * .5 - s * .5, .00004, .5); return m
def plain(name, col, rough, scale=900, h=.00006, col2=None):
    m, t, b = base(name); v, o = coords(t); n = noise(t, v, scale, 4, .7); put(t, b, Base_Color=blend(t, step(n, .35, .7), col, col2 or tuple(c * .55 for c in col)), Roughness=np.clip(n * .25 + rough - .12, 0, 1)); bump(t, b, n, h, .8); return m
def cord(name='lamp_cord', a=(.185, .098, .048), b_=(.50, .385, .215)):
    """cotton braid over rubber: brown, with one lighter thread running round; the map of a curve: x once round, y along (0 .. 1, times the object's 'len' = metres)"""
    m, t, b = base(name); u = t.nodes.new('ShaderNodeUVMap'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(u.outputs[0], sp.inputs[0]); x, y = S(t, sp.outputs[0]), S(t, sp.outputs[1]) * attr(t, 'len', 'OBJECT'); v, o = coords(t); k = 1 / .0105                                     # the braid comes round once in 10 mm
    tri = lambda q: q.m('PINGPONG', q, .5) * 2; p, q = x * 4 + y * k * 4, x * 4 - y * k * 4; h1, h2 = tri(p), tri(q); over = step(tri(x * 4) - tri(y * k * 4), -.08, .08); h = np.maximum(h1 * (over * .5 + .5), h2 * (1 - over * .5)); tr = step(tri(x + y * k), .86, .90) * step(h1, .25, .4)
    n = noise(t, v, 3200, 3, .7); fr = noise(t, v, 55, 4); c = blend(t, tr, a, b_); c = blend(t, step(fr, .45, .75) * .55, c, (.17, .125, .080)); c = blend(t, np.clip((1 - h) * .85, 0, 1), c, (.018, .011, .007)); c = blend(t, step(n, .62, .72) * .35, c, (.42, .34, .23)); put(t, b, Base_Color=c, Roughness=.88, Sheen_Weight=.25); bump(t, b, h + n * .45, .00028, .9); return m
def slot():
    """a slot cut into the cap: one looks through it at the lit inside, a little below the edge; from the side one sees the thickness of the sheet"""
    m, t, b = base('lamp_slot'); lv = attr(t, 'level', 'OBJECT'); L = t.links; g = t.nodes.new('ShaderNodeNewGeometry'); tn = t.nodes.new('ShaderNodeTangent'); tn.direction_type = 'UV_MAP'; tn.uv_map = 'uv'; u = t.nodes.new('ShaderNodeUVMap'); u.uv_map = 'uv'; sp = t.nodes.new('ShaderNodeSeparateXYZ'); L.new(u.outputs[0], sp.inputs[0]); V, Nn = g.outputs['Incoming'], g.outputs['Normal']
    vn = np.maximum(S(t, vec(t, 'DOT_PRODUCT', V, Nn, out=1)), .15); vt = S(t, vec(t, 'DOT_PRODUCT', V, tn.outputs[0], out=1)); vb = S(t, vec(t, 'DOT_PRODUCT', V, vec(t, 'CROSS_PRODUCT', Nn, tn.outputs[0]), out=1)); x = S(t, sp.outputs[0]) - vt / vn * 1.15; y = S(t, sp.outputs[1]) - vb / vn * .17
    ax, ay = np.abs(x), np.abs(y); see = step(ax, 1.0, .80) * step(ay, 1.0, .965); deep = 1 - np.clip(ax * ax * .35 + ay * ay * .25, 0, .8); put(t, b, Base_Color=(.05, .040, .030, 1), Roughness=.6, Emission_Color=(1.0, .70, .37, 1), Emission_Strength=lv * (see * deep * 1.75 + .10)); return m
def all_of_them():
    """in the order of the numbers in parts.py"""
    return [enamel(), metal('lamp_brass', (.62, .365, .135), (.90, .640, .300), (.185, .092, .036), .20, .46), metal('lamp_steel', (.40, .385, .36), (.66, .645, .61), (.115, .095, .078), .24, .55, .5), plain('lamp_felt', (.020, .045, .030), .95, 2400, .0004), plain('lamp_dark', (.022, .017, .014), .42, 700), cord(), slot(), plain('lamp_tape', (.024, .023, .022), .72, 1500, .00012)]
