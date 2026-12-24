"""anim_cherry.py: the cherry in its boat, moved by the second t of the film (a pure function of t, no memory). It works in any scene that holds the parts 'boat' and 'cherry'.
    pose(t, wind=1., rock=1., drift=1.)  sets the scene; returns [(thing, 'data_path'), ...] for anim.bake()
    afloat(t, rock=1.)                   the boat's matrix at t; heave(t) its rise and fall in metres: the water reads the same numbers
    RELEASE                              84 points of the crown in the world (rest position) where petals let go; let_go(t, i) where point i stands at t
    CLOSE                                a camera for the close picture of the blossoms: (from, towards, lens); f 2.8, focus at 1.05 m
Limbs give one to three centimetres, every cluster trembles on its spur (both in the materials, value node 'time'); the boat heels under a degree, turns a little on her line and the line goes slack and taut."""
import bpy, json, math, os
from mathutils import Matrix, Vector, Euler
from dims import *
HERE_ = os.path.dirname(os.path.abspath(__file__)); _h = {}; exec(compile(open(os.path.join(HERE_, 'parts', '_hull.py'), encoding='utf-8').read(), '_hull.py', 'exec'), _h)
REST = Matrix.Translation(Vector(BOAT_AT)) @ Matrix.Rotation(BOAT_TURN, 4, 'Z') @ Matrix.Rotation(math.radians(_h['LIST']), 4, 'X') @ Matrix.Rotation(math.radians(_h['TRIM']), 4, 'Y')
_w = lambda t, *q: sum(a * math.sin(math.tau * t / p + f) for a, p, f in q)      # sums of slow swings whose periods never meet
roll = lambda t: _w(t, (.42, 3.1, .3), (.20, 5.3, 1.9), (.12, 2.05, .7))             # degrees about her length
pitch = lambda t: _w(t, (.15, 3.9, 1.1), (.09, 6.7, .2))                             # degrees about her beam
heave = lambda t: _w(t, (.0045, 3.5, .9), (.0025, 5.9, 2.4))                         # metres up
yaw = lambda t: _w(t, (.55, 17., .4), (.25, 9.3, 1.5))                               # degrees: she swings on her line
surge = lambda t: _w(t, (.022, 13., 1.2), (.010, 7.1, .1))                           # metres along her length: the line pulls taut, lets go
def afloat(t, rock=1.): return Matrix.Translation(Vector(BOAT_AT) + Vector((0, 0, heave(t) * rock))) @ Matrix.Rotation(BOAT_TURN + math.radians(yaw(t) * rock), 4, 'Z') @ Matrix.Translation((surge(t) * rock, 0, 0)) @ Matrix.Rotation(math.radians(_h['LIST'] + roll(t) * rock), 4, 'X') @ Matrix.Rotation(math.radians(_h['TRIM'] + pitch(t) * rock), 4, 'Y')
KNOT = Vector((2.86, .098, _h['sheer'](2.80) + .0145))                              # where the line leaves the bow, in the boat's frame
RELEASE = [tuple(REST @ Vector(p)) for p in json.load(open(os.path.join(HERE_, 'cherry_release.json')))] if os.path.exists(os.path.join(HERE_, 'cherry_release.json')) else []
CLOSE = (tuple(REST @ Vector((2.16, -2.30, 1.60))), tuple(REST @ Vector((1.72, -1.38, 1.935))), 85)
def let_go(t, i, rock=1.): return afloat(t, rock) @ (REST.inverted() @ Vector(RELEASE[i]))
def pose(t, wind=1., rock=1., drift=1.):
    done = []; M = afloat(t, rock)
    for n in ('boat_afloat', 'cherry_afloat'):
        o = bpy.data.objects.get(n)
        if o: o.rotation_mode = 'XYZ'; o.location = M.to_translation(); o.rotation_euler = M.to_euler('XYZ'); done += [(o, 'location'), (o, 'rotation_euler')]
    for m in bpy.data.materials:
        n = m.node_tree.nodes.get('time') if m.node_tree and m.name.split('.')[0] in ('cherry_bloom', 'cherry_bark') else None
        if n: n.outputs[0].default_value = t; done.append((n.outputs[0], 'default_value'))
        n = m.node_tree.nodes.get('wind') if n else None
        if n: n.outputs[0].default_value = wind; done.append((n.outputs[0], 'default_value'))
    o = bpy.data.objects.get('boat_line')
    if o and o.data.shape_keys:
        k = o.data.shape_keys.key_blocks; d = M @ KNOT - REST @ KNOT; pull = d.dot(((REST @ KNOT) - Vector((0, YT, 0))).to_2d().normalized().to_3d())      # away from the island: taut
        for n, v in (('x', d.x * 10), ('y', d.y * 10), ('z', d.z * 10), ('slack', min(.85, max(-1.5, -pull * 38. + .25 * math.sin(math.tau * t / 4.3))))): k[n].value = v; done.append((k[n], 'value'))
    o = bpy.data.objects.get('boat_petals_afloat')
    if o: o.location = (.011 * t * drift + .02 * math.sin(t * .31), .004 * t * drift + .015 * math.sin(t * .23 + 1), 0); done.append((o, 'location'))
    return done
