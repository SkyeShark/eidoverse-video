"""The air over the valley: fog that lies in it, clouds above it.   import air
    air.put(scene, cam, shot, f0, f1)                after hill.dress / hill.blend (and after any other builder's trees): takes the old mist and the old
                                                     cirrus away, brings this shot's fog and clouds, lit by the look the scene is keyed to
    air.strength(scene, fog=1.0, clouds=1.0, frame=None)    how much of each, 0 .. 1 (a little over 1 works); keyed when a frame is given
How it is made: the fog and the clouds were marched beforehand (build/bake.py) through the valley's own land and trees, for every direction from the shot's
camera and, for the fog, at 48 distances: how much light still comes through, and how much is added from the sky, the moon or the sun, the dawn, the
windows. Every far surface looks its own direction and distance up (node group AIR Fog, put into this shot's own copies of the far materials), so a tree
stands in the fog where it stands in the valley. The clouds are in the world (AIR Clouds); the stars and the moon go out behind them.
Colours come from the hill's look through custom properties of the scene (air_*), keyed here; the files are tex/<shot>_fog.exr, tex/<shot>_sky.exr."""
import json, math, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, 'data'); TEX = os.path.join(HERE, 'tex'); BLEND = os.path.join(HERE, 'air.blend')
SUN_AZ = .35; MOON = np.array([.5, .866]) / math.hypot(.5, .866)
SHOTS = ('door', 'gate', 'ridge', 'setdown', 'alone', 'snowface', 'stories', 'wheel', 'blue', 'sing', 'pulls', 'steps', 'room', 'tea', 'hold', 'sun', 'title')
# ================================================================================================ the look's numbers (plain numpy: build/ uses the same)
def toward(az, el): e = math.radians(el); return np.array([-math.sin(az) * math.cos(e), -math.cos(az) * math.cos(e), math.sin(e)])
def moon_dir(el): e = math.radians(el); return np.array([MOON[0] * math.cos(e), MOON[1] * math.cos(e), math.sin(e)])
LUM = np.array([.2126, .7152, .0722]); _T = {}
def _table(n):
    if n not in _T: _T[n] = np.load(os.path.join(DATA, n + '.npy')).astype(np.float64)
    return _T[n]
def _lut(phi, el, row):
    L = _table('sky_lut'); u = np.clip(np.sqrt(np.clip(phi / math.pi, 0, 1)), .5 / 96, 1 - .5 / 96); v = np.clip(np.sqrt(np.clip(el / (math.pi / 2), 0, 1)), .5 / 128, 1 - .5 / 128); r = min(max(row, 0), 22.999); k = math.floor(r); f = r - k
    def tx(u, v):
        x = np.clip(u * L.shape[1] - .5, 0, L.shape[1] - 1.001); y = np.clip(v * L.shape[0] - .5, 0, L.shape[0] - 1.001); i, j = x.astype(int), y.astype(int); a, b = (x - i)[..., None], (y - j)[..., None]; return (L[j, i] * (1 - a) + L[j, i + 1] * a) * (1 - b) + (L[j + 1, i] * (1 - a) + L[j + 1, i + 1] * a) * b
    return tx((k + u) / 24, v) * (1 - f) + tx((k + 1 + u) / 24, v) * f
def sky(p, d):
    """the hill's clear sky (its group HILL Sky) in the directions d, from the scene's properties p"""
    d = np.atleast_2d(np.asarray(d, float)); d = d / np.linalg.norm(d, axis=-1, keepdims=True); el = np.arcsin(np.clip(d[..., 2], 0, 1)); h = d[..., :2] / (np.linalg.norm(d[..., :2], axis=-1, keepdims=True) + 1e-9); tot = 0
    for b in ('sk', 'mn'):
        w = _lut(np.arccos(np.clip(h @ np.array(p[b + '_az'][:2]), -1, 1)), el, p[b + '_row']) * p[b + '_gain']
        if b == 'mn': w = w * np.array([.66, .88, 1.18])
        else: l = (w @ LUM)[..., None]; w = (l + (w - l) * p['sk_sat']) * np.array(p['sk_tint'])
        tot = tot + w
    return tot / (1 + (tot @ LUM)[..., None] / p['sk_max']) + np.array(p['sk_floor'])
_Q = np.random.RandomState(1).normal(size=(6000, 3)); _Q[:, 2] = np.abs(_Q[:, 2])
def low_sun(el, km):
    """the colour and strength of direct sunlight some km up, for a sun at el degrees there"""
    t = _table('sun_tint'); x = min(max((el + 5) / 20 * 255, 0), 254.999); i = int(x); f = x - i; v = t[:, i] * (1 - f) + t[:, i + 1] * f; w = min(1.0, km / 9) ** .45; return v[0] * (1 - w) + v[1] * w
def colours(p, night, km=2.8):
    """what a look gives the air: -> the scene's air_* properties"""
    mean = sky(p, _Q).mean(0); key = np.array(p['key_col']) * math.pi; el = p['sk_el']; day = 1 - min(1.0, max(0.0, (-el - 6.5) / 4)); glow = sky(p, toward(SUN_AZ, 5.0))[0]
    o = dict(air_mean=mean * p['amb'], air_wv=.20 if not night else .5, air_ga=.94 if not night else 1.0)
    if night: o.update(air_k1=key * np.array([.89, .99, 1.11]) * 3.55, air_k2=np.array([1.0, .43, .12]) * 105.0, air_knee=.55)
    else: o.update(air_k1=glow * (.22 + .32 * math.exp(-2.2 * float(key @ LUM))) * np.array([1.0, .88, 1.0]), air_k2=key * np.array([1.36, 1.03, .70]), air_knee=1.5)
    # clouds: K1 the direct key, K2 the glow along the horizon
    if night: o.update(airc_k1=key * .72, airc_k2=np.zeros(3), airc_ga=.95, airc_wv=.5, airc_knee=.8, airc_mean=mean)
    else: s = low_sun(el + .30 + .22 * km, km); o.update(airc_k1=s * np.array([11.0, 6.8, 4.4]), airc_k2=glow * np.array([1.10, .62, .90]) * .85, airc_ga=.92, airc_wv=.06, airc_knee=1.6, airc_mean=mean * np.array([.74, .92, 1.24]))
    return {k: (float(v) if np.ndim(v) == 0 else tuple(float(c) for c in v)) for k, v in o.items()}
# ================================================================================================ what lies in the air, and when (film seconds)
def ss(a, b, x): t = min(1.0, max(0.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
def air_time(t): return t if t < 184 else t + 18000 * min(1.0, (t - 184) / 8)                                    # five hours go by while the stars wheel
def fog_state(t):
    """base (m above the river), swell, fall away from it, torn, edge, extinction (1/m), wind x, y (m/s), veil below the brow, more round the village, less in the near fields, among the houses (1/m), more under the woods to the right; and its seed"""
    w = ss(184, 186.5, t) * (1 - ss(190, 192.5, t)); d = ss(188, 246, t); base = 11.0 + .6 * ss(160, 184, t) + 2.2 * d; swell = lerp(15.0, 11.0, d) * (1 - .45 * w)
    return (base, swell, lerp(8.5, 8.0, d), lerp(6.5, 5.0, d) * (1 - .6 * w), lerp(1.6, 2.2, d) * (1 + .6 * w), lerp(.050, .036, d), -.41, -.58, 1.0, lerp(2.5, 1.0, d), lerp(3.0, 1.0, d), lerp(.0085, .003, d), 1.0 + 15.0 * ss(192, 212, t)), 12
def fog_lights(t): return dict(kind='moon', el=5.0, g=.72) if t < 192 else dict(kind='dawn', el=9.0, g=.62, sun=2.6)
def cloud_state(t, sky_=None):
    """layers [(kind, numbers, extinction per km)] and the directions of the two lights"""
    if t < 168: c = lerp(.07, -.17, ss(136, 170, t)); return dict(layers=[(0, [1.15, .62, c, 1.0, .006, -.004, 1.2, 11], 17.0)], key=('moon', 33.0), g=.80, km=1.4, wind=(.006, -.004))
    if t < 192: return dict(layers=[(1, [.9, 2.6, .05, 1.0, .006, -.004, .8, 5, 30, 62], 9.0)], key=('moon', 33.0), g=.80, km=1.6, wind=(.006, -.004))
    if t < 228: return dict(layers=[(2, [5.6, .75, .10, 1.0, .014, -.010, .9, 3, .55, 0, 0, .030], 3.2)], key=('sun', -1.2), g=.80, km=5.9, wind=(.014, -.010))
    return dict(layers=[(3, [2.5, .80, .02, 1.0, .008, -.006, 1.0, 14, .42, 0, 0, .030], 9.0), (2, [5.6, .75, .02, 1.0, .014, -.010, .9, 3, .55, 0, 0, .030], 3.2)], key=('sun', .9), g=.80, km=2.8, wind=(.008, -.006))
# ================================================================================================ Blender
try: import bpy; from mathutils import Vector
except ImportError: bpy = None
class _E:                                                                                                       # a socket; arithmetic makes nodes
    def __init__(s, n, k, v=False): s.n, s.k, s.v = n, k, v
    def _b(a, op, b, r=False):
        x, y = (b, a) if r else (a, b)
        if any((isinstance(q, _E) and q.v) or isinstance(q, (tuple, list)) for q in (a, b)):
            if op == 'MULTIPLY' and a.v and not isinstance(b, (tuple, list)) and not (isinstance(b, _E) and b.v): return a.n.vm('SCALE', a, scale=b)
            return a.n.vm(op, x, y)
        return a.n.m(op, x, y)
    def __add__(a, b): return a._b('ADD', b)
    def __sub__(a, b): return a._b('SUBTRACT', b)
    def __mul__(a, b): return a._b('MULTIPLY', b)
    def __truediv__(a, b): return a._b('DIVIDE', b)
    def __radd__(a, b): return a._b('ADD', b)
    def __rmul__(a, b): return a._b('MULTIPLY', b)
    def __rsub__(a, b): return a._b('SUBTRACT', b, True)
    def __rtruediv__(a, b): return a._b('DIVIDE', b, True)
class _N:
    def __init__(s, t): s.t, s.i = t, len(t.nodes)
    def node(s, k, **p): n = s.t.nodes.new(k); s.i += 1; n.location = (190 * (s.i // 10) - 1800, -180 * (s.i % 10)); [setattr(n, a, b) for a, b in p.items()]; return n
    def put(s, i, v):
        if isinstance(v, _E): s.t.links.new(v.k, i)
        elif v is not None:
            if hasattr(i.default_value, '__len__'): v = (v,) * 3 if not hasattr(v, '__len__') else tuple(v); i.default_value = v if len(i.default_value) == 3 else (*v[:3], 1.0)
            else: i.default_value = v
    def m(s, op, a, b=None, c=None, clamp=False): n = s.node('ShaderNodeMath', operation=op, use_clamp=clamp); [s.put(n.inputs[i], v) for i, v in enumerate((a, b, c))]; return _E(s, n.outputs[0])
    def vm(s, op, a, b=None, scale=None):
        n = s.node('ShaderNodeVectorMath', operation=op); s.put(n.inputs[0], a); s.put(n.inputs[1], b) if b is not None else None
        if scale is not None: s.put(n.inputs['Scale'], scale)
        f = op in ('DOT_PRODUCT', 'LENGTH'); return _E(s, n.outputs['Value' if f else 'Vector'], not f)
    def mn(s, a, b): return s.m('MINIMUM', a, b)
    def mx(s, a, b): return s.m('MAXIMUM', a, b)
    def clip(s, a, lo, hi): return s.mn(s.mx(a, lo), hi)
    def xyz(s, x, y, z): n = s.node('ShaderNodeCombineXYZ'); [s.put(n.inputs[i], v) for i, v in enumerate((x, y, z))]; return _E(s, n.outputs[0], True)
    def sep(s, v): n = s.node('ShaderNodeSeparateXYZ'); s.put(n.inputs[0], v); return [_E(s, o) for o in n.outputs]
    def mix(s, a, b, f, vec=False): n = s.node('ShaderNodeMix', data_type='VECTOR' if vec else 'FLOAT'); ii = [i for i in n.inputs if i.enabled]; s.put(ii[0], f); s.put(ii[1], a); s.put(ii[2], b); return _E(s, [o for o in n.outputs if o.enabled][0], vec)
    def prm(s, name, vec=False): n = s.node('ShaderNodeAttribute', attribute_type='VIEW_LAYER', attribute_name=name); return _E(s, n.outputs['Vector' if vec else 'Fac'], vec)
    def tex(s, im, uv): n = s.node('ShaderNodeTexImage', interpolation='Cubic', extension='EXTEND'); n.image = im; s.put(n.inputs[0], uv); return _E(s, n.outputs[0], True), _E(s, n.outputs[1])
    def shader_mix(s, f, a, b): n = s.node('ShaderNodeMixShader'); s.put(n.inputs[0], f); s.t.links.new(a, n.inputs[1]); s.t.links.new(b, n.inputs[2]); return n.outputs[0]
def _group(name, ins, outs):
    if name in bpy.data.node_groups: bpy.data.node_groups.remove(bpy.data.node_groups[name])
    t = bpy.data.node_groups.new(name, 'ShaderNodeTree'); K = dict(f='NodeSocketFloat', v='NodeSocketVector', c='NodeSocketColor', s='NodeSocketShader'); [t.interface.new_socket(n, in_out='INPUT', socket_type=K[k]) for n, k in ins]; [t.interface.new_socket(n, in_out='OUTPUT', socket_type=K[k]) for n, k in outs]
    N = _N(t); gi, go = N.node('NodeGroupInput'), N.node('NodeGroupOutput'); return N, {n: _E(N, gi.outputs[n], k in 'vc') for n, k in ins}, (lambda n, v: N.put(go.inputs[n], v))
def _image(fn):
    im = bpy.data.images.load(os.path.join(TEX, fn), check_existing=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; return im
def _clock(N, meta):
    """film seconds since the first marched moment. The clock is a property of the scene (air_t), never a key inside a node tree: animated trees make Blender visit every far material on every frame"""
    return N.prm('air_t') - (meta['frames'][0] - 1) / 24
def _atlas(N, im, M, x, y, tile):
    """a tile of the atlas at x, y (in its own pixels from its lower left corner)"""
    na, ne, P, C, R = M['na'], M['ne'], M['pad'], M['cols'], M['rows']; r = N.m('FLOOR', tile / float(C) + 1e-4); c = tile - r * float(C); return N.tex(im, N.xyz((c + (x + P) / float(na + 2 * P)) / float(C), (r + (y + P) / float(ne + 2 * P)) / float(R), 0.0))
def _keys(N, meta, fetch):
    """the two marched moments on either side of now"""
    n = len(meta['frames']); t = _clock(N, meta)
    if n == 1: return fetch(N.m('MULTIPLY', t, 0.0), t)
    q = N.clip(t / meta['dt'], 0.0, n - 1.0); k = N.mn(N.m('FLOOR', q), n - 2.0); f = q - k; (a, aw), (b, bw) = fetch(k, t - k * meta['dt']), fetch(k + 1.0, t - (k + 1.0) * meta['dt']); return N.mix(a, b, f, True), N.mix(aw, bw, f)
def fog_group(shot):
    M = json.load(open(os.path.join(TEX, shot + '_fog.json'))); im = _image(shot + '_fog.exr'); N, I, out = _group('AIR Fog ' + shot, [('Shader', 's')], [('Shader', 's')]); g = N.node('ShaderNodeNewGeometry'); P = _E(N, g.outputs['Position'], True) - tuple(M['cen']); V = _E(N, g.outputs['Incoming'], True); px, py, pz = N.sep(P); r = N.vm('LENGTH', P)
    az = N.m('ARCTAN2', px, py * -1.0); el = N.m('ARCSINE', N.clip(pz / r, -1.0, 1.0)); a0, a1, lo = [math.radians(v) for v in M['win']]; x = N.clip((az - a0) / (a1 - a0) * M['na'], .5, M['na'] - .5); s = 1.0 - N.m('POWER', N.clip(el / lo, 1e-6, 1.0), 2 / 3); y = N.clip(s * M['ne'], .5, M['ne'] - .5); ns = M['ns']; w = N.clip(N.m('LOGARITHM', N.mx(r, M['d0']) / M['d0'], math.e) / math.log(M['d1'] / M['d0']) * (ns - 1), 0.0, ns - 1.001); k = N.m('FLOOR', w); f = w - k
    def fetch(q, dt): (a, aw), (b, bw) = _atlas(N, im, M, x, y, q * ns + k), _atlas(N, im, M, x, y, q * ns + k + 1.0); return N.mix(a, b, f, True), N.mix(aw, bw, f)
    c, a = _keys(N, M, fetch); T, A, K1 = N.sep(c); S = N.prm('air_fog'); vx, vy, vz = N.sep(V * -1.0); sk = N.node('ShaderNodeGroup'); sk.node_tree = sky_group(); N.put(sk.inputs[0], N.xyz(vx, vy, .06)); far = N.m('POWER', 1.0 - N.m('EXPONENT', r * (-1 / 5600.0)), 1.5); wv = N.prm('air_wv'); amb = N.mix(N.prm('air_mean', True), _E(N, sk.outputs[0], True), wv + (1.0 - wv) * far, True)
    L = amb * (A * N.prm('air_ga')) + N.prm('air_k1', True) * K1 + N.prm('air_k2', True) * a; L = L * (S / (1.0 + N.vm('DOT_PRODUCT', L, tuple(LUM)) / N.prm('air_knee'))); fac = N.clip((1.0 - T) * S, 0.0, 1.0); e = N.node('ShaderNodeEmission'); N.put(e.inputs[0], L * (1.0 / N.mx(fac, 1e-4))); N.put(e.inputs[1], 1.0)
    # inside a surface: fac of the light is lost, L is added
    out('Shader', _E(N, N.shader_mix(N.mx(fac, 1e-4), I['Shader'].k, e.outputs[0]))); return N.t
def sky_group():
    """the clear air's light in a direction: the hill's own HILL Sky if it is here, else this module's copy of it (kept in air.blend)"""
    t = bpy.data.node_groups.get('AIR Sky')
    if t: return t
    with bpy.data.libraries.load(BLEND, link=False) as (a, b): b.node_groups = [n for n in a.node_groups if n == 'AIR Sky']
    return bpy.data.node_groups['AIR Sky']
def cloud_group(shot):
    """direction -> how much comes through, and the light added"""
    M = json.load(open(os.path.join(TEX, shot + '_sky.json'))); im = _image(shot + '_sky.exr'); N, I, out = _group('AIR Clouds ' + shot, [('Dir', 'v')], [('T', 'f'), ('Light', 'c')]); D = N.vm('NORMALIZE', I['Dir']); dx, dy, dz = N.sep(D); R, h = 6360.0, M['km']; zc = N.mx(dz, 0.0); dist = N.m('SQRT', zc * zc * (R * R) + (2 * R * h + h * h)) - zc * R
    a0, a1, e0, e1 = [math.radians(v) for v in M['win']]; am = (a0 + a1) / 2; wx, wy = M['wind']
    cx, cy = math.sin(am), -math.cos(am)
    def fetch(q, t):                                                                                            # t seconds after that moment the cloud here was upwind of here
        px, py = dx * dist - t * wx, dy * dist - t * wy; el = N.m('ARCTAN2', dz * dist, N.m('SQRT', px * px + py * py)); az = N.m('ARCTAN2', py * cx - px * cy, px * cx + py * cy); x = N.clip((az + (am - a0)) / (a1 - a0) * M['na'], .5, M['na'] - .5); y = N.clip((el - e0) / (e1 - e0) * M['ne'], .5, M['ne'] - .5); return _atlas(N, im, M, x, y, q)
    c, a = _keys(N, M, fetch); T, A, K1 = N.sep(c); el = N.m('ARCSINE', N.clip(dz, -1.0, 1.0)); S = N.prm('air_cloud'); sk = N.node('ShaderNodeGroup'); sk.node_tree = sky_group(); N.put(sk.inputs[0], N.xyz(dx, dy, N.mx(dz, .02))); amb = N.mix(N.prm('airc_mean', True), _E(N, sk.outputs[0], True), N.prm('airc_wv'), True)
    edge = N.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); N.put(edge.inputs[0], el); edge.inputs[1].default_value = e1; edge.inputs[2].default_value = e1 - math.radians(1.6); S = S * _E(N, edge.outputs[0])       # nothing ends at the window's upper edge
    low = N.node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); N.put(low.inputs[0], el); low.inputs[1].default_value = math.radians(.05); low.inputs[2].default_value = math.radians(1.15); S = S * _E(N, low.outputs[0])                    # and on the horizon the haze has them all
    L = amb * (A * N.prm('airc_ga')) + N.prm('airc_k1', True) * K1 + N.prm('airc_k2', True) * a; L = L * (S / (1.0 + N.vm('DOT_PRODUCT', L, tuple(LUM)) / N.prm('airc_knee'))); out('T', N.clip(1.0 - (1.0 - T) * S, 0.0, 1.0)); out('Light', L); return N.t
# ------------------------------------------------------------------------------------------------ into the scene
def _surface(nt):
    o = next((n for n in nt.nodes if n.type in ('OUTPUT_MATERIAL', 'OUTPUT_WORLD') and getattr(n, 'is_active_output', True)), None); i = o.inputs['Surface'] if o else None; return o, i, (i.links[0].from_socket if i and i.is_linked else None)
def _haze_node(nt):
    """the place where a material puts the air before its surface: its haze group (HILL Haze, or a copy by another name)"""
    for n in nt.nodes:
        if n.type == 'GROUP' and n.node_tree and 'haze' in n.node_tree.name.lower() and any(o.type == 'SHADER' for o in n.outputs): return n
def _fog_into(m, G):
    """the fog goes between a surface and what is seen of it; inside the mask of a leaf or a card, not round it"""
    nt = m.node_tree
    if any(n.type == 'GROUP' and n.node_tree and n.node_tree.name.startswith('AIR Fog') for n in nt.nodes): [setattr(n, 'node_tree', G) for n in nt.nodes if n.type == 'GROUP' and n.node_tree and n.node_tree.name.startswith('AIR Fog')]; return
    h = _haze_node(nt); o, i, s = _surface(nt); src = next(q for q in h.outputs if q.type == 'SHADER') if h else s
    if src is None: return
    if h is None and src.node.type == 'MIX_SHADER' and src.node.inputs[1].is_linked and src.node.inputs[1].links[0].from_node.type == 'BSDF_TRANSPARENT' and src.node.inputs[2].is_linked: src = src.node.inputs[2].links[0].from_socket
    to = [l.to_socket for l in src.links]; g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = G; g.location = (src.node.location.x + 180, src.node.location.y - 160); nt.links.new(src, g.inputs[0]); [nt.links.new(g.outputs[0], t) for t in to]
def _wanted(m): return m is not None and m.node_tree is not None and m.name.split('.')[0] != 'hill_mist' and _haze_node(m.node_tree) is not None
def _is_far(o):
    """out in the valley, not on the hill"""
    if o.type != 'MESH' or not any(_wanted(s.material) for s in o.material_slots): return False
    return max(math.hypot(*(o.matrix_world @ Vector(c)).to_2d()) for c in o.bound_box) > 250
def _fog_objects(scene, G, shot):
    """the far things become this shot's own (their meshes stay linked) and wear copies of their materials with the fog in them"""
    made = {}
    def own(m):
        if m.library is None: _fog_into(m, G); return m
        if m.name not in made: c = made[m.name] = m.copy(); c.name = m.name; _fog_into(c, G)
        return made[m.name]
    off = {l.collection for l in scene.view_layers[0].layer_collection.children if l.exclude}; scene.view_layers[0].update()
    def dress(q, mats):
        for sl, m in zip(q.material_slots, mats):
            if _wanted(m):
                k = own(m)
                if q.data.library is not None: sl.link = 'OBJECT'
                sl.material = k
    for c in list(scene.collection.children):
        if c in off: continue
        far = [o for o in c.all_objects if _is_far(o)]
        if not far: continue
        if c.library is None:                                                                                   # a collection of the shot's own: its far things are changed where they are
            for o in far:
                mats = [sl.material for sl in o.material_slots]
                if o.library is None: dress(o, mats)
                else: q = o.copy(); q.name = o.name; [(k.objects.link(q), k.objects.unlink(o)) for k in [c, *c.children_recursive] if o.name in k.objects and k.library is None]; dress(q, mats)
            continue
        new = bpy.data.collections.new(c.name); new.hide_render, new.hide_viewport = c.hide_render, c.hide_viewport; scene.collection.children.link(new)      # linked: the same collection again, the shot's own, with copies of its far things
        for o in c.all_objects:
            if o.name.split('.')[0] == 'valley_mist' or o.name in new.objects: continue
            if o in far: q = o.copy(); q.name = o.name; new.objects.link(q); dress(q, [sl.material for sl in o.material_slots])
            else: new.objects.link(o)
        scene.collection.children.unlink(c)
    return made
def _fcurves(idb):
    ad = idb.animation_data; act = ad.action if ad else None
    if act:
        for l in act.layers:
            for st in l.strips:
                for cb in st.channelbags:
                    for fc in list(cb.fcurves): yield cb, fc
def _props_at(scene, f):
    """the scene's look at a frame, from its keys"""
    P = {}
    for k in scene.keys():
        v = scene[k]
        if isinstance(v, (int, float)): P[k] = float(v)
        elif hasattr(v, '__len__') and not isinstance(v, (str, dict)) and len(v) and isinstance(v[0], (int, float)): P[k] = [float(c) for c in v]
    for cb, fc in _fcurves(scene):
        if fc.data_path.startswith('["'):
            k = fc.data_path[2:-2]
            if k in P: v = fc.evaluate(f); P[k] = (v if not isinstance(P[k], list) else [v if i == fc.array_index else c for i, c in enumerate(P[k])])
    return P
def _still(scene, name, v):
    for cb, fc in list(_fcurves(scene)):
        if fc.data_path == '["%s"]' % name: cb.fcurves.remove(fc)
    scene[name] = v
def _key(scene, name, f): scene.keyframe_insert('["%s"]' % name, frame=f)
def strength(scene, fog=1.0, clouds=1.0, frame=None):
    scene['air_fog'], scene['air_cloud'] = float(fog), float(clouds)
    if frame is not None: _key(scene, 'air_fog', frame); _key(scene, 'air_cloud', frame)
def _sky_things(scene, G):
    """the world gets the clouds in front of its sky (for the eye only: the light on the set stays as it was); the stars, the morning star and the moon go out behind them"""
    w = scene.world; nt = w.node_tree; o, i, s = _surface(nt); N = _N(nt); was = [q for q in nt.nodes if q.type == 'GROUP' and q.node_tree and q.node_tree.name.startswith('AIR Clouds')]
    if was: was[0].node_tree = G
    else: _world_clouds(N, nt, i, s, G)
    _stars_behind(scene, G)
def _world_clouds(N, nt, i, s, G):
    D = _E(N, N.node('ShaderNodeTexCoord').outputs['Generated'], True); g = N.node('ShaderNodeGroup'); g.node_tree = G; N.put(g.inputs[0], D); cam = _E(N, N.node('ShaderNodeLightPath').outputs['Is Camera Ray']); T = _E(N, g.outputs['T']); fac = N.mx((1.0 - T) * cam, 1e-4); b = N.node('ShaderNodeBackground'); N.put(b.inputs[0], _E(N, g.outputs['Light'], True) * (cam / fac)); N.put(b.inputs[1], 1.0); nt.links.new(N.shader_mix(fac, s, b.outputs[0]), i)
def _cirrus_unseen(scene):
    """the old cirrus is a drawing: it goes from the picture; what it adds to the light on the set stays"""
    nt = scene.world.node_tree if scene.world else None
    for n in [n for n in (nt.nodes if nt else ()) if n.type == 'ATTRIBUTE' and n.attribute_name == 'ci_dens' and not n.label]:
        n.label = 'for the light only'; to = [l.to_socket for l in n.outputs['Fac'].links]; N = _N(nt); v = _E(N, n.outputs['Fac']) * (1.0 - _E(N, N.node('ShaderNodeLightPath').outputs['Is Camera Ray'])); [nt.links.new(v.k, t) for t in to]
def _stars_behind(scene, G):
    for n in ('hill_stars', 'hill_star_trails', 'hill_moon_disc', 'hill_morning_star'):
        ob = scene.objects.get(n)
        for m in ([q.material for q in ob.material_slots] if ob else []):
            if m is None or m.library is not None: continue
            nt = m.node_tree; o, i, s = _surface(nt)
            if any(q.type == 'GROUP' and q.node_tree and q.node_tree.name.startswith('AIR Clouds') for q in nt.nodes): [setattr(q, 'node_tree', G) for q in nt.nodes if q.type == 'GROUP' and q.node_tree and q.node_tree.name.startswith('AIR Clouds')]; continue
            N = _N(nt); g = N.node('ShaderNodeGroup'); g.node_tree = G; N.put(g.inputs[0], _E(N, N.node('ShaderNodeNewGeometry').outputs['Incoming'], True) * -1.0); t = N.node('ShaderNodeBsdfTransparent'); nt.links.new(N.shader_mix(_E(N, g.outputs['T']), t.outputs[0], s), i)
def have(shot, kind): return os.path.exists(os.path.join(TEX, '%s_%s.exr' % (shot, kind)))
def _run_clock(scene):
    _still(scene, 'air_t', 0.0)
    for f in (-239, 7201): scene['air_t'] = (f - 1) / 24; _key(scene, 'air_t', f)
    for cb, fc in _fcurves(scene):
        if fc.data_path == '["air_t"]': [setattr(k, 'interpolation', 'LINEAR') for k in fc.keyframe_points]
NIGHT = ('door', 'gate', 'ridge', 'setdown', 'alone', 'snowface', 'stories', 'wheel')
def relight(scene, shot, f0, f1):
    """the air's colours again from the look the scene is keyed to now (put does it; call it if the look is changed afterwards)"""
    km = json.load(open(os.path.join(TEX, shot + '_sky.json')))['km'] if have(shot, 'sky') else 2.8
    for f in sorted({int(round(f0 + (f1 - f0) * i / 8)) for i in range(9)}):
        for k, v in colours(_props_at(scene, f), shot in NIGHT, km).items(): scene[k] = v if isinstance(v, float) else list(v); _key(scene, k, f)
    for cb, fc in _fcurves(scene):
        if fc.data_path.startswith('["air') and fc.data_path != '["air_t"]': [setattr(k, 'interpolation', 'LINEAR') for k in fc.keyframe_points]
def put(scene, cam, shot, f0, f1, fog=1.0, clouds=1.0):
    """bring this shot's air. Call it last, when the look is keyed over f0 .. f1"""
    _still(scene, 'ms_dens', 0.0); _cirrus_unseen(scene); _run_clock(scene)
    for o in scene.objects:
        if o.name.split('.')[0] == 'valley_mist' and o.library is None: o.hide_render = o.hide_viewport = True
    relight(scene, shot, f0, f1)
    strength(scene, fog if have(shot, 'fog') else 0.0, clouds if have(shot, 'sky') else 0.0); got = {}
    if have(shot, 'fog'): got['fog'] = _fog_objects(scene, fog_group(shot), shot)
    else: _fog_objects_off(scene)
    if have(shot, 'sky'): got['sky'] = cloud_group(shot); _sky_things(scene, got['sky'])
    return got
def _fog_objects_off(scene):
    """a shot that never sees the valley: only the old mist sheets go"""
    for c in list(scene.collection.children):
        if c.library is not None and any(o.name.split('.')[0] == 'valley_mist' for o in c.objects):
            new = bpy.data.collections.new(c.name); scene.collection.children.link(new); [new.objects.link(o) for o in c.all_objects if o.name.split('.')[0] != 'valley_mist']; scene.collection.children.unlink(c)
