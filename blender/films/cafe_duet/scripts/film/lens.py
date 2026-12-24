"""lens.py: a camera that is carried by somebody or something: paths through a few places, never quite still, with a real aperture"""
import math
import bpy
from mathutils import Quaternion, Vector
def curve(K, u):
    """K = [(u, (numbers ...)), ...]: a smooth way through all of them"""
    if len(K) == 1: return tuple(K[0][1])
    i = max(0, min(len(K) - 2, sum(k[0] <= u for k in K) - 1)); u0, a = K[i]; u1, b = K[i + 1]; h = u1 - u0; s = (u - u0) / h
    def tan(j): p, q = max(0, j - 1), min(len(K) - 1, j + 1); d = K[q][0] - K[p][0]; return [(y - x) / d for x, y in zip(K[p][1], K[q][1])]
    m0, m1 = tan(i), tan(i + 1); s2, s3 = s * s, s ** 3; return tuple((2 * s3 - 3 * s2 + 1) * x + (s3 - 2 * s2 + s) * h * p + (-2 * s3 + 3 * s2) * y + (s3 - s2) * h * q for x, y, p, q in zip(a, b, m0, m1))
EASE = dict(even=lambda u: u, out=lambda u: 1 - (1 - u) ** 2.2, soft=lambda u: u * u * (3 - 2 * u), gentle=lambda u: .5 * u + .5 * u * u * (3 - 2 * u), leave=lambda u: u ** 1.7)
def breath(t, seed): return sum(a * math.sin(2 * math.pi * f * t + seed * k) for a, f, k in ((.55, .19, 1.3), (.28, .43, 2.9), (.12, .97, 5.1), (.05, 2.1, 7.7)))
def sees(shot, u, t):
    """where the camera is, what it looks at, its lens, focus and aperture, at the share u of the shot"""
    v = EASE[shot.get('ease', 'even')](max(0., min(1., u))); p, q, mm = (curve([(k[0], k[i]) for k in shot['cam']], v) for i in (1, 2, 3)); w = shot.get('hand', 1.); mm = mm[0]; p = Vector(p) + Vector([breath(t, 3.1 + i) for i in range(3)]) * .006 * w; q = Vector(q) + Vector([breath(t, 11.7 + i) for i in range(3)]) * (q_len(p, q) * .0011 * w)
    g = shot.get('follow'); k = 0. if not g else max(0., min(1., (t - g[1]) / g[2])); k = k * k * (3 - 2 * k) * (g[3] if g else 0.)      # follow = (where(t), from which second, how long until the hand has him, how closely): somebody who follows a bird is always a little behind
    if k: q = q.lerp(Vector(g[0](t - .11)) + Vector((0, 0, .2)), k)
    f = shot.get('focus'); f = None if f is None else Vector(curve([(k[0], k[1]) for k in f], v)) if isinstance(f[0][1], tuple) else f; f = f.lerp(Vector(g[0](t)) + Vector((0, 0, .2)), min(1., k / max(1e-6, g[3]))) if k and isinstance(f, Vector) else f; return p, q, mm, f
def q_len(p, q): return (Vector(q) - Vector(p)).length
def shoot(name, shot, f0, f1, t_of):
    """a camera object, keyed on every frame (two before and two after the cut as well, for the open shutter)"""
    c = bpy.data.cameras.new(name); c.clip_start, c.clip_end, c.sensor_width = .02, 6000, 36; o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; c.dof.use_dof = 'stop' in shot; c.dof.aperture_fstop = shot.get('stop', 8.); c.dof.aperture_blades = 9; c.dof.aperture_ratio = 1.; last = None
    for f in range(f0 - 2, f1 + 3):
        t = t_of(f); u = (f - f0) / max(1, f1 - f0); p, q, mm, fo = sees(shot, u, t); r = (q - p).to_track_quat('-Z', 'Y'); r = -r if last and last.dot(r) < 0 else r; last = r; o.location = p; o.rotation_quaternion = r; c.lens = mm; c.dof.focus_distance = ((fo if fo is not None else q) - p).dot((q - p).normalized())
        for x, k in ((o, 'location'), (o, 'rotation_quaternion'), (c, 'lens')): x.keyframe_insert(k, frame=f)
        c.dof.keyframe_insert('focus_distance', frame=f)
    return o
def glass(sc, glow=.10, size=.55, threshold=1.2, bend=.004):
    """what a real lens does to bright things: light spreads a little round lanterns and flames; the picture is drawn in by a hair at the corners. In scene light, before the film's curve"""
    g = bpy.data.node_groups.new('lens', 'CompositorNodeTree'); sc.compositing_node_group = g; sc.render.use_compositing = True; sc.render.compositor_device = 'GPU'; N, L = g.nodes, g.links; g.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); r, b, d, o = N.new('CompositorNodeRLayers'), N.new('CompositorNodeGlare'), N.new('CompositorNodeLensdist'), N.new('NodeGroupOutput')
    for k, v in dict(Type='Bloom', Quality='High', Threshold=threshold, Smoothness=.5, Strength=glow, Saturation=1., Size=size).items(): b.inputs[k].default_value = v
    d.inputs['Distortion'].default_value = bend; d.inputs['Dispersion'].default_value = .0012; d.inputs['Fit'].default_value = True; L.new(r.outputs['Image'], b.inputs['Image']); L.new(b.outputs['Image'], d.inputs['Image']); L.new(d.outputs['Image'], o.inputs[0])
