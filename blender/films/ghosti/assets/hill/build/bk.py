"""Blender side: a small expression layer over node trees, and the hill's shared shader groups.
Every look value is a custom property of the SCENE (read by Attribute nodes of type View Layer), so linked materials follow it."""
import bpy, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hk

class E:                                                      # a socket in a tree; arithmetic makes nodes
    __slots__ = ('n', 's', 'v')
    def __init__(s, n, sock, v=False): s.n, s.s, s.v = n, sock, v
    def _b(a, op, b, r=False):
        x, y = (b, a) if r else (a, b); isv = (isinstance(a, E) and a.v) or (isinstance(b, E) and b.v) or isinstance(b, (tuple, list))
        if isv:
            if op == 'MULTIPLY' and not (isinstance(b, E) and b.v) and not isinstance(b, (tuple, list)) and a.v: return a.n.vm('SCALE', a, scale=b)
            if op == 'MULTIPLY' and not a.v and isinstance(b, E) and b.v: return a.n.vm('SCALE', b, scale=a)
            return a.n.vm(op, x, y)
        return a.n.m(op, x, y)
    def __add__(a, b): return a._b('ADD', b)
    __radd__ = __add__
    def __sub__(a, b): return a._b('SUBTRACT', b)
    def __rsub__(a, b): return a._b('SUBTRACT', b, True)
    def __mul__(a, b): return a._b('MULTIPLY', b)
    __rmul__ = __mul__
    def __truediv__(a, b): return a._b('DIVIDE', b)
    def __rtruediv__(a, b): return a._b('DIVIDE', b, True)
    def __pow__(a, b): return a.n.m('POWER', a, b)
    def __neg__(a): return a * -1.0
class NT:
    def __init__(s, tree): s.t = tree; s.i = 0
    def node(s, kind, **p):
        n = s.t.nodes.new(kind); s.i += 1; n.location = (200 * (s.i // 12), -170 * (s.i % 12))
        for k, v in p.items(): setattr(n, k, v)
        return n
    def put(s, inp, v):
        if v is None: return
        if isinstance(v, E): s.t.links.new(v.s, inp)
        else:
            try: inp.default_value = v
            except TypeError: inp.default_value = (v, v, v) if len(inp.default_value) == 3 else (v, v, v, 1)
            except ValueError: inp.default_value = tuple(v)[:3] if len(inp.default_value) == 3 else (*tuple(v)[:3], 1.0)
    def m(s, op, a, b=None, c=None, clamp=False):
        n = s.node('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)): s.put(n.inputs[i], v)
        return E(s, n.outputs[0])
    def vm(s, op, a, b=None, c=None, scale=None):
        n = s.node('ShaderNodeVectorMath', operation=op)
        for i, v in enumerate((a, b, c)): s.put(n.inputs[i], v)
        if scale is not None: s.put(n.inputs['Scale'], scale)
        f = op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE'); return E(s, n.outputs['Value' if f else 'Vector'], not f)
    def dot(s, a, b): return s.vm('DOT_PRODUCT', a, b)
    def length(s, a): return s.vm('LENGTH', a)
    def norm(s, a): return s.vm('NORMALIZE', a)
    def cross(s, a, b): return s.vm('CROSS_PRODUCT', a, b)
    def exp(s, a): return s.m('EXPONENT', a)
    def sqrt(s, a): return s.m('SQRT', a)
    def mn(s, a, b): return s.m('MINIMUM', a, b)
    def mx(s, a, b): return s.m('MAXIMUM', a, b)
    def sat(s, a): return s.m('ADD', a, 0.0, clamp=True)
    def xyz(s, x, y, z): n = s.node('ShaderNodeCombineXYZ'); [s.put(n.inputs[i], v) for i, v in enumerate((x, y, z))]; return E(s, n.outputs[0], True)
    def sep(s, v): n = s.node('ShaderNodeSeparateXYZ'); s.put(n.inputs[0], v); return [E(s, o) for o in n.outputs]
    def ss(s, a, b, x, lo=0.0, hi=1.0, kind='SMOOTHSTEP'):
        n = s.node('ShaderNodeMapRange', interpolation_type=kind, clamp=True); s.put(n.inputs[0], x); s.put(n.inputs[1], a); s.put(n.inputs[2], b); s.put(n.inputs[3], lo); s.put(n.inputs[4], hi); return E(s, n.outputs[0])
    def lin(s, a, b, x, lo=0.0, hi=1.0): return s.ss(a, b, x, lo, hi, 'LINEAR')
    def mix(s, a, b, f):
        v = any((isinstance(q, E) and q.v) or isinstance(q, (tuple, list)) for q in (a, b)); n = s.node('ShaderNodeMix', data_type='VECTOR' if v else 'FLOAT'); s.put(n.inputs['Factor'] if not v else n.inputs[0], f)
        ii = [i for i in n.inputs if i.enabled]; A = [i for i in ii if i.name == 'A'][0]; B = [i for i in ii if i.name == 'B'][0]; s.put(A, a); s.put(B, b); o = [o for o in n.outputs if o.enabled][0]; return E(s, o, v)
    def noise(s, v, scale=1.0, detail=2.0, rough=0.5, lac=2.0, dist=0.0, dim='3D', w=None, color=False):
        n = s.node('ShaderNodeTexNoise', noise_dimensions=dim); s.put(n.inputs['Vector'], v)
        for k, x in (('Scale', scale), ('Detail', detail), ('Roughness', rough), ('Lacunarity', lac), ('Distortion', dist)): s.put(n.inputs[k], x)
        if w is not None: s.put(n.inputs['W'], w)
        return E(s, n.outputs['Color'], True) if color else E(s, n.outputs[0])
    def vor(s, v, scale=1.0, dim='3D', feature='F1', rnd=1.0): n = s.node('ShaderNodeTexVoronoi', voronoi_dimensions=dim, feature=feature); s.put(n.inputs['Vector'], v); s.put(n.inputs['Scale'], scale); s.put(n.inputs['Randomness'], rnd); return n
    def white(s, v): n = s.node('ShaderNodeTexWhiteNoise', noise_dimensions='3D'); s.put(n.inputs['Vector'], v); return E(s, n.outputs['Value']), E(s, n.outputs['Color'], True)
    def tex(s, img, uv, interp='Linear', ext='EXTEND', proj=None, alpha=False, blend=0.25):
        n = s.node('ShaderNodeTexImage', interpolation=interp, extension=ext); n.image = img; s.put(n.inputs[0], uv)
        if proj: n.projection = proj; n.projection_blend = blend
        return (E(s, n.outputs[0], True), E(s, n.outputs[1])) if alpha else E(s, n.outputs[0], True)
    def prm(s, name): n = s.node('ShaderNodeAttribute', attribute_type='VIEW_LAYER', attribute_name=name); return E(s, n.outputs['Fac'])
    def prmv(s, name): n = s.node('ShaderNodeAttribute', attribute_type='VIEW_LAYER', attribute_name=name); return E(s, n.outputs['Vector'], True)
    def attr(s, name, kind='GEOMETRY', vec=False): n = s.node('ShaderNodeAttribute', attribute_type=kind, attribute_name=name); return E(s, n.outputs['Vector' if vec else 'Fac'], vec)
    def grp(s, name, **inp):
        n = s.node('ShaderNodeGroup' if s.t.bl_idname == 'ShaderNodeTree' else 'GeometryNodeGroup'); n.node_tree = bpy.data.node_groups[name]
        for k, v in inp.items(): s.put(n.inputs[k.replace('_', ' ')], v)
        return n
    def lum(s, c): return s.dot(c, (0.2126, 0.7152, 0.0722))
def group(name, ins, outs, kind='ShaderNodeTree'):
    if name in bpy.data.node_groups: bpy.data.node_groups.remove(bpy.data.node_groups[name])
    t = bpy.data.node_groups.new(name, kind); T = {'f': 'NodeSocketFloat', 'v': 'NodeSocketVector', 'c': 'NodeSocketColor', 's': 'NodeSocketShader', 'g': 'NodeSocketGeometry', 'o': 'NodeSocketObject', 'i': 'NodeSocketInt', 'b': 'NodeSocketBool', 'C': 'NodeSocketCollection', 'm': 'NodeSocketMaterial'}
    for n, k, *d in ins:
        so = t.interface.new_socket(n, in_out='INPUT', socket_type=T[k])
        if d and d[0] is not None: so.default_value = d[0]
    for n, k in outs: t.interface.new_socket(n, in_out='OUTPUT', socket_type=T[k])
    N = NT(t); gi = N.node('NodeGroupInput'); go = N.node('NodeGroupOutput'); I = {n: E(N, gi.outputs[n], k in 'vc') for n, k, *_ in ins}
    def out(n, v): N.put(go.inputs[n], v)
    return N, I, out
def img(fn, cs='Non-Color', name=None):
    p = fn if os.path.isabs(fn) else os.path.join(hk.TEX, fn); im = bpy.data.images.load(p, check_existing=True); im.colorspace_settings.name = cs
    if name: im.name = name
    return im
def material(name):
    if name in bpy.data.materials: bpy.data.materials.remove(bpy.data.materials[name])
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear(); N = NT(m.node_tree); o = N.node('ShaderNodeOutputMaterial'); return m, N, o

SE = [-18, -15, -12, -10, -8.5, -7, -6, -5, -4, -3, -2, -1.2, -0.6, 0, 0.6, 1.2, 2.5, 5, 10, 20, 35, 50, 70, 90.0]
def sky_groups():
    """HILL Sky: the clear air's light in a direction, from the table, for the sun and the moon.  HILL Haze: that same light in front of far things."""
    N, I, out = group('HILL Lut', [('Phi', 'f'), ('El', 'f'), ('Row', 'f')], [('Color', 'c')]); im = img('sky_lut.tif', 'Linear Rec.709')
    u = N.mn(N.mx(N.sqrt(N.sat(I['Phi'] / math.pi)), 0.5 / 96), 1 - 0.5 / 96); v = N.mn(N.mx(N.sqrt(N.sat(I['El'] / (math.pi / 2))), 0.5 / 128), 1 - 0.5 / 128)
    k = N.m('FLOOR', N.mn(N.mx(I['Row'], 0.0), 22.999)); f = N.mn(N.mx(I['Row'], 0.0), 22.999) - k
    a = N.tex(im, N.xyz((k + u) / 24.0, v, 0.0)); b = N.tex(im, N.xyz((k + 1.0 + u) / 24.0, v, 0.0)); out('Color', N.mix(a, b, f))
    N, I, out = group('HILL Sky', [('Dir', 'v')], [('Color', 'c')])
    d = N.norm(I['Dir']); x, y, z = N.sep(d); el = N.m('ARCSINE', N.mx(z, 0.0)); h = N.norm(N.xyz(x, y, 0.0)); tot = None
    for b in ('sk', 'mn'):
        c = N.m('ARCCOSINE', N.mx(N.mn(N.dot(h, N.prmv(b + '_az')), 1.0), -1.0)); q = N.grp('HILL Lut', Phi=c, El=el, Row=N.prm(b + '_row')); w = E(N, q.outputs[0], True) * N.prm(b + '_gain'); w = w * (0.66, 0.88, 1.18) if b == 'mn' else N.mix(N.xyz(N.lum(w), N.lum(w), N.lum(w)), w, N.prm('sk_sat')) * N.prmv('sk_tint'); tot = w if tot is None else tot + w
    tot = tot / (1.0 + N.lum(tot) / N.prm('sk_max')); out('Color', tot + N.prmv('sk_floor'))
    N, I, out = group('HILL Haze', [('Shader', 's'), ('Amount', 'f', 1.0)], [('Shader', 's')])
    g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); V = E(N, g.outputs['Incoming'], True) * -1.0; cd = N.node('ShaderNodeCameraData'); D = E(N, cd.outputs['View Distance'])
    px, py, pz = N.sep(P); vx, vy, vz = N.sep(V); sky = E(N, N.grp('HILL Sky', Dir=N.xyz(vx, vy, N.mx(vz, 0.0) + N.prm('hz_lift') / (I['Amount'] * I['Amount']))).outputs[0], True)
    tau = D / N.prm('hz_len') * I['Amount']; T = [N.exp(tau * -k) for k in (0.86, 1.0, 1.22)]
    camz = pz - vz * D; drop = N.mx(camz - pz, 1.0); mm = N.tex(img('mist_map.png'), N.xyz((px + 3600.0) / 7200.0, (py + 6200.0) / 7200.0, 0.0)); mr = N.sep(mm)[0]
    mt = N.prm('ms_dens') * 0.45 * N.prm('ms_h') * N.exp(N.mn((pz - N.prm('ms_z')) / N.prm('ms_h') * -1.0, 1.2)) * (D / drop) * mr * I['Amount']; mt = mt * N.ss(150.0, 420.0, D); Tm = N.exp(mt * -1.0)
    sd = N.dot(V, N.prmv('sk_dir')); glow = N.m('POWER', N.mx(sd, 0.0), 40.0) * 0.8 + N.m('POWER', N.mx(sd, 0.0), 6.0) * 0.35
    mc = sky * N.prmv('ms_tint') + N.prmv('ms_glow') * glow; hc = sky * N.prmv('hz_tint'); Tc = N.xyz(*T); one = N.xyz(1.0, 1.0, 1.0)
    # the mist lies at the far end of the ray, the haze in front of it
    ins = (one - Tc) * hc + Tc * mc * (1.0 - Tm); Ta = N.lum(Tc) * Tm; fac = N.mx(1.0 - Ta, 1e-4); em = N.node('ShaderNodeEmission'); N.put(em.inputs[0], ins / N.xyz(fac, fac, fac))
    mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], N.sat(fac)); N.put(mx.inputs[1], I['Shader']); N.t.links.new(em.outputs[0], mx.inputs[2]); go = [n for n in N.t.nodes if n.type == 'GROUP_OUTPUT'][0]; N.t.links.new(mx.outputs[0], go.inputs[0])
def finish(N, o, shader, haze=1.0, alpha=None, thick=None):
    if haze: q = N.grp('HILL Haze', Amount=haze); N.t.links.new(shader, q.inputs[0]); shader = q.outputs[0]
    if alpha is not None: t = N.node('ShaderNodeBsdfTransparent'); a = N.node('ShaderNodeMixShader'); N.put(a.inputs[0], alpha); N.t.links.new(t.outputs[0], a.inputs[1]); N.t.links.new(shader, a.inputs[2]); shader = a.outputs[0]
    N.t.links.new(shader, o.inputs['Surface'])
    if thick is not None: N.put(o.inputs['Thickness'], thick)
def snow_material(name='hill_snow', sss=True, sparkle=True, near=True, haze=1.0, prints=False):
    """packed ice grains: white with a blue heart, light carried a centimetre or two inside, a few grains that flash"""
    m, N, o = material(name); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); Nn = E(N, g.outputs['Normal'], True); V = E(N, g.outputs['Incoming'], True); D = E(N, N.node('ShaderNodeCameraData').outputs['View Distance'])
    trod = N.attr('trod') if near else 0.0; dirt = N.attr('dirt') if near else 0.0; press = N.attr('press') if prints else 0.0
    n1 = N.noise(P, 1.7, 3.0, 0.55); n2 = N.noise(P, 38.0, 3.0, 0.6); col = N.mix((0.835, 0.868, 0.915), (0.885, 0.905, 0.935), N.ss(0.3, 0.7, n1))
    if near: sp = N.ss(0.80, 0.86, N.noise(P, 62.0, 2.0, 0.7)) * N.sat(dirt * 0.9); col = N.mix(col, (0.10, 0.075, 0.045), sp * 0.8); col = N.mix(col, col * (0.955, 0.965, 0.98), trod)
    if prints: col = N.mix(col, col * (0.90, 0.94, 0.985), press)
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], col); N.put(b.inputs['Roughness'], 0.58); N.put(b.inputs['IOR'], 1.31); N.put(b.inputs['Specular IOR Level'], 0.42)
    if sss: b.subsurface_method = 'RANDOM_WALK'; N.put(b.inputs['Subsurface Weight'], N.ss(26.0, 12.0, D) * 0.75); N.put(b.inputs['Subsurface Radius'], (0.40, 0.72, 1.0)); N.put(b.inputs['Subsurface Scale'], 0.015)
    grain = N.noise(P, 210.0, 2.0, 0.65) * N.ss(7.0, 1.2, D) * 0.0022 + n2 * N.ss(34.0, 7.0, D) * 0.0052 + N.noise(P, 9.0, 3.0, 0.55) * 0.006 * N.ss(120.0, 20.0, D); bp = N.node('ShaderNodeBump'); N.put(bp.inputs['Height'], grain); N.put(bp.inputs['Strength'], 0.85); N.put(bp.inputs['Distance'], 1.0); N.t.links.new(bp.outputs[0], b.inputs['Normal'])
    sh = b.outputs[0]
    if sparkle:
        L = N.prmv('key_dir'); H = N.norm(N.norm(V) + L); px = N.prm('px_ang') * D; tot = None
        for i, (cell, a0, a1, b0, b1, q) in enumerate(((0.012, 0.0, 0.3, 4.0, 7.5, 1.0), (0.034, 3.0, 6.0, 13.0, 22.0, 1.0), (0.11, 10.0, 18.0, 44.0, 70.0, 0.9))):
            vo = N.vor(P, 1.0 / cell); c = E(N, vo.outputs['Color'], True); d = E(N, vo.outputs['Distance']) * cell; rn = N.norm(Nn * 0.85 + (c - (0.5, 0.5, 0.5)) * 2.0); hit = N.ss(math.cos(math.radians(3.4)), math.cos(math.radians(1.2)), N.dot(rn, H))
            r = N.mx(px * 0.95, cell * 0.05); dot = N.ss(r, r * 0.45, d); w = hit * dot * N.ss(0.55, 0.70, N.sep(c)[0]) * (0.35 + 0.65 * N.sep(c)[1]) * N.ss(a0, a1, D) * N.ss(b1, b0, D) * q; tot = w if tot is None else N.mx(tot, w)
        if near: tot = tot * (1.0 - trod * 0.6)
        if prints: tot = tot * (1.0 - press * 0.7)
        gl = N.node('ShaderNodeBsdfAnisotropic') if False else N.node('ShaderNodeBsdfGlossy'); N.put(gl.inputs['Color'], N.mix((1.0, 0.93, 0.84), (0.86, 0.94, 1.0), N.white(N.vm('FLOOR', P * 40.0))[0])); N.put(gl.inputs['Roughness'], N.prm('spk_rough')); N.put(gl.inputs['Normal'], H)
        mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], N.sat(tot * N.prm('spk'))); N.t.links.new(sh, mx.inputs[1]); N.t.links.new(gl.outputs[0], mx.inputs[2]); sh = mx.outputs[0]
    finish(N, o, sh, haze); return m
# ---------------------------------------------------------------- meshes
def mesh_np(name, V, F, attrs=None, uv=None, smooth=True, mat=None, col=None):
    """V (n,3); F (m,3|4) int; attrs {name: (n,) or (n,3)} on points"""
    V = np.asarray(V, np.float32); F = np.asarray(F, np.int32); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); k = F.shape[1]
    me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32))
    for a, v in (attrs or {}).items(): v = np.asarray(v, np.float32); at = me.attributes.new(a, 'FLOAT_VECTOR' if v.ndim == 2 else 'FLOAT', 'POINT'); at.data.foreach_set('vector' if v.ndim == 2 else 'value', v.ravel())
    if uv is not None: l = me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv', np.asarray(uv, np.float32)[F.ravel()].ravel())
    me.update(calc_edges=True)
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    ob = bpy.data.objects.new(name, me)
    if mat: me.materials.append(mat)
    (col or bpy.context.scene.collection).objects.link(ob); return ob
def sectors(name, V, F, attrs=None, uv=None, mat=None, col=None, k=6, turn=0.0, smooth=True):
    """one skin cut into k wedges round the hill, so a camera pays only for the ones it sees; the whole skin's normals, so no seam shows"""
    V = np.asarray(V, np.float32); F = np.asarray(F, np.int64); a, b = V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 1]]; fn = np.cross(a, b); N = np.stack([np.bincount(F.ravel(), np.repeat(fn[:, i], 4), len(V)) for i in range(3)], 1); N /= np.linalg.norm(N, axis=1)[:, None] + 1e-20
    c = V[F].mean(1); s = np.floor(((np.arctan2(c[:, 0], -c[:, 1]) - turn) / (2 * math.pi) % 1.0) * k).astype(int) % k; out = []
    for i in range(k):
        f = F[s == i]
        if not len(f): continue
        u, inv = np.unique(f, return_inverse=True); ob = mesh_np('%s_%d' % (name, i), V[u], inv.reshape(-1, 4), {n: np.asarray(v)[u] for n, v in (attrs or {}).items()}, uv=None if uv is None else np.asarray(uv)[u], mat=mat, col=col, smooth=smooth)
        if smooth: ob.data.normals_split_custom_set_from_vertices(N[u].astype(np.float32))
        out.append(ob)
    return out
def collection(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name); p = parent or bpy.context.scene.collection
    if c.name not in [k.name for k in p.children]: p.children.link(c)
    return c
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.unit_settings.system = 'METRIC'; return sc
def save(fn, compress=True): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(hk.PARTS, fn) if not os.path.isabs(fn) else fn, compress=compress, relative_remap=True)
def append(fn, collections, link=False):
    p = fn if os.path.isabs(fn) else os.path.join(hk.PARTS, fn)
    with bpy.data.libraries.load(p, link=link) as (a, b): b.collections = [c for c in a.collections if c in collections or collections == '*']
    return b.collections
