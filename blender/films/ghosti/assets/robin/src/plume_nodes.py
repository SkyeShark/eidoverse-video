"""GEOMETRY NODES for the plumage: every barb rides on the triangle of skin its feather is rooted in, and the feather
turns about its root with the rig's controls (ctl_fluff lays it flat, ctl_ruffle sets it on end)."""
import bpy
from nodes import N


def attach(plum, body, rig):
    ng = bpy.data.node_groups.new('robin_plumage', 'GeometryNodeTree'); I = ng.interface
    I.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry'); d = I.new_socket('Density', in_out='INPUT', socket_type='NodeSocketFloat'); d.default_value = 1.0; d.min_value, d.max_value = 0, 1
    I.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry'); n = N(ng); gi, go = n('NodeGroupInput'), n('NodeGroupOutput')
    def A(name, kind='FLOAT_VECTOR'): return n('GeometryNodeInputNamedAttribute', {'Name': name}, data_type=kind).outputs[0]
    def ctl(b):
        i = n('GeometryNodeBoneInfo', {'Armature': rig, 'Bone Name': b}); t = n('FunctionNodeSeparateTransform', {0: i.outputs['Local Pose']}); return n.m('MULTIPLY', n.xyz(t.outputs['Translation'])[1], 100.0)
    ob = n('GeometryNodeObjectInfo', {'Object': body}, transform_space='RELATIVE').outputs['Geometry']; pos = n('GeometryNodeInputPosition').outputs[0]
    p = [n('GeometryNodeSampleIndex', {'Geometry': ob, 'Value': pos, 'Index': A(f'i{k}', 'INT')}, data_type='FLOAT_VECTOR', domain='POINT').outputs[0] for k in range(3)]
    w, t = n.xyz(A('wb')), n.xyz(A('tc')); amp = n.xyz(A('amp'))
    P1 = n.v('ADD', n.v('ADD', n.v('SCALE', p[0], scale=w[0]), n.v('SCALE', p[1], scale=w[1])), n.v('SCALE', p[2], scale=w[2])); e1, e2 = n.v('SUBTRACT', p[1], p[0]), n.v('SUBTRACT', p[2], p[0])
    N1 = n.v('NORMALIZE', n.v('CROSS_PRODUCT', e1, e2)); T1 = n.v('NORMALIZE', n.v('ADD', n.v('SCALE', e1, scale=t[0]), n.v('SCALE', e2, scale=t[1])))
    axes = lambda z, x: n('FunctionNodeAxesToRotation', {'Primary Axis': z, 'Secondary Axis': x}, primary_axis='Z', secondary_axis='X').outputs[0]
    # the feather's own turn: flat when sleek, up when ruffled, with a flutter that differs from feather to feather
    fl, ru = ctl('ctl_fluff'), ctl('ctl_ruffle'); tm = n('GeometryNodeInputSceneTime').outputs['Seconds']
    nz = n.noise(A('P0'), 240.0, 1.0, .5, w=n.m('MULTIPLY', tm, 11.0), dim='4D'); wob = n.m('MULTIPLY', n.m('SUBTRACT', nz, .5), 1.6)
    an = n.m('ADD', n.m('MULTIPLY', n.m('MULTIPLY', fl, amp[0]), -.17), n.m('MULTIPLY', n.m('MULTIPLY', ru, amp[1]), n.m('ADD', .42, wob)))
    turn = n('FunctionNodeAxisAngleToRotation', {'Axis': (0, 1, 0), 'Angle': n.m('MULTIPLY', an, -1.0)}).outputs[0]
    rot = lambda a, b: n('FunctionNodeRotateRotation', {0: a, 1: b}, rotation_space='LOCAL').outputs[0]
    R = rot(rot(axes(N1, T1), turn), n('FunctionNodeInvertRotation', {0: axes(A('N0'), A('T0'))}).outputs[0])
    dl = n('GeometryNodeDeleteGeometry', {'Geometry': gi.outputs[0], 'Selection': n('FunctionNodeCompare', {0: A('pick', 'FLOAT'), 1: gi.outputs[1]}, data_type='FLOAT', operation='GREATER_THAN').outputs[0]}, domain='CURVE')
    st = lambda g, name, val, kind, dom: n('GeometryNodeStoreNamedAttribute', {'Geometry': g, 'Name': name, 'Value': val}, data_type=kind, domain=dom).outputs[0]
    g = st(dl, 'p1', P1, 'FLOAT_VECTOR', 'CURVE'); g = st(g, 'bn', N1, 'FLOAT_VECTOR', 'CURVE'); g = st(g, 'rt', R, 'QUATERNION', 'CURVE'); q = A('rt', 'QUATERNION'); rv = lambda v: n('FunctionNodeRotateVector', {0: v, 1: q}).outputs[0]
    g = st(g, 'nrm', rv(A('n0')), 'FLOAT_VECTOR', 'POINT'); arm = A('arm', 'FLOAT'); fo = n.m('ADD', n.m('MULTIPLY', n.m('GREATER_THAN', arm, .5), ctl('ctl_fold.L')), n.m('MULTIPLY', n.m('LESS_THAN', arm, -.5), ctl('ctl_fold.R')))      # the arm's feathers shrink away inside the folded wing
    ab = n.m('ABSOLUTE', arm); k = n.m('MAXIMUM', n.m('MULTIPLY', n.step(.10, .42, fo), n.m('LESS_THAN', ab, 1.5)), n.m('MAXIMUM', n.m('LESS_THAN', ab, .5), n.m('MULTIPLY', n.m('GREATER_THAN', ab, 1.5), n.m('SUBTRACT', 1.0, n.step(.12, .42, fo))))); g = st(g, 'grow', k, 'FLOAT', 'CURVE'); sp = n('GeometryNodeSetPosition', {'Geometry': g, 'Position': n.v('ADD', A('p1'), n.v('SCALE', rv(n.v('SUBTRACT', pos, A('P0'))), scale=A('grow', 'FLOAT')))}); n.put(go, 0, sp)
    m = plum.modifiers.new('plumage', 'NODES'); m.node_group = ng; return m
