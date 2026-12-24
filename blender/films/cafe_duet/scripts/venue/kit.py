"""kit.py: the workshop every part of the venue is made in: shapes, timbers, materials, and the finishing that turns a thousand objects into a few light meshes.
A part script (parts/<name>.py) is run by build.py with all of this and all of dims.py in its namespace. Metres, z up. VENUE = film (default), game (desktop real time), vr (standalone headsets): the same part script builds all three levels."""
import bpy, json, math, os, random, sys, zlib
import numpy as np
from mathutils import Vector, Matrix, Quaternion, noise
from dims import *

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PG, PH, ORN, LAND = (os.path.join(ROOT, 'assets', *p) for p in (('pages', 'out'), ('pages', 'photos'), ('ornament',), ('land', 'out')))
LEVEL = os.environ.get('VENUE', 'film'); GAME = LEVEL in ('game', 'vr'); VR = LEVEL == 'vr'      # GAME is true for both light levels, VR only for the lightest
sc = bpy.context.scene; col = None; PARTS = {}; MAKE = {}
GIVEN = {}
for _l in ('film', {'film': 'film', 'game': 'desktop', 'vr': 'headset'}[LEVEL]):
    _d = os.path.normpath(os.path.join(ROOT, '..', 'venue', 'textures', _l)); GIVEN.update({k: os.path.join(_d, v) for k, v in json.load(open(os.path.join(_d, 'names.json'))).items()} if os.path.exists(os.path.join(_d, 'names.json')) else {})
def found(p):
    """where a picture lies: where the script that made it wrote it, or, if that is not there, beside the finished scene of this level (names.json says under which name)"""
    return p if p is None or os.path.exists(p) else GIVEN.get(os.path.relpath(p, ROOT).replace(os.sep, '/'), p)
def part_file(n):
    """a finished part of the film level that others are laid upon (petals, ribbons, paper boats): built here, or the one of the finished scene"""
    f = os.path.join(ROOT, 'parts', n + '.blend'); return f if os.path.exists(f) else os.path.normpath(os.path.join(ROOT, '..', 'venue', 'film', n + '.blend'))


# ================================================================================================ materials in a few words
class Shade:
    """s = Shade('name'); s.set(color=s.mix(s.noise(3.), (.2, .1, .05), (.3, .2, .1)), rough=.4) returns the material. Every method gives a socket back; numbers, colours and sockets may be mixed freely."""
    IN = dict(color='Base Color', rough='Roughness', metal='Metallic', normal='Normal', alpha='Alpha', emit='Emission Color', power='Emission Strength', coat='Coat Weight', coat_rough='Coat Roughness', sheen='Sheen Weight', sheen_tint='Sheen Tint',
              sheen_rough='Sheen Roughness', ior='IOR', spec='Specular IOR Level', sss='Subsurface Weight', sss_radius='Subsurface Radius', sss_scale='Subsurface Scale', glass='Transmission Weight', aniso='Anisotropic')
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.n, s.l = s.m.node_tree.nodes, s.m.node_tree.links; s.b = s.n['Principled BSDF']; s.o = s.n['Material Output']
    def put(s, sock, v):
        if v is None: return
        if isinstance(v, bpy.types.NodeSocket): s.l.new(v, sock); return
        d = sock.default_value
        if hasattr(d, '__len__'): v = tuple(v) if hasattr(v, '__len__') else (v,) * 3; sock.default_value = (*v, 1.)[:len(d)] if len(v) < len(d) else v[:len(d)]
        else: sock.default_value = v
    def node(s, kind, out=0, ins=None, **props):
        x = s.n.new('ShaderNode' + kind)
        for k, v in props.items(): setattr(x, k, v)
        for k, v in (ins or {}).items(): s.put(x.inputs[k], v)
        return x if out is None else x.outputs[out]
    # numbers
    def math(s, op, a, b=0., c=0., clamp=False): return s.node('Math', ins={0: a, 1: b, 2: c}, operation=op, use_clamp=clamp)
    def add(s, a, b): return s.math('ADD', a, b)
    def sub(s, a, b): return s.math('SUBTRACT', a, b)
    def mul(s, a, b): return s.math('MULTIPLY', a, b)
    def pow(s, a, b): return s.math('POWER', a, b)
    def max(s, a, b): return s.math('MAXIMUM', a, b)
    def min(s, a, b): return s.math('MINIMUM', a, b)
    def span(s, v, lo, hi, a=0., b=1., smooth=True): return s.node('MapRange', ins={0: v, 1: lo, 2: hi, 3: a, 4: b}, interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR')
    def lerp(s, f, a, b): return s.node('Mix', ins={0: f, 2: a, 3: b}, data_type='FLOAT')
    def mix(s, f, a, b, how='MIX'): x = s.node('Mix', out=None, data_type='RGBA', blend_type=how); [s.put(x.inputs[i], v) for i, v in ((0, f), (6, a), (7, b))]; return x.outputs[2]
    # places
    def pos(s): return s.node('NewGeometry', 'Position')
    def nrm(s): return s.node('NewGeometry', 'Normal')
    def obj(s): return s.node('TexCoord', 'Object')
    def gen(s): return s.node('TexCoord', 'Generated')
    def uv(s, name='uv'): return s.node('UVMap', uv_map=name)
    def xyz(s, v, i): return s.node('SeparateXYZ', i, ins={0: v})
    def rgb(s, c, i): return s.node('SeparateColor', i, ins={0: c})
    def at(s, v, scale=(1, 1, 1), turn=(0, 0, 0), move=(0, 0, 0)): return s.node('Mapping', ins={'Vector': v, 'Scale': scale, 'Rotation': turn, 'Location': move})
    def tone(s, name='tone'): return s.node('Attribute', 'Fac', attribute_name=name)      # a number every object carried before it was melted into the whole, 0..1
    def glow(s): return s.node('ObjectInfo', 'Alpha')                                      # object.color[3]: how strongly this lantern, flame or cup burns now (keyed in the film)
    # patterns
    def noise(s, scale, at=None, detail=6., rough=.5, stretch=None, warp=0.):
        v = at if at is not None else s.pos(); v = s.at(v, stretch) if stretch else v; return s.node('TexNoise', ins={'Vector': v, 'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': warp})
    def cells(s, scale, at=None, feature='DISTANCE_TO_EDGE'): return s.node('TexVoronoi', ins={'Vector': at if at is not None else s.pos(), 'Scale': scale}, feature=feature)
    def image(s, path, at, data=False, box=None, out=0):
        x = s.node('TexImage', out=None, ins={0: at}); x.image = bpy.data.images.load(found(path), check_existing=True); x.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
        if box is not None: x.projection = 'BOX'; x.projection_blend = box
        return x.outputs[out]
    def stops(s, v, *st):
        x = s.node('ValToRGB', out=None, ins={0: v}); e = x.color_ramp.elements
        for i, (p, c) in enumerate(st): q = e[i] if i < 2 else e.new(p); q.position = p; q.color = (*c, 1.)[:4] if hasattr(c, '__len__') else (c, c, c, 1.)
        return x.outputs[0]
    def facing(s, blend=.5): return s.node('LayerWeight', 'Facing', ins={0: blend})      # 0 looking straight on, 1 at the rim
    def bump(s, h, dist, normal=None, strength=1.): return s.node('Bump', 'Normal', ins={'Height': h, 'Distance': dist, 'Strength': strength, 'Normal': normal})
    def relief(s, colour, strength=1.): return s.node('NormalMap', 'Normal', ins={'Color': colour, 'Strength': strength}, uv_map='uv')
    def set(s, **k): [s.put(s.b.inputs[s.IN[q]], v) for q, v in k.items()]; return s.m


def mat(name, c, rough=.5, metal=0., grain=0., bump=0., scale=6., coat=0., vary=.0):
    """a plain painted or cast surface with a little life in it"""
    s = Shade(name); x = s.noise(scale, s.obj(), 8.) if grain or bump else None; k = s.stops(x, (.3, [v * (1 - grain) for v in c]), (.7, [min(1., v * (1 + grain)) for v in c])) if grain else c
    if vary: k = s.mix(1., k, s.span(s.tone(), 0., 1., 1 - vary, 1 + vary, smooth=False), 'MULTIPLY')
    return s.set(color=k, rough=rough, metal=metal, coat=coat, normal=s.bump(x, .05, strength=bump) if bump else None)


def paged(name, page, mask=False, dust=.38, vary=.09, ao=.55, tint=None):
    """a surface from a drawn page (colour, normal, occlusion + roughness + metal), read as a game engine reads it; dust settles on what looks up; no two timbers have quite the same tone"""
    s = Shade(name); u = s.uv(); p = lambda k, d: s.image(os.path.join(PG, f'{page}_{k}.png'), u, d); c, o = p('colour', False), p('orm', True); d = s.mul(s.noise(1.7, detail=9.), s.span(s.xyz(s.nrm(), 2), .55, 1., 0., dust, smooth=False))
    k = s.mix(d, c, (.20, .165, .125)); k = s.mix(ao, k, s.rgb(o, 0), 'MULTIPLY'); k = s.mix(1., k, s.span(s.tone(), 0., 1., 1 - vary, 1 + vary, smooth=False), 'MULTIPLY'); k = s.mix(1., k, tint, 'MULTIPLY') if tint else k
    m = s.set(color=k, normal=s.relief(p('normal', True)), rough=s.math('ADD', s.rgb(o, 1), s.mul(d, .12 if page == 'boards' else 1.), clamp=True), metal=s.rgb(o, 2))
    if mask: s.set(alpha=p('mask', True)); m.surface_render_method = 'DITHERED'
    return m


def scanned(name, photo, metres, tint=(1, 1, 1), sat=1., val=1., bump=.6, dist=.05, moss=0., wet=None, rough=1., vary=0.):
    """a CC0 scan laid on from three sides, true to size; moss on faces that look up, dark and wet below a height"""
    s = Shade(name); g = s.at(s.pos(), (1 / metres,) * 3); p = lambda k, d: s.image(os.path.join(PH, f'{photo}_{k}.jpg'), g, d, box=.35); c = s.mix(1., s.node('HueSaturation', ins={'Saturation': sat, 'Value': val, 'Color': p('diff', False)}), tint, 'MULTIPLY'); ro = s.mul(p('rough', True), rough)
    if vary: c = s.mix(1., c, s.span(s.tone(), 0., 1., 1 - vary, 1 + vary, smooth=False), 'MULTIPLY')
    t = s.noise(.35 if metres > 3 else 1.3, detail=10.)
    if moss: c = s.mix(s.span(s.add(s.mul(t, .9), s.xyz(s.nrm(), 2)), 1.28 - moss, 1.52 - moss), c, (.030, .058, .020))
    if wet is not None: w = s.span(s.add(s.mul(t, .35), s.xyz(s.pos(), 2)), wet + .10, wet + .32, 1., 0.); c = s.mix(w, c, s.mix(1., c, (.30, .34, .30), 'MULTIPLY')); ro = s.lerp(w, ro, .16)
    return s.set(color=c, rough=ro, normal=s.bump(p('disp', True), dist, strength=bump))


def silk(name='lantern_silk', ribs=20):
    """red silk over bamboo, lit from inside: brightest where the flame stands, dark lines where the ribs run, a weave. Its strength is the object's colour alpha (Shade.glow)"""
    s = Shade(name); g = s.gen(); z = s.xyz(g, 2); a = s.math('ARCTAN2', s.sub(s.xyz(g, 1), .5), s.sub(s.xyz(g, 0), .5)); rib = s.span(s.math('ABSOLUTE', s.math('COSINE', s.mul(a, ribs / 2))), .90, .995, 1., .30); weave = s.span(s.noise(60., s.obj(), 2., stretch=(1, 1, 8)), .3, .7, .78, 1.18, smooth=False)
    p = s.mul(s.mul(s.mul(s.sub(1., s.facing(.35)), s.stops(z, (0., .25), (.36, 1.), (.60, .55), (1., .10))), rib), weave); e = s.stops(p, (0., (.30, .012, .004)), (.40, (.80, .060, .014)), (.85, (1., .30, .07)))
    return s.set(color=s.mix(.35, (.42, .022, .010), s.mix(1., (.42, .022, .010), rib, 'MULTIPLY')), rough=.55, sheen=.4, emit=e, power=s.mul(s.add(s.mul(p, 2.6), .12), s.glow()))


def flame(name='flame'):
    """a candle flame: blue at the root, a dark heart round the wick, amber above; soft towards its rim"""
    s = Shade(name); s.m.surface_render_method = 'BLENDED'; z = s.xyz(s.gen(), 2); e = s.node('Emission', ins={0: s.stops(z, (0., (.10, .16, 1.)), (.10, (.55, .22, .16)), (.26, (1., .60, .22)), (.62, (1., .52, .15)), (1., (1., .30, .045))), 1: s.mul(s.mul(s.stops(z, (0., .03), (.30, 1.), (.60, .90), (1., .35)), 26.), s.glow())})
    a = s.mul(s.span(s.facing(.5), .35, .95, 1., 0.), s.span(z, 0., .22, .15, 1.)); x = s.node('MixShader', ins={0: a, 1: s.node('BsdfTransparent'), 2: e}); s.l.new(x, s.o.inputs[0]); s.n.remove(s.b); return s.m


def wax(name='wax'):
    """red candle wax that glows from the flame above it"""
    s = Shade(name); z = s.xyz(s.gen(), 2); x = s.noise(60., s.obj(), 6.); return s.set(color=s.stops(x, (.3, (.32, .019, .012)), (.7, (.40, .025, .016))), rough=.38, normal=s.bump(x, .05, strength=.05), sss=.35, sss_radius=(.012, .003, .0015), sss_scale=1., emit=s.stops(z, (.35, 0.), (.75, (.20, .012, .003)), (1., (1., .17, .035))), power=s.mul(s.glow(), .9))


class Library:
    """the shared materials, made when a part first asks for them: RED, WOOD, GREEN ... are attributes of LIB and names in every part script"""
    MAKERS = dict(
        RED=lambda: paged('trim_red', 'trim'), WOOD=lambda: paged('boards', 'boards', dust=.12), GREEN=lambda: paged('carved', 'carved'), COLUMN=lambda: paged('column', 'column'), DECAL=lambda: paged('decal', 'carved', True), GATEWALL=lambda: paged('gate_wall', 'gatewall'),
        GOLD=lambda: mat('gilt', (.83, .53, .16), .30, 1., vary=.06), IRON=lambda: mat('iron', (.035, .031, .030), .50, .85, .2, .12, 40.), TILE=lambda: mat('glazed_tile', (.05, .17, .075), .25, 0., .45, 0., 2.5, .4, .22), PALE=lambda: mat('ridge_glaze', (.10, .21, .105), .30, 0., .35, 0., 3., .3, .12),
        REDP=lambda: mat('red_paint', (.30, .030, .016), .38, 0., .3, .04, 5., .15, .10), BLUEP=lambda: mat('bracket_blue', (.022, .075, .19), .5, 0., .25, .06, 9., 0., .14), GREENP=lambda: mat('bracket_green', (.022, .13, .085), .5, 0., .25, .06, 9., 0., .14), LINE=lambda: mat('bracket_line', (.46, .36, .20), .55, 0., .12),
        STONE=lambda: scanned('drum_stone', 'worn_rock_natural_01', 1.4, (.86, .82, .80), .35, .95, .35, .012, vary=.08), SLAB=lambda: scanned('terrace_stone', 'worn_rock_natural_01', 2.0, (.84, .76, .72), .45, .80, .55, .02, wet=.25, vary=.16), MOSS=lambda: scanned('joint_moss', 'mossy_rock', .7, (.45, .62, .30), .9, .55, .8, .01),
        ROSEWOOD=lambda: scanned('rosewood', 'lacquered_cherry_wood', .9, (.80, .42, .34), 1.05, .85, .25, .002, rough=1.15), SILK=silk, FLAME=flame, WAX=wax, RIBCORD=lambda: mat('cord', (.34, .02, .014), .7, 0., .2, 0., 120.))
    def __getattr__(s, k):
        if k not in Library.MAKERS: raise AttributeError(k)
        m = Library.MAKERS[k](); s.__dict__[k] = m; return m
LIB = Library()


# ================================================================================================ shapes. All of them carry a texture layer called 'uv'
def mesh(name, v, f, m, smooth=False):
    d = bpy.data.meshes.new(name); d.from_pydata([tuple(p) for p in v], [], f); d.materials.append(m); o = bpy.data.objects.new(name, d); col.objects.link(o)
    if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    return o
def bev(o, w=.015, seg=3, limit=None):
    o.data.polygons.foreach_set('use_smooth', [not VR or w >= .008] * len(o.data.polygons))
    if VR and w < .008: return o
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = 1 if GAME else seg; b.limit_method = 'ANGLE'; b.harden_normals = True
    if limit: b.angle_limit = limit
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def smooth_part(o, w=.004, seg=2): return bev(o, w, seg, .6)
def box(c, s, m, name='box', rz=0., rx=0., w=.015):
    """a squared timber or stone, edges broken by w"""
    x, y, z = [q / 2 for q in s]; v = [(a * x, b * y, d * z) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
    o = mesh(name, v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m); face_uv(o, m, s); o.location = c; o.rotation_euler = (rx, 0, rz); return bev(o, w) if w > 0 else o
ROWS = [(0, 60), (60, 140), (140, 250), (250, 420), (420, 700), (700, 1000)]      # the strips of the red page (mm): both borders of a strip are worn edges of a timber
BANDS = [(4, 226), (252, 478), (499, 581)]                                       # the painted bands of the carved page (mm): swirls, flowering vine, cloud heads
def face_uv(o, m, s):
    """every face of a timber gets the strip whose borders are its own edges, true to size; the grain runs along the timber"""
    d = o.data; uv = d.uv_layers.new(name='uv').data; sh = random.random(), random.randrange(8); n = m.name.split('.')[0]
    for p in d.polygons:
        a = max(range(3), key=lambda i: abs(p.normal[i])); i, j = [k for k in range(3) if k != a]; i, j = (i, j) if s[i] >= s[j] else (j, i); B = s[j] * 1000
        if n == 'boards' or n == 'old_boat': w, h = 2400, 1200; k = sh[1] + (a != 2); y0 = 300 * (k % 4) + (2 if B > 150 else 60); y1 = y0 + min(B, 296)
        else: w, h = 2000, 1000; y0, y1 = min((q for q in ROWS if q[1] - q[0] >= B * .72), default=ROWS[-1], key=lambda q: q[1] - q[0])
        for q in p.loop_indices: c = d.vertices[d.loops[q].vertex_index].co; uv[q].uv = (c[i] * 1000 / w + sh[0], 1 - (y0 + (c[j] / max(s[j], 1e-9) + .5) * (y1 - y0)) / h)
def _round_uv(d, n, ring, along, girth, closed_ring=True):
    """turned and bent things: the grain runs along them, their girth lies across the widest calm strip of the red page"""
    w = d.uv_layers.new(name='uv').data; u0 = random.random(); g = min(.23, girth)
    for p in d.polygons:
        vi = [d.loops[l].vertex_index for l in p.loop_indices]; wrap = any(v % n == n - 1 for v in vi if v < ring * n) and any(v % n == 0 for v in vi if v < ring * n)
        for l, v in zip(p.loop_indices, vi):
            i, j = (v % n, v // n) if v < ring * n else (0, ring - 1); i = n if wrap and i == 0 else i; w[l].uv = (u0 + along[j] / 2., 1 - (.45 + g * i / n))
def lathe(p, m, c=(0, 0, 0), n=48, name='lathe', ribs=0, depth=0.):
    """a turned thing: p = [(radius, height), ...] from the foot up"""
    n = (ribs * (1 if VR else 2) if ribs else max(6, n // 4) if VR else max(8, n // 2)) if GAME else n; v = []; f = []
    for r, z in p:
        for i in range(n): a = math.tau * i / n; q = r * (1 - depth * abs(math.cos(ribs * a / 2)) ** 6) if ribs else r; v.append((q * math.cos(a), q * math.sin(a), z))
    for j in range(len(p) - 1):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    f += [tuple(reversed(range(n))), tuple(range((len(p) - 1) * n, len(p) * n))]; o = mesh(name, v, f, m, True); o.location = c; o.data.set_sharp_from_angle(angle=.9); al = np.r_[0, np.cumsum([math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:])])]; _round_uv(o.data, n, len(p), al, math.tau * max(r for r, _ in p)); return o
def bent(q, r, k=6):
    """a smooth line through a few points, with its radius"""
    q = [Vector(p) for p in q]; R_ = list(r) if hasattr(r, '__len__') else [r] * len(q); P, S = [], []; k = 2 if VR else max(2, k // 2) if GAME else k
    for i in range(len(q) - 1):
        a, b, c, d = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]
        for e in range(k): t = e / k; P.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); S.append(R_[i] * (1 - t) + R_[i + 1] * t)
    return P + [q[-1]], S + [R_[-1]]
def tube(pts, r, m, name='tube', closed=False, smooth=None, n=None):
    """a bar bent along pts; r one radius or one a point. smooth: a flowing line through the points (default for 3 to 9 open points)"""
    if smooth is None: smooth = 3 <= len(pts) <= 9 and not closed
    if smooth: pts, r = bent(pts, r)
    P = np.array([tuple(p) for p in pts], float); N = len(P); S = np.array(r if hasattr(r, '__len__') else [r] * N, float); q = float(S.max()); n = n or (18 if q > .03 else 14 if q > .012 else 10 if q > .004 else 6); n = (max(3, n // 3) if VR else max(4, n // 2)) if GAME else n
    t = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    if not closed: t[0], t[-1] = P[1] - P[0], P[-1] - P[-2]
    t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-12); a = np.array([0., 0., 1.]) if abs(t[0][2]) < .9 else np.array([1., 0., 0.]); u = np.cross(t[0], a); U = [u / np.linalg.norm(u)]
    def step(u, p0, p1, t0, t1):      # carry the frame along without twist (double reflection)
        d = p1 - p0; c = d @ d
        if c < 1e-18: return u
        ul, tl = u - 2 / c * (d @ u) * d, t0 - 2 / c * (d @ t0) * d; e = t1 - tl; k = e @ e; w = ul if k < 1e-18 else ul - 2 / k * (e @ ul) * e; w = w - (w @ t1) * t1; return w / np.linalg.norm(w)
    for i in range(1, N): U.append(step(U[-1], P[i - 1], P[i], t[i - 1], t[i]))
    U = np.array(U); W = np.cross(t, U); tw = np.zeros(N)
    if closed: e = step(U[-1], P[-1], P[0], t[-1], t[0]); tw = np.arange(N) / N * math.atan2(np.cross(U[0], e) @ t[0], U[0] @ e) * -1
    an = np.arange(n) / n * math.tau; A = an[None] + tw[:, None]; V = (P[:, None] + S[:, None, None] * (np.cos(A)[..., None] * U[:, None] + np.sin(A)[..., None] * W[:, None])).reshape(-1, 3)
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) % N * n + (i + 1) % n, (j + 1) % N * n + i) for j in range(N if closed else N - 1) for i in range(n)] + ([] if closed else [tuple(range(n - 1, -1, -1)), tuple(range((N - 1) * n, N * n))])
    o = mesh(name, V, f, m, True); o.data.set_sharp_from_angle(angle=1.0); _round_uv(o.data, n, N, np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))], math.tau * q); return o
def rod(a, b, r, m, n=14, r1=None, name='rod'):
    """a straight round timber with broken ends"""
    a, b = Vector(a), Vector(b); d = b - a; e = min(.006, d.length * .1) / d.length; r1 = r1 or r; return tube([a, a + d * e, b - d * e, b], [r * .86, r, r1, r1 * .86], m, name, smooth=False, n=n)
def slab(P, t, m, name='slab', uvk=None):
    """a sawn shape: outline P in x, z, thickness t along y"""
    n = len(P); v = [(x, -t / 2, z) for x, z in P] + [(x, t / 2, z) for x, z in P]; f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    o = mesh(name, v, f, m); d = o.data; d.validate(); w = d.uv_layers.new(name='uv').data; zs = min(p[1] for p in P); u0, v0 = uvk or (.05 + .8 * random.random(), .28)
    for p in d.polygons:
        side = abs(p.normal.y) < .5
        for q in p.loop_indices: c = d.vertices[d.loops[q].vertex_index].co; w[q].uv = (u0 + (c.x + (c.z if side else 0)) / 2, v0 - (c.y if side else c.z - zs))
    return o
def sweep(pts, prof, m, name):
    """a moulding drawn along a line; profile = (half width, height) from the foot up"""
    P = [(-w_, z_) for w_, z_ in prof] + [(w_, z_) for w_, z_ in prof[::-1]]; n = len(P); v = []; pts = [Vector(p) for p in pts]
    for i, p in enumerate(pts): t_ = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; s_ = Vector((t_.y, -t_.x, 0)).normalized(); v += [tuple(p + s_ * a + Vector((0, 0, b))) for a, b in P]
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(pts) - 1) for j in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range((len(pts) - 1) * n, len(pts) * n))]
    o = mesh(name, v, f, m, True); o.data.set_sharp_from_angle(angle=.5); _round_uv(o.data, n, len(pts), np.r_[0, np.cumsum([(b - a).length for a, b in zip(pts, pts[1:])])], .6); return o
def lamp(p, c, w, r=.2, name='lamp'): d = bpy.data.lights.new(name, 'POINT'); d.color = c; d.energy = w; d.shadow_soft_size = r; o = bpy.data.objects.new(name, d); o.location = p; col.objects.link(o); return o
def keep(o, shadow=True): o['keep'] = 1; o.visible_shadow = shadow; return o      # stays an object of its own (it moves, burns, or its pattern hangs on its own box)
def silk_lantern(p, k, watts, name='lantern', colour=(1, .41, .155)):
    """a silk lantern, k metres high, standing or hanging at p (its foot); with cap, foot ring and its light. Silk lets the light through: it casts no shadow"""
    x, y, z = p; o = keep(lathe([(.2 * k, 0)] + [((.17 + .36 * math.sin(math.pi * i / 24) ** .8) * k, (.06 + .98 * i / 24) * k) for i in range(25)] + [(.19 * k, 1.1 * k)], LIB.SILK, (x, y, z), 120, name + '_silk', 20, .05), False); return o, lamp((x, y, z + .52 * k), colour, watts, .27 * k, name + '_light')
def candle(p, r, h, name='candle', watts=11., drips=5):
    """wax with drips, a wick, a flame and its light; p = middle of the foot"""
    p = Vector(p); keep(lathe([(r * 2.0, -.0005), (r * 1.7, .004), (r * 1.25, .009), (r * 1.02, .018), (r, h * .6), (r * 1.03, h - .012), (r * 1.02, h - .002), (r * .85, h), (r * .5, h - .006), (.001, h - .007)], LIB.WAX, p, 28, name + '_wax'))
    for _ in range(drips): a = random.uniform(0, math.tau); l_ = random.uniform(.3, .95) * h; keep(tube([p + Vector((r * math.cos(a), r * math.sin(a), h - .004 - l_ * t)) for t in (0, .35, .8, 1)], [.002, .0032, .0034, .0046], LIB.WAX, name + '_drip'))
    tube([p + Vector((0, 0, h - .008)), p + Vector((.001, 0, h + .012))], .0013, LIB.IRON, 'wick'); f = keep(lathe([(.001, 0), (.0055, .007), (.0078, .017), (.0066, .032), (.0038, .050), (.0013, .067), (.0001, .075)], LIB.FLAME, p + Vector((0, 0, h + .006)), 18, name + '_flame'), False); return f, lamp(p + Vector((0, 0, h + .05)), (1, .50, .19), watts, .035, name + '_light')


# ================================================================================================ parts that are made once and set many times
def moved(os_, loc, rz=0.):
    os_ = os_ if isinstance(os_, list) else [os_]
    for o in os_: o.location = Vector(loc); o.rotation_euler.z = rz
    return os_
def _dump(o, dg, cache):
    """an object's evaluated triangles as arrays: corners (vertex index), points, corner normals, uv, material index"""
    k = o.data.name if not o.modifiers else o.name
    if k in cache: return cache[k]
    e = o.evaluated_get(dg); d = e.to_mesh(); d.calc_loop_triangles(); nt = len(d.loop_triangles); T_ = np.empty(nt * 3, 'i4'); d.loop_triangles.foreach_get('loops', T_); mi = np.empty(nt, 'i4'); d.loop_triangles.foreach_get('material_index', mi); lv = np.empty(len(d.loops), 'i4'); d.loops.foreach_get('vertex_index', lv)
    co = np.empty(len(d.vertices) * 3, 'f4'); d.vertices.foreach_get('co', co); no = np.empty(len(d.loops) * 3, 'f4'); d.corner_normals.foreach_get('vector', no); u = d.uv_layers.get('uv'); uv = np.zeros(len(d.loops) * 2, 'f4'); u and u.data.foreach_get('uv', uv)
    r = (lv[T_], co.reshape(-1, 3), no.reshape(-1, 3)[T_], uv.reshape(-1, 2)[T_], mi, [m.name if m else None for m in d.materials]); e.to_mesh_clear(); cache[k] = r; return r
def _build(name, chunks, m):
    """one light mesh from many pieces: points are shared inside a piece, exact normals are kept, every piece keeps its own tone (0..1)"""
    n = sum(len(c[0]) for c in chunks); off = 0; V, I, N, U, S = [], [], [], [], []
    for vi, co, no, uv, tone in chunks: q, inv = np.unique(vi, return_inverse=True); V.append(co[q]); I.append(inv.reshape(-1) + off); N.append(no); U.append(uv); S.append(np.full(len(q), tone, 'f4')); off += len(q)
    V, I, N, U, S = map(np.concatenate, (V, I, N, U, S)); d = bpy.data.meshes.new(name); d.vertices.add(len(V)); d.vertices.foreach_set('co', V.astype('f4').reshape(-1)); d.loops.add(n); d.loops.foreach_set('vertex_index', I.astype('i4')); d.polygons.add(n // 3); d.polygons.foreach_set('loop_start', np.arange(0, n, 3, 'i4')); d.polygons.foreach_set('use_smooth', np.ones(n // 3, bool))
    d.uv_layers.new(name='uv').data.foreach_set('uv', U.astype('f4').reshape(-1)); d.attributes.new('tone', 'FLOAT', 'POINT').data.foreach_set('value', S); d.update(calc_edges=True); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); d.normals_split_custom_set(N.astype('f4').tolist()); d.materials.append(m); return d
def join(objs, name):
    """several solids become one part, kept in PARTS[name] to be set with put()"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); by = {}; cache = {}
    for o in objs:
        vi, co, no, uv, mi, ms = _dump(o, dg, cache); M = np.array(o.matrix_world); co = co @ M[:3, :3].T + M[:3, 3]; no = no @ np.linalg.inv(M[:3, :3]); ton = random.random()
        for k, mn in enumerate(ms): q = np.repeat(mi == k, 3); q.any() and by.setdefault(mn, []).append((vi[q], co, no[q], uv[q], ton))
    d = [_build(name + '_' + str(k), c, bpy.data.materials[k]) for k, c in by.items()]; PARTS[name] = d; [bpy.data.objects.remove(o) for o in objs]; return d
def put(name, loc, rz=0., sc=1., rx=0., ry=0., matrix=None):
    """sets a part: linked meshes, one object a material"""
    if name not in PARTS: MAKE[name]()
    r = []
    for d in PARTS[name]:
        o = bpy.data.objects.new(name, d); col.objects.link(o); r.append(o)
        if matrix is not None: o.matrix_world = matrix
        else: o.location = loc; o.rotation_euler = (rx, ry, rz); o.scale = (sc,) * 3 if not isinstance(sc, tuple) else sc
    return r


# ================================================================================================ beginning and finishing a part
def begin(name):
    global col
    col = bpy.data.collections.new(name); sc.collection.children.link(col); return col
def finish(name):
    """melts everything that stands still into one mesh a material; counts triangles: stored (each part once) and drawn"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); by = {}; cache = {}; gone = []; stored = {}; drawn = {}; one = {}
    for o in list(col.objects):
        if o.type != 'MESH': continue
        if o.get('keep') or o.parent or o.animation_data: e = o.evaluated_get(dg); k = e.to_mesh(); k.calc_loop_triangles(); drawn[o.name.split('.')[0]] = drawn.get(o.name.split('.')[0], 0) + len(k.loop_triangles); e.to_mesh_clear(); continue
        vi, co, no, uv, mi, ms = _dump(o, dg, cache); M = np.array(o.matrix_world); co = co @ M[:3, :3].T + M[:3, 3]; no = no @ np.linalg.inv(M[:3, :3]); ton = (zlib.crc32(repr((o.name.split('.')[0], [round(c, 3) for c in M[:3, 3].tolist()])).encode()) % 9973) / 9973.
        if np.linalg.det(M[:3, :3]) < 0: q = np.arange(len(vi)).reshape(-1, 3)[:, ::-1].reshape(-1); vi, no, uv = vi[q], no[q], uv[q]
        for k, mn in enumerate(ms): q = np.repeat(mi == k, 3); q.any() and by.setdefault((mn, bool(o.visible_shadow)), []).append((vi[q], co, no[q], uv[q], ton))
        b = o.name.split('.')[0]; drawn[b] = drawn.get(b, 0) + len(mi); stored[(b, o.data.name)] = len(mi); gone.append(o)
    for (mn, sh), c in by.items(): d = _build(f'{name}__{mn}', c, bpy.data.materials[mn]); o = bpy.data.objects.new(d.name, d); o.visible_shadow = sh; col.objects.link(o)
    for o in gone: bpy.data.objects.remove(o)
    print(f'PART {name}: {sum(drawn.values()):,} triangles, {len(by)} still meshes, {len(col.objects) - len(by)} other objects; heaviest', sorted(((k, v) for k, v in drawn.items()), key=lambda q: -q[1])[:8], flush=True)
