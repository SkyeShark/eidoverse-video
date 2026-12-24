"""sky.py: a plain sky with the calls that direct.py makes (load, lamp, at, run), made of Blender's own nodes. The film was rendered under a sky of the Eanpa sky engine, with its own clouds, moon and stars; that sky is not part of this folder, this one stands in for it so that every shot can be set up and rendered."""
import bpy, math
from mathutils import Vector
LAMP = 'sky light'
def load(which='blue', turn=0., strength=1., stars=None, moon=1., moving=False, patch=False, scene=None, **_):
    sc = scene or bpy.context.scene; w = bpy.data.worlds.new('sky ' + which); sc.world = w; t = w.node_tree; t.nodes.clear(); N, L = t.nodes, t.links; k = N.new('ShaderNodeTexSky'); k.sky_type = 'MULTIPLE_SCATTERING'; k.sun_disc = False; k.sun_elevation = math.radians(-4.4 if which == 'blue' else -5.); k.sun_rotation = math.radians(-34 + turn)
    x, v, r, m, g, b, o = (N.new('ShaderNode' + n) for n in ('TexCoord', 'TexVoronoi', 'ValToRGB', 'Mix', 'Mix', 'Background', 'OutputWorld')); m.data_type = g.data_type = 'RGBA'; m.blend_type, g.blend_type = 'MULTIPLY', 'ADD'; m.inputs[0].default_value = 1.; m.inputs[7].default_value = (.80, .92, 1.10, 1) if which == 'blue' else (.62, .80, 1.25, 1); v.inputs['Scale'].default_value = 190.
    e = r.color_ramp.elements; e[0].position, e[0].color, e[1].position, e[1].color = 0., (1, 1, 1, 1), .055, (0, 0, 0, 1); g.inputs[0].default_value = (.02 if which == 'blue' else .30) if stars is None else stars; b.inputs[1].default_value = strength * (1.6 if which == 'blue' else .35)
    for p, q in ((k.outputs[0], m.inputs[6]), (x.outputs['Generated'], v.inputs['Vector']), (v.outputs['Distance'], r.inputs[0]), (m.outputs[2], g.inputs[6]), (r.outputs[0], g.inputs[7]), (g.outputs[2], b.inputs[0]), (b.outputs[0], o.inputs[0])): L.new(p, q)
    a, h = (math.radians(34 - turn), math.radians(6)) if which == 'blue' else (0., math.radians(10.6)); d = Vector((-math.sin(a) * math.cos(h), math.cos(a) * math.cos(h), math.sin(h)))
    return dict(direction=d, rotation=d.to_track_quat('Z', 'Y').to_euler(), colour=(1., .73, .57) if which == 'blue' else (.62, .74, 1.), strength=(.06 if which == 'blue' else .29) * strength, angle=math.radians(25 if which == 'blue' else .6), in_picture=which == 'blue', world=w)
def lamp(light, name=LAMP, share=1., collection=None):
    d = bpy.data.lights.new(name, 'SUN'); d.color, d.energy, d.angle = light['colour'], light['strength'] * share, light['angle']; d.specular_factor = 0. if light['in_picture'] else 1.; o = bpy.data.objects.new(name, d); o.rotation_euler = light['rotation']; (collection or bpy.context.scene.collection).objects.link(o); return o
def at(minutes=None, seconds=None, frame=None, world=None): pass
def run(first, last, minutes=None, seconds=None, ease=False, world=None): pass
