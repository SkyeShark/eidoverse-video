"""drift.py: points that fall, sway and begin again on the scene's own time: snow outside, dust in the lamp's light"""
import bpy
import numpy as np


def snowfall(name, lo, hi, n, seed, m, c, speed=0.75, flake=0.0026, sway=0.10, wind=0.10, subdiv=2):
    """points that fall, sway and begin again, a flake on each; time is the scene's own"""
    g = np.random.default_rng(seed)
    lo, hi = np.array(lo, float), np.array(hi, float)
    P = lo + (hi - lo) * g.random((n, 3))
    me = bpy.data.meshes.new(name)
    me.vertices.add(n)
    me.vertices.foreach_set('co', P.astype(np.float32).ravel())
    a = me.attributes.new('rnd', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', g.random((n, 3)).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me)
    c.objects.link(o)
    ng = bpy.data.node_groups.new(name, 'GeometryNodeTree')
    it = ng.interface
    it.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    it.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    sp = it.new_socket('speed', in_out='INPUT', socket_type='NodeSocketFloat')
    sp.default_value = speed
    fs = it.new_socket('flake', in_out='INPUT', socket_type='NodeSocketFloat')
    fs.default_value = flake
    N, Lk = ng.nodes, ng.links
    gi, go = N.new('NodeGroupInput'), N.new('NodeGroupOutput')

    def math_(op, a_, b_=None):
        x = N.new('ShaderNodeMath')
        x.operation = op
        for i, v in enumerate((a_, b_)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                x.inputs[i].default_value = v
            else:
                Lk.new(v, x.inputs[i])
        return x.outputs[0]
    tm = N.new('GeometryNodeInputSceneTime').outputs['Seconds']
    at = N.new('GeometryNodeInputNamedAttribute')
    at.data_type = 'FLOAT_VECTOR'
    at.inputs[0].default_value = 'rnd'
    ra = N.new('ShaderNodeSeparateXYZ')
    Lk.new(next(s for s in at.outputs if s.enabled and s.type == 'VECTOR'), ra.inputs[0])
    ps = N.new('GeometryNodeInputPosition')
    px = N.new('ShaderNodeSeparateXYZ')
    Lk.new(ps.outputs[0], px.inputs[0])
    r1, r2, r3 = ra.outputs
    v = math_('MULTIPLY', gi.outputs['speed'], math_('ADD', 0.65, math_('MULTIPLY', r1, 0.7)))
    H = float(hi[2] - lo[2])
    z = math_('ADD', float(lo[2]), math_('FLOORED_MODULO', math_('SUBTRACT', math_('SUBTRACT', px.outputs[2], float(lo[2])), math_('MULTIPLY', tm, v)), H))
    ph = math_('MULTIPLY', r2, 6.2831)
    sway_ = math_('MULTIPLY', math_('SINE', math_('ADD', math_('MULTIPLY', tm, math_('ADD', 0.7, r3)), ph)), sway)
    sway2 = math_('MULTIPLY', math_('SINE', math_('ADD', math_('MULTIPLY', tm, math_('ADD', 0.5, r1)), math_('MULTIPLY', ph, 1.7))), sway * 0.8)
    Lx = float(hi[0] - lo[0])
    x = math_('ADD', float(lo[0]), math_('FLOORED_MODULO', math_('ADD', math_('SUBTRACT', px.outputs[0], float(lo[0])), math_('ADD', math_('MULTIPLY', tm, wind), sway_)), Lx))
    cb = N.new('ShaderNodeCombineXYZ')
    Lk.new(x, cb.inputs[0])
    Lk.new(math_('ADD', px.outputs[1], sway2), cb.inputs[1])
    Lk.new(z, cb.inputs[2])
    st = N.new('GeometryNodeSetPosition')
    Lk.new(gi.outputs[0], st.inputs['Geometry'])
    Lk.new(cb.outputs[0], st.inputs['Position'])
    ic = N.new('GeometryNodeMeshIcoSphere')
    ic.inputs['Radius'].default_value = 1.0
    ic.inputs['Subdivisions'].default_value = subdiv
    sm = N.new('GeometryNodeSetMaterial')
    Lk.new(ic.outputs[0], sm.inputs['Geometry'])
    sm.inputs['Material'].default_value = m
    sh = N.new('GeometryNodeSetShadeSmooth')
    Lk.new(sm.outputs[0], sh.inputs[0])
    ip = N.new('GeometryNodeInstanceOnPoints')
    Lk.new(st.outputs[0], ip.inputs['Points'])
    Lk.new(sh.outputs[0], ip.inputs['Instance'])
    Lk.new(math_('MULTIPLY', gi.outputs['flake'], math_('ADD', 0.45, math_('MULTIPLY', math_('POWER', r3, 2.0), 1.3))), ip.inputs['Scale'])
    Lk.new(ip.outputs[0], go.inputs[0])
    md = o.modifiers.new('snowfall', 'NODES')
    md.node_group = ng
    o.visible_shadow = False
    o.hide_probe_volume = True
    return o
