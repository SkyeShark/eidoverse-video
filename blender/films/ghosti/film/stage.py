"""the stage every live shot is played on: the set (or grey stand-ins while it is being built), my body, props that move on authored paths with
hands solved onto them, a camera that breathes, and three ways to look at it: flat (no GPU), stills, film."""
from common import *
from acting import *
import clock as C
from acting import Track, EASE, _mj, mix
class Move:
    """a prop's path: places that LAND on frames. m = Move(matrix); m.to(f, matrix, dur, ease, arc)"""
    def __init__(s, M): s.t = Track(M, blend=lambda a, b, u: Matrix.LocRotScale(a.to_translation().lerp(b.to_translation(), u), a.to_quaternion().slerp(b.to_quaternion(), u), None)); s.arcs = []
    def to(s, f, M, dur=10, ease='mj', arc=None):
        s.t.to(f, M, dur, ease)
        if arc: s.arcs.append((f - dur, f, Vector(arc), EASE[ease]))
        return s
    def __call__(s, f):
        M = s.t.at(f)
        for a, b, v, ez in s.arcs:
            if a < f < b: M = Matrix.Translation(v * math.sin(math.pi * ez((f - a) / (b - a)))) @ M
        return M
def TR(x=0, y=0, z=0, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz * D2R, 4, 'Z') @ Matrix.Rotation(ry * D2R, 4, 'Y') @ Matrix.Rotation(rx * D2R, 4, 'X')
class Cam:
    """camera keys (pos, at, lens) that land; a hand-held breath on top; the focus is a point or a function of the frame"""
    def __init__(s, sc, pos, at, lens=50, fstop=2.8, focus=None, breath=.0035, name='cam'): s.sc, s.p, s.a, s.l, s.r, s.foc, s.b, s.f = sc, Track(Vector(pos)), Track(Vector(at)), Track(float(lens)), Track(0.0), Track(None, blend=lambda a, b, u: Vector(a).lerp(Vector(b), u)), breath, fstop; s.focus0 = focus; s.name = name
    def to(s, f, pos=None, at=None, lens=None, roll=None, dur=24, ease='io'):
        if pos is not None: s.p.to(f, Vector(pos), dur, ease)
        if at is not None: s.a.to(f, Vector(at), dur, ease)
        if lens is not None: s.l.to(f, float(lens), dur, ease)
        if roll is not None: s.r.to(f, float(roll), dur, ease)
        return s
    def focus(s, f, at, dur=8): s.foc.to(f, Vector(at), dur, 'io'); return s
    def matrix(s, f):
        t = f / 24; b = s.b; w = Vector((math.sin(t * 1.13 + 1) + .5 * math.sin(t * 2.31), .6 * math.sin(t * .83 + 2), math.sin(t * .97 + .5) + .4 * math.sin(t * 2.03 + 1))) * b; v = Vector((math.sin(t * .71 + 3), .5 * math.sin(t * .93), math.sin(t * .59 + 1.4))) * b * .8; return aim(s.p.at(f) + w, s.a.at(f) + v, s.r.at(f))
    def key(s, f0, f1, name=None):
        c = camera(s.sc, name or s.name, 50, s.f); prev = None
        fo = bpy.data.objects.new((name or s.name) + '_focus', None); s.sc.collection.objects.link(fo); c.data.dof.focus_object = fo; c.data.dof.use_dof = bool(s.f); c.data.dof.aperture_blades = 7
        for f in range(f0, f1 + 1):
            l, q, _ = s.matrix(f).decompose()
            if prev and prev.dot(q) < 0: q.negate()
            prev = q; c.location, c.rotation_quaternion = l, q; c.keyframe_insert('location', frame=f); c.keyframe_insert('rotation_quaternion', frame=f); c.data.lens = s.l.at(f); c.data.keyframe_insert('lens', frame=f)
            p0 = s.focus0(f) if callable(s.focus0) else s.focus0 or s.a.at(f); s.foc.v0 = Vector(p0); p = s.foc.at(f) if s.foc.keys else p0; fo.location = p; fo.keyframe_insert('location', frame=f)
        s.ob = c; return c
    def pos(s, f): return s.matrix(f).to_translation()

def standin_shop():
    """the workshop's measures in grey"""
    wood, pale, wall, dark, paper = mat('si_wood', (.30, .17, .08)), mat('si_pale', (.50, .38, .24)), mat('si_wall', (.16, .12, .09)), mat('si_dark', (.05, .04, .035)), mat('si_paper', (.80, .74, .62))
    box('floor', (5.4, 4.2, .02), (0, 0, -.01), wall, 0); box('wall_n1', (1.55, .05, 2.3), (-1.925, 2.12, 1.15), wall, 0); box('wall_n2', (2.35, .05, 2.3), (1.525, 2.12, 1.15), wall, 0); box('wall_n3', (1.5, .05, .95), (-.4, 2.12, .475), wall, 0); box('window', (1.5, .02, 1.1), (-.4, 2.14, 1.5), mat('si_win', (.10, .20, .42), emit=(.10, .20, .42)), 0); box('wall_e', (.05, 4.2, 2.3), (2.72, 0, 1.15), wall, 0)
    box('btop', (2.0, .68, .07), (-.3, .35, .825), wood); [box(f'bleg{i}', (.09, .09, .79), (x, y, .395), wood) for i, (x, y) in enumerate(((-1.15, .1), (.55, .1), (-1.15, .6), (.55, .6)))]
    import random; r = random.Random(3); cols = [mat(f'si_b{i}', c) for i, c in enumerate(((.22, .08, .05), (.08, .12, .10), (.30, .20, .10), (.45, .36, .24), (.10, .09, .13)))]
    for z in (.10, .48, .86, 1.28, 1.70):
        box(f'shelf{z}', (.30, 2.6, .03), (-2.55, 0, z - .02), wood); y = -1.28
        while y < 1.25:
            w = r.uniform(.022, .05); hgt = r.uniform(.20, .29)
            if not (z == 1.28 and .06 < y + w / 2 < .14): box(f'book{z}{y:.2f}', (.18, w - .002, hgt), (-2.50, y + w / 2, z + hgt / 2), cols[r.randrange(5)], 0)
            y += w
    lamp = bpy.data.objects.new('lamp', None); bpy.context.scene.collection.objects.link(lamp); lamp.location = (-.3, .15, 1.85); box('shade', (.30, .30, .10), (0, 0, .05), mat('si_shade', (.08, .20, .14)), .04, lamp); box('bulb', (.06, .06, .08), (0, 0, -.02), mat('si_bulb', (1, .7, .35), emit=(1, .7, .35)), .02, lamp)
    ch = bpy.data.objects.new('lamp_chain', None); bpy.context.scene.collection.objects.link(ch); ch.location = (-.3, .15, 1.62); box('chain', (.004, .004, .2), (0, 0, .1), dark, 0, ch); box('chain_end', (.014, .014, .02), (0, 0, 0), pale, .004, ch)
    box('letter', (.148, .105, .0012), (0, 0, 0), paper, 0); b = bpy.data.objects.new('book_149', None); bpy.context.scene.collection.objects.link(b); b.location = (-.35, .30, .86); box('bk_l', (.15, .215, .022), (-.077, 0, .011), paper, .004, b); box('bk_r', (.15, .215, .018), (.077, 0, .009), paper, .004, b); box('newspaper', (.29, .38, .004), (.35, .4, .864), paper, 0)

def flat(sc, frames, tag, skip=()):
    from flat import flat_export; flat_export(sc, frames, os.path.join(G, 'looks', 'flat', tag + '.npz'), skip)

ARMS = ('Arm', 'arm', 'Hand', 'hand', 'Index', 'Middle', 'Ring', 'Little', 'Thumb', 'index', 'middle', 'ring', 'little', 'thumb')
def through_my_eyes(S, spans):
    """while the camera is my own eye (frame spans), only my arms and hands are in the picture"""
    h = S.h; arms = set()
    for sd in ('left', 'right'):
        b = h.arm.data.bones[h.humanoid[sd + 'UpperArm']]; arms |= {b.name} | {c.name for c in b.children_recursive}
    for o in S.sc.objects:
        if o.type != 'MESH' or not (o.name.startswith(('claude_', 'face_', 'head_'))): continue
        keys = [(1, False)] + [k for a, b in spans for k in ((a, True), (b + 1, False))]
        if o.name.startswith(('claude_body', 'claude_head')) and o.vertex_groups:                      # (the hands are part of the head's mesh)
            ids = {g.index for g in o.vertex_groups if g.name in arms}; keep = [v.index for v in o.data.vertices if v.groups and max(v.groups, key=lambda g: g.weight).group in ids]; vg = o.vertex_groups.new(name='pov_arms'); vg.add(keep, 1.0, 'REPLACE'); m = o.modifiers.new('pov', 'MASK'); m.vertex_group = 'pov_arms'; m.threshold = .5
            for f, on_ in keys: m.show_viewport = m.show_render = on_; m.keyframe_insert('show_viewport', frame=f); m.keyframe_insert('show_render', frame=f)
        else:
            for f, on_ in keys: o.hide_render = o.hide_viewport = on_; o.keyframe_insert('hide_render', frame=f); o.keyframe_insert('hide_viewport', frame=f)
