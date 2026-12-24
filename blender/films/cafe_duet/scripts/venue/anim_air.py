"""anim_air.py: the drifting mist.   pose(t) sets the air for the second t and returns what it touched;   light('blue' | 'night') sets the light inside the mist for the sky that is used (once a shot, not keyed)"""
import bpy, math
from mathutils import Vector
WIND = math.radians(62)      # the same as in parts/lake.py: from the front left into the gorge
def pose(t, speed=1.):
    out = []
    for name, v, rise, turn in (('air_low', .26, .0, .0010), ('air_bank', .80, .045, .0)):      # metres a second: the sheet on the water creeps, the bank in the gorge drifts and swells a little
        o = bpy.data.objects.get(name)
        if o is None: continue
        o.location = (v * speed * t * math.cos(WIND), v * speed * t * math.sin(WIND), rise * speed * t); o.rotation_euler = (0, 0, turn * speed * t); out += [(o, 'location'), (o, 'rotation_euler')]
    return out
SKIES = dict(blue=dict(mist_light=((.62, .72, 1.), .30, -34., 24.), land_fill=((.62, .73, 1.), .34, -152., 36.)),      # colour, strength (W/m2), where from: degrees right of +y, height
    night=dict(mist_light=((.66, .78, 1.), .030, 0., 10.6), land_fill=((.62, .74, 1.), .016, -152., 36.)))
def light(which='blue', share=1.):
    """mist_light reaches only the mist, land_fill only mountains and trees: the hall keeps its own light"""
    for name, (c, e, a, h) in SKIES[which].items():
        o = bpy.data.objects.get(name)
        if o: a, h = math.radians(a), math.radians(h); o.data.color = c; o.data.energy = e * share; o.rotation_euler = Vector((math.sin(a) * math.cos(h), math.cos(a) * math.cos(h), math.sin(h))).to_track_quat('Z', 'Y').to_euler()
