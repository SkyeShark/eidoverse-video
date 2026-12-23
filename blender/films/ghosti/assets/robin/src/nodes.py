"""a few lines that make node trees readable: N(tree) builds nodes, links by socket name or index"""
import bpy


class N:
    def __init__(s, nt, clear=True):
        s.nt = nt
        if clear: nt.nodes.clear()

    def __call__(s, kind, inputs=None, **props):
        n = s.nt.nodes.new(kind)
        for k, v in props.items(): setattr(n, k, v)
        for k, v in (inputs or {}).items(): s.put(n, k, v)
        return n

    def put(s, n, k, v):
        sk = n.inputs[k] if isinstance(k, int) else next(i for i in n.inputs if i.name == k and i.enabled)
        if isinstance(v, bpy.types.Node): v = next(o for o in v.outputs if o.enabled)
        if isinstance(v, bpy.types.NodeSocket): s.nt.links.new(v, sk)
        elif hasattr(v, '__len__') and not isinstance(v, str) and len(v) == 3 and sk.type == 'RGBA': sk.default_value = (*v, 1.0)
        else: sk.default_value = v

    # ---- arithmetic (shader and geometry trees alike)
    def m(s, op, a, b=None, c=None, clamp=False):
        n = s.nt.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b, c)):
            if v is not None: s.put(n, i, v)
        return n.outputs[0]

    def v(s, op, a, b=None, scale=None):
        n = s.nt.nodes.new('ShaderNodeVectorMath'); n.operation = op; s.put(n, 0, a)
        if b is not None: s.put(n, 1, b)
        if scale is not None: s.put(n, 'Scale', scale)
        return n.outputs['Value'] if op in ('DOT_PRODUCT', 'LENGTH', 'DISTANCE') else n.outputs['Vector']

    def step(s, a, b, x):
        n = s.nt.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.put(n, 0, x); s.put(n, 1, a); s.put(n, 2, b); return n.outputs[0]

    def mix(s, f, a, b, kind='RGBA', blend='MIX'):
        n = s.nt.nodes.new('ShaderNodeMix'); n.data_type = kind; n.blend_type = blend if kind == 'RGBA' else 'MIX'
        i = {'FLOAT': (0, 2, 3, 0), 'VECTOR': (0, 4, 5, 1), 'RGBA': (0, 6, 7, 2)}[kind]; s.put(n, i[0], f); s.put(n, i[1], a); s.put(n, i[2], b); return n.outputs[i[3]]

    def xyz(s, v):
        n = s.nt.nodes.new('ShaderNodeSeparateXYZ'); s.put(n, 0, v); return n.outputs

    def noise(s, vec, scale, detail=2.0, rough=.5, w=None, dim='3D'):
        n = s.nt.nodes.new('ShaderNodeTexNoise'); n.noise_dimensions = dim
        if vec is not None: s.put(n, 'Vector', vec)
        if w is not None: s.put(n, 'W', w)
        s.put(n, 'Scale', scale); s.put(n, 'Detail', detail); s.put(n, 'Roughness', rough); return n.outputs[0]

    def attr(s, name, out='Vector'):
        n = s.nt.nodes.new('ShaderNodeAttribute'); n.attribute_name = name; return n.outputs[out]
