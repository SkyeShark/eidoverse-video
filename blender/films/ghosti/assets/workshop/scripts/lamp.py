"""lamp.py: the pendant over the bench, its pull chain, and the small hard lamp for the shadow. -> parts/lamp.blend

lamp         spun-steel shade (a dish on a neck), vitreous enamel: ink blue-black outside, white inside, chipped at the rim
             to black iron and rust; a brass lampholder, a cloth-covered flex up to a hook in the tie beam. Its rim is at
             z 1.85, the bulb's middle at z 1.868.
lamp_bulb    a clear pearl bulb, its filament glowing (material wk.lamp_bulb, node GLOW)
lamp_chain   the ball chain with its turned knob, hanging to z 1.62; its pivot is at its top. lamp_chain_end: an empty on it
shadow_lamp  a small lamp on a clamped arm (its light is shadow_light at 0.4, -0.3, 1.45)"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import mats as MT  # noqa: E402

AT = Vector((-0.3, 0.15, 1.85))                       # the rim's plane


def arc(cx, cz, r, a0, a1, n):
    return [(cx + r * math.cos(math.radians(a)), cz + r * math.sin(math.radians(a))) for a in np.linspace(a0, a1, n)]


def enamel(name, col, inside=False):
    """vitreous enamel: a glassy coat over steel, pinholes and a soft orange peel, dull with dust above, chipped where it was
    knocked (the rim, one place on the shoulder): black iron, a rust line round the chip"""
    M = K.Mat(name)
    P = M.obj()
    X, Y, Z = M.sep(P)
    n = M.noise(P, 38.0, 6.0, rough=0.62)
    m = M.noise(P, 7.0, 4.0)
    r = M.m('SQRT', M.add(M.mul(X, X), M.mul(Y, Y)))
    rim = M.mul(M.inv(M.sm(M.m('ABSOLUTE', Z), 0.0, 0.0065)), M.sm(r, 0.17, 0.186))
    k = M.add(M.mul(n, 0.75), M.mul(m, 0.45))
    chip = M.mx(M.mul(rim, M.sm(k, 0.56, 0.585)), M.sm(k, 0.86, 0.875))
    ring = M.mul(M.mx(M.mul(rim, M.sm(k, 0.52, 0.56)), M.sm(k, 0.835, 0.86)), M.inv(chip))
    base = M.mixc(M.sm(m, 0.3, 0.8), (*col, 1), (col[0] * 0.8, col[1] * 0.8, col[2] * 0.82, 1))
    nx, ny, nz = M.world_nrm()
    dust = M.mul(M.sm(nz, 0.25, 0.95), M.lin(M.noise(P, 14.0, 5.0), 0.3, 0.7, 0.10, 0.52)) if not inside else M.mul(M.sm(n, 0.45, 0.8), 0.18)
    c = M.mixc(dust, base, (0.21, 0.18, 0.145, 1) if not inside else (0.50, 0.40, 0.26, 1))
    c = M.mixc(ring, c, (0.20, 0.075, 0.03, 1))
    c = M.mixc(chip, c, (0.030, 0.022, 0.018, 1))
    rough = M.mixf(chip, M.add(M.mul(dust, 0.55), 0.13 if not inside else 0.28), 0.75)
    M.bump(M.add(M.mul(M.inv(chip), 1.0), M.mul(M.noise(P, 120.0, 2.0), 0.05)), 0.0006, 0.8)
    if inside:
        m_ = M.done(M.value(c, 0.55), rough, 0.0, {'Coat Weight': 0.15, 'Coat Roughness': 0.08})
        g = M.N.new('ShaderNodeEmission')
        g.name = 'GLOW'
        fall = M.m('POWER', M.inv(M.sm(r, 0.030, 0.215)), 1.35)
        M.L.new(M.mul3(M.mixc(fall, (1.0, 0.50, 0.185, 1), (1.0, 0.70, 0.40, 1)), M.mixc(M.mx(chip, M.mul(dust, 0.6)), (1, 1, 1, 1), (0.25, 0.16, 0.10, 1))), g.inputs['Color'])
        k_ = M.N.new('ShaderNodeValue')
        k_.name = 'LEVEL'
        k_.outputs[0].default_value = 1.0
        M.L.new(M.mul(k_.outputs[0], M.lin(fall, 0, 1, 0.95, 5.2)), g.inputs['Strength'])
        ad = M.N.new('ShaderNodeAddShader')
        M.L.new(M.bsdf.outputs[0], ad.inputs[0])
        M.L.new(g.outputs[0], ad.inputs[1])
        M.L.new(ad.outputs[0], M.out.inputs[0])
        return m_
    return M.done(c, rough, 0.0, {'Coat Weight': 0.4, 'Coat Roughness': 0.08})


def brass(name='wk.brass_old', rough=0.32, tarnish=0.6):
    M = K.Mat(name)
    P = M.obj()
    n = M.noise(P, 90.0, 6.0, rough=0.6)
    m = M.noise(P, 18.0, 4.0)
    t = M.mul(M.sm(M.add(M.mul(n, 0.5), M.mul(m, 0.6)), 0.42, 0.72), tarnish)
    col = M.mixc(t, (0.62, 0.42, 0.17, 1), (0.13, 0.085, 0.045, 1))
    M.bump(n, 0.0002, 0.4)
    return M.done(col, M.add(rough, M.mul(t, 0.3)), 0.95)


def chain_mesh(name, top, bottom, m, c, r=0.0016, pitch=0.0043):
    """a ball chain from top to bottom (z), in one mesh with its pivot at the top"""
    n = int((top - bottom) / pitch)
    mb = K.MB()
    pr = [(r * math.sin(t), -r * math.cos(t)) for t in np.linspace(0.02, math.pi - 0.02, 7)]
    V, F, _ = K.lathe_np(pr, 9)
    N = V / np.linalg.norm(V, axis=1, keepdims=True)
    cr = [(0.00052, -0.0016), (0.00052, 0.0016)]
    Vc, Fc, _ = K.lathe_np(cr, 6)
    Nc = Vc * np.array([1, 1, 0]) / 0.00052
    for i in range(n):
        z = -i * pitch
        off = np.array([0.0006 * math.sin(i * 0.23) * (i / n), 0.0004 * math.sin(i * 0.31 + 1) * (i / n), z])
        mb.add(V + off, F, N)
        if i < n - 1:
            mb.add(Vc + off + np.array([0, 0, -pitch / 2]), Fc, Nc)
    return mb.build(name, [m], c), -n * pitch


def pendant(c):
    navy, white = (0.012, 0.021, 0.046), (0.78, 0.76, 0.69)
    out, inn = enamel('wk.enamel_out', navy), enamel('wk.enamel_in', white, inside=True)
    R = 0.188
    # the shade's outside, from the rolled rim up over the dish to the neck; then the inside, 1.2 mm away
    t = 0.0014
    prof = [(R - 0.002, 0.0)] + arc(R - 0.0005, 0.0030, 0.0030, -90, 60, 7) + [(R - 0.010, 0.0085), (R - 0.030, 0.0215), (R - 0.055, 0.036), (R - 0.085, 0.0505), (R - 0.112, 0.0625), (R - 0.132, 0.0735),
                                                                             (R - 0.143, 0.084), (R - 0.1475, 0.097), (R - 0.1485, 0.114), (R - 0.1488, 0.150), (R - 0.150, 0.1545), (R - 0.156, 0.1565), (0.020, 0.1575)]
    inner = [(0.020, 0.1560), (R - 0.157, 0.1550), (R - 0.1505, 0.150), (R - 0.1500, 0.114), (R - 0.149, 0.0965), (R - 0.1445, 0.083), (R - 0.1335, 0.0722), (R - 0.113, 0.0611), (R - 0.086, 0.0491), (R - 0.056, 0.0346),
             (R - 0.031, 0.0201), (R - 0.011, 0.0071), (R - 0.004, 0.0022), (R - 0.002, 0.0)]
    a = K.lathe('lamp_out', prof, out, c, seg=96, sharp=50)
    b = K.lathe('lamp_in', inner, inn, c, seg=96, sharp=50)
    for f in b.data.polygons:                            # the inner wall looks at the axis
        pass
    b.data.flip_normals() if sum((v.normal.x * v.co.x + v.normal.y * v.co.y) for v in b.data.vertices) > 0 else None
    br = brass()
    b.name = b.data.name = 'lamp_inside'
    b.location = AT
    b.visible_shadow = False
    parts = [a,
             K.lathe('l_cap', [(0.0, 0.196), (0.010, 0.196), (0.0125, 0.193), (0.0125, 0.186), (0.020, 0.182), (0.0235, 0.176), (0.0240, 0.160), (0.0275, 0.1585), (0.0275, 0.1555)], br, c, seg=40, sharp=40),
             # the lampholder inside, the pull switch's arm through the neck's side
             K.lathe('l_hold', [(0.0, 0.150), (0.017, 0.150), (0.0185, 0.146), (0.0185, 0.090), (0.0205, 0.088), (0.0205, 0.078), (0.0180, 0.076), (0.0165, 0.070), (0.0, 0.070)], br, c, seg=36, sharp=40),
             K.tube('l_arm', K.catmull([(0.016, 0.0, 0.112), (0.030, 0.0, 0.110), (0.038, 0.002, 0.100), (0.0395, 0.002, 0.086)], 8), 0.0030, br, c, n=10)]
    # three set screws round the gallery
    for k in range(3):
        an = math.radians(40 + 120 * k)
        p = Vector((math.cos(an), math.sin(an), 0))
        parts.append(K.tube('l_sc', [p * 0.0235 + Vector((0, 0, 0.169)), p * 0.032 + Vector((0, 0, 0.169))], 0.0022, br, c, n=10))
    o = K.join(parts, 'lamp', c)
    o.location = AT
    # the flex: two cores under brown cotton, up to the hook in the tie at z 2.30
    M = K.Mat('wk.flex_cotton')
    uv = M.uv('UVMap')
    u, v, _ = M.sep(uv)
    tw = M.m('SINE', M.add(M.mul(u, 2100.0), M.mul(v, 900.0)))
    tw2 = M.m('SINE', M.sub(M.mul(u, 2100.0), M.mul(v, 900.0)))
    w = M.mul(M.add(tw, tw2), 0.25)
    col = M.mixc(M.sm(w, -0.3, 0.4), (0.055, 0.035, 0.022, 1), (0.155, 0.10, 0.058, 1))
    M.bump(w, 0.0004)
    fl = M.done(col, 0.85, 0.0, {'Sheen Weight': 0.4})
    top = AT + Vector((0.0, 0.0, 0.452))
    p0 = AT + Vector((0, 0, 0.194))
    K.tube('lamp_flex', K.catmull([p0, p0 + Vector((0.0012, 0.0008, 0.07)), p0 + Vector((-0.001, 0.0, 0.15)), top + Vector((0, 0, -0.05)), top + Vector((0.004, 0.0, -0.012)), top + Vector((0.016, 0.0, -0.004)),
                                   top + Vector((0.030, 0.0, -0.010)), top + Vector((0.055, 0.004, -0.003)), top + Vector((0.075, 0.02, 0.004)), top + Vector((0.075, 0.30, 0.006)), top + Vector((0.074, 1.2, 0.004)), top + Vector((0.075, 1.92, -0.002))], 10),
           0.0034, fl, c, n=12)
    ir = MT.iron('wk.lamp_hook', rust=0.4)
    an = np.linspace(math.radians(-210), math.radians(95), 26)
    hk = [(0.016 * math.cos(q) + 0.0, 0.0, 0.016 * math.sin(q)) for q in an]
    hk = [(x, y, z - 0.018) for x, y, z in hk] + [(0.002, 0, 0.004), (0.0, 0, 0.03)]
    h = K.tube('lamp_hook', hk, 0.0028, ir, c, n=10)
    h.location = top + Vector((0, 0, -0.002))
    # the bulb: a pearl glass, its light inside it
    bm = bulb('lamp_bulb', 'wk.lamp_bulb', c, 2400)
    bm.location = AT + Vector((0, 0, 0.002))
    # the chain from the arm's end down to z 1.62
    ch0 = AT + Vector((0.0395, 0.002, 0.086))
    ch, zl = chain_mesh('lamp_chain', ch0.z, 1.6475, br, c)
    ch.location = ch0
    knob = K.lathe('lamp_knob', [(0.0, 0.0), (0.0018, 0.0002), (0.0024, -0.0012), (0.0032, -0.0035), (0.0062, -0.0075), (0.0078, -0.0125), (0.0076, -0.0175), (0.0052, -0.0225), (0.0036, -0.0245), (0.0040, -0.0258), (0.0028, -0.0272), (0.0, -0.0275)],
                   turned('wk.knob_wood'), c, seg=28, sharp=60)
    knob.location = (0, 0, zl + 0.001)
    ch.visible_shadow = knob.visible_shadow = False       # four centimetres from the bulb, it would darken a wall
    knob.parent = ch
    e = K.empty('lamp_chain_end', (0, 0, zl - 0.014), c, 0.01, 'SPHERE')
    e.parent = ch
    K.log('chain end z', round(ch0.z + zl - 0.0275, 4))


def turned(name, col=(0.16, 0.075, 0.032)):
    M = K.Mat(name)
    P = M.obj()
    g = M.noise(P, 260.0, 3.0, stretch=(1, 1, 0.08))
    return M.done(M.mixc(g, (col[0] * 0.55, col[1] * 0.5, col[2] * 0.5, 1), (*[v * 1.35 for v in col], 1)), 0.32, 0.0, {'Coat Weight': 0.3, 'Coat Roughness': 0.2})


def bulb(name, matname, c, kelvin, s=1.0):
    """a pear-shaped glass, glowing with its filament's light; hung cap up, its middle at the object's origin"""
    from eidoblend.look.lighting import blackbody_rgb
    pr = [(0.0, -0.030), (0.006, -0.0295), (0.0125, -0.0275), (0.0190, -0.0235), (0.0245, -0.0175), (0.0282, -0.010), (0.0297, -0.001), (0.0288, 0.008), (0.0258, 0.0175), (0.0212, 0.0275), (0.0172, 0.0365), (0.0148, 0.0445), (0.0138, 0.052)]
    M = K.Mat(matname)
    for n in list(M.N):
        if n.type != 'OUTPUT_MATERIAL':
            M.N.remove(n)
    rgb = blackbody_rgb(kelvin)
    e = M.N.new('ShaderNodeEmission')
    e.name = 'GLOW'
    e.inputs['Color'].default_value = (rgb[0], rgb[1] * 1.1, rgb[2] * 1.25, 1)
    e.inputs['Strength'].default_value = 26.0
    # brighter through the middle, where the filament stands
    lw = M.N.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.35
    f = M.inv(lw.outputs['Facing'])
    p = M.N.new('ShaderNodeBsdfPrincipled')
    p.inputs['Base Color'].default_value = (0.75, 0.74, 0.70, 1)
    p.inputs['Roughness'].default_value = 0.18
    e2 = M.N.new('ShaderNodeMixShader')
    ad = M.N.new('ShaderNodeAddShader')
    M.L.new(M.lin(f, 0.0, 1.0, 0.25, 1.0), e2.inputs[0])
    bk = M.N.new('ShaderNodeEmission')
    bk.inputs['Strength'].default_value = 0.0
    M.L.new(bk.outputs[0], e2.inputs[1])
    M.L.new(e.outputs[0], e2.inputs[2])
    M.L.new(e2.outputs[0], ad.inputs[0])
    M.L.new(p.outputs[0], ad.inputs[1])
    M.L.new(ad.outputs[0], M.out.inputs[0])
    M.mat['full'] = 26.0
    o = K.lathe(name, [(r * s, z * s) for r, z in pr], M.mat, c, seg=40, sharp=80)
    o.visible_shadow = False
    o.hide_probe_volume = True
    return o


def shadow_lamp(c):
    """a small clamp lamp: a brass arm from the bench's edge, a tiny bare bulb in a cup that shields the camera's side"""
    br, ir = brass(), MT.iron('wk.shadow_lamp_iron', rust=0.15)
    at = Vector((0.4, -0.3, 1.45))
    b = bulb('shadow_bulb', 'wk.shadow_bulb', c, 2500, s=0.26)
    b.location = at
    b.data.materials[0]['full'] = 40.0
    parts = [K.lathe('s_cup', [(0.0, 0.040), (0.006, 0.040), (0.0075, 0.037), (0.0075, 0.018), (0.0085, 0.0165), (0.0085, 0.0125), (0.0062, 0.0125), (0.0062, 0.016), (0.0, 0.016)], br, c, seg=24, sharp=40)]
    parts[0].location = at
    pts = [(0, 0, 0.038), (0, 0, 0.055), (-0.004, 0.02, 0.066), (-0.01, 0.06, 0.066), (-0.012, 0.18, 0.050), (-0.012, 0.29, 0.010), (-0.012, 0.305, -0.06), (-0.012, 0.300, -0.42), (-0.012, 0.300, -0.56)]
    parts.append(K.tube('s_arm', K.catmull([at + Vector(p) for p in pts], 10), 0.0042, br, c, n=12))
    base = at + Vector((-0.012, 0.300, -0.56))
    parts += [K.rbox('s_cl', (0.03, 0.055, 0.012), 0.003, ir, c, loc=tuple(base + Vector((0, 0.012, -0.022)))),
              K.lathe('s_ft', [(0, 0.0), (0.021, 0.0), (0.023, 0.003), (0.021, 0.008), (0.010, 0.013), (0.0065, 0.022), (0.0, 0.022)], br, c, seg=28)]
    parts[-1].location = base + Vector((0, 0, -0.018))
    K.join(parts, 'shadow_lamp', c)


def main():
    K.fresh()
    pendant(K.coll('lamp'))
    shadow_lamp(K.coll('shadow_lamp'))
    K.save_part('lamp')


main()
