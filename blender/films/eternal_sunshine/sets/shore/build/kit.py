"""Blender side: a small expression layer over node trees, meshes from arrays. Look values are custom properties of the SCENE (read by Attribute nodes of type View Layer), so linked materials follow them."""
import bpy, math, os, sys
import numpy as np
BUILD = os.path.dirname(os.path.abspath(__file__)); SHORE = os.path.dirname(BUILD); PARTS = os.path.join(SHORE, 'parts'); TEX = os.path.join(SHORE, 'tex'); os.makedirs(PARTS, exist_ok=True); sys.path.insert(0, BUILD)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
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
    p = fn if os.path.isabs(fn) else os.path.join(TEX, fn); im = bpy.data.images.load(p, check_existing=True); im.colorspace_settings.name = cs
    if name: im.name = name
    return im
def material(name):
    if name in bpy.data.materials: bpy.data.materials.remove(bpy.data.materials[name])
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear(); N = NT(m.node_tree); o = N.node('ShaderNodeOutputMaterial'); return m, N, o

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
def collection(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name); p = parent or bpy.context.scene.collection
    if c.name not in [k.name for k in p.children]: p.children.link(c)
    return c
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.unit_settings.system = 'METRIC'; return sc
def save(fn, compress=True): bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PARTS, fn) if not os.path.isabs(fn) else fn, compress=compress, relative_remap=True)
def append(fn, collections, link=False):
    p = fn if os.path.isabs(fn) else os.path.join(PARTS, fn)
    with bpy.data.libraries.load(p, link=link) as (a, b): b.collections = [c for c in a.collections if c in collections or collections == '*']
    return b.collections
