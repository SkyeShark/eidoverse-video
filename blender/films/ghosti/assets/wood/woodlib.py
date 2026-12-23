"""woodlib.py: the shop of THE WOOD: node building, the solid-wood materials, mesh and SDF modelling helpers.

The wood is SOLID: every part carries where it sat in its tree (point attribute `log`, metres: x along the grain, the
pith on the x axis) and which way its grain runs (`grain`, object space). The shader grows the rings, pores, rays and
fibres in that space, so a flat shows cathedrals, a turned swell shows its ovals and a cut end shows the end grain,
all from one tree. `mask` (r eased edges, g joints, b waney edge, a hands) is painted by the builders.
"""
import math
import bpy
import numpy as np

PIX = 36.0 / (50.0 * 1920.0)        # a pixel's angle (rad): fine pores fade out below it (1080p, a 50 mm lens)


# ------------------------------------------------------------------------------------------------ nodes
class NB:
    """a small node writer: numbers and tuples are typed into inputs, sockets are linked"""
    def __init__(self, tree):
        self.t, self.N, self.L = tree, tree.nodes, tree.links

    def new(self, kind, **kw):
        n = self.N.new(kind)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def put(self, sock, x):
        if x is None:
            return
        if isinstance(x, (int, float)):
            try:
                sock.default_value = x
            except TypeError:
                sock.default_value = (x,) * len(sock.default_value)
        elif isinstance(x, (tuple, list)):
            v = tuple(x)
            if len(v) == 3 and len(sock.default_value) == 4:
                v = v + (1.0,)
            sock.default_value = v
        else:
            self.L.new(x, sock)

    def m(self, op, a, b=None, c=None, clamp=False):
        n = self.new('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, x in enumerate((a, b, c)):
            self.put(n.inputs[i], x)
        return n.outputs[0]

    def add(self, a, b): return self.m('ADD', a, b)
    def sub(self, a, b): return self.m('SUBTRACT', a, b)
    def mul(self, a, b): return self.m('MULTIPLY', a, b)
    def div(self, a, b): return self.m('DIVIDE', a, b)
    def mad(self, a, b, c): return self.m('MULTIPLY_ADD', a, b, c)
    def mx(self, a, b): return self.m('MAXIMUM', a, b)
    def mn(self, a, b): return self.m('MINIMUM', a, b)
    def inv(self, a): return self.m('SUBTRACT', 1.0, a)
    def sat(self, a): return self.m('ADD', a, 0.0, clamp=True)

    def sm(self, x, lo, hi, a=0.0, b=1.0):
        n = self.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP')
        for i, v in enumerate((x, lo, hi, a, b)):
            self.put(n.inputs[i], v)
        return n.outputs[0]

    def mix(self, f, a, b):
        n = self.new('ShaderNodeMix', data_type='FLOAT')
        self.put(n.inputs[0], f); self.put(n.inputs[2], a); self.put(n.inputs[3], b)
        return n.outputs[0]

    def mixc(self, f, a, b, blend='MIX'):
        n = self.new('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        self.put(n.inputs[0], f); self.put(n.inputs[6], a); self.put(n.inputs[7], b)
        return n.outputs[2]

    def scalec(self, col, f):
        """a colour times a number"""
        n = self.new('ShaderNodeVectorMath', operation='SCALE')
        self.put(n.inputs[0], col); self.put(n.inputs['Scale'], f)
        return n.outputs[0]

    def v(self, op, a, b=None, scale=None):
        n = self.new('ShaderNodeVectorMath', operation=op)
        self.put(n.inputs[0], a)
        if b is not None:
            self.put(n.inputs[1], b)
        if scale is not None:
            self.put(n.inputs['Scale'], scale)
        return n.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else n.outputs[0]

    def comb(self, x=0.0, y=0.0, z=0.0):
        n = self.new('ShaderNodeCombineXYZ')
        for i, a in enumerate((x, y, z)):
            self.put(n.inputs[i], a)
        return n.outputs[0]

    def sep(self, vec):
        n = self.new('ShaderNodeSeparateXYZ'); self.put(n.inputs[0], vec)
        return n.outputs

    def noise(self, vec, detail=2.0, rough=0.5, color=False, lac=2.0):
        n = self.new('ShaderNodeTexNoise')
        self.put(n.inputs['Vector'], vec)
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = 1.0, detail
        n.inputs['Roughness'].default_value, n.inputs['Lacunarity'].default_value = rough, lac
        return n.outputs['Color'] if color else n.outputs[0]

    def noise1(self, w, detail=2.0, rough=0.5):
        n = self.new('ShaderNodeTexNoise', noise_dimensions='1D')
        self.put(n.inputs['W'], w)
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = 1.0, detail, rough
        return n.outputs[0]

    def voro(self, vec, out='Distance', rand=1.0, feature='F1'):
        n = self.new('ShaderNodeTexVoronoi', feature=feature)
        self.put(n.inputs['Vector'], vec)
        n.inputs['Scale'].default_value, n.inputs['Randomness'].default_value = 1.0, rand
        return n.outputs[out]

    def white(self, w):
        n = self.new('ShaderNodeTexWhiteNoise', noise_dimensions='1D'); self.put(n.inputs['W'], w)
        return n.outputs[0]

    def attr(self, name, kind='GEOMETRY'):
        return self.new('ShaderNodeAttribute', attribute_name=name, attribute_type=kind)

    def val(self, x, label):
        n = self.new('ShaderNodeValue'); n.outputs[0].default_value = x; n.name = n.label = label
        return n.outputs[0]


def lin(h):
    """'#c8502a' -> scene-linear rgb"""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def new_mat(name):
    old = bpy.data.materials.get(name)
    if old:
        bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    nb = NB(m.node_tree)
    out = nb.new('ShaderNodeOutputMaterial')
    return m, nb, out


# ------------------------------------------------------------------------------------------------ the solid wood
ASH = dict(
    ring=3.4, wander=17.0, lump=2.6, ripple=0.34, vary=0.95,            # mm
    early=(0.02, 0.10, 0.34), late=(0.70, 0.985), late_dark=0.16, contrast=0.66, ring_tone=0.12,
    pore_s=0.31, pore_l=19.0, pore_early=0.415, pore_late=0.060, pore_dark=0.74,
    bare=dict(late=lin('#dfcdab'), early=lin('#c6ab83'), pore=lin('#8d7253'), tint=lin('#cfb48b')),
    oiled=dict(late=lin('#d9ba8f'), early=lin('#b48f62'), pore=lin('#6a4c30'), tint=lin('#bd9361')),
    streak=0.16, end=0.47, warm=0.0)
WALNUT = dict(
    ring=5.2, wander=22.0, lump=4.6, ripple=0.62, vary=1.0,
    early=(0.0, 0.04, 0.22), late=(0.74, 0.975), late_dark=0.74, contrast=0.16, ring_tone=0.42,
    pore_s=0.58, pore_l=15.0, pore_early=0.33, pore_late=0.205, pore_dark=0.84,
    bare=dict(late=lin('#a08468'), early=lin('#8c7158'), pore=lin('#3f3027'), tint=lin('#5d493b')),
    oiled=dict(late=lin('#7d5c43'), early=lin('#694c38'), pore=lin('#1c130e'), tint=lin('#3a281f')),
    streak=0.72, end=0.40, warm=0.0)
BEECH = dict(
    ring=2.8, wander=10.0, lump=1.8, ripple=0.3, vary=0.9,
    early=(0.0, 0.05, 0.3), late=(0.62, 0.98), late_dark=0.36, contrast=0.24, ring_tone=0.16,
    pore_s=1.12, pore_l=5.6, pore_early=0.215, pore_late=0.205, pore_dark=0.62,          # beech shows its rays: short dark flecks
    bare=dict(late=lin('#cda983'), early=lin('#c09a73'), pore=lin('#86603f'), tint=lin('#b08660')),
    oiled=dict(late=lin('#a57d57'), early=lin('#966d48'), pore=lin('#553924'), tint=lin('#7b573a')),
    streak=0.30, end=0.62, warm=0.0)
SPECIES = {'ash': ASH, 'walnut': WALNUT, 'beech': BEECH}


def solid_wood(nb, log, S, oil=1.0, eg=0.0, fine=1.0):
    """the tree. `log` metres -> dict(col, pore, early, fibre, tilt, height (m), oil)"""
    mm = nb.v('SCALE', log, scale=1000.0)
    x, y, z = nb.sep(mm)
    # what a pixel covers here (mm): detail finer than that turns into its own average
    cam = nb.new('ShaderNodeCameraData')
    foot = nb.mul(cam.outputs['View Z Depth'], nb.val(PIX * 1000.0, 'PIXEL_ANGLE_x1000'))

    # the pith wanders, the trunk is lumpy, the rings ripple
    w = nb.sep(nb.noise(nb.comb(nb.mul(x, 1 / 520.0), 3.7, 1.3), 2.0, 0.45, color=True))
    y1 = nb.mad(nb.sub(w[0], 0.5), S['wander'], y)
    z1 = nb.mad(nb.sub(w[1], 0.5), S['wander'] * 1.7, z)
    r0 = nb.v('LENGTH', nb.comb(0.0, y1, z1))
    lump = nb.noise(nb.comb(nb.mul(x, 1 / 330.0), nb.mul(y, 1 / 42.0), nb.mul(z, 1 / 42.0)), 2.0, 0.5)
    rip = nb.noise(nb.comb(nb.mul(x, 1 / 60.0), nb.mul(y, 1 / 6.0), nb.mul(z, 1 / 6.0)), 3.0, 0.6)
    r = nb.mad(nb.sub(lump, 0.5), 2 * S['lump'], nb.mad(nb.sub(rip, 0.5), 2 * S['ripple'], r0))
    # rings of uneven width
    q = nb.mad(nb.sub(nb.noise1(nb.mul(r, 1 / (S['ring'] * 4.0)), 2.0, 0.55), 0.5), 2 * S['vary'], nb.mul(r, 1 / S['ring']))
    rid = nb.m('FLOOR', q)
    f = nb.sub(q, rid)
    rnd = nb.white(nb.add(rid, 0.37))
    e0, e1, e2 = S['early']
    wide = nb.mad(rnd, 0.22, 0.86)
    early = nb.mul(nb.sm(f, 0.0, max(e0, 0.012)), nb.inv(nb.sm(f, nb.mul(e1, wide), nb.mul(e2, wide))))
    late = nb.sm(f, S['late'][0], S['late'][1])

    # vessels: long thin cells; big and crowded in the spring wood
    sway = nb.noise(nb.comb(nb.mul(x, 1 / 16.0), nb.mul(y, 0.5), nb.mul(z, 0.5)), 1.0, 0.5, color=True)
    sw = nb.sep(sway)
    py, pz = nb.mad(nb.sub(sw[0], 0.5), 0.55, y), nb.mad(nb.sub(sw[1], 0.5), 0.55, z)
    pv = nb.comb(nb.mul(x, 1 / S['pore_l']), nb.mul(py, 1 / S['pore_s']), nb.mul(pz, 1 / S['pore_s']))
    d = nb.voro(pv)
    R = nb.mix(early, S['pore_late'], S['pore_early'])
    pore_near = nb.inv(nb.sm(d, nb.mul(R, 0.74), nb.mul(R, 1.04)))
    cover = nb.mul(nb.mul(R, R), 1.9)
    see = nb.inv(nb.sm(foot, S['pore_s'] * 0.55, S['pore_s'] * 2.4))
    pore = nb.mix(nb.mul(see, fine), cover, pore_near)

    # fibres (fine along the grain), broad tone, rays
    fib1 = nb.noise(nb.comb(nb.mul(x, 1 / 34.0), nb.mul(y, 1 / 0.62), nb.mul(z, 1 / 0.62)), 3.0, 0.62)
    fib2 = nb.noise(nb.comb(nb.mul(x, 1 / 5.5), nb.mul(y, 1 / 0.15), nb.mul(z, 1 / 0.15)), 1.0, 0.5)
    fib2 = nb.mix(nb.inv(nb.sm(foot, 0.07, 0.35)), 0.5, fib2)
    tone = nb.noise(nb.comb(nb.mul(x, 1 / 240.0), nb.mul(y, 1 / 26.0), nb.mul(z, 1 / 26.0)), 2.0, 0.5)
    ang = nb.mul(nb.m('ARCTAN2', y1, z1), 150.0)
    ray = nb.noise(nb.comb(nb.mul(ang, 1 / 0.30), nb.mul(r0, 1 / 7.0), nb.mul(x, 1 / 0.9)), 1.0, 0.5)
    ray = nb.mul(nb.sm(ray, 0.56, 0.74), nb.inv(nb.sm(foot, 0.12, 0.6)))

    oil_n = oil
    def pal(k):
        return nb.mixc(oil_n, S['bare'][k], S['oiled'][k])
    col = nb.mixc(nb.mul(early, S['contrast']), pal('late'), pal('early'))
    # heartwood streaks follow the rings loosely
    stk = nb.noise(nb.comb(nb.mul(x, 1 / 420.0), nb.mul(r, 1 / 11.0), nb.mul(ang, 1 / 60.0)), 3.0, 0.55)
    col = nb.mixc(nb.mul(nb.sm(stk, 0.42, 0.74), S['streak']), col, pal('tint'))
    col = nb.mixc(nb.mul(late, S['late_dark']), col, pal('tint'))
    lum = nb.mad(nb.sub(fib1, 0.5), 0.42, 1.0)
    lum = nb.mul(lum, nb.mad(nb.sub(fib2, 0.5), 0.36, 1.0))
    lum = nb.mul(lum, nb.mad(nb.sub(tone, 0.5), 0.34, 1.0))
    lum = nb.mul(lum, nb.mad(nb.sub(rnd, 0.5), S['ring_tone'], 1.0))
    lum = nb.mul(lum, nb.mad(nb.sub(f, 0.5), -0.5 * S['ring_tone'], 1.0))
    # end grain drinks the oil: darker, deeper; its rays show pale
    lum = nb.mul(lum, nb.mix(eg, 1.0, nb.mix(oil_n, 0.86, S['end'])))
    lum = nb.mul(lum, nb.mad(nb.mul(ray, eg), 0.34, 1.0))
    col = nb.scalec(col, lum)
    col = nb.mixc(nb.mul(pore, S['pore_dark']), col, nb.scalec(pal('pore'), nb.mix(eg, 1.0, 0.8)))

    # the fibres dive and rise under the surface: the sheen that moves (chatoyance)
    curl = nb.noise(nb.comb(nb.mul(x, 1 / 46.0), nb.mul(y, 1 / 10.0), nb.mul(z, 1 / 10.0)), 2.0, 0.5)
    tilt = nb.add(nb.sub(curl, 0.5), nb.mul(nb.sub(fib1, 0.5), 0.45))
    height = nb.add(nb.mul(pore, -0.055), nb.add(nb.mul(early, -0.016), nb.mad(nb.sub(fib1, 0.5), 0.014, nb.mul(nb.sub(fib2, 0.5), 0.007))))
    height = nb.mul(height, 0.001)
    return dict(col=col, pore=pore, early=early, fibre=fib1, tilt=tilt, height=height, foot=foot, x=x, y=y, z=z, r=r, ray=ray)


def wood_material(name, species, oil=1.0, plan_normal=None, plan_uv='plan', relief=1.0, extra=None, tone=(1.0, 1.0, 1.0),
                  rough=(0.62, 0.47), sheen=0.13, coat=0.13):
    """A finished-wood material, oiled (oil=1) or bare (0). An oiled one reads two object properties: `dry` and `wipe` (below),
    so the oil can go on in the picture, part by part. plan_normal: an image of tool marks laid by `plan_uv`.
    extra(nb, W, ctx) may change ctx['col'|'rough'|'height'|'normal'|'alpha'] before the shader is closed."""
    S = dict(SPECIES[species]) if isinstance(species, str) else dict(species)
    mat, nb, out = new_mat(name)
    logn = nb.attr('log'); mask = nb.attr('mask'); gr = nb.attr('grain')
    mk = nb.new('ShaderNodeSeparateColor'); nb.L.new(mask.outputs['Color'], mk.inputs[0])
    edge, joint, wane, hand = mk.outputs[0], mk.outputs[1], mk.outputs[2], mask.outputs['Alpha']
    geo = nb.new('ShaderNodeNewGeometry')
    N = geo.outputs['Normal']
    vt = nb.new('ShaderNodeVectorTransform', vector_type='VECTOR', convert_from='OBJECT', convert_to='WORLD')
    nb.put(vt.inputs[0], gr.outputs['Vector'])
    G = nb.v('NORMALIZE', vt.outputs[0])
    eg = nb.sm(nb.m('ABSOLUTE', nb.v('DOT_PRODUCT', N, G)), 0.60, 0.93)

    # how far the oil has come: a wet edge that creeps along the grain
    ob = nb.new('ShaderNodeTexCoord').outputs['Object']
    ox, oy, oz = nb.sep(ob)
    ragged = nb.noise(nb.comb(nb.mul(ox, 9.0), nb.mul(oy, 60.0), nb.mul(oz, 60.0)), 3.0, 0.6)
    # object properties: dry (0 oiled, 1 bare wood) and wipe (metres, object x: the cloth has oiled everything up to there)
    dry, wipe = nb.attr('dry', 'OBJECT').outputs['Fac'], nb.attr('wipe', 'OBJECT').outputs['Fac']
    wiped = nb.sm(nb.sub(nb.mad(nb.sub(ragged, 0.5), 0.05, wipe), ox), 0.0, 0.006)
    oiln = nb.mul(oil, nb.inv(nb.mul(dry, nb.inv(wiped)))) if oil else 0.0

    W = solid_wood(nb, logn.outputs['Vector'], S, oil=oiln, eg=eg)
    col = nb.v('MULTIPLY', W['col'], tuple(tone)) if tuple(tone) != (1.0, 1.0, 1.0) else W['col']
    # the living edge: the skin that lay under the bark
    skin = nb.noise(nb.comb(nb.mul(W['x'], 1 / 26.0), nb.mul(W['y'], 1 / 2.4), nb.mul(W['z'], 1 / 2.4)), 4.0, 0.62)
    col = nb.mixc(nb.mul(wane, nb.sm(skin, 0.36, 0.78, 0.10, 0.62)), col, nb.scalec(col, (0.46)))
    # eased edges a touch paler where the tool came last, joints a touch darker where glue and oil gather
    spot = nb.noise(nb.v('SCALE', logn.outputs['Vector'], scale=90.0), 3.0, 0.6)
    col = nb.scalec(col, nb.mad(nb.mul(edge, nb.sm(spot, 0.3, 0.7)), 0.13, 1.0))
    col = nb.scalec(col, nb.mad(nb.mul(joint, nb.sm(spot, 0.15, 0.7, 0.75, 1.0)), -0.52, 1.0))
    col = nb.scalec(col, nb.mad(hand, -0.12, 1.0))

    rg = nb.mix(oiln, rough[0], rough[1])
    rg = nb.add(rg, nb.mul(W['pore'], 0.22))
    rg = nb.add(rg, nb.mul(nb.sub(W['fibre'], 0.5), 0.16))
    rg = nb.add(rg, nb.mul(nb.sub(spot, 0.5), 0.10))
    rg = nb.add(rg, nb.mul(eg, 0.10))
    rg = nb.sub(rg, nb.mul(nb.mx(edge, hand), 0.07))
    height = nb.mul(W['height'], relief)
    ctx = dict(col=col, rough=rg, height=height, normal=None, alpha=None, edge=edge, joint=joint, wane=wane, hand=hand,
               eg=eg, N=N, G=G, oil=oiln, ob=(ox, oy, oz), geo=geo, coat=nb.mul(oiln, coat), mat=mat)
    if plan_normal is not None:
        uv = nb.new('ShaderNodeUVMap', uv_map=plan_uv)
        im = nb.new('ShaderNodeTexImage', image=plan_normal, interpolation='Cubic', extension='EXTEND')
        nb.L.new(uv.outputs[0], im.inputs[0])
        nm = nb.new('ShaderNodeNormalMap', space='TANGENT', uv_map=plan_uv)
        nb.L.new(im.outputs[0], nm.inputs['Color'])
        ctx['normal'] = nm.outputs[0]
    if extra:
        extra(nb, W, ctx)
    bp = nb.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = 1.0, 1.0
    nb.put(bp.inputs['Height'], ctx['height'])
    if ctx['normal'] is not None:
        nb.L.new(ctx['normal'], bp.inputs['Normal'])
    Nb = bp.outputs[0]
    Nt = nb.v('NORMALIZE', nb.v('ADD', Nb, nb.v('SCALE', G, scale=nb.mul(W['tilt'], 0.29))))
    p = nb.new('ShaderNodeBsdfPrincipled')
    nb.put(p.inputs['Base Color'], ctx['col'])
    nb.put(p.inputs['Roughness'], nb.sat(ctx['rough']))
    nb.put(p.inputs['Metallic'], nb.mul(sheen, nb.inv(eg)))         # the fibres' own coloured glance under the finish
    nb.put(p.inputs['Normal'], Nt)
    nb.put(p.inputs['Coat Weight'], ctx['coat'])
    nb.put(p.inputs['Coat Roughness'], nb.add(nb.mul(W['pore'], 0.25), 0.33))
    nb.put(p.inputs['Coat Normal'], Nb)
    surf = p.outputs[0]
    if ctx['alpha'] is not None:
        tr = nb.new('ShaderNodeBsdfTransparent'); mx = nb.new('ShaderNodeMixShader')
        nb.put(mx.inputs[0], ctx['alpha']); nb.L.new(tr.outputs[0], mx.inputs[1]); nb.L.new(surf, mx.inputs[2])
        surf = mx.outputs[0]
        mat.surface_render_method = 'DITHERED'
    nb.L.new(surf, out.inputs['Surface'])
    return mat


# ------------------------------------------------------------------------------------------------ noise in numpy
def _hash(i, seed):
    i = (np.asarray(i, np.int64) * 374761393 + seed * 668265263) & 0xFFFFFFFF
    i = ((i ^ (i >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((i ^ (i >> 16)) & 0xFFFFFF) / float(0xFFFFFF)


def n1(x, seed=0, octaves=2):
    """smooth 1-D noise, -1..1"""
    x = np.asarray(x, float); s = 0.0; a = 1.0; t = 0.0
    for o in range(octaves):
        i = np.floor(x); f = x - i; u = f * f * f * (f * (f * 6 - 15) + 10)
        s = s + a * ((1 - u) * _hash(i, seed + o * 17) + u * _hash(i + 1, seed + o * 17)); t += a
        x = x * 2.03 + 11.7; a *= 0.5
    return 2 * s / t - 1


def n3(p, seed=0, octaves=2):
    """smooth 3-D value noise at p (..., 3), -1..1"""
    p = np.asarray(p, float); s = 0.0; a = 1.0; t = 0.0
    for o in range(octaves):
        i = np.floor(p).astype(np.int64); f = p - i; u = f * f * f * (f * (f * 6 - 15) + 10); v = 0.0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    h = _hash(i[..., 0] + dx + 57 * (i[..., 1] + dy) + 8713 * (i[..., 2] + dz), seed + 31 * o)
                    v = v + h * (u[..., 0] if dx else 1 - u[..., 0]) * (u[..., 1] if dy else 1 - u[..., 1]) * (u[..., 2] if dz else 1 - u[..., 2])
        s = s + a * v; t += a; p = p * 2.03 + 5.1; a *= 0.5
    return 2 * s / t - 1


def sstep(x, a, b):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------------------------------------ meshes
def make_mesh(name, verts, faces, corner=None, uvs=None):
    """verts (n, 3); faces: list of (k, m) int arrays (m corners each) or lists of n-gons. corner: {name: (loops, 3|4)}"""
    lv, st = [], []
    n = 0
    for f in faces:
        if isinstance(f, np.ndarray) and f.ndim == 2:
            lv.append(f.reshape(-1)); st.append(n + np.arange(len(f)) * f.shape[1]); n += f.size
        else:
            for g in f:
                lv.append(np.asarray(g)); st.append(np.array([n])); n += len(g)
    lv, st = np.concatenate(lv).astype(np.int32), np.concatenate(st).astype(np.int32)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts)); me.vertices.foreach_set('co', np.asarray(verts, np.float32).ravel())
    me.loops.add(len(lv)); me.loops.foreach_set('vertex_index', lv)
    me.polygons.add(len(st)); me.polygons.foreach_set('loop_start', st)
    me.update(calc_edges=True)
    for k, d in (corner or {}).items():
        put_attr(me, k, d, 'CORNER')
    return me


def put_attr(me, name, data, domain):
    data = np.asarray(data, np.float32)
    kind = {3: 'FLOAT_VECTOR', 4: 'FLOAT_COLOR', 2: 'FLOAT2'}[data.shape[1]]
    a = me.attributes.get(name)
    if a:
        me.attributes.remove(a)
    a = me.attributes.new(name, kind, domain)
    a.data.foreach_set({'FLOAT_VECTOR': 'vector', 'FLOAT_COLOR': 'color', 'FLOAT2': 'vector'}[kind], data.ravel())


def get_attr(me, name, width):
    a = me.attributes[name]
    d = np.empty(len(a.data) * width, np.float32)
    a.data.foreach_get('color' if a.data_type == 'FLOAT_COLOR' else 'vector', d)
    return d.reshape(-1, width)


def coords(me):
    c = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', c)
    return c.reshape(-1, 3).astype(float)


def loops(me):
    v = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', v)
    return v


def vertex_normals(me):
    """area-weighted vertex normals (big flats win over slivers)"""
    n = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', n); n = n.reshape(-1, 3).astype(float)
    a = np.empty(len(me.polygons), np.float32); me.polygons.foreach_get('area', a)
    tot = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', tot)
    lv = loops(me); w = np.repeat(n * a[:, None], tot, axis=0)
    out = np.zeros((len(me.vertices), 3))
    for k in range(3):
        out[:, k] = np.bincount(lv, w[:, k], len(me.vertices))
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-30)


def store_normals(me, sharp_faces=None, normals=None, flip=False):
    """write corner attribute `nrm`: smooth vertex normals, except on `sharp_faces` (a face mask), which stay flat"""
    vn = vertex_normals(me) if normals is None else normals
    c = vn[loops(me)]
    if sharp_faces is not None:
        fn = np.empty(len(me.polygons) * 3, np.float32); me.polygons.foreach_get('normal', fn); fn = fn.reshape(-1, 3)
        tot = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', tot)
        s = np.repeat(sharp_faces, tot)
        c = np.where(s[:, None], np.repeat(fn, tot, axis=0), c)
    put_attr(me, 'nrm', -c if flip else c, 'CORNER')


def obj(name, me, col=None, mats=(), loc=None):
    o = bpy.data.objects.new(name, me)
    (col or bpy.context.scene.collection).objects.link(o)
    for m in mats:
        me.materials.append(m)
    if loc is not None:
        o.location = loc
    return o


def boolean(o, cutters, op='DIFFERENCE', solver='EXACT'):
    """apply booleans one after another; corner attributes ride along; the cutters are removed"""
    for c in cutters:
        md = o.modifiers.new('b', 'BOOLEAN'); md.operation, md.solver, md.object = op, solver, c
        dg = bpy.context.evaluated_depsgraph_get(); dg.update()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        n0 = len(o.data.polygons)
        o.modifiers.remove(md)
        old = o.data; name = old.name; o.data = me; bpy.data.meshes.remove(old); me.name = name
        if len(me.polygons) == 0:
            raise RuntimeError(f'{o.name}: the boolean with {c.name} came back empty (was {n0})')
        cm = c.data; bpy.data.objects.remove(c); bpy.data.meshes.remove(cm)
    return o


def finish(o, log=None, grain=None, joint=None, extra_mask=None):
    """after the last cut: custom normals from `nrm`; `log`, `grain` as functions of position; joints added to the mask"""
    me = o.data
    c = get_attr(me, 'nrm', 3).astype(float)
    c /= np.maximum(np.linalg.norm(c, axis=1, keepdims=True), 1e-20)
    me.attributes.remove(me.attributes['nrm'])
    me.shade_smooth()
    me.normals_split_custom_set(c.astype(np.float32).tolist())
    p = coords(me)
    if log is not None:
        put_attr(me, 'log', log(p), 'POINT')
    if grain is not None:
        g = grain(p) if callable(grain) else np.tile(np.asarray(grain, float), (len(p), 1))
        put_attr(me, 'grain', g, 'POINT')
    lv = loops(me)
    mk = get_attr(me, 'mask', 4).astype(float) if 'mask' in me.attributes else np.zeros((len(lv), 4))
    if joint is not None:
        mk[:, 1] = np.maximum(mk[:, 1], joint(p)[lv])
    if extra_mask is not None:
        mk = extra_mask(p[lv], c, mk)
    put_attr(me, 'mask', np.clip(mk, 0, 1), 'CORNER')
    me.update()
    return o


def grid_faces(nu, nv, closed_v=True, base=0):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv if closed_v else nv - 1), indexing='ij')
    j2 = (j + 1) % nv
    return base + np.stack([i * nv + j, i * nv + j2, (i + 1) * nv + j2, (i + 1) * nv + j], -1).reshape(-1, 4)


def frame_from(axis, up=(0, 0, 1)):
    """rows: x', y', z' with z' along axis"""
    z = np.asarray(axis, float); z = z / np.linalg.norm(z)
    u = np.asarray(up, float)
    if abs(np.dot(u, z)) > 0.95:
        u = np.array([0.0, 1.0, 0.0])
    x = np.cross(u, z); x /= np.linalg.norm(x)
    return np.stack([x, np.cross(z, x), z])


def cone(name, a, b, ra, rb, seg=96, ref=(1, 0, 0)):
    """a closed cone frustum from a to b, `nrm` pointing inward (a cutter)"""
    a, b = np.asarray(a, float), np.asarray(b, float)
    F = frame_from(b - a, ref); t = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    d = np.cos(t)[:, None] * F[0] + np.sin(t)[:, None] * F[1]
    v = np.concatenate([a + ra * d, b + rb * d])
    side = grid_faces(2, seg)
    me = make_mesh(name, v, [side, [np.arange(seg)[::-1], np.arange(seg) + seg]])
    flat = np.zeros(len(me.polygons), bool); flat[-2:] = True
    slope = (ra - rb) / np.linalg.norm(b - a)
    nn = d + slope * F[2]; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    store_normals(me, flat, np.concatenate([nn, nn]), flip=True)
    return obj(name, me)


def prism(name, poly, z0, z1, flip=True, taper=0.0):
    """a closed vertical prism over a CCW polygon (n, 2); z0, z1 numbers or (n,) arrays; flat faces; a cutter by default.
    taper shrinks the bottom by that many metres"""
    p = np.asarray(poly, float); n = len(p)
    e = np.roll(p, -1, 0) - p; nn = np.stack([e[:, 1], -e[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    q = p
    if taper:
        m = nn + np.roll(nn, 1, 0); m /= (1 + (nn * np.roll(nn, 1, 0)).sum(1))[:, None]
        q = p - taper * m
    v = np.concatenate([np.column_stack([q, np.broadcast_to(z0, n)]), np.column_stack([p, np.broadcast_to(z1, n)])])
    me = make_mesh(name, v, [grid_faces(2, n), [np.arange(n)[::-1], np.arange(n) + n]])
    store_normals(me, np.ones(len(me.polygons), bool), flip=flip)
    return obj(name, me)


# ------------------------------------------------------------------------------------------------ SDF modelling
def surface_nets(f, lo, hi, h, project=3):
    """the zero surface of f(p (..., 3)) -> (verts, quads); verts are walked onto the surface"""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[k] + h * np.arange(n[k]) for k in range(3)]
    V = np.empty(n, np.float32)
    for i in range(0, n[0], 24):                                    # slabs, to keep memory small
        g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1)
        V[i:i + 24] = f(g)
    S = V < 0
    c = np.zeros(n - 1, np.int8)
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                c += S[dx:n[0] - 1 + dx, dy:n[1] - 1 + dy, dz:n[2] - 1 + dz]
    act = (c > 0) & (c < 8)
    ids = -np.ones(n - 1, np.int64); I = np.argwhere(act); ids[act] = np.arange(len(I))
    acc = np.zeros((len(I), 3)); cnt = np.zeros(len(I))
    for axis in range(3):
        o1, o2 = [k for k in range(3) if k != axis]
        for a in (0, 1):
            for b in (0, 1):
                A = I.copy(); A[:, o1] += a; A[:, o2] += b; B = A.copy(); B[:, axis] += 1
                va, vb = V[tuple(A.T)].astype(float), V[tuple(B.T)].astype(float)
                k = (va < 0) != (vb < 0); t = np.where(k, va / np.where(k, va - vb, 1), 0)
                P = A.astype(float); P[:, axis] += t
                acc[k] += P[k]; cnt[k] += 1
    P = lo + h * acc / cnt[:, None]
    Q = []
    for axis in range(3):
        o1, o2 = [k for k in range(3) if k != axis]
        sl = [slice(None)] * 3; sl[axis] = slice(0, -1); s2 = list(sl); s2[axis] = slice(1, None)
        s0, s1 = S[tuple(sl)], S[tuple(s2)]
        E = np.argwhere(s0 != s1); E = E[(E[:, o1] > 0) & (E[:, o2] > 0) & (E[:, o1] < n[o1] - 1) & (E[:, o2] < n[o2] - 1)]
        def cell(a, b):
            C = E.copy(); C[:, o1] -= a; C[:, o2] -= b
            return ids[tuple(C.T)]
        q = np.stack([cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)], 1)
        fl = s0[tuple(E.T)] ^ (axis == 1)
        q[~fl] = q[~fl][:, ::-1]
        Q.append(q)
    Q = np.concatenate(Q)
    for _ in range(project):
        g, v0 = sdf_grad(f, P, h * 0.25)
        P = P - np.clip(v0 / np.maximum((g * g).sum(1), 1e-9), -h, h)[:, None] * g
    return P, Q


def sdf_grad(f, P, e):
    g = np.empty_like(P)
    for k in range(3):
        d = np.zeros(3); d[k] = e
        g[:, k] = (f(P + d) - f(P - d)) / (2 * e)
    return g, f(P)


def sdf_object(name, f, lo, hi, h, unit=0.001, col=None, mats=(), log=None, grain=(1, 0, 0), masks=None, probe=2.2, nrm_eps=0.3, frame=None):
    """an SDF (written in millimetres) as a mesh object: smooth normals from the field, `mask` r = convex edges, g = hollows"""
    P, Q = surface_nets(f, lo, hi, h)
    g, _ = sdf_grad(f, P, h * nrm_eps); N = g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-12)
    edge = np.clip((f(P - N * probe) + probe) / probe * 1.6 - 0.12, 0, 1)
    cav = np.clip((probe - f(P + N * probe)) / probe * 1.4 - 0.10, 0, 1)
    if frame is not None:                                           # rows: the solid's own axes in the object's space
        P, N = P @ np.asarray(frame, float), N @ np.asarray(frame, float)
    me = make_mesh(name, P * unit, [Q])
    mk = np.stack([edge, cav, np.zeros(len(P)), np.zeros(len(P))], 1)
    if masks is not None:
        mk = masks(P, N, mk)
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(N.astype(np.float32).tolist())
    put_attr(me, 'mask', np.clip(mk, 0, 1), 'POINT')
    if log is not None:
        put_attr(me, 'log', log(P) * unit, 'POINT')
        put_attr(me, 'grain', np.tile(np.asarray(grain, float), (len(P), 1)) if not callable(grain) else grain(P), 'POINT')
    return obj(name, me, col, mats)


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def rmax(a, b, r):
    """intersection of two half-spaces with a true round of radius r at the edge"""
    return np.minimum(np.maximum(a, b), -r) + np.sqrt(np.maximum(a + r, 0) ** 2 + np.maximum(b + r, 0) ** 2)


def rbox(p, c, half, r):
    """a box with round edges of radius r"""
    q = np.abs(p - np.asarray(c, float)) - (np.asarray(half, float) - r)
    return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r


def poly2(x, z, pts):
    """signed distance to a closed polygon in a plane"""
    pts = np.asarray(pts, float); d = np.full(np.shape(x), 1e18); s = np.ones(np.shape(x))
    for i in range(len(pts)):
        a, b = pts[i], pts[i - 1]
        ex, ez = b - a; wx, wz = x - a[0], z - a[1]
        t = np.clip((wx * ex + wz * ez) / (ex * ex + ez * ez), 0, 1)
        d = np.minimum(d, (wx - ex * t) ** 2 + (wz - ez * t) ** 2)
        c1, c2, c3 = z >= a[1], z < b[1], ex * wz > ez * wx
        s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)


def spline(pts, n):
    """a closed Catmull-Rom through pts, n points"""
    p = np.asarray(pts, float); m = len(p); t = np.linspace(0, m, n, endpoint=False); i = t.astype(int); f = (t - i)[:, None]
    a, b, c, d = p[(i - 1) % m], p[i % m], p[(i + 1) % m], p[(i + 2) % m]
    return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)


def look_at(cam, pos, at, lens, fstop=None, focus=None):
    from mathutils import Vector
    cam.location = pos
    cam.rotation_euler = (Vector(at) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens
    cam.data.clip_start = 0.005
    cam.data.dof.use_dof = fstop is not None
    if fstop:
        cam.data.dof.aperture_fstop = fstop
        cam.data.dof.focus_distance = (Vector(focus or at) - Vector(pos)).length
