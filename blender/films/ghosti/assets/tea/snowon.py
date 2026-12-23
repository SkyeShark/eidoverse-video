"""SNOW THAT SETTLES ON THINGS, AND THE TEA THAT MOVES.   (runs inside Blender 5.2; EEVEE)   import snowon

  settling       caps = snowon.snow_on_me(scene, arm, frame)            a cap on each shoulder, thigh, hand and petal, a heap on the head
                 beds = snowon.snow_on_bench(scene)                     the seat, the crest rail, the stretchers (bench at the world origin)
                 snowon.amount(caps, 0.0, 4400); snowon.amount(caps, 1.0, 4600)      the one keyed value, 0..1
  falling        snowon.shed(scene, cap, f, push)                       a cap breaks loose at frame f
                 snowon.sweep(scene, hand_fn, f0, f1)                   my hand clears the place beside me
                 snowon.pushed(scene, bed)                              the same as a simulation of the grains (push.py), for the shot where it is looked at closely
                 snowon.set_down(scene, f)                              the bench's feet press into the snow
  tea            snowon.level(tea, 0.8, f); snowon.pour(scene, spout_matrix_fn, cup, f0, f1)
  air            snowon.steam(scene, source, f0, f1, strength); snowon.breath(scene, matrix_fn, frames)

Every motion is computed once, in Python, into a table that the .blend carries (or from a closed formula), so any frame renders alone."""
import math, os, random
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Quaternion, Vector, noise as mnoise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
HERE = os.path.dirname(os.path.abspath(__file__)); TAU = 2 * math.pi
ROUGH = .0045                                                   # metres: how uneven a bed is while it is young (its deepest hollows close when that much has fallen)
QUICK = False                                                   # True before anything is made: no crumbs on the beds, for flat rehearsals

# ================================================================================================= a small language for node trees
class Q:
    """a socket that takes part in arithmetic"""
    __slots__ = ('k', 's', 'v')
    def __init__(s, k, sock, v=False): s.k, s.s, s.v = k, sock, v
    def _o(a, op, b, r=False):
        x, y = (b, a) if r else (a, b); vec = any((isinstance(q, Q) and q.v) or isinstance(q, (tuple, list, Vector)) for q in (a, b))
        if not vec: return a.k.m(op, x, y)
        if op == 'MULTIPLY':
            for p, q in ((x, y), (y, x)):
                if isinstance(p, Q) and p.v and not (isinstance(q, Q) and q.v) and not isinstance(q, (tuple, list, Vector)): return a.k.vm('SCALE', p, scale=q)
                if isinstance(p, (tuple, list, Vector)) and isinstance(q, Q) and not q.v: return a.k.vm('SCALE', tuple(p), scale=q)
        return a.k.vm(op, x, y)
    def __add__(a, b): return a._o('ADD', b)
    def __radd__(a, b): return a._o('ADD', b, True)
    def __sub__(a, b): return a._o('SUBTRACT', b)
    def __rsub__(a, b): return a._o('SUBTRACT', b, True)
    def __mul__(a, b): return a._o('MULTIPLY', b)
    def __rmul__(a, b): return a._o('MULTIPLY', b, True)
    def __truediv__(a, b): return a * (1.0 / b) if isinstance(b, (int, float)) else a._o('DIVIDE', b)
    def __rtruediv__(a, b): return a._o('DIVIDE', b, True)
    def __pow__(a, b): return a.k.m('POWER', a, b)
    def __neg__(a): return a * -1.0
class Kit:
    def __init__(s, tree): s.t, s.i, s.geo = tree, 0, tree.bl_idname == 'GeometryNodeTree'
    def n(s, kind, **p):
        nd = s.t.nodes.new(kind); s.i += 1; nd.location = (210 * (s.i // 10), -190 * (s.i % 10))
        for a, b in p.items(): setattr(nd, a, b)
        return nd
    def put(s, sock, v):
        if v is None: return
        if isinstance(v, Q): s.t.links.new(v.s, sock); return
        if hasattr(v, 'is_output'): s.t.links.new(v, sock); return
        try: sock.default_value = v
        except (TypeError, ValueError):
            n = len(sock.default_value); sock.default_value = (v,) * n if isinstance(v, (int, float)) else (tuple(v) + (1.0,) * n)[:n]
    def inp(s, nd, name): return next(i for i in nd.inputs if (i.name == name or i.identifier == name) and i.enabled)
    def out(s, nd, name=None, v=False): o = next(o for o in nd.outputs if (name is None or o.name == name) and o.enabled); return Q(s, o, v)
    def do(s, kind, props=None, out=None, v=False, **inputs):
        """a node with its inputs filled by name (spaces as _), and one of its outputs"""
        nd = s.n(kind, **(props or {})); [s.put(s.inp(nd, a.replace('_', ' ')), b) for a, b in inputs.items()]; return s.out(nd, out, v)
    def m(s, op, a, b=None, c=None, clamp=False):
        nd = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); [s.put(nd.inputs[i], x) for i, x in enumerate((a, b, c))]; return Q(s, nd.outputs[0])
    def vm(s, op, a, b=None, c=None, scale=None):
        nd = s.n('ShaderNodeVectorMath', operation=op); [s.put(nd.inputs[i], x) for i, x in enumerate((a, b, c))]
        if scale is not None: s.put(nd.inputs['Scale'], scale)
        f = op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE'); return Q(s, nd.outputs['Value' if f else 'Vector'], not f)
    def dot(s, a, b): return s.vm('DOT_PRODUCT', a, b)
    def length(s, a): return s.vm('LENGTH', a)
    def norm(s, a): return s.vm('NORMALIZE', a)
    def cross(s, a, b): return s.vm('CROSS_PRODUCT', a, b)
    def mn(s, a, b): return s.m('MINIMUM', a, b)
    def mx(s, a, b): return s.m('MAXIMUM', a, b)
    def sat(s, a): return s.m('ADD', a, 0.0, clamp=True)
    def exp(s, a): return s.m('EXPONENT', a)
    def xyz(s, x, y, z): nd = s.n('ShaderNodeCombineXYZ'); [s.put(nd.inputs[i], v) for i, v in enumerate((x, y, z))]; return Q(s, nd.outputs[0], True)
    def sep(s, v): nd = s.n('ShaderNodeSeparateXYZ'); s.put(nd.inputs[0], v); return [Q(s, o) for o in nd.outputs]
    def ss(s, a, b, x, lo=0.0, hi=1.0, kind='SMOOTHSTEP'):
        nd = s.n('ShaderNodeMapRange', interpolation_type=kind, clamp=True); [s.put(nd.inputs[i], v) for i, v in enumerate((x, a, b, lo, hi))]; return Q(s, nd.outputs[0])
    def lin(s, a, b, x, lo=0.0, hi=1.0): return s.ss(a, b, x, lo, hi, 'LINEAR')
    def mix(s, a, b, f):
        v = any((isinstance(q, Q) and q.v) or isinstance(q, (tuple, list)) for q in (a, b)); nd = s.n('ShaderNodeMix', data_type='VECTOR' if v else 'FLOAT'); en = [i for i in nd.inputs if i.enabled]; s.put(en[0], f); s.put(next(i for i in en if i.name == 'A'), a); s.put(next(i for i in en if i.name == 'B'), b); return Q(s, next(o for o in nd.outputs if o.enabled), v)
    def noise(s, v, scale=1.0, detail=2.0, rough=0.5, dim='3D', w=None, color=False, dist=0.0):
        nd = s.n('ShaderNodeTexNoise', noise_dimensions=dim); [s.put(nd.inputs[a], b) for a, b in (('Vector', v), ('Scale', scale), ('Detail', detail), ('Roughness', rough), ('Distortion', dist))]
        if w is not None: s.put(nd.inputs['W'], w)
        return Q(s, nd.outputs['Color'], True) if color else Q(s, nd.outputs[0])
    def vor(s, v, scale=1.0, feature='F1', rnd=1.0, dim='3D'): nd = s.n('ShaderNodeTexVoronoi', feature=feature, voronoi_dimensions=dim); s.put(nd.inputs['Vector'], v); s.put(nd.inputs['Scale'], scale); s.put(nd.inputs['Randomness'], rnd); return nd
    def white(s, v): nd = s.n('ShaderNodeTexWhiteNoise', noise_dimensions='3D'); s.put(nd.inputs['Vector'], v); return Q(s, nd.outputs['Value']), Q(s, nd.outputs['Color'], True)
    def attr(s, name, vec=False, kind=None):
        """a named attribute, in either kind of tree"""
        if s.geo: nd = s.n('GeometryNodeInputNamedAttribute', data_type=kind or ('FLOAT_VECTOR' if vec else 'FLOAT')); nd.inputs[0].default_value = name; return s.out(nd, 'Attribute', vec)
        nd = s.n('ShaderNodeAttribute', attribute_type=kind or 'GEOMETRY', attribute_name=name); return Q(s, nd.outputs['Vector' if vec else 'Fac'], vec)
    def scene(s, name, vec=False): return s.attr(name, vec, 'VIEW_LAYER')
    # geometry
    def store(s, geo, name, v, kind='FLOAT', domain='POINT'): return s.do('GeometryNodeStoreNamedAttribute', dict(data_type=kind, domain=domain), 'Geometry', Geometry=geo, Name=name, Value=v)
    def setpos(s, geo, pos=None, offset=None, sel=None): return s.do('GeometryNodeSetPosition', None, 'Geometry', Geometry=geo, Position=pos, Offset=offset, Selection=sel)
    def pos(s): return s.do('GeometryNodeInputPosition', v=True)
    def index(s): return s.do('GeometryNodeInputIndex')
    def frame(s): return s.do('GeometryNodeInputSceneTime', out='Frame')
    def sample(s, geo, v, i, vec=False, kind=None, domain='POINT'): return s.do('GeometryNodeSampleIndex', dict(data_type=kind or ('FLOAT_VECTOR' if vec else 'FLOAT'), domain=domain, clamp=True), 'Value', vec, Geometry=geo, Value=v, Index=i)
    def rand(s, lo, hi, seed=0, vec=False, id=None): return s.do('FunctionNodeRandomValue', dict(data_type='FLOAT_VECTOR' if vec else 'FLOAT'), 'Value', vec, Min=lo, Max=hi, Seed=seed, ID=id)
    def join(s, *g):
        nd = s.n('GeometryNodeJoinGeometry'); [s.put(nd.inputs[0], q) for q in g[::-1]]; return s.out(nd)
    def mat(s, geo, material): return s.do('GeometryNodeSetMaterial', None, 'Geometry', Geometry=geo, Material=material)
T_ = {'f': 'NodeSocketFloat', 'v': 'NodeSocketVector', 'c': 'NodeSocketColor', 's': 'NodeSocketShader', 'g': 'NodeSocketGeometry', 'o': 'NodeSocketObject', 'i': 'NodeSocketInt', 'b': 'NodeSocketBool', 'm': 'NodeSocketMaterial', 'M': 'NodeSocketMatrix'}
def group(name, ins, outs, geo=True):
    """a new node group: (kit, {input: socket}, put(output, value))"""
    t = bpy.data.node_groups.new(name, 'GeometryNodeTree' if geo else 'ShaderNodeTree')
    if geo: t.is_modifier = True
    for nm, k, *d in ins:
        so = t.interface.new_socket(nm, in_out='INPUT', socket_type=T_[k])
        if d and d[0] is not None: so.default_value = d[0]
    for nm, k in outs: t.interface.new_socket(nm, in_out='OUTPUT', socket_type=T_[k])
    K = Kit(t); gi, go = K.n('NodeGroupInput'), K.n('NodeGroupOutput'); return K, {nm: Q(K, gi.outputs[nm], k in 'vc') for nm, k, *_ in ins}, lambda nm, v: K.put(go.inputs[nm], v)
def once(fn):
    """node groups and materials are made the first time they are wanted"""
    def f(*a, **k):
        nm = 'snowon_' + fn.__name__.strip('_') + ''.join('_' + str(x) for x in a); store = bpy.data.materials if fn.__name__.endswith('mat') else bpy.data.node_groups
        return store.get(nm) or fn(nm, *a, **k)
    return f
def modify(ob, tree, name, **inputs):
    if QUICK and name == 'Snow': inputs['Crumbs'] = 0.0
    m = ob.modifiers.new(name, 'NODES'); m.node_group = tree; [put(ob, name, k.replace('_', ' '), v) for k, v in inputs.items()]; return m
def _sid(ob, mod, name): return next(i.identifier for i in ob.modifiers[mod].node_group.interface.items_tree if i.item_type == 'SOCKET' and i.in_out == 'INPUT' and i.name == name)
def put(ob, mod, name, v, f=None, interp='LINEAR'):
    """a modifier's input by its name, keyed when f is given"""
    i = _sid(ob, mod, name); getattr(ob.modifiers[mod].properties.inputs, i).value = v
    if f is not None: ob.keyframe_insert(f'modifiers["{mod}"].properties.inputs.{i}.value', frame=f); _interp(ob, f, interp)
    ob.update_tag()
def _interp(idb, f, interp):
    for l in idb.animation_data.action.layers:
        for st in l.strips:
            for cb in st.channelbags:
                for fc in cb.fcurves:
                    for kp in fc.keyframe_points:
                        if abs(kp.co.x - f) < .01: kp.interpolation = interp
def material(name, blended=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes.clear(); K = Kit(m.node_tree); o = K.n('ShaderNodeOutputMaterial')
    if blended: m.surface_render_method = 'BLENDED'; m.show_transparent_back = True; m.use_transparent_shadow = True
    return m, K, o
def home(scene, name='SNOWON'):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in [k.name for k in scene.collection.children_recursive]: scene.collection.children.link(c)
    return c
def mesh(name, V, F, attrs=None, mats=(), col=None, smooth=True):
    """V (n,3), F (m,3|4) or None (a cloud of points); attrs {name: (n,) or (n,3) or (n,4)}"""
    V = np.asarray(V, np.float32); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel())
    if F is not None and len(F):
        F = np.asarray(F, np.int32); k = F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, k, dtype=np.int32))
    for a, v in (attrs or {}).items():
        v = np.asarray(v, np.float32); ty, ch = (('FLOAT', 'value') if v.ndim == 1 else ('FLOAT_VECTOR', 'vector') if v.shape[1] == 3 else ('QUATERNION', 'value')); me.attributes.new(a, ty, 'POINT').data.foreach_set(ch, v.ravel())
    me.update(calc_edges=True)
    if smooth and len(me.polygons): me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
    [me.materials.append(m) for m in mats]; ob = bpy.data.objects.new(name, me); (col or bpy.context.scene.collection).objects.link(ob); return ob

class Aside:
    """a quiet scene that holds only the things asked about, so that stepping through time costs next to nothing in a heavy film scene"""
    def __init__(s, scene, objs):
        s.s = bpy.data.scenes.new('snowon_aside'); s.s.render.fps, s.s.render.fps_base = scene.render.fps, scene.render.fps_base; seen = set()
        for o in objs:
            while o and o.name not in seen: seen.add(o.name); s.s.collection.objects.link(o); o = o.parent
    def at(s, f): s.s.frame_set(int(math.floor(f)), subframe=float(f) % 1); return s.s.view_layers[0].depsgraph
    def matrix(s, o, f): return o.evaluated_get(s.at(f)).matrix_world.copy()
    def close(s): bpy.data.scenes.remove(s.s)
# ================================================================================================= what snow looks like
@once
def snow_mat(name):
    """the hill's packed grains (white with a blue heart, light carried inside), with the finer grain a close lens asks for.
    Its texture lies in the snow itself ('tex', stored by the growth), so it travels with a petal and with my hand"""
    m, K, o = material(name); g = K.n('ShaderNodeNewGeometry'); Nn, V = Q(K, g.outputs['Normal'], True), Q(K, g.outputs['Incoming'], True); D = Q(K, K.n('ShaderNodeCameraData').outputs['View Distance']); tc = Q(K, K.n('ShaderNodeTexCoord').outputs['Object'], True); has = K.attr('has'); P = K.mix(tc, K.attr('tex', True), has)
    col = K.mix((.835, .868, .915), (.885, .905, .935), K.ss(.3, .7, K.noise(P, 11.0, 3.0, .55))); thk = K.mix(.004, K.attr('thk'), has)
    # no subsurface pass: EEVEE turns it black on any object whose number falls in certain ranges once a scene holds tens of thousands of instances. The light a grain
    # carries is given as a soft, low relief and a thin translucence instead
    b = K.n('ShaderNodeBsdfPrincipled'); [K.put(b.inputs[a], v) for a, v in (('Base Color', col), ('Roughness', .62), ('IOR', 1.31), ('Specular IOR Level', .36))]
    h = (K.noise(P, 60.0, 3.0, .6) - .5) * .0024 + (K.noise(P, 330.0, 3.0, .7) - .5) * .0009 * K.ss(3.5, .8, D); sp = K.vor(P, 700.0); h = h + K.ss(.55, .1, K.out(sp, 'Distance')) * .00018 * K.ss(1.6, .5, D)
    bp = K.n('ShaderNodeBump'); K.put(bp.inputs['Height'], h); K.put(bp.inputs['Strength'], .62); K.put(bp.inputs['Distance'], 1.0); L = K.scene('key_dir', True)
    # a single grain leans toward the light its bed gets ('bn') and lets half of what falls on it through: sugar, not pepper
    bn = K.attr('bn', True); vt = K.n('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD'); K.put(vt.inputs[0], bn + (0.0, 0.0, .001)); lone = K.ss(.4, .6, K.length(bn)); N_ = K.norm(K.mix(Q(K, bp.outputs[0], True), K.norm(Q(K, vt.outputs[0], True)) * .45 + Nn, lone)); K.put(b.inputs['Normal'], N_)
    tl = K.n('ShaderNodeBsdfTranslucent'); K.put(tl.inputs['Color'], K.mix((.80, .89, .98), (.95, .97, 1.0), lone)); K.put(tl.inputs['Normal'], N_); ms = K.n('ShaderNodeMixShader'); K.put(ms.inputs[0], K.mix(K.ss(.030, .0, thk) * .20 + .04, .50, lone)); K.t.links.new(b.outputs[0], ms.inputs[1]); K.t.links.new(tl.outputs[0], ms.inputs[2])
    # a few grains that flash
    H = K.norm(K.norm(V) + L); px = K.scene('px_ang') * D; tot = None
    for cell, a0, a1, b0, b1 in ((.0032, 0, .1, 1.1, 2.0), (.010, .8, 1.6, 4.0, 7.5), (.034, 3.0, 6.0, 13.0, 22.0)):
        vo = K.vor(P, 1.0 / cell); c = Q(K, vo.outputs['Color'], True); d = Q(K, vo.outputs['Distance']) * cell; rn = K.norm(Nn * .85 + (c - (.5, .5, .5)) * 2.0); r = K.mx(px * .8, cell * .05)
        w = K.ss(math.cos(math.radians(4.0)), math.cos(math.radians(1.2)), K.dot(rn, H)) * K.ss(r, r * .4, d) * K.ss(.45, .62, K.sep(c)[0]) * K.ss(a0, a1, D) * K.ss(b1, b0, D); tot = w if tot is None else K.mx(tot, w)
    gl = K.n('ShaderNodeBsdfGlossy'); K.put(gl.inputs['Color'], K.mix((1.0, .93, .84), (.86, .94, 1.0), K.white(K.vm('FLOOR', P * 40.0))[0])); K.put(gl.inputs['Roughness'], K.mx(K.scene('spk_rough'), .1)); K.put(gl.inputs['Normal'], H)
    mx = K.n('ShaderNodeMixShader'); K.put(mx.inputs[0], K.sat(tot * K.scene('spk'))); K.t.links.new(ms.outputs[0], mx.inputs[1]); K.t.links.new(gl.outputs[0], mx.inputs[2]); K.t.links.new(mx.outputs[0], o.inputs['Surface']); K.put(o.inputs['Thickness'], K.mix(thk, .0012, lone)); m['flat'] = (.86, .89, .94, 0.); return m

@once
def crumb(name):
    """clods of snow, about radius 1: 0..2 worked finely, for lumps you see; 3..5 light, for the small stuff between them"""
    K, I, out = group(name, [('Material', 'm')], [('Instances', 'g')]); parts = []
    for i in range(6):
        nd = K.n('GeometryNodeMeshIcoSphere'); K.put(nd.inputs['Radius'], 1.0); K.put(nd.inputs['Subdivisions'], 5 if i < 3 else 3); p = K.pos(); q = p + (i * 7.3, 1.7 * i, 0.0); F1 = lambda f: Q(K, K.vor(q, f).outputs['Distance'])
        d = .86 + (K.noise(q, .8, 0.0) - .5) * 1.25 + (.52 - F1(1.7)) * .62 + (.48 - F1(4.4)) * .26; d = d + ((.45 - F1(10.0)) * .15 + (K.noise(q, 17.0, 1.0) - .5) * .09 if i < 3 else (.45 - F1(7.0)) * .20)
        g = K.setpos(Q(K, nd.outputs['Mesh']), p * K.mx(d, .35) * (1.0, .88 + .04 * i, .76)); g = K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=g); parts.append(K.do('GeometryNodeGeometryToInstance', None, 'Instances', Geometry=K.mat(g, I['Material'])))
    out('Instances', K.join(*parts)); return K.t
@once
def grain(name):
    """four small knots of ice needles, about radius 1: single grains, as they lie on wood before there is a bed"""
    K, I, out = group(name, [('Material', 'm')], [('Instances', 'g')]); parts = []; r = random.Random(12)
    for i in range(4):
        nd = K.n('GeometryNodeMeshIcoSphere'); K.put(nd.inputs['Radius'], .42); K.put(nd.inputs['Subdivisions'], 1); g = [Q(K, nd.outputs['Mesh'])]
        for j in range(5 + i % 2):
            c = K.n('GeometryNodeMeshCone', fill_type='NGON'); [K.put(c.inputs[a], b) for a, b in (('Vertices', 3), ('Radius Top', .03), ('Radius Bottom', r.uniform(.17, .30)), ('Depth', r.uniform(.75, 1.25)))]
            g.append(K.do('GeometryNodeTransform', None, 'Geometry', Geometry=Q(K, c.outputs['Mesh']), Rotation=(r.uniform(0, TAU), r.uniform(0, TAU), r.uniform(0, TAU)), Translation=(r.uniform(-.2, .2), r.uniform(-.2, .2), r.uniform(-.2, .2))))
        parts.append(K.do('GeometryNodeGeometryToInstance', None, 'Instances', Geometry=K.mat(K.join(*g), I['Material'])))
    out('Instances', K.join(*parts)); return K.t
def _where(K, geo_pos, g, gone, loose, tex, up=(0.0, 0.0, 1.0), rough=1.0):
    """where a grain of the bed lies now: from the wood or the shell up through the snow that has gathered"""
    k = 1.0 - gone; live = g * k; h = K.length(K.attr('upv', True)) * live + loose; sink = K.ss(.0012, 0.0, h) * .0012
    p = geo_pos + K.attr('lat', True) * (K.m('POWER', K.mx(live, 1e-5), .45)) + K.attr('upv', True) * live
    lump = (K.noise(tex, 95.0, 2.0, .55) - .5) * .9 + (K.noise(tex, 34.0, 2.0, .5) - .5) * 1.7; lo = K.ss(.0, .012, loose)
    return p + K.vm('SCALE', up, scale=loose + lump * K.mn(loose * .55, .0060 * rough) * lo - sink) + (K.noise(tex, 170.0, 1.0, .5, color=True) - (.5, .5, .5)) * K.mn(h * .22, .0011), h
@once
def grow(name, calm=None):
    """THE GROWTH. Amount 0..1 lets a bed of snow gather from nothing; 'gone' and 'loose' (from a sweep) take it away and heap it"""
    K, I, out = group(name, [('Geometry', 'g'), ('Amount', 'f', 1.0), ('Crumbs', 'f', 1.0), ('Crumb size', 'f', .0007), ('Detail', 'i', 1), ('Grain', 'f', .0012), ('Seed', 'i', 0), ('Material', 'm')], [('Geometry', 'g')])
    # first single grains, each at its own moment; then the bed rises under them
    H_ = K.mx(K.length(K.attr('upv', True)), 1e-5); g = K.sat((H_ * I['Amount'] - K.attr('lag') * ROUGH * (1.0 - I['Amount'])) / H_); base = K.pos(); tex = base + K.attr('upv', True) + K.attr('roll', True)
    a = K.store(I['Geometry'], 'g_', g); a = K.store(a, 'tex', tex, 'FLOAT_VECTOR'); p, h = _where(K, base, K.attr('g_'), K.attr('gone'), K.attr('loose'), K.attr('tex', True), rough=.22 if calm else 1.0); a1 = K.store(a, 'thk', h); a1 = K.store(a1, 'has', 1.0)
    bed = K.setpos(a1, p); smooth_ = bed; under = lambda q: K.do('GeometryNodeSampleNearestSurface', dict(data_type='FLOAT_VECTOR'), 'Value', True, Mesh=smooth_, Value=K.do('GeometryNodeInputNormal', None, 'Normal', True), Sample_Position=q); bed = K.do('GeometryNodeSubdivideMesh', None, None, Mesh=bed, Level=I['Detail']); tx = K.attr('tex', True); G_ = I['Grain']; vo = K.vor(tx, 1.0 / G_); n3 = K.noise(tx, .55 / G_, 2.0, .6); bed = K.setpos(bed, None, K.vm('SCALE', K.do('GeometryNodeInputNormal', None, 'Normal', True), scale=G_ * ((.42 - Q(K, vo.outputs['Distance'])) * .55 + (n3 - .5) * .85) * K.ss(.0002, .0022, K.attr('thk')) * K.ss(-.1, .75, K.sep(K.do('GeometryNodeInputNormal', None, 'Normal', True))[2], .30, 1.0))); bed = K.do('GeometryNodeDeleteGeometry', dict(domain='FACE'), 'Geometry', Geometry=bed, Selection=K.do('FunctionNodeCompare', dict(data_type='FLOAT', operation='LESS_THAN'), 'Result', A=K.attr('thk'), B=.00004)); bed = K.mat(K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=bed), I['Material'])
    # crumbs, seeded on the finished bed so that they stay where they are while it grows
    dn = K.n('GeometryNodeDistributePointsOnFaces', distribute_method='RANDOM'); K.put(dn.inputs['Mesh'], a); K.put(K.inp(dn, 'Density'), K.attr('cd') * I['Crumbs']); K.put(dn.inputs['Seed'], I['Seed']); pts = Q(K, dn.outputs['Points']); q, h2 = _where(K, K.pos(), K.attr('g_'), K.attr('gone'), K.attr('loose'), K.attr('tex', True), rough=.22 if calm else 1.0)
    pts = K.store(pts, 'h_', h2); jit = (K.rand((-1.0, -1.0, -1.0), (1.0, 1.0, .5), 3, True)) * I['Crumb size'] * .8; pts = K.setpos(pts, q + jit); pts = K.store(pts, 'bn', under(K.pos()), 'FLOAT_VECTOR'); r = K.rand(0.0, 1.0, 5); size = I['Crumb size'] * (.40 + 1.7 * K.m('POWER', r, 4.0)) * K.lin(0.0, .04, I['Amount'] - K.rand(0.0, .42, 6)) * K.mx(1.0 - K.attr('gone'), K.mx(K.attr('left'), K.ss(.0002, .0010, K.attr('loose'))))
    ins = K.do('GeometryNodeInstanceOnPoints', None, 'Instances', Points=pts, Instance=Q(K, _call(K, grain(), Material=I['Material']).outputs[0]), Pick_Instance=True, Instance_Index=K.do('FunctionNodeRandomValue', dict(data_type='INT'), 'Value', Min=0, Max=3, Seed=8), Rotation=K.rand((0.0, 0.0, 0.0), (TAU, TAU, TAU), 9, True), Scale=size)
    sel = K.do('FunctionNodeCompare', dict(data_type='FLOAT', operation='GREATER_THAN'), 'Result', A=K.attr('stray'), B=.01); mp = K.n('GeometryNodeMeshToPoints'); K.put(mp.inputs['Mesh'], a); K.put(mp.inputs['Selection'], sel); K.put(mp.inputs['Radius'], .001)
    ins2 = K.do('GeometryNodeInstanceOnPoints', None, 'Instances', Points=K.store(Q(K, mp.outputs[0]), 'bn', under(K.pos()), 'FLOAT_VECTOR'), Instance=Q(K, _call(K, grain(), Material=I['Material']).outputs[0]), Pick_Instance=True, Instance_Index=K.do('FunctionNodeRandomValue', dict(data_type='INT'), 'Value', Min=0, Max=3, Seed=18), Rotation=K.rand((0.0, 0.0, 0.0), (TAU, TAU, TAU), 19, True), Scale=I['Crumb size'] * K.attr('stray') * K.lin(0.0, .04, I['Amount'] - K.attr('late')) * (1.0 - K.attr('gone')))
    out('Geometry', K.join(bed, K.do('GeometryNodeRealizeInstances', None, None, Geometry=K.join(ins, ins2)))); return K.t
def _call(K, tree, **inputs):
    nd = K.n('GeometryNodeGroup' if K.geo else 'ShaderNodeGroup'); nd.node_tree = tree; [K.put(nd.inputs[a.replace('_', ' ')], v) for a, v in inputs.items()]; return nd

# ================================================================================================= where snow comes to rest
def _blur(a, n):
    for _ in range(n):
        for ax in (0, 1): p = np.pad(a, [(1, 1) if i == ax else (0, 0) for i in (0, 1)], mode='edge'); s = [slice(None)] * 2; f = lambda i, j: p[tuple(slice(i, j) if k == ax else slice(None) for k in (0, 1))]; a = (f(0, -2) + 2 * f(1, -1) + f(2, None)) / 4
    return a
def _ease(a, w, hold, k):
    """a field on the bed's own vertices relaxed toward its neighbours, its rim held"""
    for _ in range(k):
        s, q = np.zeros_like(a), np.zeros_like(a); pa, pw = np.pad(a * w, 1), np.pad(w, 1)
        for i, j, c in ((0, 1, 2), (2, 1, 2), (1, 0, 2), (1, 2, 2), (0, 0, 1), (0, 2, 1), (2, 0, 1), (2, 2, 1)): s += c * pa[i:i + a.shape[0], j:j + a.shape[1]]; q += c * pw[i:i + a.shape[0], j:j + a.shape[1]]
        a = np.where((w > 0) & ~hold & (q > 0), .45 * a + .55 * s / np.maximum(q, 1e-9), a)
    return a
def _islands(M, iso, small):
    """beds too small to have settled are left out"""
    on = M > iso; lab = np.zeros(M.shape, int); k = 0
    for i, j in np.argwhere(on):
        if lab[i, j]: continue
        k += 1; st = [(i, j)]; lab[i, j] = k; n = 0
        while st:
            a, b = st.pop(); n += 1
            for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                if 0 <= c < M.shape[0] and 0 <= d < M.shape[1] and on[c, d] and not lab[c, d]: lab[c, d] = k; st.append((c, d))
        if n < small: M = np.where(lab == k, iso * .5, M)
    return M
def _near(a, op, out=None): p = np.pad(a, 1, mode='edge') if out is None else np.pad(a, 1, constant_values=out); return op.reduce([p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]])
def _grad(Z, ok, c):
    """the slope of a height map, looking only at neighbours that exist"""
    out = []
    for ax in (0, 1):
        a, b, oa, ob = np.roll(Z, 1, ax), np.roll(Z, -1, ax), np.roll(ok, 1, ax), np.roll(ok, -1, ax); l, r = np.where(oa, Z - a, 0), np.where(ob, b - Z, 0); out.append(np.where(np.abs(l) > np.abs(r), l, r) / c)
    return out
def _n2(x, y, f, seed): return np.array([mnoise.noise((a * f + seed * 9.7, b * f - seed * 3.1, seed * 1.37)) for a, b in zip(np.ravel(x), np.ravel(y))]).reshape(np.shape(x))
def _fill(Z, ok, n=60):
    """a height map carried on past its edges"""
    Z = np.where(ok, Z, 0.0); w = ok.astype(float)
    for _ in range(n):
        if w.min() > 0: break
        a, b = _blur(Z * (w > 0), 1), _blur((w > 0).astype(float), 1); new = (w == 0) & (b > 0); Z[new] = a[new] / b[new]; w[new] = 1
    return Z
def _bil(A, i, j): i, j = np.clip(i, 0, A.shape[0] - 1.001), np.clip(j, 0, A.shape[1] - 1.001); a, b = i.astype(int), j.astype(int); u, v = i - a, j - b; return (A[a, b] * (1 - u) + A[a + 1, b] * u) * (1 - v) + (A[a, b + 1] * (1 - u) + A[a + 1, b + 1] * u) * v
def sky(bvh, P, n=20, cone=48, wind=(0, 0), reach=1.5, seed=3):
    """how much of the falling snow reaches each point"""
    r = random.Random(seed); D = []
    while len(D) < n: v = Vector((r.gauss(0, 1), r.gauss(0, 1), abs(r.gauss(0, 1)) + 1e-3)).normalized(); (D.append((v + Vector((*wind, 0))).normalized()) if v.z > math.cos(math.radians(cone)) else None)
    return np.array([sum(bvh.ray_cast(Vector(p) + d * .004, d, reach)[0] is None for d in D) / n for p in P])
def settle(name, bvh, box, depth, cell=.002, slope=(.42, .80), shelter=None, keep=None, shape=None, seed=0, col=None, bulge=.26, edge=1.0, crumbs=2.0e5, lag=1.0, zpad=.3, stray=1.0, isle=1.1, lumpy=1.0, bridge=.45, face_w=None, hang=None):
    """A BED OF SNOW on whatever lies under box (x0, x1, y0, y1, z0, z1), seen from above. bvh: the support; shelter: what keeps the snow off;
    keep(x, y) -> 0..1 thins it; shape(x, y) -> its own depth in metres instead of `depth`; hang: how far its rim may reach down a steep face (m), else it follows single cells of the grid down it, like a comb.
    -> an object that grows with 'Amount'"""
    x0, x1, y0, y1, z0, z1 = box; X, Y = np.meshgrid(np.arange(x0 - 2 * cell, x1 + 2.5 * cell, cell), np.arange(y0 - 2 * cell, y1 + 2.5 * cell, cell), indexing='ij'); n, m = X.shape; Z = np.zeros((n, m)); Nz = np.zeros((n, m)); Fi = np.full((n, m), -1); dn = Vector((0, 0, -1))
    for i in range(n):
        for j in range(m):
            h = bvh.ray_cast(Vector((X[i, j], Y[i, j], z1 + zpad)), dn, z1 + zpad - z0)
            if h[0] is not None and h[0].z <= z1 + 1e-4: Z[i, j] = h[0].z; Nz[i, j] = abs(h[1].z); Fi[i, j] = h[2]
    # snow bridges a gap narrower than itself and breaks at a step taller than itself
    ok = Nz > 0; low = z0 - 1.0; rc = max(1, int(round(bridge * (depth if shape is None else .012) / cell))); C = np.where(ok, Z, low)
    for _ in range(rc): C = _near(C, np.maximum)
    for _ in range(rc): C = _near(C, np.minimum, low)
    C = np.maximum(C, np.where(ok, Z, low)); ok = C > z0 - .5; Z = np.where(ok, C, 0.0); gx, gy = _grad(Z, ok, cell); st = np.clip((_blur(1 / np.sqrt(1 + gx * gx + gy * gy), 1) - slope[0]) / (slope[1] - slope[0]), 0, 1); st = st * st * (3 - 2 * st); wt = np.where(ok, st, 0.0)
    if keep is not None: wt = wt * keep(X, Y)
    if face_w is not None: wt = wt * _near(np.where(Fi >= 0, face_w[Fi], 0.0), np.maximum)
    if shelter is not None: I = np.argwhere(wt > .02); s = sky(shelter, [(X[i, j], Y[i, j], Z[i, j]) for i, j in I], seed=seed); e = np.zeros((n, m)); e[tuple(I.T)] = s; wt = wt * np.clip(_blur(_fill(e, wt > .02, 3), 2) * 1.25, 0, 1)
    M = _blur(wt * (1 + .35 * _n2(X, Y, .10 / cell, seed)), 1); iso = .30; M = _islands(M, iso, (isle * (depth if shape is None else .02) / cell) ** 2)
    if M.max() <= iso: return None
    Zf = _blur(_fill(Z, ok), 2); Zf = np.where(ok, .5 * Z + .5 * Zf, Zf)
    if hang is not None:
        Zm = np.where(ok, Z, -9.0)
        for _ in range(4): Zm = _near(Zm, np.maximum)
        Zf = np.where(Zm > -8, np.maximum(Zf, Zm - hang), Zf)
    # the outline as one continuous line, and how far inside it every vertex lies
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); co4 = [(0, 0), (1, 0), (1, 1), (0, 1)]; v4 = np.stack([M[i + a, j + b] for a, b in co4], -1); cr = []
    for q in range(4):
        a, b = v4[..., q], v4[..., (q + 1) % 4]; k = (a > iso) != (b > iso); t = np.where(k, (iso - a) / np.where(k, b - a, 1.0), 0.0); (ax, ay), (bx, by) = co4[q], co4[(q + 1) % 4]; cr.append((k, i + ax + (bx - ax) * t, j + ay + (by - ay) * t))
    K4 = np.stack([c[0] for c in cr], -1); PX, PY = np.stack([c[1] for c in cr], -1), np.stack([c[2] for c in cr], -1); two = K4.sum(-1) >= 2; f1_, l1_ = K4.argmax(-1), 3 - K4[..., ::-1].argmax(-1); I2 = np.argwhere(two); g = lambda A, w: A[I2[:, 0], I2[:, 1], w[I2[:, 0], I2[:, 1]]]; B = np.concatenate([np.stack([g(PX, f1_) * (1 - t) + g(PX, l1_) * t, g(PY, f1_) * (1 - t) + g(PY, l1_) * t], 1) for t in np.linspace(0, 1, 9)[:-1]]); B = B * cell + np.array([x0 - 2 * cell, y0 - 2 * cell])
    P = np.stack([X.ravel(), Y.ravel()], 1); near = np.empty(len(P), int); d = np.empty(len(P))
    kd = KDTree(len(B)); [kd.insert((*b, 0.0), i) for i, b in enumerate(B)]; kd.balance(); hit = [kd.find((x, y, 0.0)) for x, y in P]; near[:] = [q[1] for q in hit]; d[:] = [q[2] for q in hit]
    ins = (M > iso).ravel(); d = np.where(ins, d, 0.0); use = ins | (np.sqrt(((P - B[near]) ** 2).sum(1)) < cell * 1.45); snap = ~ins | (d < .45 * cell); P = np.where(snap[:, None], B[near], P); d = np.where(snap, 0.0, d); dm = d.reshape(n, m).copy(); D0 = depth if shape is None else 1.0
    for _ in range(max(1, int(round((depth if shape is None else .02) * .9 / cell)))): dm = np.maximum.reduce([dm, np.roll(dm, 1, 0), np.roll(dm, -1, 0), np.roll(dm, 1, 1), np.roll(dm, -1, 1)])
    dm = _blur(dm, 2).ravel(); un = (1 + lumpy * (.16 * _n2(X, Y, 26, seed + 2) + .10 * _n2(X, Y, 75, seed + 3))).ravel(); D = (depth * np.minimum(1, dm / (.34 * depth)) ** .75 if shape is None else shape(X, Y).ravel()) * un * np.clip(M.ravel() / .75, .25, 1); D = _blur(D.reshape(n, m), 2).ravel()
    R = np.maximum(np.minimum(D * .95 * edge, np.maximum(dm, 1e-4)), 1e-4); u = np.clip(d / R, 0, 1); d2 = np.where(u < 1, R * (1 - np.cos(u * math.pi / 2)), d); away = B[near] - P; L = np.linalg.norm(away, axis=1, keepdims=True); away = np.where(L > 1e-7, away / np.maximum(L, 1e-7), 0.0); P2 = P + away * np.maximum(d - d2, 0)[:, None] * (~snap)[:, None]
    away = np.stack([_blur(away[:, i].reshape(n, m), 1).ravel() for i in (0, 1)], 1); h = D * np.where(u < 1, np.sin(u * math.pi / 2) ** .9, 1.0); lat = away * (bulge * D * np.sin(np.clip(u * 1.15, 0, 1) * math.pi) * (u < 1))[:, None]; lat = np.stack([_blur(lat[:, i].reshape(n, m), 2).ravel() for i in (0, 1)], 1) * (d > 0)[:, None]; hs = _blur(h.reshape(n, m), 1).ravel(); h = np.where(d > 0, .5 * h + .5 * hs, h); ug = use.reshape(n, m).astype(float); ease = lambda a, k=4: _ease(a.reshape(n, m), ug, (d <= 0).reshape(n, m), k).ravel(); P2 = np.stack([ease(P2[:, 0]), ease(P2[:, 1])], 1); h = ease(h); zb = _bil(Zf, (P2[:, 0] - x0) / cell + 2, (P2[:, 1] - y0) / cell + 2) - .0004
    lg = np.clip(.06 + .36 * (1 - np.clip(d / np.maximum(R, 1e-4), 0, 1)) + .16 * (_n2(X, Y, 55, seed + 5).ravel() + .5) + .85 * np.clip(_n2(X, Y, min(190, .40 / cell), seed + 6).ravel() * 1.3 + .5, 0, 1) + .35 * (1 - np.clip(M.ravel() / .8, 0, 1)), 0, 1.5) * lag; idx = np.arange(n * m).reshape(n, m); a, b, c, e = idx[:-1, :-1].ravel(), idx[1:, :-1].ravel(), idx[1:, 1:].ravel(), idx[:-1, 1:].ravel(); F = np.stack([a, b, c, e], 1); F = F[use[F].all(1) & (d[F].max(1) > 0)]
    sr = np.random.RandomState(900 + seed); band = ok & (M < iso) & (Zf > z0 - .5); dist = np.sqrt(((np.stack([X.ravel(), Y.ravel()], 1) - B[near]) ** 2).sum(1)).reshape(n, m); pr = stray * 1.5e5 * cell * cell * np.exp(-dist / (.007 + .25 * depth)) * np.clip(st * 3 + .12, 0, 1) * (keep(X, Y) > .001 if keep is not None else 1.0) * band; cnt = sr.poisson(np.minimum(pr, 20)); I = np.repeat(np.argwhere(cnt > 0), cnt[cnt > 0], 0); SP = np.stack([X[tuple(I.T)] + sr.uniform(-.5, .5, len(I)) * cell, Y[tuple(I.T)] + sr.uniform(-.5, .5, len(I)) * cell], 1); SP = np.concatenate([SP, _bil(np.where(ok, Z, Zf), (SP[:, 0] - x0) / cell + 2, (SP[:, 1] - y0) / cell + 2)[:, None]], 1) if len(I) else np.zeros((0, 3)); ns = len(SP); used = np.unique(F); re = np.full(n * m, -1); re[used] = np.arange(len(used)); F = re[F]; base = np.concatenate([P2, zb[:, None]], 1)[used]; O = np.array([base[:, 0].mean(), base[:, 1].mean(), base[:, 2].min()]); k = len(used)
    ex = lambda a, v=0.0: np.concatenate([a, np.full((ns,) + a.shape[1:], v)]); ob = mesh(name, np.concatenate([base, SP]) - O, F, dict(lat=ex(np.concatenate([lat[used], np.zeros((k, 1))], 1)), upv=ex(np.concatenate([np.zeros((k, 2)), h[used, None]], 1)), lag=np.concatenate([lg[used], np.zeros(ns)]), late=np.concatenate([np.zeros(k), sr.uniform(.05, .75, ns)]), cd=ex((.35 + .65 * (1 - u[used]) + 1.5 * (h[used] < .3 * D[used])) * crumbs), stray=np.concatenate([np.zeros(k), .35 + 1.3 * sr.rand(ns) ** 3])), (snow_mat(),), col); ob.location = Vector(O); ob['depth'] = float(D[used].max()); ob['grid'] = [float(x0 - 2 * cell), float(y0 - 2 * cell), float(cell), n, m]; lv = min(2, max(1, int(math.ceil(math.log2(cell / .00048))))); modify(ob, grow(), 'Snow', Material=snow_mat(), Seed=seed, Amount=1.0, Detail=lv if not QUICK else 0, Grain=max(.0011, 1.7 * cell / 2 ** lv)); return ob
def amount(obs, v, f=None, interp='LINEAR'):
    """how much snow has gathered, 0..1; keyed at frame f. (The first key only sets the value: a bed that never changes is then worked out once, not once a frame)"""
    for o in ([obs] if isinstance(obs, bpy.types.Object) else obs.values() if isinstance(obs, dict) else obs):
        if f is None: o.pop('first', None); put(o, 'Snow', 'Amount', float(v)); continue
        q = o.get('first')
        if q is None and not _keyed(o): o['first'] = [float(f), float(v)]; put(o, 'Snow', 'Amount', float(v)); continue
        if q is not None: put(o, 'Snow', 'Amount', q[1], q[0], interp); del o['first']
        put(o, 'Snow', 'Amount', float(v), f, interp)
def _curves(ob, name):
    path = f'modifiers["Snow"].properties.inputs.{_sid(ob, "Snow", name)}.value'
    if ob.animation_data and ob.animation_data.action:
        for l in ob.animation_data.action.layers:
            for st in l.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        if fc.data_path == path: yield fc
def _keyed(ob): return any(True for _ in _curves(ob, 'Amount'))

def tris_of(obs, bones=None, dg=None):
    """world triangles of the evaluated objects, only those that ride `bones` when given"""
    dg = dg or bpy.context.evaluated_depsgraph_get(); VV, FF, k = [], [], 0
    for o in obs:
        sel = None
        if bones is not None:
            gi = [o.vertex_groups[b].index for b in bones if b in o.vertex_groups]
            if not gi: continue
            sel = np.zeros(len(o.data.vertices), bool)
            for v in o.data.vertices: sel[v.index] = sum(g.weight for g in v.groups if g.group in gi) > .5
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); W = np.array(e.matrix_world); V = V @ W[:3, :3].T + W[:3, 3]; T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3)
        if sel is not None and len(sel) == len(V): T = T[sel[T].all(1)]
        VV.append(V); FF.append(T + k); k += len(V); e.to_mesh_clear()
    return np.concatenate(VV), np.concatenate(FF)
def bvh_of(V, F): F = np.asarray(F); u, i = np.unique(F, return_inverse=True); return BVHTree.FromPolygons(np.asarray(V)[u].tolist(), i.reshape(F.shape).tolist())
def ride(ob, arm, bone):
    """the cap follows its bone from where it is now"""
    M = ob.matrix_world.copy() if ob.parent is None and False else Matrix.Translation(ob.location); ob.parent = arm; ob.parent_type = 'BONE'; ob.parent_bone = bone; pb = arm.pose.bones[bone]; ob.matrix_parent_inverse = Matrix(); ob.matrix_basis = (arm.matrix_world @ pb.matrix @ Matrix.Translation((0, pb.bone.length, 0))).inverted() @ M; ob['bone'] = bone

# ================================================================================================= ON ME
ME = dict(shoulder_l=('leftShoulder leftShoulderPitch leftShoulderSwing leftUpperArm upperChest', .024, .0024), shoulder_r=('rightShoulder rightShoulderPitch rightShoulderSwing rightUpperArm upperChest', .026, .0024),
          thigh_l=('leftUpperLeg', .022, .0032), thigh_r=('rightUpperLeg', .021, .0032), hand_l=('leftHand', .012, .0016), hand_r=('rightHand', .012, .0016),
          forearm_l=('leftLowerArm', .017, .0028), forearm_r=('rightLowerArm', .017, .0028))
def snow_on_me(scene, arm, frame=None, parts=None, petals=True, heap=True, still=None, forearms=False, col=None, hang=None):
    """Snow where it would lie on my body as it sits at `frame` (default: now): {'shoulder_l', 'shoulder_r', 'thigh_l', 'thigh_r', 'hand_l', 'hand_r', 'heap', 'petal_00' .. 'petal_11'};
    each a separate object riding its bone. A petal too steep to hold any has none. still=(f0, f1): my petals move in that time and nothing shakes them clean, so snow lies
    on them only where they face up all the while (their top edges). forearms=True: 'forearm_l' and 'forearm_r' as well (for a pose where my arms stay still)"""
    if frame is not None: scene.frame_set(frame)
    arm = getattr(arm, 'arm', arm); bpy.context.view_layer.update(); col = col or home(scene, 'snow_on_me'); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); body = [bpy.data.objects[n] for n in ('claude_body', 'claude_head')]; V, F = tris_of(body, None, dg); whole = bvh_of(V, F); out = {}
    grp = {b: k for k, b in enumerate([b.name for b in arm.data.bones])}; own = []                       # each triangle's bone, once
    for o in body:
        nm = {g.index: g.name for g in o.vertex_groups}; w = np.array([grp.get(nm[max(v.groups, key=lambda g: g.weight).group], -1) if len(v.groups) else -1 for v in o.data.vertices], int); own.append(w)
    own = np.concatenate(own); tb = own[F]; tb = np.where(tb[:, 0] == tb[:, 1], tb[:, 0], tb[:, 2]); pick = lambda bones: F[np.isin(tb, [grp[b] for b in bones if b in grp])]
    for k, (bones, dep, cell) in ME.items():
        if (parts is not None and k not in parts) or (parts is None and k.startswith('forearm') and not forearms): continue
        bones = bones.split(); f = pick(bones); s = k[-1]; m = 1 if s == 'l' else -1; side = 'left' if s == 'l' else 'right'; W = lambda b: arm.matrix_world @ arm.pose.bones[b].matrix
        if k.startswith('shoulder'):
            c = W(side + 'UpperArm').translation; out[k] = _bed(k, V, f, whole, (c.x - .105, c.x + .075, c.y - .09, c.y + .095, c.z - .06, c.z + .16) if m > 0 else (c.x - .075, c.x + .105, c.y - .09, c.y + .095, c.z - .06, c.z + .16), dep, cell, 11 + (m > 0), col); b = side + 'Shoulder'
        elif k.startswith('forearm'): v = V[np.unique(f)]; out[k] = _bed(k, V, f, whole, (v[:, 0].min(), v[:, 0].max(), v[:, 1].min(), v[:, 1].max(), v[:, 2].min(), v[:, 2].max()), dep, cell, 61 + (m > 0), col, slope=(.62, .90)); b = side + 'LowerArm'
        elif k.startswith('thigh'):
            v = V[np.unique(f)]; a, e = W(side + 'UpperLeg').translation, W(side + 'LowerLeg').translation; out[k] = _bed(k, V, f, whole, (v[:, 0].min(), v[:, 0].max(), v[:, 1].min(), v[:, 1].max(), v[:, 2].min(), v[:, 2].max()), dep, cell, 21 + (m > 0), col, slope=(.55, .85)); b = side + 'UpperLeg'
        else:
            v = V[np.unique(f)]; f2 = pick([side + 'Hand'] + [side + q + j for q in ('Index', 'Middle', 'Ring', 'Little') for j in ('Proximal',)]); out[k] = _bed(k, V, f2, whole, (v[:, 0].min() - .02, v[:, 0].max() + .02, v[:, 1].min() - .03, v[:, 1].max() + .02, v[:, 2].min(), v[:, 2].max() + .02), dep, cell, 31 + (m > 0), col, slope=(.5, .8)); b = side + 'Hand'
        if out[k] is None: del out[k]; continue
        ride(out[k], arm, b)
    turn = {}
    if petals and still:
        side = Aside(scene, [arm])
        for q in np.linspace(still[0], still[1], 13): pe = arm.evaluated_get(side.at(round(q))).pose; [turn.setdefault(i, []).append(np.array((arm.matrix_world @ pe.bones[f'petal_{i:02d}'].matrix).to_3x3())) for i in range(12)]
        side.close()
    if petals:
        for i in range(12):
            b = f'petal_{i:02d}'
            if parts is not None and b not in parts: continue
            f = pick([b]); v = V[np.unique(f)]; fw = None
            nb = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); ar = np.linalg.norm(nb, axis=1, keepdims=True); nb = nb / (ar + 1e-12); broad = np.linalg.eigh((nb * ar).T @ nb)[1][:, 2]; flat_ = np.abs(nb @ broad) > .93; nb = nb * np.sign(nb[:, 2:3] + 1e-9); fw = np.where(flat_, ss_(.68, .86, nb[:, 2]), 1.0)
            if turn: R0 = np.array((arm.matrix_world @ arm.pose.bones[b].matrix).to_3x3()); up_ = np.min([(nb @ R0 @ R_.T)[:, 2] for R_ in turn[i]], 0); fw = np.minimum(fw, np.where(flat_, ss_(.68, .86, up_), ss_(.35, .62, up_)))
            ob = _bed(b, V, f, whole, (v[:, 0].min(), v[:, 0].max(), v[:, 1].min(), v[:, 1].max(), v[:, 2].min(), v[:, 2].max()), .0135, .00090, 41 + i, col, slope=(.30, .62), bulge=.34, crumbs=2.0e6, face_w=fw, isle=.5, hang=hang)
            if ob: ride(ob, arm, b); out[b] = ob
    if heap and (parts is None or 'heap' in parts):
        f = pick(['head', 'headPitch']); v = V[np.unique(f)]; W = arm.matrix_world @ arm.pose.bones['head'].matrix.to_4x4(); c = (np.array(arm.matrix_world @ arm.pose.bones['petal_00'].head) + np.array(arm.matrix_world @ arm.pose.bones['petal_11'].head)) / 2; q = v[(np.abs(v[:, 0] - c[0]) < .012)]; zt = np.percentile(q[:, 2], 99.5); q = q[q[:, 2] > zt - .012]; cy = (q[:, 1].min() + q[:, 1].max()) / 2 - .006; half = max(.020, (q[:, 1].max() - q[:, 1].min()) / 2)
        def pile(x, y): u, v = (x - c[0] - .003) / .034, (y - cy) / .031; r = np.sqrt(u * u + v * v); return .050 * np.clip(1 - (r / 1.30) ** 2.1, 0, 1) ** 1.05 + .013 * np.exp(-((u + .10) ** 2 + (v - .05) ** 2) / .16) + .003 * _n2(x, y, 40, 77) + .003
        ob = settle('heap', bvh_of(V, f), (c[0] - .047, c[0] + .047, cy - half - .006, cy + half + .006, zt - .022, zt + .004), .05, .0014, (.45, .75), None, lambda x, y: np.clip((1.36 - np.sqrt(((x - c[0]) / .033) ** 2 + ((y - cy) / .030) ** 2)) * 3, 0, 1), pile, 71, col, .06, crumbs=9e5, lumpy=.25)
        if ob: ride(ob, arm, 'head'); out['heap'] = ob
    for k, o in out.items(): o.name = 'snow_' + k; o['cap'] = k
    return out
def _bed(name, V, F, whole, box, depth, cell, seed, col, slope=(.45, .80), bulge=.26, crumbs=5.5e5, face_w=None, isle=1.1, hang=None): return settle(name, bvh_of(V, F), box, depth, cell, slope, whole, None, None, seed, col, bulge, crumbs=crumbs, face_w=face_w, isle=isle, hang=hang) if len(F) else None

# ================================================================================================= ON THE BENCH
SIT = (-.62, -.14)
ROOM = (-.62, -.055)                                            # the same place in the shot where I sweep: the snow begins where my hand comes down
def snow_on_bench(scene, parts=('seat', 'crest', 'stretchers'), clear=SIT, col=None, cell=.0042, rail=None):
    """0 to 35 mm on the seat, the crest rail and the stretchers; nothing where I sit. rail(x, y) -> 0..1: where the rail has been brushed"""
    bpy.context.view_layer.update(); col = col or home(scene, 'snow_on_bench'); O = bpy.data.objects; g = lambda *n: [O[k] for k in n if k in O]; dg = bpy.context.evaluated_depsgraph_get(); out = {}
    seat = tris_of(g('seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3', *[f'leg_{i}' for i in range(1, 5)]), None, dg); over = bvh_of(*tris_of(g('crest'), None, dg)); sb = bvh_of(*seat); v = seat[0]
    def keep(x, y): a = _n2(x, y, 9, 4) * .035; q = np.minimum(np.abs(x - clear[0] + a), np.abs(x - clear[1] + a)); i = (x > clear[0] - a) & (x < clear[1] - a); return np.where(i, 0.0, np.clip(q / .045, 0, 1) ** .6)
    if 'seat' in parts: out['seat'] = settle('snow_seat', sb, (v[:, 0].min(), v[:, 0].max(), v[:, 1].min(), v[:, 1].max(), .40, v[:, 2].max() + .002), .034, cell, (.5, .9), None, keep if clear else None, None, 5, col, .20, crumbs=4.5e4, isle=4, lumpy=.75)
    if 'crest' in parts:
        c = tris_of(g('crest'), None, dg); v = c[0]; out['crest'] = settle('snow_crest', bvh_of(*c), (v[:, 0].min(), v[:, 0].max(), v[:, 1].min(), v[:, 1].max(), v[:, 2].min(), v[:, 2].max()), .026, .0021, (.60, .92), None, rail, None, 6, col, .30, crumbs=2.0e5, isle=3 if rail is None else 1.0, lumpy=.5)
    if 'stretchers' in parts:
        for k in ('left', 'mid', 'right'):
            c = tris_of(g('stretcher_' + k), None, dg); v = c[0]; ob = settle('snow_stretcher_' + k, bvh_of(*c), (v[:, 0].min(), v[:, 0].max(), v[:, 1].min(), v[:, 1].max(), v[:, 2].min(), v[:, 2].max()), .013, .0022, (.45, .85), None, lambda x, y: .72 + .5 * _n2(x, y, 7, 8), None, 7, col, .30, crumbs=1.2e5)
            if ob: out['stretcher_' + k] = ob
    return out

# ================================================================================================= things in the air: a table of every frame, played back
@once
def air_mat(name, kind='mist'):
    """light on what floats: real lamps and their shadows, taken from the key's own direction, and more of it when the lens looks toward the light (fine drops and
    ice throw light forward). kind: 'mist' soft sprites (instance attributes o_, id_), 'sheet' steam (attributes o_, u_, v_), 'dust' single grains"""
    m, K, o = material(name, kind != 'dust'); g = K.n('ShaderNodeNewGeometry'); P, V, Nn = Q(K, g.outputs['Position'], True), Q(K, g.outputs['Incoming'], True), Q(K, g.outputs['True Normal'], True); L = K.norm(K.scene('key_dir', True) + (0.0, 0.0, 1e-4)); c = K.dot(L, V) * -1.0
    ph = .64 / K.m('POWER', 1.36 - c * 1.2, 1.5) * .75 + .25; d = K.n('ShaderNodeBsdfDiffuse'); K.put(d.inputs['Normal'], L)
    if kind == 'dust':
        K.put(d.inputs['Color'], K.vm('SCALE', (.92, .95, 1.0), scale=K.mn(ph * .42 + .42, 2.6))); K.t.links.new(d.outputs[0], o.inputs['Surface']); m['flat'] = (.95, .97, 1., 1.); return m
    K.put(d.inputs['Color'], K.vm('SCALE', (1.0, 1.0, 1.0), scale=ph * .30 + .10)); tr = K.n('ShaderNodeBsdfTransparent'); mx = K.n('ShaderNodeMixShader')
    if kind == 'mist':
        uv = K.attr('uv_', True); r = K.length(uv); s = K.attr('id_', kind='INSTANCER'); op = K.attr('o_', kind='INSTANCER'); q = P + K.xyz(s * 3.1, s * 7.7, s); n = K.noise(q, 26.0, 4.0, .58) * .62 + K.noise(q, 9.0, 2.0) * .38; body = K.ss(1.0, .05, r + (n - .5) * 1.35) * K.ss(1.0, .72, r); al = 1.0 - K.exp(body * op * -1.0)
    else:
        u, v, op = K.attr('u_'), K.attr('v_'), K.attr('o_'); s = K.attr('s_'); fil = K.noise(K.xyz(u * 6.0 + s * 13.0, v * 3.0, s), 1.0, 3.0, .60, dist=.6); fine = K.noise(K.xyz(u * 21.0 + s * 5.0, v * 6.5, s), 1.0, 3.0, .6, dist=.5); st = K.mix(.55, K.ss(.28, .74, fil) * .85 + K.ss(.35, .8, fine) * .32, K.ss(.02, .30, K.attr('a_'))); edge = K.ss(0.0, .22, u) * K.ss(1.0, .78, u); face = K.mx(K.m('ABSOLUTE', K.dot(Nn, V)), .13); al = 1.0 - K.exp(op * st * edge / face * -1.0)
    K.put(mx.inputs[0], al); K.t.links.new(tr.outputs[0], mx.inputs[1]); K.t.links.new(d.outputs[0], mx.inputs[2]); K.t.links.new(mx.outputs[0], o.inputs['Surface']); m['flat'] = (.75, .8, .9, 0.); return m
@once
def play(name, kind='lump'):
    """plays a table back: frames f0 .. f0 + n - 1 of `count` things, straight lines between"""
    K, I, out = group(name, [('Geometry', 'g'), ('Count', 'i', 1), ('First', 'f', 1.0), ('Frames', 'i', 2), ('Material', 'm')], [('Geometry', 'g')]); T = I['Geometry']; fr = K.mn(K.mx(K.frame() - I['First'], 0.0), K.mx(I['Frames'] - 1.0001, 0.0)); k = K.m('FLOOR', fr); u = fr - k
    pn = K.n('GeometryNodePoints'); K.put(pn.inputs['Count'], I['Count']); K.put(pn.inputs['Position'], (0, 0, 0)); K.put(pn.inputs['Radius'], .001); i0 = k * I['Count'] + K.index(); i1 = i0 + I['Count']; lerp = lambda v, vec=False: K.mix(K.sample(T, v, i0, vec), K.sample(T, v, i1, vec), u)
    pts = K.setpos(Q(K, pn.outputs[0]), lerp(K.pos(), True)); s = lerp(K.attr('s')); pts = K.do('GeometryNodeSetID', None, None, Geometry=pts, ID=K.index()); here = K.do('FunctionNodeCompare', dict(data_type='FLOAT', operation='GREATER_THAN'), 'Result', A=s, B=1e-6)
    if kind == 'dust': out('Geometry', K.mat(K.do('GeometryNodeSetPointRadius', None, None, Points=pts, Radius=s), I['Material'])); return K.t
    if kind == 'mist':
        pts = K.store(K.store(pts, 'o_', lerp(K.attr('o'))), 'id_', K.rand(0.0, 40.0, 4)); qd = K.n('GeometryNodeMeshGrid'); [K.put(qd.inputs[a], b) for a, b in (('Size X', 2.0), ('Size Y', 2.0), ('Vertices X', 2), ('Vertices Y', 2))]; q = K.mat(K.store(Q(K, qd.outputs['Mesh']), 'uv_', K.pos(), 'FLOAT_VECTOR'), I['Material']); cam = K.n('GeometryNodeInputActiveCamera'); oi = K.n('GeometryNodeObjectInfo', transform_space='ORIGINAL'); K.t.links.new(cam.outputs[0], oi.inputs['Object'])
        out('Geometry', K.do('GeometryNodeInstanceOnPoints', None, 'Instances', Points=pts, Selection=here, Instance=q, Rotation=Q(K, oi.outputs['Rotation']), Scale=s)); return K.t
    if kind == 'drop': nd = K.n('GeometryNodeMeshIcoSphere'); K.put(nd.inputs['Radius'], 1.0); K.put(nd.inputs['Subdivisions'], 4); out('Geometry', K.do('GeometryNodeInstanceOnPoints', None, 'Instances', Points=pts, Selection=here, Instance=K.mat(K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=Q(K, nd.outputs['Mesh'])), I['Material']), Scale=K.xyz(1.0, 1.0, 1.12) * s)); return K.t
    ax = K.rand((-1.0, -1.0, -1.0), (1.0, 1.0, 1.0), 2, True); rot = K.do('FunctionNodeAxisAngleToRotation', None, None, Axis=ax, Angle=lerp(K.attr('a'))); out('Geometry', K.do('GeometryNodeInstanceOnPoints', None, 'Instances', Points=pts, Selection=here, Instance=Q(K, _call(K, crumb(), Material=I['Material']).outputs[0]), Pick_Instance=True, Instance_Index=K.do('FunctionNodeRandomValue', dict(data_type='INT'), 'Value', Min=0, Max=2, Seed=8) + K.m('LESS_THAN', K.do('GeometryNodeFieldOnDomain', dict(data_type='FLOAT', domain='POINT'), 'Value', Value=s), .0040) * 3.0, Rotation=rot, Scale=s)); return K.t
def table(name, f0, P, S, kind='lump', extra=None, col=None):
    """P (frames, count, 3) metres, S (frames, count) radii in metres; 'lump' wants a (angles), 'mist' wants o (thickness of the mist at its heart)"""
    F, N = S.shape; ob = mesh(name, P.reshape(-1, 3), None, dict(s=S.ravel(), **{k: v.ravel() for k, v in (extra or {}).items()}), (), col); mt = snow_mat() if kind == 'lump' else stream_mat() if kind == 'drop' else bubble_mat() if kind == 'bubble' else air_mat(kind); ob.data.materials.append(mt); modify(ob, play('drop' if kind == 'bubble' else kind), 'Play', Count=N, First=float(f0), Frames=F, Material=mt)
    if kind not in ('lump', 'drop'): ob.visible_shadow = False
    return ob
def _swirl(P, t, f=7.0, amp=.12, seed=0):
    """slow turning air (a smooth field, sampled by sines so that thousands of grains cost nothing)"""
    r = np.random.RandomState(100 + seed); V = np.zeros_like(P)
    for i in range(7): k = r.normal(size=3); k *= f * (.6 + 1.1 * r.rand()) / np.linalg.norm(k); a = np.cross(k, r.normal(size=3)); a /= np.linalg.norm(a); V += a * np.sin(P @ k + r.rand() * TAU + t * (1.0 + 2.0 * r.rand()))[:, None]
    return V * amp / 1.9
class Flurry:
    """loose snow in flight: grains (dust), lumps and soft clouds, thrown in as events and carried frame by frame; writes three tables"""
    def __init__(s, f0, f1, hit=None, ground=0.0, wind=(.05, .10, 0.0), seed=0, sub=3, me=0):
        s.me = me                                                                    # the first `me` faces of `hit` are my body: it moves, so nothing may lie on it; it slides off and is gone
        s.f0, s.n, s.hit, s.g, s.w, s.r, s.sub, s.seed = f0, f1 - f0 + 1, hit, ground, np.array(wind), np.random.RandomState(seed), sub, seed; s.D, s.L, s.M = [], [], []
    def dust(s, f, P, V, size=(.00016, .00042), vt=(.35, .95), life=(28, 70)):
        """many single grains from points P with velocities V, at (fractional) frame f"""
        n = len(P); r = s.r; s.D.append((np.broadcast_to(np.asarray(f, float), (n,)).copy(), np.asarray(P, float), np.asarray(V, float), r.uniform(*size, n) * (1 + 1.2 * r.rand(n) ** 6), r.uniform(*vt, n), r.uniform(*life, n)))
    def lump(s, f, P, V, size): n = len(P); s.L.append((np.broadcast_to(np.asarray(f, float), (n,)).copy(), np.asarray(P, float), np.asarray(V, float), np.asarray(size, float)))
    def cloud(s, f, p, v, n=6, r0=.012, r1=.06, o=.5, life=34, spread=.012, rise=0.0):
        """a soft puff at p, moving off with v"""
        for _ in range(n): s.M.append((float(f) + s.r.uniform(0, 2.5), np.array(p, float) + s.r.normal(size=3) * spread, np.array(v, float) * s.r.uniform(.5, 1.2) + s.r.normal(size=3) * .05, r0 * s.r.uniform(.7, 1.3), r1 * s.r.uniform(.7, 1.3), o * s.r.uniform(.6, 1.2), life * s.r.uniform(.7, 1.2), rise))
    def run(s, name, col=None):
        dt = 1 / 24 / s.sub; out = []; r = s.r
        if s.L:
            f, P, V, R = (np.concatenate([e[i] for e in s.L]) for i in range(4)); n = len(f); P, V = P.copy(), V.copy(); vt = np.sqrt(np.maximum(R, .0004) * 2 * 2600.0) * .72; sp = r.uniform(-9, 9, n); T = np.zeros((s.n, n, 3)); S = np.zeros((s.n, n)); A = np.zeros((s.n, n)); ang = r.uniform(0, 6, n); rest = np.zeros(n, bool); rr = R.copy(); die = np.full(n, 1e9)
            for k in range(s.n):
                for q in range(s.sub):
                    now = s.f0 + k + (q - s.sub + 1) / s.sub; on = (f <= now) & ~rest; v = V[on]; sp_ = np.linalg.norm(v - s.w, axis=1, keepdims=True); v = v + dt * (np.array([0, 0, -9.81]) - 9.81 * (v - s.w) * sp_ / vt[on, None] ** 2); p0 = P[on]; p1 = p0 + v * dt; ids = np.nonzero(on)[0]
                    if s.hit:
                        for j in np.nonzero(R[ids] > .0011)[0]:
                            d = Vector(p1[j] - p0[j]); L = d.length
                            if L < 1e-6 or now - f[ids[j]] < 2.5: continue
                            h = s.hit.ray_cast(Vector(p0[j]), d / L, L + R[ids[j]] * .6)
                            if h[0] is not None:
                                nn = np.array(h[1]); nn = nn if nn[2] > -.2 else -nn; vn = v[j] @ nn; hitv = np.linalg.norm(v[j]); p1[j] = np.array(h[0]) + nn * R[ids[j]] * .7
                                if hitv > 1.1 and R[ids[j]] > .0032: s.burst(now, p1[j], v[j], nn, R[ids[j]]); rr[ids[j]] *= .45
                                on_me = h[2] < s.me; v[j] = (v[j] - vn * nn) * (.82 if on_me else .35) + nn * min(abs(vn) * .10, .25) + r.normal(size=3) * .05
                                if on_me: die[ids[j]] = min(die[ids[j]], now + r.uniform(4, 13))
                                elif nn[2] > .55 and hitv < .55: rest[ids[j]] = True
                    lo = p1[:, 2] < s.g + rr[ids] * .35
                    for j in np.nonzero(lo)[0]:
                        i = ids[j]; p1[j, 2] = s.g + rr[i] * .30; rest[i] = True
                        if R[i] > .0030 and np.linalg.norm(v[j]) > 1.0: s.burst(now, p1[j], v[j], np.array([0, 0, 1.0]), R[i]); rr[i] *= .62
                    P[on], V[on] = p1, v; ang[on] += sp[on] * dt
                T[k], S[k], A[k] = P, np.where(f <= s.f0 + k, rr, 0) * np.clip((die - s.f0 - k) / 5, 0, 1), ang
                T[k][f > s.f0 + k] = P[f > s.f0 + k]
            out.append(table(name + '_lumps', s.f0, T, S, 'lump', dict(a=A), col))
        if s.D:
            f, P, V, R, vt, life = (np.concatenate([e[i] for e in s.D]) for i in range(6)); n = len(f); P, V = P.copy(), V.copy(); T = np.zeros((s.n, n, 3), np.float32); S = np.zeros((s.n, n), np.float32); down = np.zeros(n, bool)
            for k in range(s.n):
                now = s.f0 + k; on = (f <= now) & ~down & (now - f < life + 1); d = 1 / 24; air = s.w + _swirl(P[on], now / 24, 9.0, .16, s.seed) + _swirl(P[on], now / 24, 26.0, .07, s.seed + 1); goal = air - np.stack([0 * vt[on], 0 * vt[on], vt[on]], 1); tau = (vt[on] / 9.81 * 1.6)[:, None]; e = np.exp(-d / tau); v = goal + (V[on] - goal) * e; P[on] = P[on] + goal * d + (V[on] - goal) * tau * (1 - e); V[on] = v
                g = P[:, 2] < s.g + .0008; P[g, 2] = s.g + .0006; down |= g; T[k] = P; S[k] = np.where(f <= now, R, 0) * np.clip((life - (now - f)) / 14, 0, 1)
            out.append(table(name + '_dust', s.f0, T, S, 'dust', None, col))
        if s.M:
            n = len(s.M); T = np.zeros((s.n, n, 3)); S = np.zeros((s.n, n)); O = np.zeros((s.n, n))
            for j, (f, p, v, r0, r1, o, life, rise) in enumerate(s.M):
                a = np.clip(s.f0 + np.arange(s.n) - f, 0, None) / 24; tau = .16; T[:, j] = p + v * (tau * (1 - np.exp(-a / tau)))[:, None] + (s.w * .6 + np.array([0, 0, rise - .05])) * a[:, None]; u = np.clip(a * 24 / life, 0, 1); on = (s.f0 + np.arange(s.n) >= f); S[:, j] = np.where(on, r0 + (r1 - r0) * (1 - np.exp(-u * 3.2)), 0); O[:, j] = o * np.clip(a * 24 / 1.6, 0, 1) * (1 - u) ** 1.6 * (r0 / np.maximum(S[:, j], 1e-6)) ** .8
            if s.g is not None: T[:, :, 2] = np.maximum(T[:, :, 2], s.g + S * .25)
            out.append(table(name + '_mist', s.f0, T, S, 'mist', dict(o=O), col))
        return out
    def burst(s, f, p, v, n, R):
        """a lump lands and goes to powder: grains thrown out along the surface, a small cloud"""
        r = s.r; k = int(np.clip(12 + R * 5.0e3, 10, 70)); d = r.normal(size=(k, 3)); d -= (d @ n)[:, None] * n; d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-6) * r.uniform(.05, .75, (k, 1)) + n * r.uniform(.05, .55, (k, 1)); s.dust(f, p + r.normal(size=(k, 3)) * R * .5, d * (.4 + .16 * np.linalg.norm(v)) + v * .06, life=(16, 44)); s.cloud(f, p + n * R * .6, v * .04 + n * .08, 2 if R < .006 else 4, R * 1.1, min(.018 + R * 4.2, .075), .34, 24, R * .6)

# ================================================================================================= A CAP BREAKS LOOSE
def _pieces(cap, dg, k, seed):
    """the cap as it stands, broken into k pieces (None: as many as its size asks for) that fit each other exactly: [(world centre, vertices about it, faces, attributes)]"""
    e = cap.evaluated_get(dg); me = e.to_mesh(); n = len(cap.data.vertices); V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); F = np.array([p.vertices[:] for p in me.polygons if len(p.vertices) == 4]); M = np.array(e.matrix_world); th = np.empty(len(V)); me.attributes['thk'].data.foreach_get('value', th); tx = np.empty(len(V) * 3); me.attributes['tex'].data.foreach_get('vector', tx); tx = tx.reshape(-1, 3); e.to_mesh_clear()
    if len(F) < 6: return []
    B = V.copy(); B[:, 2] -= th * 1.0; r = np.random.RandomState(seed); c = V[F].mean(1); xy = c[:, :2] - c[:, :2].mean(0); ar = np.abs(np.cross(np.pad(V[F[:, 2], :2] - V[F[:, 0], :2], ((0, 0), (0, 1))), np.pad(V[F[:, 3], :2] - V[F[:, 1], :2], ((0, 0), (0, 1))))[:, 2]).sum() / 2; ext = np.linalg.norm(np.ptp(xy, axis=0)); k = k or int(np.clip(round(max(ar / .026 ** 2, ext / .021)), 3, 9))
    seed_ = [xy[r.randint(len(xy))]]                                                                # lumps about two centimetres across: seeds far from each other, ragged borders
    for _ in range(k - 1): dd_ = np.min([((xy - q) ** 2).sum(1) for q in seed_], 0); seed_.append(xy[dd_.argmax()])
    wob = np.stack([_n2(c[:, 0], c[:, 1], 150, seed + 2), _n2(c[:, 1], c[:, 0], 150, seed + 3)], 1) * .0075; lab = np.argmin([((xy + wob - q) ** 2).sum(1) for q in seed_], 0); out = []
    for q in range(k):
        f = F[lab == q]
        if len(f) < 4: continue
        E = np.concatenate([f[:, [i, (i + 1) % 4]] for i in range(4)]); key = np.sort(E, 1); _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True); rim = E[cnt[inv.ravel()] == 1]; u = np.unique(f); re = np.full(len(V), -1); re[u] = np.arange(len(u)); m = len(u); v = np.concatenate([V[u], B[u]]); g = np.concatenate([re[f], re[f][:, ::-1] + m, np.stack([re[rim[:, 1]], re[rim[:, 0]], re[rim[:, 0]] + m, re[rim[:, 1]] + m], 1)]); v = v + np.array([[_n2(a, b, 220, seed + 4), _n2(b, a, 220, seed + 5), 0] for a, b in v[:, :2]]).reshape(-1, 3) * .0012 * 0 if False else v
        W = v @ M[:3, :3].T + M[:3, 3]; o = W.mean(0); out.append((o, W - o, g, dict(tex=np.concatenate([tx[u], tx[u] - np.stack([0 * th[u], 0 * th[u], th[u]], 1)]), thk=np.concatenate([th[u], th[u]]), has=np.ones(2 * m))))
    return out
def shed(scene, cap, f, push=None, pieces=None, seed=None, ground=0.0, last=96, wind=(.05, .10, 0.0), hits=('claude_body', 'claude_head', 'seat_ash', 'seat_walnut'), col=None):
    """at frame f the cap breaks loose: it slides, comes apart in three or four pieces with crumbs and powder streaming off them, falls, and goes to powder where it lands.
    push: the first shove, m/s in the world (default: a little forward and outward from the middle of my head). Call it after everything that moves the cap is keyed"""
    bpy.context.view_layer.update(); col = col or home(scene, 'snow_shed'); seed = seed if seed is not None else sum(map(ord, cap.name)) + int(f); r = np.random.RandomState(seed); obs = [bpy.data.objects[n] for n in hits if n in bpy.data.objects]; side = Aside(scene, [cap] + obs); M0 = np.array(side.matrix(cap, f - 1.0)); M1 = np.array(side.matrix(cap, float(f))); dg = side.at(float(f)); mine = [o for o in obs if o.name.startswith('claude')]; obs = mine + [o for o in obs if o not in mine]; nm = len(tris_of(mine, None, dg)[1]) if mine else 0; hit = bvh_of(*tris_of(obs, None, dg)) if obs else None; vel = (M1[:3, 3] - M0[:3, 3]) * 24; P = _pieces(cap, dg, pieces, seed)
    if push is None: pe = cap.parent.evaluated_get(dg) if cap.parent else None; hd = np.array(pe.matrix_world @ pe.pose.bones['head'].tail) if pe else M1[:3, 3]; d = M1[:3, 3] - hd; push = np.array([d[0] * 1.6, -.22, .10 + d[2] * .6])
    push = np.array(push, float); fl = Flurry(f, f + last, hit, ground, wind, seed, me=nm); made = []; rides = {}; span = max((np.linalg.norm(p[0] - M1[:3, 3]) for p in P), default=.03) + 1e-4
    for i, (o, v, g, at_) in enumerate(P):
        size = np.linalg.norm(np.ptp(v, axis=0)) / 2; vol = size; ob = mesh(f'{cap.name}_piece_{f}_{i}', v, g, at_, (snow_mat(),), col); ob.rotation_mode = 'QUATERNION'; go = f + min(5.0, i * r.uniform(.4, 1.1)); p, q, w = o.copy(), Quaternion(), r.normal(size=3) * 2.4 + np.cross([0, 0, 1], push) * 5; vv = vel * .35 + push * r.uniform(.6, 1.15) + r.normal(size=3) * .05; dead = None; nv = len(v); top = v[:nv // 2]
        ob.location = o; ob.scale = (0, 0, 0); ob.keyframe_insert('scale', frame=f - 1); ob.scale = (1, 1, 1); ob.keyframe_insert('scale', frame=f); [_interp(ob, x, 'CONSTANT') for x in (f - 1,)]; er = 1.0
        for k in range(last + 1):
            now = f + k
            if now < go:                                                                        # until it lets go it rides what it lay on
                Mk = rides.setdefault(now, np.array(side.matrix(cap, now)) @ np.linalg.inv(M1)); p = (Mk @ np.append(o, 1))[:3]; q = Matrix(Mk[:3, :3].tolist()).to_quaternion()
            ob.location = p; ob.rotation_quaternion = q; ob.keyframe_insert('location', frame=now); ob.keyframe_insert('rotation_quaternion', frame=now)
            if dead: break
            if now < go: continue
            slide = min(1.0, (now - go) / 5.0); R = np.array(q.to_matrix()); pick = r.randint(0, nv, int(46 * min(1.6, size / .02) * (1.7 if now - go < 7 else .7))); src = v[pick] * er @ R.T + p; fl.dust(now + r.rand(len(pick)), src, vv * r.uniform(.25, .9, (len(pick), 1)) + r.normal(size=(len(pick), 3)) * .06, vt=(.10, .72), life=(38, 100))
            nl = r.poisson(2.6 if now - go < 6 else .8); pick = r.randint(0, nv, nl); fl.lump(now + r.rand(nl), v[pick] * er @ R.T + p, vv * r.uniform(.7, 1.0, (nl, 1)) + r.normal(size=(nl, 3)) * .09, .0007 + .0026 * r.rand(nl) ** 2.2)
            for _ in range(4):
                h_ = 1 / 96; a = np.array([0, 0, -9.81]) * (.25 + .75 * slide) - vv * np.linalg.norm(vv) * 9.81 / (2 * size * 900.0 * 1.0 + .6) * .35; vv = vv + a * h_; d = vv * h_; L = np.linalg.norm(d)
                if hit and now - go > 3.5 and L > 1e-6:
                    c = hit.ray_cast(Vector(p), Vector(d / L), L + size * .35)
                    if c[0] is not None: dead = (now, np.array(c[0]), np.array(c[1]) if c[1].z > -.2 else -np.array(c[1])); break
                p = p + d
                if p[2] < ground + size * .3: dead = (now, np.array([p[0], p[1], ground]), np.array([0, 0, 1.0])); break
            W = Vector(w * slide / 24); q = Quaternion(W.normalized(), W.length) @ q if W.length > 1e-6 else q; er = max(.8, er - .006); w = w * 1.01
        if dead:
            t, c, n = dead; ob.scale = (er, er, er); ob.keyframe_insert('scale', frame=t); ob.scale = (0, 0, 0); ob.keyframe_insert('scale', frame=t + 1); sp = np.linalg.norm(vv); k = int(10 + size * 900); d = r.normal(size=(k, 3)); d -= np.minimum(d @ n, 0)[:, None] * n * 2; fl.lump(t + r.rand(k) * .7, c + n * size * .4 + r.normal(size=(k, 3)) * size * .45, d * .16 * (.5 + sp * .22) + (vv - (vv @ n) * n) * .30 + n * r.uniform(.02, .28, (k, 1)), .0009 + .0050 * r.rand(k) ** 2.4)
            m = int(90 + size * 3800); d = r.normal(size=(m, 3)); d -= np.minimum(d @ n, 0)[:, None] * n * 2; fl.dust(t + r.rand(m) * .9, c + n * size * .3 + r.normal(size=(m, 3)) * size * .4, d * .26 * (.4 + sp * .25) + n * .12); fl.cloud(t, c + n * size * .5, (vv - (vv @ n) * n) * .12 + n * .16, 5, min(size * .7, .020), min(size * 2.4 + .015, .070), .26, 30, min(size * .5, .02))
        made.append(ob)
    c = M1[:3, 3]; fl.cloud(f + 1, c, push * .5 + vel * .2, 4, .010, .040, .22, 30, span * .4); made += fl.run(f'{cap.name}_{f}', col)
    # the cap itself is gone from its place; the few grains that stay are its crumbs
    put(cap, 'Snow', 'Amount', _value(cap, f - 1), f - 1, 'CONSTANT'); put(cap, 'Snow', 'Amount', 0.0, f, 'CONSTANT'); side.close(); return made
def let_go(scene, caps, f0, f1, tilt=36.0, **kw):
    """every cap that something else has not already shaken off lets go by itself when what carries it has tipped more than `tilt` degrees from where the snow settled on it
    (a petal that rises, a shoulder that turns over). Call it last. -> {name: frame}"""
    side = Aside(scene, list(caps.values())); up0 = {k: np.array(side.matrix(c, f0))[:3, 2] for k, c in caps.items()}; when = {}
    for f in range(f0, f1 + 1):
        dg = side.at(f)
        for k, c in caps.items():
            z = np.array(c.evaluated_get(dg).matrix_world)[:3, 2]
            if k not in when and math.degrees(math.acos(min(1, max(-1, z @ (0, 0, 1) / np.linalg.norm(z))))) > tilt + math.degrees(math.acos(min(1, max(-1, up0[k][2] / np.linalg.norm(up0[k]))))) * .5 and _value(c, f) > .15: when[k] = f
    side.close(); [shed(scene, caps[k], f, **kw) for k, f in when.items()]; return when
def _value(ob, f):
    for fc in _curves(ob, 'Amount'): return fc.evaluate(f)
    return getattr(ob.modifiers['Snow'].properties.inputs, _sid(ob, 'Snow', 'Amount')).value

# ================================================================================================= MY HAND CLEARS THE PLACE BESIDE ME
@once
def swept(name):
    """hands the growth what the sweep's table says of this frame: how much of the bed is gone, how much loose snow lies there, how far it has been rolled"""
    K, I, out = group(name, [('Geometry', 'g'), ('Table', 'o'), ('Count', 'i', 1), ('First', 'f', 1.0), ('Frames', 'i', 2)], [('Geometry', 'g')]); oi = K.n('GeometryNodeObjectInfo'); K.t.links.new(I['Table'].s, oi.inputs['Object']); T = Q(K, oi.outputs['Geometry']); fr = K.mn(K.mx(K.frame() - I['First'], 0.0), K.mx(I['Frames'] - 1.0001, 0.0)); k = K.m('FLOOR', fr); u = fr - k; i0 = k * I['Count'] + K.index(); i1 = i0 + I['Count']
    g = I['Geometry']
    for a in ('gone', 'loose', 'left'): g = K.store(g, a, K.mix(K.sample(T, K.attr(a), i0), K.sample(T, K.attr(a), i1), u))
    r = K.mix(K.sample(T, K.pos(), i0, True), K.sample(T, K.pos(), i1, True), u); out('Geometry', K.store(g, 'roll', r, 'FLOAT_VECTOR')); return K.t
def _hand_points(step=.0035):
    """my flat hand as points: x along the fingers from the palm's centre, z out of the palm"""
    X, Y, Z = np.meshgrid(np.arange(-.078, .130, step), np.arange(-.042, .0421, step), np.arange(-.024, .0005, step * 1.6), indexing='ij'); w = np.interp(X, [-.08, -.05, .03, .09, .130], [.030, .036, .042, .038, .022]); k = np.abs(Y) <= w; return np.stack([X[k], Y[k], Z[k]], 1)
def _roll2(a, i, j, fill=0.0): b = np.full_like(a, fill); n, m = a.shape; b[max(i, 0):n + min(i, 0), max(j, 0):m + min(j, 0)] = a[max(-i, 0):n + min(-i, 0), max(-j, 0):m + min(-j, 0)]; return b
def sweep(scene, hand_fn, f0, f1, bed=None, ground=0.0, after=60, wind=(.06, .10, 0.0), seed=4, clear=(-.12, .68), steps=8, wide=1.0, col=None, slides=()):
    """MY HAND CLEARS THE SEAT. hand_fn(frame) -> the palm's world matrix (x along the fingers, z out of the palm). What it meets breaks up, heaps in front of it, runs over the
    edge of the seat in lumps and powder, and lies in a low drift on the ground. The bed ('snow_seat') takes the whole motion on itself; a few crumbs stay.
    A hand that passes less than 7 cm over the wood is taken to touch it; wide > 1 clears a lane so many times wider than the hand itself.
    slides: (from, to, y0, y1): snow on smooth wood lets go in one slab. Between those frames that whole strip of the seat moves with my hand along +x (my fingers are sunk in it), and when
    the hand slows down it glides on by itself, braked by the wood (friction .1), and over the end"""
    bpy.context.view_layer.update(); col = col or home(scene, 'snow_sweep'); bed = bed or bpy.data.objects['snow_seat']; me = bed.data; n = len(me.vertices); O = np.array(bed.matrix_world.translation); rd = lambda a, k: (lambda q: (me.attributes[a].data.foreach_get('vector' if k == 3 else 'value', q), q.reshape(-1, k) if k > 1 else q)[1])(np.empty(n * k)); co = np.empty(n * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) + O; upv = rd('upv', 3)[:, 2]; lag = rd('lag', 1); A = _value(bed, f0); hv = np.clip(upv * A - lag * ROUGH * (1 - A), 0, None)
    c = .004; x0, x1 = max(co[:, 0].min(), clear[0] - .09) - 2 * c, co[:, 0].max() + 2 * c; y0, y1 = co[:, 1].min() - 2 * c, co[:, 1].max() + 2 * c; gx, gy = np.arange(x0, x1, c), np.arange(y0, y1, c); nx, ny = len(gx), len(gy); X, Y = np.meshgrid(gx, gy, indexing='ij'); names = [k for k in ('seat_ash', 'seat_walnut', 'key_1', 'key_2', 'key_3', 'leg_1', 'leg_2', 'leg_3', 'leg_4') if k in bpy.data.objects]; sb = bvh_of(*tris_of([bpy.data.objects[k] for k in names])); zs = np.full((nx, ny), -9.0)
    for i in range(nx):
        for j in range(ny):
            h = sb.ray_cast(Vector((gx[i], gy[j], .6)), Vector((0, 0, -1)), .25)
            if h[0] is not None: zs[i, j] = h[0].z
    from mathutils.kdtree import KDTree
    kd = KDTree(n); [kd.insert((v[0], v[1], 0), i) for i, v in enumerate(co)]; kd.balance(); U = np.zeros((nx, ny)); seat = zs > -1
    for i in range(nx):
        for j in range(ny):
            q = kd.find((gx[i], gy[j], 0)); U[i, j] = hv[q[1]] if q[2] < .0045 else 0.0
    U0 = U.copy(); L = np.zeros_like(U); rnd = np.random.RandomState(seed); fF = f1 + after; ob_hit = [bpy.data.objects[k] for k in ('stretcher_mid', 'leg_1', 'leg_2') if k in bpy.data.objects]; fl = Flurry(f0, fF, bvh_of(*tris_of(ob_hit)) if ob_hit else None, ground, wind, seed); H = _hand_points(); grain = _blur(rnd.rand(nx, ny), 2); grain = (grain - grain.min()) / np.ptp(grain); chunk = _blur(rnd.rand(nx, ny), 5); chunk = np.argsort(np.argsort(chunk.ravel())).reshape(nx, ny) / chunk.size; film = 0.0
    front = np.array([gy[np.nonzero(seat[i])[0].min()] if seat[i].any() else np.nan for i in range(nx)]); jfront = np.array([np.nonzero(seat[i])[0].min() if seat[i].any() else 0 for i in range(nx)]); fallen = np.zeros((nx, 90)); outG, outL, roll = [], [], []; nR = 46; rq = dict(l=rnd.uniform(-.055, .125, nR), a=rnd.exponential(.022, nR) + .004, r=.0018 + .0052 * rnd.rand(nR) ** 2.2, w=rnd.uniform(0, 6, nR)); RP, RS, RA = [], [], []; rang = 0.0; HM = lambda f: np.array(hand_fn(f)); lerpM = lambda f: (lambda a, b, u: a * (1 - u) + b * u)(HM(math.floor(f)), HM(math.floor(f) + 1), f % 1); prev = None; trav = np.zeros(3); lim = math.tan(math.radians(33)) * c
    slab = [dict(tip=-9.0, v=0.0, way=0.0) for _ in slides]
    for f in range(f0, f1 + 3):                                                     # (after that the seat lies still: the table's last row holds)
        if f <= f1 + 1:
            for q in range(steps):
                t = f - 1 + (q + 1) / steps; M = lerpM(max(t, f0)) if f <= f1 else HM(f1); vel = np.zeros(3) if prev is None else (M[:3, 3] - prev[:3, 3]) * 24 * steps; P = H @ M[:3, :3].T + M[:3, 3]; gap = P[:, 2].min() - .4455; P[:, 2] -= gap if .0 < gap < .07 else 0.0
                if wide > 1 and np.linalg.norm(vel[:2]) > .05: ac = np.array([-vel[1], vel[0], 0]) / np.linalg.norm(vel[:2]); w_ = np.ptp(P @ ac) * (wide - 1) / 2; P = np.concatenate([P + ac * a_ for a_ in np.linspace(-w_, w_, 2 * int(math.ceil(w_ / .06)) + 1)])
                i, j = np.round((P[:, 0] - x0) / c).astype(int), np.round((P[:, 1] - y0) / c).astype(int); k = (i >= 0) & (i < nx) & (j >= 0) & (j < ny); Zh = np.full((nx, ny), 9.0); np.minimum.at(Zh, (i[k], j[k]), P[k, 2]); Zh = _near(Zh, np.minimum); cov = (Zh < 8) & seat; cov = cov & ~np.any([(Y > yl) & (Y < yh) for fa, fb, yl, yh in slides if fa < t <= fb] or [np.zeros_like(cov)], 0); wall_ = cov & (Zh < zs + .03); jf = np.where(cov.any(1), cov.argmax(1), 0); jl = jfront; strip = cov.any(1) & (jf > jl) & ((jf - jl) * c < .085) & (np.array([zs[i_, jf[i_]] for i_ in range(nx)]) > -1) & (Zh.min(1) < .4455 + .03); cov = cov | (strip[:, None] & (np.arange(ny)[None] < jf[:, None]) & seat); Zh = np.where(cov & (Zh > 8), zs, Zh); tot = U + L; keep_ = np.maximum(np.clip(Zh - zs - .016, 0, None), film); mv = np.where(cov, np.maximum(tot - keep_, 0), 0.0); prev = M
                for st, (fa, fb, yl, yh) in zip(slab, slides):
                    if not fa < t <= fb: continue
                    near_ = gap < .07; st['v'] = max(st['v'] - .98 / 24 / steps, float(vel[0]) if near_ else 0.0, 0.0); st['way'] += st['v'] / 24 / steps; k_ = int(st['way'] / c); st['way'] -= k_ * c
                    J_ = (gy > yl) & (gy < yh); i0 = int(np.clip((clear[0] - .13 - x0) / c, 0, nx - 1)); L[i0:, J_] += U[i0:, J_]; U[i0:, J_] = 0.0
                    if k_ > 0 and st['v'] > .02:
                        A_ = L[i0:, J_].copy(); B_ = np.zeros_like(A_); B_[k_:] = A_[:-k_]; L[i0:, J_] = B_; over = (L > 1e-5) & ~seat; I_ = np.argwhere(over)
                        if len(I_): w_o = L[tuple(I_.T)]; _spill(fl, t, np.stack([gx[I_[:, 0]], gy[I_[:, 1]], .4455 + w_o * .5], 1), w_o * c * c, np.array([st['v'], 0, 0]), rnd, fallen, x0, c); L[over] = 0.0
                    tot = U + L; mv = np.where(cov, np.maximum(tot - keep_, 0), 0.0)
                if mv.sum() > 0:
                    left = tot - mv; I = np.argwhere(mv > 0); w = mv[tuple(I.T)]; d = vel[:2] if np.linalg.norm(vel[:2]) > .02 else M[:2, 2]; d = d * .60 + np.linalg.norm(d) * M[:2, 2] * .75 * np.sign((d @ M[:2, 2]) or 1); d = d / (np.linalg.norm(d) + 1e-9); p = I.astype(float); done = np.zeros(len(I), bool); jit = rnd.normal(size=(len(I), 2)) * .35; dd = d + jit * .5
                    for _ in range(34):
                        g = np.round(p).astype(int); ins = (g[:, 0] >= 0) & (g[:, 0] < nx) & (g[:, 1] >= 0) & (g[:, 1] < ny); inside = np.zeros(len(p), bool); inside[ins] = cov[g[ins, 0], g[ins, 1]]; done = ~inside
                        if done.all(): break
                        p = np.where(inside[:, None], p + dd, p)
                    p = p + dd * (rnd.exponential(2.4, len(p)) + .3)[:, None]; w = w * np.where(U[tuple(I.T)] > 0, .31, 1.0); g = np.round(p).astype(int); on = (g[:, 0] >= 0) & (g[:, 0] < nx) & (g[:, 1] >= 0) & (g[:, 1] < ny); ok = on.copy(); ok[on] = seat[g[on, 0], g[on, 1]]; U = np.where(cov & (mv > 0), 0.0, U); L = np.where(cov & (mv > 0), left, L); np.add.at(L, (g[ok, 0], g[ok, 1]), w[ok]); _spill(fl, t, np.stack([x0 + p[~ok, 0] * c, y0 + p[~ok, 1] * c, zs[tuple(I[~ok].T)] + w[~ok] * .5], 1), w[~ok] * c * c, vel, rnd, fallen, x0, c)
                    # the slab ahead cracks: what lies within a few centimetres of the hand is loose too
                    br = cov.copy()
                    for _k in range(5): br = br | _roll2(br, int(round(d[0] * 1.0)), int(round(d[1] * 1.0)), False)
                    br = br & ((chunk > .45) | _roll2(cov, int(round(d[0] * 2)), int(round(d[1] * 2)), False)) & seat; L = L + np.where(br, U * .5, 0); U = np.where(br, 0.0, U)
                for _ in range(12):
                    h = np.where(wall_, zs + .050, np.where(seat, zs + U + L, -9.0))                 # my palm holds the heap up on its own side
                    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nb = _roll2(h, -a, -b, -9.0); nl = _roll2(L, -a, -b); off = nb < -1; dh = np.where(off, 0, h - nb); fl_ = np.where((dh > np.where(L > .045, lim * .45, lim)) & (L > 0) & ~wall_, np.minimum(L, (dh - lim) * .24), 0); L = L - fl_ + _roll2(fl_, a, b)
                        if off.any():                                                                    # at the edge loose snow stands a little proud, then goes over
                            go = np.where(off & seat & (L > .004), (L - .004) * .30, 0); L = L - go; I = np.argwhere(go > 1e-5)
                            if len(I): w = go[tuple(I.T)]; _spill(fl, t, np.stack([gx[I[:, 0]] + a * c, gy[I[:, 1]] + b * c, zs[tuple(I.T)] + L[tuple(I.T)] * .6], 1), w * c * c, vel * .35 + np.array([a, b, 0]) * .12, rnd, fallen, x0, c)
                        h = np.where(wall_, zs + .050, np.where(seat, zs + U + L, -9.0))
                L = np.where(L > .0015, .70 * L + .30 * np.minimum(_blur(L, 1), L + .004), L); _flush(fl, t, rnd, fallen, x0, c)
                if prev is not None: trav = trav + vel / 24 / steps * (1 if mv.sum() > 0 else 0)
        if __import__('os').environ.get('SNOWDBG') and slides and f % 3 == 0: print('STILL snow', f, [(round(st['v'], 2), round(st['tip'], 2)) for st in slab], 'hand x', round(float(M[0, 3]), 2), 'v', round(float(vel[0]), 2), 'gap', round(float(gap), 3), 'loose by x', ''.join('%X' % min(15, int(L[int(i):int(i) + 12].max() * 200)) for i in np.arange(0, nx, 12)), 'whole by x', ''.join('%X' % min(15, int(U[int(i):int(i) + 12].max() * 200)) for i in np.arange(0, nx, 12)))
        busy = f <= f1 and prev is not None and mv.sum() > 2e-3 and np.linalg.norm(vel[:2]) > .05; rang += np.linalg.norm(vel) / 24 if busy else 0
        if busy: ax = M[:2, 0]; nn = d / (np.linalg.norm(d) + 1e-9); q = M[:2, 3] + rq['l'][:, None] * ax + nn * (rq['a'] * (1 + .35 * np.sin(rq['w'] + f * .7)) + .012)[:, None]; i_, j_ = np.clip((q[:, 0] - x0) / c, 0, nx - 1.01), np.clip((q[:, 1] - y0) / c, 0, ny - 1.01); zt = np.where(seat, zs + U + L, -9.0)[i_.astype(int), j_.astype(int)]; RP.append(np.stack([q[:, 0], q[:, 1], np.where(zt > -1, zt + rq['r'] * .35, .43)], 1)); RS.append(np.where((zt > -1) & (np.where(seat, L, 0)[i_.astype(int), j_.astype(int)] > .005), rq['r'], 0))
        else: RP.append(RP[-1] if RP else np.zeros((nR, 3))); RS.append(np.zeros(nR))
        RA.append(rang / rq['r'] * .6 + rq['w'])
        i, j = (co[:, 0] - x0) / c, (co[:, 1] - y0) / c; inn = (co[:, 0] > x0 + c) & (co[:, 0] < x1 - 2 * c); K_ = _fill(np.where(U0 > 1e-5, U / np.maximum(U0, 1e-5), 0.0), U0 > 1e-5, 4); e_ = 1 - _blur(K_, 3); e_ = np.clip((e_ - .10 - .38 * chunk) / .42, 0, 1); K_ = _blur(1 - e_ * e_ * (3 - 2 * e_), 1); outG.append(np.where(inn, 1 - np.clip(_bil(K_, i, j), 0, 1), 0)); outL.append(np.where(inn, np.maximum(_bil(_blur(L, 1), i, j) - .0010, 0), 0)); roll.append(trav.copy())
    outG.insert(0, np.zeros(n)); outL.insert(0, np.zeros(n)); roll.insert(0, np.zeros(3))                                # until my hand arrives nothing has happened: the first row is the untouched snow
    F = len(outG); G, Lo = np.array(outG, np.float32), np.array(outL, np.float32); sp = _n2(co[:, 0], co[:, 1], 46, 9) + .55 * _n2(co[:, 0], co[:, 1], 170, 10); lf = np.clip((sp - .16) * 5, 0, 1.6)[None] * (G > .5); R = np.repeat(np.array(roll)[:, None], n, 1) * np.where(Lo > .0004, -1.0, 0.0)[..., None] * .7; tb = mesh('snow_sweep_table', R.reshape(-1, 3), None, dict(gone=G.ravel(), loose=Lo.ravel(), left=lf.ravel()), (), col); tb.hide_render = True; tb.hide_viewport = False
    modify(bed, swept(), 'Sweep', Table=tb, Count=n, First=float(f0 - 1), Frames=F); bed.modifiers.move(len(bed.modifiers) - 1, 0); made = [tb, table('snow_sweep_riders', f0, np.array(RP), np.array(RS), 'lump', dict(a=np.array(RA)), col)] + fl.run('snow_sweep', col)
    # the low drift it leaves on the ground
    fallen = _blur(fallen / (c * c), 14); hmap = .034 * (1 - np.exp(-fallen / .030))
    if hmap.max() > .002:
        gy2 = -.52 + .005 * np.arange(90); XX, YY = np.meshgrid(gx, gy2, indexing='ij'); hm = hmap * (1 + .9 * _n2(XX, YY, 45, 12) + .5 * _n2(XX, YY, 110, 13)); use = hm > .0010; idx = np.arange(nx * 90).reshape(nx, 90); a, b, d, e = idx[:-1, :-1].ravel(), idx[1:, :-1].ravel(), idx[1:, 1:].ravel(), idx[:-1, 1:].ravel(); Fq = np.stack([a, b, d, e], 1); Fq = Fq[use.ravel()[Fq].any(1)]; uq = np.unique(Fq); re = np.full(nx * 90, -1); re[uq] = np.arange(len(uq)); hh = np.maximum(hm.ravel()[uq] - .0010, 0); V = np.stack([XX.ravel()[uq], YY.ravel()[uq], np.full(len(uq), ground - .0010)], 1); frac = np.clip((XX.ravel()[uq] - x0) / (x1 - x0), 0, 1)
        dr = mesh('snow_drift', V, re[Fq], dict(lat=np.zeros((len(uq), 3)), upv=np.stack([0 * hh, 0 * hh, hh + .0010], 1), lag=np.clip(.05 + .25 * frac, 0, .5), cd=np.where(hh > .001, 9e4, 2e4)), (snow_mat(),), col); modify(dr, grow(), 'Snow', Material=snow_mat(), Amount=0.0, Crumb_size=.0011); [put(dr, 'Snow', 'Amount', v, q) for v, q in ((0.0, f0 + 6), (.45, (f0 + f1) / 2 + 8), (1.0, f1 + 14))]; made.append(dr)
    return made
def _spill(fl, t, P, vol, vel, rnd, fallen, x0, c):
    """snow that has no wood under it any more; gathered here, let fall by _flush once a step"""
    if len(P): fl.pend = getattr(fl, 'pend', []) + [(P, vol, np.repeat(np.asarray(vel, float)[None] * np.array([.50, .50, 0]), len(P), 0))]
def _flush(fl, t, rnd, fallen, x0, c):
    q = getattr(fl, 'pend', [])
    if not q: return
    fl.pend = []; P, vol, v = (np.concatenate([a[i] for a in q]) for i in range(3)); V = vol.sum(); p = vol / V
    nL = rnd.poisson(min(V * 1.25e6, 42)); i = rnd.choice(len(P), nL, p=p); fl.lump(t + rnd.rand(nL) * .15, P[i] + rnd.normal(size=(nL, 3)) * .004, v[i] * rnd.uniform(.4, 1.1, (nL, 1)) + rnd.normal(size=(nL, 3)) * .07 + np.array([0, -.10, 0]), .0014 + .0092 * rnd.rand(nL) ** 2.3)
    nD = rnd.poisson(min(V * 1.1e6, 38)); i = rnd.choice(len(P), nD, p=p); fl.dust(t + rnd.rand(nD) * .15, P[i] + rnd.normal(size=(nD, 3)) * .007, v[i] * rnd.uniform(.3, 1.2, (nD, 1)) + rnd.normal(size=(nD, 3)) * .11 + np.array([0, -.08, .04]), size=(.0002, .0005), life=(18, 52))
    if rnd.rand() < V * 1.6e4: i = rnd.choice(len(P), p=p); fl.cloud(t, P[i], v[i] * .6 + np.array([0, -.10, -.35]), 2, .014, .070, .22, 30, .012)
    ix = ((P[:, 0] + v[:, 0] * .28 - x0) / c).astype(int); iy = ((P[:, 1] + v[:, 1] * .28 - .035 + rnd.normal(size=len(P)) * .026 + .52) / .005).astype(int); k = (ix >= 0) & (ix < fallen.shape[0]) & (iy >= 0) & (iy < 90); np.add.at(fallen, (ix[k], iy[k]), vol[k] * c / .005)
def two_strokes(f0, f1, x0=-.075, x1=.655, z=.4475):
    """a hand to try the sweep with: out along the back of the seat, back through the air, out along the front"""
    a, b, d = f0 + (f1 - f0) * .40, f0 + (f1 - f0) * .56, f0 + (f1 - f0) * .97
    def M(f):
        s = lambda t, p, q: (lambda u: u * u * u * (10 - 15 * u + 6 * u * u))(min(1, max(0, (t - p) / (q - p))))
        if f <= a: u = s(f, f0, a); x, y, h, k = x0 + (x1 - x0) * u, .020 + .02 * math.sin(u * math.pi), 0.0, 0.0
        elif f <= b: u = s(f, a, b); x, y, h, k = x1 + (x0 - x1) * u, .02 - .125 * u, .11 * math.sin(math.pi * u), u
        else: u = s(f, b, d); x, y, h, k = x0 + (x1 + .07 - x0) * u, -.105 - .012 * math.sin(u * math.pi), 0.0, 1.0
        n = Vector((.72 - .22 * k, -.69 - .17 * k, -.12)).normalized(); e = Vector((.62 + .25 * k, .78 - .30 * k, 0)); e = (e - n * e.dot(n)).normalized() * 1.0; e = -e if False else e; yv = n.cross(e); return Matrix((e, yv, n)).transposed().to_4x4() @ Matrix() if False else Matrix.Translation((x, y, z + .040 + h)) @ Matrix((e, yv, n)).transposed().to_4x4()
    return M

# ================================================================================================= THE SNOW MY HAND PUSHES OFF THE SEAT, as push.py has worked it out, grain by grain
def _row(K, I):
    """a table of every frame, sampled: (the table, index into the row before, index into the row after, how far between them)"""
    oi = K.n('GeometryNodeObjectInfo'); K.t.links.new(I['Table'].s, oi.inputs['Object']); T = Q(K, oi.outputs['Geometry']); fr = K.mn(K.mx(K.frame() - I['First'], 0.0), K.mx(I['Frames'] - 1.0001, 0.0)); k = K.m('FLOOR', fr); return T, k * I['Count'], fr - k
def _turned(K, T, i0, i1, u):
    nd = K.n('ShaderNodeMix', data_type='ROTATION'); en = [i for i in nd.inputs if i.enabled]; q = K.attr('rot', kind='QUATERNION'); K.put(en[0], u); K.put(en[1], K.sample(T, q, i0, kind='QUATERNION')); K.put(en[2], K.sample(T, q, i1, kind='QUATERNION')); return Q(K, next(o for o in nd.outputs if o.enabled))
def _own(fn):
    """node groups of the pushed snow: made once; their names say that nobody may take them for snow that lies still"""
    def f(): nm = 'snowpush_' + fn.__name__; return bpy.data.node_groups.get(nm) or fn(nm)
    return f
@_own
def carry(name):
    """a mesh of many pieces ('pid'), each moved and turned as one by the table's row of this frame; on the way its broken edges wear round ('soft'). A piece that has not stirred yet is folded up in its own
    middle: there the bed itself still shows its place"""
    K, I, out = group(name, [('Geometry', 'g'), ('Table', 'o'), ('Count', 'i', 1), ('First', 'f', 1.0), ('Frames', 'i', 2)], [('Geometry', 'g')]); T, k, u = _row(K, I); pid = K.attr('pid'); i0 = k + pid; i1 = i0 + I['Count']; c = K.mix(K.sample(T, K.pos(), i0, True), K.sample(T, K.pos(), i1, True), u); c0 = K.sample(T, K.pos(), pid, True)
    worn = K.mix(K.sample(T, K.attr('worn'), i0), K.sample(T, K.attr('worn'), i1), u); d = K.do('FunctionNodeRotateVector', None, 'Vector', True, Vector=K.pos() + K.vm('SCALE', K.attr('soft', True), scale=worn) - c0, Rotation=_turned(K, T, i0, i1, u)); on = K.mx(K.sample(T, K.attr('on'), i0), K.sample(T, K.attr('on'), i1)); out('Geometry', K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=K.setpos(I['Geometry'], c + K.vm('SCALE', d, scale=on)))); return K.t
@_own
def clods(name):
    """nine lumps of snow of radius 1, soft and uneven: three light ones, three finer, three fine"""
    K, I, out = group(name, [('Material', 'm')], [('Instances', 'g')]); parts = []
    for i in range(9):
        nd = K.n('GeometryNodeMeshIcoSphere'); K.put(nd.inputs['Radius'], 1.0); K.put(nd.inputs['Subdivisions'], (2, 3, 5)[i // 3]); p = K.pos(); q = p + (i * 5.3, 2.9 * i, 1.0); F1 = lambda f: Q(K, K.vor(q, f).outputs['Distance']); d = .93 + (K.noise(q, .9, 0.0) - .5) * .95 + (.50 - F1(1.9)) * .36
        if i > 2: d = d + (.46 - F1(4.6)) * .20
        if i > 5: d = d + (K.noise(q, 6.0, 3.0, .6) - .5) * .28 + (.45 - F1(11.0)) * .10
        parts.append(K.do('GeometryNodeGeometryToInstance', None, 'Instances', Geometry=K.mat(K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=K.setpos(Q(K, nd.outputs['Mesh']), p * K.mx(d, .4) * (1.0, .92, .84))), I['Material'])))
    out('Instances', K.join(*parts)); return K.t
@_own
def scatter(name):
    """a lump for every grain, carried and turned by the table; nothing is drawn of one that has not stirred"""
    K, I, out = group(name, [('Geometry', 'g'), ('Table', 'o'), ('Count', 'i', 1), ('First', 'f', 1.0), ('Frames', 'i', 2), ('Material', 'm')], [('Geometry', 'g')]); T, k, u = _row(K, I); i0 = k + K.index(); i1 = i0 + I['Count']; pn = K.n('GeometryNodePoints'); K.put(pn.inputs['Count'], I['Count']); K.put(pn.inputs['Radius'], .001)
    s = K.mix(K.sample(T, K.attr('s'), i0), K.sample(T, K.attr('s'), i1), u); pts = K.store(Q(K, pn.outputs[0]), 'size_', s); rot = _turned(K, T, i0, i1, u); pts = K.do('GeometryNodeSetID', None, None, Geometry=pts, ID=K.index()); pts = K.setpos(pts, K.mix(K.sample(T, K.pos(), i0, True), K.sample(T, K.pos(), i1, True), u)); here = K.do('FunctionNodeCompare', dict(data_type='FLOAT', operation='GREATER_THAN'), 'Result', A=K.attr('size_'), B=1e-5)
    out('Geometry', K.do('GeometryNodeInstanceOnPoints', None, 'Instances', Points=pts, Selection=here, Instance=Q(K, _call(K, clods(), Material=I['Material']).outputs[0]), Pick_Instance=True, Instance_Index=K.sample(T, K.attr('kind'), K.index()), Rotation=rot, Scale=K.attr('size_'))); return K.t
def lit_from_snow(sky=(.080, .084, .100), share=.52):
    """the snow of the bench for the shot where it is broken up: a broken face looks at other snow, and snow throws nearly all light back. What a face that does not look up lacks of the sky's light comes from the
    white all round it (sky: what lying snow gives back in the shade at that hour). A face that looks straight up stays exactly as it is"""
    m = bpy.data.materials.get('snowon_snow_mat_among_snow')
    if m: return m
    m = snow_mat().copy(); m.name = 'snowon_snow_mat_among_snow'; K = Kit(m.node_tree); o = next(n for n in m.node_tree.nodes if n.bl_idname == 'ShaderNodeOutputMaterial'); was = o.inputs['Surface'].links[0].from_socket; nz = K.sep(Q(K, K.n('ShaderNodeNewGeometry').outputs['Normal'], True))[2]; e = K.n('ShaderNodeEmission'); K.put(e.inputs['Color'], sky); K.put(e.inputs['Strength'], (1.0 - nz) * (.5 * share)); a = K.n('ShaderNodeAddShader'); K.t.links.new(was, a.inputs[0]); K.t.links.new(e.outputs[0], a.inputs[1]); K.t.links.new(a.outputs[0], o.inputs['Surface']); return m
def pushed(scene, bed, file='room_push.npz', wind=(.06, .10, 0.0), col=None):
    """MY HAND PUSHES THE SNOW OFF THE SEAT. push.py has let the grains of this very bed be pushed by this very hand (when the bed or my hand's path changes: film/snow_data.py, film/snow_bed.py, push.py again).
    Here its tables become things to draw: the bed keeps what lies still and closes over the heap; the crust breaks into pieces of its own surface, each carried and turned by itself; every other grain is a lump
    from its first stir on; powder flies where snow is thrown about, goes over an edge or lands"""
    col = col or home(scene, 'snow_sweep'); D = np.load(os.path.join(HERE, file)); me = bed.data; n = len(me.vertices); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co)
    if co.size == D['bed_co'].size and (np.abs(co.reshape(-1, 3) - D['bed_co']).max(1) > 2e-4).mean() < .01: co = D['bed_co'].astype(np.float32).ravel(); me.vertices.foreach_set('co', co); me.update()      # a few points of the edge may settle elsewhere when the bench is rounded differently: back to where the grains were worked out
    if co.reshape(-1, 3).shape != D['bed_co'].shape or np.abs(co.reshape(-1, 3) - D['bed_co']).max() > 2e-4: raise RuntimeError('the bed is not the one push.py knows: run film/snow_bed.py and assets/tea/push.py again')
    f0, F, G = int(D['f0']), len(D['gone']), D['gone']; O = Vector(bed.location); tb = mesh('snow_sweep_table', D['roll'].reshape(-1, 3), None, dict(gone=G.ravel(), loose=D['loose'].ravel(), left=np.zeros(G.size)), (), col); tb.hide_render = True
    m = bed.modifiers['Snow']; was = {i.name: getattr(m.properties.inputs, i.identifier).value for i in m.node_group.interface.items_tree if i.item_type == 'SOCKET' and i.in_out == 'INPUT' and i.name != 'Geometry'}; m.node_group = grow('calm'); [put(bed, 'Snow', k, v) for k, v in was.items() if v is not None]; modify(bed, swept(), 'Sweep', Table=tb, Count=n, First=float(f0), Frames=F); bed.modifiers.move(len(bed.modifiers) - 1, 0); made = [tb]; mt = lit_from_snow(); put(bed, 'Snow', 'Material', mt); [setattr(q, 'material', mt) for q in bed.material_slots]
    def rows(name, P, R, **at): o = mesh(name, P.reshape(-1, 3), None, dict(rot=R.reshape(-1, 4), **{k: np.asarray(v, np.float32).ravel() for k, v in at.items()}), (), col); o.hide_render = True; made.append(o); return o
    # the crust
    x = D['crust_x']; NC = x.shape[1]; t = rows('snow_push_table_crust', x - np.array(O, np.float32), D['crust_r'], on=D['crust_on'], worn=D['crust_worn']); V, A, B = D['crust_v'], D['crust_q'], D['crust_t']; c = bpy.data.meshes.new('snow_push_piece_crust'); c.vertices.add(len(V)); c.vertices.foreach_set('co', V.ravel()); L = np.concatenate([A.ravel(), B.ravel()]); c.loops.add(len(L)); c.loops.foreach_set('vertex_index', L); c.polygons.add(len(A) + len(B)); c.polygons.foreach_set('loop_start', np.concatenate([np.arange(len(A)) * 4, len(A) * 4 + np.arange(len(B)) * 3]).astype(np.int32))
    for a, v in (('tex', D['crust_tex']), ('soft', D['crust_soft']), ('thk', D['crust_thk']), ('has', np.ones(len(V), np.float32)), ('pid', D['crust_pid'].astype(np.float32))): c.attributes.new(a, 'FLOAT_VECTOR' if v.ndim == 2 else 'FLOAT', 'POINT').data.foreach_set('vector' if v.ndim == 2 else 'value', v.astype(np.float32).ravel())
    c.update(calc_edges=True); c.materials.append(mt); ob = bpy.data.objects.new('snow_push_piece_crust', c); ob.location = O; col.objects.link(ob); modify(ob, carry(), 'Carry', Table=t, Count=NC, First=float(f0), Frames=F); made.append(ob)
    # the grains and the hearts of the clods
    x, s = D['lump_x'], D['lump_s']; NL = x.shape[1]; big = s.max(0); r = np.random.RandomState(8); kind = np.where(big < .0031, 0, np.where(big < .0062, 3, 6)) + r.randint(0, 3, NL); t = rows('snow_push_table_lumps', x, D['lump_r'], s=s, kind=np.concatenate([kind, np.zeros(NL * (F - 1))])); ob = mesh('snow_push_piece_lumps', np.array([[0, 0, .4], [.7, 0, .5]]), None, None, (mt,), col); modify(ob, scatter(), 'Scatter', Table=t, Count=NL, First=float(f0), Frames=F, Material=mt); made.append(ob)
    # the powder
    d, q = D['dust'], D['mist']; fl = Flurry(f0, f0 + F + 30, None, 0.0, wind, 4); d = d[r.permutation(len(d))[:34000]]; fl.dust(d[:, 0], d[:, 1:4], d[:, 4:7], size=(.00018, .00046), life=(16, 46)); q = q[r.permutation(len(q))[:420]]
    for f, x_, y_, z_, a, b, e, w in q: fl.cloud(f, (x_, y_, z_), (a, b, e), 1, .010, (.034, .050, .060)[int(w)], (.045, .060, .060)[int(w)], 20, .008, .02)
    return made + fl.run('snow_sweep', col)

# ================================================================================================= THE BENCH IS SET DOWN
FEET = ((-.690, -.203), (.690, -.203), (.690, .214), (-.690, .214))
def ss_(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def floor_at(x, y, default=0.0, names=('snow_path', 'snow_near')):
    """how high the hill's snow stands at a place (its own mesh, when it is in the file)"""
    for n in names:
        o = bpy.data.objects.get(n)
        if o and o.type == 'MESH':
            M = o.matrix_world.inverted(); r = o.ray_cast(M @ Vector((x, y, 3.0)), M.to_3x3() @ Vector((0, 0, -1)))
            if r[0]: return (o.matrix_world @ r[1]).z
    return default
def _legs(scene, f0, f1):
    """where the bench's own feet are, frame by frame (leg_1 .. leg_4 when they are in the scene): (frames, 4, 3)"""
    L = [bpy.data.objects.get(f'leg_{i}') for i in range(1, 5)]
    if not all(L): return None
    side = Aside(scene, L); dg = side.at(f1); lo = []
    for o in L:
        M = np.array(o.evaluated_get(dg).matrix_world); v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); w = v @ M[:3, :3].T + M[:3, 3]; lo.append(np.append(v[w[:, 2] < w[:, 2].min() + .004].mean(0), 1))
    out = [];
    for f in range(f0, f1 + 1): dg = side.at(f); out.append([(np.array(o.evaluated_get(dg).matrix_world) @ p)[:3] for o, p in zip(L, lo)])
    side.close(); return np.array(out)
def set_down(scene, f, feet=None, ground=0.0, radius=.017, late=(0, 1, 3, 4), powder=True, seed=9, col=None):
    """four feet press into the snow: a broken rim comes up round each, crumbs roll off it, a little powder jumps. With the bench's legs in the scene (leg_1 .. leg_4, already
    animated) each foot is watched: its own moment of landing, and every time it is dragged afterwards it pushes its rim along and scrapes. Otherwise feet = [(x, y)] and
    late = the frames each comes after f. powder=False and an early f: only the rims, for the shots that follow"""
    col = col or home(scene, 'snow_set_down'); last = 96; T = _legs(scene, f - 6, f + last) if feet is None else None; feet = feet or (T[-1][:, :2].tolist() if T is not None else FEET); fl = Flurry(f - 7, f + last, None, ground, (.05, .08, 0), seed); r = fl.r; made = []; G0 = ground
    if T is not None and np.ptp(T[:, :, 2], 0).max() < .01: T = None                                  # (the bench is not animated: it lands at f)
    if T is not None: late = [int(np.argmax(T[:, k, 2] < T[:, k, 2].min() + .004)) - 6 for k in range(4)]; late = [q + (k % 2 if len(set(late)) == 1 else 0) for k, q in enumerate(late)]
    for k, ((x, y), lt) in enumerate(zip(feet, late)):
        g = f + lt; ground = floor_at(x, y, G0); at_ = lambda q: T[int(min(max(q - f + 6, 0), len(T) - 1)), k, :2] if T is not None else np.array([x, y])
        nr, na = 22, 72; rr = radius * .55 + (radius * 3.4) * np.linspace(0, 1, nr) ** 1.25; th = np.arange(na) * TAU / na; RR, TH = np.meshgrid(rr, th, indexing='ij'); X, Y = RR * np.cos(TH), RR * np.sin(TH); w = (RR - radius) / (radius * 2.6); lobes = 1 + 1.1 * _n2(np.cos(TH) * 1.7 + k * 7, np.sin(TH) * 1.7, 1.0, 40 + k) + .7 * _n2(X, Y, 95, 50 + k); hh = .0085 * np.clip(lobes, .2, 1.7) * np.exp(-((w - .16) / np.where(w < .16, .13, .34)) ** 2) - .0040 * ss_(.35, .95, w) - .02 * (RR < radius * .98); idx = np.arange(nr * na).reshape(nr, na); a, b = idx[:-1], idx[1:]; F = np.stack([a, b, np.roll(b, -1, 1), np.roll(a, -1, 1)], -1).reshape(-1, 4); out = X / RR, Y / RR
        ob = mesh(f'snow_rim_{k + 1}', np.stack([X, Y, 0 * X - .0045], -1).reshape(-1, 3), F, dict(upv=np.stack([0 * X, 0 * X, np.maximum(hh + .0045, 0)], -1).reshape(-1, 3), lat=np.stack([out[0] * .004 * np.exp(-((w - .3) / .3) ** 2), out[1] * .004 * np.exp(-((w - .3) / .3) ** 2), 0 * X], -1).reshape(-1, 3), lag=np.zeros(nr * na), cd=(3.5e5 * np.exp(-((w - .35) / .4) ** 2)).ravel()), (snow_mat(),), col); p0 = at_(g); ob.location = (p0[0], p0[1], ground); modify(ob, grow(), 'Snow', Material=snow_mat(), Seed=k, Crumb_size=.0009); [put(ob, 'Snow', 'Amount', v, q) for v, q in ((0.0, g - 1), (.8, g), (1.0, g + 2))]; made.append(ob)
        for n, up, spread, sz in ((420, .55, .55, None), (40, .42, .38, 1)):
            t = r.uniform(0, TAU, n); q = r.uniform(.9, 1.5, n) * radius; P = np.stack([p0[0] + np.cos(t) * q, p0[1] + np.sin(t) * q, np.full(n, ground + .004)], 1); s = r.rand(n) ** .8; V = np.stack([np.cos(t) * spread * s * r.uniform(.3, 1, n), np.sin(t) * spread * s * r.uniform(.3, 1, n), up * s * r.uniform(.25, 1, n)], 1)
            fl.lump(g - .5 + r.rand(n) * .8, P, V, .0008 + .0034 * r.rand(n) ** 2) if sz else fl.dust(g - .5 + r.rand(n), P, V, life=(14, 40))
        for t in np.arange(5) * TAU / 5 + k: fl.cloud(g, (p0[0] + math.cos(t) * radius * 1.3, p0[1] + math.sin(t) * radius * 1.3, ground + .006), (math.cos(t) * .34, math.sin(t) * .34, .16), 2, .010, .048, .26, 26, .006)
        if T is None: continue
        for q in range(g + 1, f + last):                                                            # the foot is dragged: it takes its rim with it, and snow is thrown up in front
            a_, b_ = at_(q - 1), at_(q); d = b_ - a_; L = np.linalg.norm(d)
            if L < .0004: continue
            ob.keyframe_insert('location', frame=q - 1); ob.location = (b_[0], b_[1], ground); ob.keyframe_insert('location', frame=q); u = d / L; n = int(min(L * 26000, 130)); t = np.arctan2(u[1], u[0]) + r.normal(size=n) * .7; dr = np.stack([np.cos(t), np.sin(t)], 1); v = min(L * 24, .8) * r.uniform(.3, 1.5, n)
            fl.dust(q - 1 + r.rand(n), np.concatenate([b_ + dr * radius * 1.3, np.full((n, 1), ground + .005)], 1), np.concatenate([dr * v[:, None], (r.rand(n) * .32)[:, None]], 1), life=(12, 34)); m = r.poisson(min(L * 900, 5)); fl.lump(q - 1 + r.rand(m), np.concatenate([b_ + dr[:m] * radius * 1.4, np.full((min(m, n), 1), ground + .006)], 1)[:m], np.concatenate([dr[:m] * v[:m, None] * .9, (.10 + .22 * r.rand(min(m, n)))[:, None]], 1)[:m], .0010 + .0040 * r.rand(min(m, n)) ** 2) if m and n >= m else None
            if L > .003: fl.cloud(q, (b_[0] + u[0] * radius * 1.4, b_[1] + u[1] * radius * 1.4, ground + .008), (u[0] * .25, u[1] * .25, .10), 1, .010, .042, .20, 24, .006)
    return made + (fl.run('snow_set_down', col) if powder else [])

# ================================================================================================= THE TEA
SPOUT = Matrix.Translation((.1200, 0, .0893)) @ Matrix.Rotation(math.radians(-20), 4, 'Y')       # in the teapot's own frame: the lip, x the way the tea leaves it
def spout(M): """the lip's matrix when the teapot stands at M"""; return M @ SPOUT
def pot_at(lip, tilt, yaw=0.0):
    """the teapot's matrix that puts its lip at a point, tipped by `tilt` degrees toward its spout, the spout looking along yaw (0: +X)"""
    return Matrix.Translation(Vector(lip)) @ Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(tilt), 4, 'Y') @ Matrix.Translation(-SPOUT.translation)
def lip_over(cup_matrix, yaw, height=.062, tilt=58.0, speed=.55, aim=(0, 0), depth=.030):
    """where the lip has to be (a world point, for pot_at) so that the stream lands in the middle of the cup: `height` above its rim, the spout looking along yaw"""
    C = Matrix(cup_matrix); a = math.radians(tilt - 20); vx, vz = math.cos(a) * speed, -math.sin(a) * speed; h = height + depth; t = (vz + math.sqrt(vz * vz + 2 * 9.81 * h)) / 9.81; y = math.radians(yaw); p = C @ Vector((aim[0], aim[1], .072)); return Vector((p.x - math.cos(y) * vx * t, p.y - math.sin(y) * vx * t, p.z + height))
def level(tea, v, f=None, interp='LINEAR'):
    """how full the cup is (0 empty: no tea at all; 1 = 9 mm under the rim)"""
    put(tea, 'Tea', 'Level', float(v), f, interp)
LEVEL_Z = lambda v: .0088 + min(max(v, 0), 1) * .0537
@once
def stream_mat(name):
    """tea with the light coming through it"""
    m, K, o = material(name); b = K.n('ShaderNodeBsdfPrincipled'); [K.put(b.inputs[a], v) for a, v in (('Base Color', (.90, .43, .115)), ('Roughness', .015), ('IOR', 1.333), ('Transmission Weight', 1.0))]; m.use_raytrace_refraction = True; m.thickness_mode = 'SPHERE'; K.put(o.inputs['Thickness'], .007); K.t.links.new(b.outputs[0], o.inputs['Surface']); m['flat'] = (.75, .36, .08, 0.); return m
@once
def bubble_mat(name):
    """a bubble on tea: nothing but its rim and the light on it"""
    m, K, o = material(name, True); lw = K.n('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .5; f = Q(K, lw.outputs['Facing']); g = K.n('ShaderNodeBsdfGlossy'); K.put(g.inputs['Color'], (1.0, .93, .82)); K.put(g.inputs['Roughness'], .06); t = K.n('ShaderNodeBsdfTransparent'); K.put(t.inputs['Color'], K.mix((1.0, 1.0, 1.0), (.62, .38, .20), K.ss(.45, 1.0, f))); mx = K.n('ShaderNodeMixShader'); K.put(mx.inputs[0], .10 + K.m('POWER', f, 2.6) * .62); K.t.links.new(t.outputs[0], mx.inputs[1]); K.t.links.new(g.outputs[0], mx.inputs[2]); K.t.links.new(mx.outputs[0], o.inputs['Surface']); m['flat'] = (.8, .6, .4, 0.); return m
@once
def skin(name):
    """a mesh whose every vertex is told where to be, frame by frame, by a table"""
    K, I, out = group(name, [('Geometry', 'g'), ('Table', 'o'), ('Count', 'i', 1), ('First', 'f', 1.0), ('Frames', 'i', 2)], [('Geometry', 'g')]); oi = K.n('GeometryNodeObjectInfo'); K.t.links.new(I['Table'].s, oi.inputs['Object']); T = Q(K, oi.outputs['Geometry']); fr = K.mn(K.mx(K.frame() - I['First'], 0.0), K.mx(I['Frames'] - 1.0001, 0.0)); k = K.m('FLOOR', fr); i0 = k * I['Count'] + K.index()
    g = K.setpos(I['Geometry'], K.mix(K.sample(T, K.pos(), i0, True), K.sample(T, K.pos(), i0 + I['Count'], True), fr - k)); live = K.m('LESS_THAN', K.m('ABSOLUTE', K.frame() - I['First'] - I['Frames'] * .5), I['Frames'] * .5); g = K.do('GeometryNodeDeleteGeometry', None, 'Geometry', Geometry=g, Selection=K.do('FunctionNodeCompare', dict(data_type='FLOAT', operation='LESS_THAN'), 'Result', A=live, B=.5)); out('Geometry', K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=g)); return K.t
# the channel behind the lip (mm along the spout, 0 = the lip): how high the tea's lower and upper face lie over the lip's own line, and half its width (measured in the potter's mesh)
MOUTH = np.array([(-22, -6.4, .9, 3.0), (-20, -4.9, 1.5, 3.2), (-18, -3.5, 1.9, 3.3), (-16, -2.3, 2.1, 3.4), (-14, -1.4, 2.2, 3.5), (-12, -.7, 2.2, 3.7), (-10, -.4, 2.1, 3.9), (-8, -1.0, 2.0, 4.1), (-6, -1.4, 1.9, 4.2), (-4, -1.4, 1.75, 4.1), (-2, -1.4, 1.6, 3.8), (0, -1.45, 1.4, 3.4)])
def pour(scene, spout_matrix_fn, cup, f0, f1, tea=None, from_level=0.0, to_level=.80, speed=.55, radius=.0034, drips=3, seed=2, col=None):
    """TEA FROM A SPOUT INTO A CUP. spout_matrix_fn(frame) -> the lip's matrix (snowon.spout(the teapot's matrix)); it leaves along x. It starts at f0, runs, thins from f1 - 12, breaks into beads
    at f1 and drips; the level in the cup rises (it is keyed here), rings run out from where it lands"""
    bpy.context.view_layer.update(); col = col or home(scene, 'tea_pour'); tea = tea or next((c for c in cup.children if c.name.startswith('tea')), None); r = np.random.RandomState(seed); FF = f1 + 40; fs = np.arange(f0 - 2, FF + 1); g = np.array([0, 0, -9.81]); cm = {}
    side = Aside(scene, [cup])
    for f in fs: cm[int(f)] = np.array(side.matrix(cup, int(f)))
    side.close()
    lm = {}; lip = lambda f: lm[f] if f in lm else lm.setdefault(f, np.array(spout_matrix_fn(f))); LM = lambda t: (lambda a, u: lip(a) * (1 - u) + lip(a + 1) * u if u > 1e-6 else lip(a))(int(math.floor(t)), t % 1); CM = lambda t: cm[int(min(max(round(t), f0 - 2), FF))]
    span = f1 - f0; flow = lambda t: np.clip((t - f0) / 5, 0, 1) ** .6 * np.clip((f1 + 1.5 - t) / 14, 0, 1) ** .75 * (1 + .05 * math.sin(t * .9)) if f0 <= t <= f1 + 1.5 else 0.0; lev = lambda t: from_level + (to_level - from_level) * np.clip((t - f0 - 3) / (span - 1), 0, 1) ** .94
    def parcel(te, a):                                                                               # where the tea that left at te (frame) is, a seconds later; its speed
        M = LM(te); v = M[:3, 0] / np.linalg.norm(M[:3, 0]) * speed * (.55 + .45 * flow(te) ** .5); return M[:3, 3] + v * a + g * max(a, 0.0) ** 2 / 2, v + g * max(a, 0.0)
    nr, ns = 96, 22; T = np.zeros((len(fs), nr * ns, 3)); land = {}
    for k, f in enumerate(fs):
        C = CM(f); Ci = np.linalg.inv(C); zl = LEVEL_Z(lev(f)) - .0012; A_ = np.linspace(0, .40, 161); done_ = lambda p: (lambda q: q[2] < zl or (q[2] < .066 and math.hypot(q[0], q[1]) > .0325))(Ci @ np.array([*p, 1])); amax = next((a for a in A_ if done_(parcel(f - a * 24, a)[0])), .40); lo, hi = (-.0215 / max(.05, float(np.linalg.norm(parcel(f, 0.0)[1]))) if f <= f1 + 1 else max(0.0, (f - (f1 + 1.5)) / 24)), min(amax, (f - f0) / 24)
        if hi - lo < .003: T[k] = LM(min(f, f1))[:3, 3] - np.array([0, 0, .3]) if f < f0 else np.array([C[0, 3], C[1, 3], C[2, 3] + .02]); continue
        a = lo + (hi - lo) * np.linspace(0, 1, nr); pv = [parcel(f - x * 24, x) for x in a]; P = np.array([p for p, _ in pv]); V = np.array([v for _, v in pv]); sp = np.linalg.norm(V, axis=1); q = np.array([flow(f - x * 24) for x in a]); R = radius * np.sqrt(np.maximum(q, 0) * speed / sp) * 1.05; u = np.linspace(0, 1, nr)
        if hi < amax - 1e-4: tip = (hi - a) * sp; R = np.minimum(R * (1 + .55 * np.exp(-(tip / .006) ** 2)), np.sqrt(np.maximum(tip * (2 * radius * 1.3) - 0 * tip, 0)) * 1.0 + 1e-6)                    # the head of the stream is a drop
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); neck = np.clip((f - a * 24 - (f1 - 7)) / 9, 0, 1) ** 1.4; tq = f / 24 - a; ph = s / .0165 * TAU + 1.5 * np.sin(tq * 61) + 1.1 * np.sin(tq * 97 + 2) - (f - f0) * 1.7; R = R * np.maximum(1 + neck * (1.0 + .45 * np.sin(tq * 43 + 1)) * np.cos(ph), .0) ** .8 * (1 + .30 * neck * np.sin(tq * 29))                     # the last of it pinches into beads
        if lo > 0: R = R * np.clip((a - lo) * sp / .010, 0, 1) ** .5
        T_ = V / sp[:, None]; e1 = np.cross(T_, np.array([0, 0, 1.0]) + 1e-3); e1 /= np.linalg.norm(e1, axis=1, keepdims=True); e2 = np.cross(T_, e1); ap = np.maximum(a, 0); eps = .80 * np.exp(-ap / .040) + .26 * np.cos(ap * 78.0 + .6) * np.exp(-ap / .13); tw = .12 + ap * 10.0 + .20 * math.sin(f * .33) * ap / .05; th = np.arange(ns) * TAU / ns
        ca, sa = np.cos(th)[None], np.sin(th)[None]; ea, eb = np.exp(eps)[:, None], np.exp(-eps)[:, None]; te = f / 24 - a; rid = 1 + (.075 * np.cos(3 * th[None] + te[:, None] * 31 + 2 * a[:, None] * 20) + .055 * np.cos(5 * th[None] - te[:, None] * 47)) * np.clip(a[:, None] / .02, 0, 1); wide = np.minimum(ea * R[:, None], .0034 + .012 * ap[:, None]); x, y = ca * wide * rid, sa * eb * R[:, None] * rid; tw = tw * np.clip(ap / .02, 0, 1); ct, st = np.cos(tw)[:, None], np.sin(tw)[:, None]; x, y = x * ct - y * st, x * st + y * ct
        s_ = np.clip(np.where(a < 0, a * sp, 0.0) * 1000, -22, 0); full = np.clip(q, 0, 1) ** .45; m0, m1, m2 = (np.interp(s_, MOUTH[:, 0], MOUTH[:, i]) * .001 for i in (1, 2, 3)); m1 = m0 + (m1 - m0) * full; k_ = np.exp(-ap / .006)[:, None] * (lo < 0); x = x * (1 - k_) + ca * (m2 * full ** .5)[:, None] * k_; y = y * (1 - k_) + (-(m0 + m1) / 2)[:, None] * k_ + sa * ((m1 - m0) / 2)[:, None] * k_                     # (y runs downward)
        T[k] = (P[:, None] + e1[:, None] * x[..., None] + e2[:, None] * y[..., None]).reshape(-1, 3)
        if hi >= amax - 1e-4: q_ = np.linalg.inv(C) @ np.array([*P[-1], 1]); land[int(f)] = (q_[0], q_[1], float(q[-1]))
    idx = np.arange(nr * ns).reshape(nr, ns); a, b = idx[:-1], idx[1:]; F = np.stack([a, np.roll(a, -1, 1), np.roll(b, -1, 1), b], -1).reshape(-1, 4); tb = mesh('tea_stream_table', T.reshape(-1, 3), None, None, (), col); tb.hide_render = True; ob = mesh('tea_stream', T[len(fs) // 2], F, None, (stream_mat(),), col); modify(ob, skin(), 'Skin', Table=tb, Count=nr * ns, First=float(fs[0]), Frames=len(fs)); made = [ob, tb]
    # the drips: each swells at the lip, lets go, falls
    D = []; t = f1 + 4.2
    def fling(t):
        """the last drops still have a little of the stream's way on them: enough to fall into the cup, if the lip is near enough"""
        M, C = LM(t), CM(t); h = M[2, 3] - (C @ np.array([0, 0, LEVEL_Z(to_level), 1]))[2]; x = M[:2, 0] / (np.linalg.norm(M[:2, 0]) + 1e-9); d = C[:2, 3] - M[:2, 3]; T_ = math.sqrt(max(2 * h / 9.81, 1e-4)); v = min(max((d @ x - .008) / T_, 0), .45); miss = np.linalg.norm(d - x * v * T_); return np.array([x[0] * v, x[1] * v, 0]) if h > .01 and miss < .026 else None
    for i in range(drips): v = fling(t); D += [(t, .0023 - .00028 * i, v)] if v is not None else []; t += 4.2 + 3.0 * i
    drips = len(D)
    P_, S_ = np.zeros((len(fs), max(drips, 1), 3)), np.zeros((len(fs), max(drips, 1))); hits = []
    for i, (go, rad, vd) in enumerate(D):
        for k, f in enumerate(fs):
            M = LM(min(max(f, f0), FF - 1))
            if f <= go: P_[k, i] = M[:3, 3] - np.array([0, 0, rad * .7 * np.clip((f - go + 7) / 7, 0, 1)]); S_[k, i] = rad * np.clip((f - go + 7) / 7, 0, 1) ** .5 if f > f1 - 1 else 0; continue
            a = (f - go) / 24; p = LM(go)[:3, 3] + vd * a + g * a * a / 2 + np.array([0, 0, -rad * .7]); z = (CM(f) @ np.array([0, 0, LEVEL_Z(to_level), 1]))[2]
            if p[2] < z: P_[k, i] = [p[0], p[1], z - .01]; S_[k, i] = 0; hits.append((i, f, p)) if not any(h[0] == i for h in hits) else None
            else: P_[k, i] = p; S_[k, i] = rad
    if drips: made.append(table('tea_drops', int(fs[0]), P_, S_, 'drop', None, col))
    # bubbles, thrown up where it lands, drifting to the wall and going out one by one
    if land:
        nb = 34; F_ = len(fs) + 40; fb = fs[0] + np.arange(F_); B_, Q_ = np.zeros((F_, nb, 3)), np.zeros((F_, nb))
        for i in range(nb):
            b0 = r.uniform(f0 + 6, f1 + 2); b1 = b0 + r.uniform(8, 46) * (1 + .9 * (i % 5 == 0)); an = r.uniform(0, TAU); far = r.uniform(.013, .031); rad = .0005 + .0019 * r.rand() ** 2.2; k0 = land.get(int(b0)) or list(land.values())[-1]
            for k, f in enumerate(fb): u = np.clip((f - b0) / 16, 0, 1); u = 1 - (1 - u) ** 2; an2 = an + .25 * u + .004 * (f - b0); q = np.array([k0[0] * (1 - u) + math.cos(an2) * far * (.25 + .75 * u), k0[1] * (1 - u) + math.sin(an2) * far * (.25 + .75 * u), LEVEL_Z(lev(f) if f <= f1 else to_level) + .0002 + .0011 * max(0, u - .75) * 4 * (far > .028), 1]); B_[k, i] = (CM(f) @ q)[:3]; Q_[k, i] = rad * np.clip((f - b0 + 1) / 2, 0, 1) if b0 <= f <= b1 else 0
        bo = table('tea_bubbles', int(fs[0]), B_, Q_, 'bubble', None, col); bo.visible_shadow = False; made.append(bo)
    if tea:
        for f in range(f0, f1 + 1, 3): level(tea, lev(f), f)
        level(tea, to_level, f1 + 1); last = None
        for f, (x, y, q) in sorted(land.items()):
            if f % 2 == 0 or last is None: put(tea, 'Tea', 'Drop X', float(x), f); put(tea, 'Tea', 'Drop Y', float(y), f); put(tea, 'Tea', 'Ripple', .0010 * min(1, q + .15), f); last = f
        put(tea, 'Tea', 'Ripple', 0.0, f0); rp = [(f1 + 3, .0008), (f1 + 9, .00018)]
        for i, f, p in hits: rp += [(f - 1, .00008), (f, .0009), (f + 5, .0003), (f + 11, .00006)]
        end = 0
        for f, v in sorted(rp): put(tea, 'Tea', 'Ripple', v, f); end = f
        put(tea, 'Tea', 'Ripple', 0.0, end + 26)
    return made

def seat_z(x, y, default=.4455):
    """how high the wood of the bench's seat stands at a place"""
    O = [bpy.data.objects[n] for n in ('seat_ash', 'seat_walnut') if n in bpy.data.objects]
    if not O: return default
    bpy.context.view_layer.update(); h = bvh_of(*tris_of(O)).ray_cast(Vector((x, y, .7)), Vector((0, 0, -1)), .5); return h[0].z if h[0] is not None else default
def tea_set(scene, f0, f1, cup=None, pot=(.13, .06, 205), other=None, full=.8, hot=1.0):
    """THE TEA THINGS IN A SHOT: brings the collection TEA in from tea.blend and stands it on the bench. cup: a function f -> matrix (or a matrix) for cup_1, the one I hold; pot, other: (x, y, yaw in
    degrees) on the seat, or a function f -> matrix, or None (left out). Fills the cups, and steams them and the spout from f0 to f1. -> {'teapot', 'teapot_lid', 'cup_1', 'tea_1', 'cup_2', 'tea_2'}"""
    if 'TEA' not in bpy.data.collections:
        with bpy.data.libraries.load(os.path.join(HERE, 'tea.blend')) as (a, b): b.collections = ['TEA']
    c = bpy.data.collections['TEA']; O = {o.name.split('.')[0]: o for o in c.objects}
    if c.name not in [k.name for k in scene.collection.children_recursive]: scene.collection.children.link(c)
    def stand(o, at_):
        for q in [o] + list(o.children): q.hide_render = q.hide_viewport = at_ is None
        if at_ is None: return
        if callable(at_):
            o.rotation_mode = 'QUATERNION'; prev = None
            for f in range(f0, f1 + 1):
                l, q, _ = Matrix(at_(f)).decompose()
                if prev and prev.dot(q) < 0: q.negate()
                prev = q; o.location, o.rotation_quaternion = l, q; o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f)
        else: o.rotation_mode = 'XYZ'; M = at_ if isinstance(at_, Matrix) else Matrix.Translation((at_[0], at_[1], seat_z(at_[0], at_[1]) + .0004)) @ Matrix.Rotation(math.radians(at_[2]), 4, 'Z'); o.location, o.rotation_euler = M.to_translation(), M.to_euler()
    stand(O['teapot'], pot); stand(O['cup_1'], cup); stand(O['cup_2'], other); bpy.context.view_layer.update(); [level(O[t], full) for t in ('tea_1', 'tea_2')]
    if hot:
        if cup is not None: steam(scene, O['cup_1'], f0, f1, hot)
        if other is not None: steam(scene, O['cup_2'], f0, f1, hot * .85)
        if pot is not None: steam(scene, (lambda f, P=(pot if callable(pot) else None): spout(Matrix(P(f)) if P else O['teapot'].matrix_world.copy())), f0, f1, hot * .55, width=.007)
    return O

# ================================================================================================= STEAM, AND BREATH
@once
def wisps(name, steps=14):
    """sheets of steam as streak surfaces: every point left the source `age` ago and has been carried since by rising, gathering, turning air"""
    K, I, out = group(name + f'_{steps}' if False else name, [('Geometry', 'g'), ('Trail', 'o'), ('Count', 'i', 2), ('First', 'f', 1.0), ('Strength', 'f', 1.0), ('Width', 'f', .03), ('Life', 'f', 2.1), ('Rise', 'f', .15), ('Wind', 'v', (.012, .02, 0)), ('Seed', 'f', 0.0), ('Material', 'm'), ('Spread', 'f', 0.0)], [('Geometry', 'g')])
    u, v, s = K.attr('u'), K.attr('v'), K.attr('s'); age = v * I['Life']; te = K.frame() - age * 24.0; oi = K.n('GeometryNodeObjectInfo', transform_space='ORIGINAL'); K.t.links.new(I['Trail'].s, oi.inputs['Object']); T = Q(K, oi.outputs['Geometry']); x = K.mn(K.mx(te - I['First'], 0.0), I['Count'] - 1.001); k = K.m('FLOOR', x); src = K.mix(K.sample(T, K.pos(), k, True), K.sample(T, K.pos(), k + 1.0, True), x - k); on = K.mix(K.sample(T, K.attr('on'), k), K.sample(T, K.attr('on'), k + 1.0), x - k)
    ts = te / 24.0; an = s * 2.4 + I['Seed'] + K.m('SINE', ts * .55 + s * 1.9) * 1.1 + ts * .10; lx = (u - .5) * 1.75; ly = (K.noise(K.xyz(u * 2.2, ts * .9, s * 5.0 + I['Seed']), 1.0, 2.0) - .5) * 1.5; ca, sa = K.m('COSINE', an), K.m('SINE', an); p0 = src + K.xyz(lx * ca - ly * sa, lx * sa + ly * ca, 0.0) * I['Width']
    g = K.store(I['Geometry'], 'src', src, 'FLOAT_VECTOR'); g = K.store(g, 'on_', on); g = K.setpos(g, p0); dt = age / float(steps); g = K.store(g, 'dt', dt); g = K.store(g, 'te', ts)
    ri, ro = K.n('GeometryNodeRepeatInput'), K.n('GeometryNodeRepeatOutput'); ri.pair_with_output(ro); K.put(ri.inputs['Iterations'], steps); K.put(ri.inputs['Geometry'], g); it = Q(K, ri.outputs['Iteration']); gg = Q(K, ri.outputs['Geometry']); p = K.pos(); c = K.attr('src', True); d = p - c; dx, dy, h = K.sep(d); D = K.attr('dt'); tm = K.attr('te') + D * it; W = I['Width']; hh = h / W
    rise = I['Rise'] * (.55 + .75 * (1.0 - K.exp(h * -18.0))); pull = K.exp(h * -14.0) * 1.9; fld = K.xyz(0.0, 0.0, tm * I['Rise'] * -.80); q = p + fld + K.xyz(I['Seed'] * 3.0, 0.0, I['Seed'])
    E_ = K.mx(W, .022); qe = K.vm('SCALE', q, scale=1.0 / E_); n1 = K.noise(qe, .40, 0.0, .5, color=True) - (.5, .5, .5); n2 = K.noise(qe, .95, 0.0, .5, color=True) - (.5, .5, .5); A = I['Rise'] * K.ss(-.1, 5.0, h / E_); vel = K.xyz(dx * pull * -1.0, dy * pull * -1.0, rise) + K.vm('MULTIPLY', n1, (1.0, 1.0, .35)) * A * 3.4 + K.vm('MULTIPLY', n2, (1.0, 1.0, .30)) * A * 1.5 + I['Wind'] * K.ss(0.0, .10, h) + K.xyz(dx, dy, 0.0) * (I['Spread'] * K.ss(.03, .16, h))
    K.t.links.new(K.setpos(gg, p + vel * D).s, ro.inputs['Geometry']); g = Q(K, ro.outputs['Geometry']); o = I['Strength'] * K.attr('on_') * K.ss(0.0, .10, v) * K.m('POWER', K.ss(1.0, .18, v), 1.3) * .15
    g = K.store(K.store(K.store(K.store(K.store(g, 'o_', o), 'u_', u), 'v_', te / 24.0 * -1.0), 's_', s + I['Seed']), 'a_', v); out('Geometry', K.mat(K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=g), I['Material'])); return K.t
def _track(src, frames, offset, scene):
    side = None if callable(src) else Aside(scene, [src]); out = [(Matrix(src(f)) if side is None else side.matrix(src, int(f))) @ Vector(offset) for f in frames]
    if side: side.close()
    return np.array([tuple(p) for p in out])
def steam(scene, source, f0, f1, strength=1.0, width=None, offset=None, sheets=3, life=2.1, rise=.15, wind=(.012, .02, 0.0), seed=None, col=None, spread=0.0):
    """STEAM off a hot thing in cold air, f0..f1 (already standing at f0, gone soon after f1): thin sheets that rise, gather, curl and vanish. source: an object or a function frame -> matrix;
    for a cup it leaves from the tea's face, for the spout pass snowon.spout and width=.007. strength may be a number or a list of (frame, value); spread: how fast it widens above the cup (1/s, 0: it gathers and stays a ribbon)"""
    col = col or home(scene, 'steam'); cup = not callable(source) and source.name.startswith('cup'); offset = offset or ((0, 0, .058) if cup else (0, 0, 0)); width = width or (.030 if cup else .02); seed = seed if seed is not None else (sum(map(ord, getattr(source, 'name', 'f'))) % 17) * 1.31; pre = int(life * 24) + 2; fr = np.arange(f0 - pre, f1 + 2); C = _track(source, fr, offset, scene); st = strength if isinstance(strength, (list, tuple)) else [(f0, 1.0), (f1, 1.0)]; on = np.interp(fr, [a for a, _ in st], [b for _, b in st]) * (fr <= f1)
    tr = mesh('steam_trail', C, None, dict(on=on), (), col); tr.hide_render = True; nu, nv = 52, 120; U, V, Sh = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv) ** 1.15, np.arange(sheets), indexing='ij'); idx = np.arange(U.size).reshape(U.shape); a, b, c, d = idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]; F = np.stack([a, b, c, d], -1).reshape(-1, 4); mt = air_mat('sheet')
    ob = mesh('steam_' + getattr(source, 'name', 'spout'), np.stack([U * .1, V * .2, Sh * .02], -1).reshape(-1, 3), F, dict(u=U.ravel(), v=V.ravel(), s=Sh.ravel().astype(float)), (mt,), col); modify(ob, wisps(), 'Steam', Trail=tr, Count=len(fr), First=float(fr[0]), Strength=1.0 if strength is st else float(strength), Width=width, Life=life, Rise=rise, Wind=wind, Seed=float(seed), Material=mt, Spread=float(spread)); ob.visible_shadow = False
    [setattr(ob, 'hide_render', v) or ob.keyframe_insert('hide_render', frame=q) for v, q in ((True, f0 - 1), (False, f0), (True, f1 + pre))]; return ob
def breath(scene, matrix_fn, frames, strength=1.0, seed=6, col=None):
    """a small puff of breath at each of `frames`. matrix_fn(frame) -> the mouth's matrix, x the way the breath goes"""
    col = col or home(scene, 'breath'); frames = [frames] if isinstance(frames, (int, float)) else list(frames); r = np.random.RandomState(seed); f0, f1 = int(min(frames)), int(max(frames)) + 58; J = []
    for f in frames:
        for i in range(30): t = f + 11 * r.rand() ** 1.3; M = np.array(matrix_fn(t)); J.append((t, M[:3, 3] + r.normal(size=3) * .004, M[:3, 0] * r.uniform(.35, .75) + r.normal(size=3) * .07, r.uniform(.010, .016), r.uniform(.045, .095), .20 * strength * r.uniform(.6, 1.3), r.uniform(26, 46)))
    n, F = len(J), f1 - f0 + 1; T, S, O = np.zeros((F, n, 3)), np.zeros((F, n)), np.zeros((F, n)); fr = f0 + np.arange(F)
    for j, (t, p, v, r0, r1, o, life) in enumerate(J): a = np.clip(fr - t, 0, None) / 24; tau = .20; T[:, j] = p + v * (tau * (1 - np.exp(-a / tau)))[:, None] + np.array([.03, .04, .055]) * a[:, None] + (np.sin(a * 3 + j) * a * .015)[:, None] * r.normal(size=3); u = np.clip(a * 24 / life, 0, 1); S[:, j] = np.where(fr >= t, r0 + (r1 - r0) * (1 - np.exp(-u * 2.6)), 0); O[:, j] = o * np.clip(a * 24 / 2.5, 0, 1) * (1 - u) ** 1.5
    return table('breath', f0, T, S, 'mist', dict(o=O), col)
