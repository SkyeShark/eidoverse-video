"""glass.py: the round screen as a material. The drawing formulas of faces.py are written into shader nodes by letting numpy's functions run on node sockets, so what draw() shows is what the shader draws.
Every lamp has its own copy of the material; all copies are one and the same shader for the card (only numbers differ). The numbers of a face are vector inputs of the node 'FACE'; LEVEL is the node 'LEVEL'."""
import bpy, math
import numpy as np
import faces as FA

class S:
    """a node socket one can calculate with"""
    __array_priority__ = 100
    def __init__(s, t, o): s.t, s.o = t, o
    def m(s, op, *a, clamp=False):
        n = s.t.nodes.new('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate(a):
            if isinstance(v, S): s.t.links.new(v.o, n.inputs[i])
            else: n.inputs[i].default_value = float(v)
        return S(s.t, n.outputs[0])
    def __add__(s, b): return s if not isinstance(b, S) and b == 0 else s.m('ADD', s, b)
    __radd__ = __add__
    def __sub__(s, b): return s if not isinstance(b, S) and b == 0 else s.m('SUBTRACT', s, b)
    def __rsub__(s, b): return s.m('SUBTRACT', b, s)
    def __mul__(s, b): return s if not isinstance(b, S) and b == 1 else s.m('MULTIPLY', s, b)
    __rmul__ = __mul__
    def __truediv__(s, b): return s.m('DIVIDE', s, b)
    def __rtruediv__(s, b): return s.m('DIVIDE', b, s)
    def __pow__(s, b): return s.m('POWER', s, b)
    def __neg__(s): return s.m('MULTIPLY', s, -1)
    def clip(s, lo=None, hi=None, out=None, **k): return s.m('ADD', s, 0, clamp=True) if (lo, hi) == (0, 1) else s.m('MINIMUM', s.m('MAXIMUM', s, lo), hi)
    U = {'sqrt': 'SQRT', 'absolute': 'ABSOLUTE', 'cos': 'COSINE', 'sin': 'SINE', 'exp': 'EXPONENT', 'minimum': 'MINIMUM', 'maximum': 'MAXIMUM', 'add': 'ADD', 'subtract': 'SUBTRACT', 'multiply': 'MULTIPLY', 'divide': 'DIVIDE', 'power': 'POWER'}
    def __array_ufunc__(s, u, method, *a, **k):
        if u.__name__ == 'hypot': x, y = a; return s.m('SQRT', s.m('MULTIPLY_ADD', x, x, s.m('MULTIPLY', y, y)))
        return s.m(S.U[u.__name__], *[float(q) if not isinstance(q, S) else q for q in a])
def vec(t, op, *a, out=0, scale=None):
    n = t.nodes.new('ShaderNodeVectorMath'); n.operation = op
    for i, v in enumerate(a):
        if isinstance(v, bpy.types.NodeSocket): t.links.new(v, n.inputs[i])
        else: n.inputs[i].default_value = v
    if scale is not None: (t.links.new(scale, n.inputs['Scale']) if isinstance(scale, bpy.types.NodeSocket) else setattr(n.inputs['Scale'], 'default_value', scale))
    return n.outputs[out]

def face_group():
    """P (x, y in radii) and the vectors of a face -> Dark (distance), Glint (distance), Crease (strength), There"""
    g = bpy.data.node_groups.get('lamp_face')
    if g: return g
    g = bpy.data.node_groups.new('lamp_face', 'ShaderNodeTree'); I = g.interface; I.new_socket('P', in_out='INPUT', socket_type='NodeSocketVector')
    for k in FA.KEYS: I.new_socket(k, in_out='INPUT', socket_type='NodeSocketVector')
    for k in ('Dark', 'Glint', 'Crease', 'There', 'Dab', 'Tear', 'TearIn'): I.new_socket(k, in_out='OUTPUT', socket_type='NodeSocketFloat')
    i, o = g.nodes.new('NodeGroupInput'), g.nodes.new('NodeGroupOutput'); xyz = {}
    def V(k):
        if k not in xyz: n = g.nodes.new('ShaderNodeSeparateXYZ'); g.links.new(i.outputs[k], n.inputs[0]); xyz[k] = tuple(S(g, q) for q in n.outputs)
        return xyz[k]
    P = V('P'); gz = V('GZ'); bl = V('BL'); D = G = C = None; lo = lambda a, b: b if a is None else np.minimum(a, b); hi = lambda a, b: b if a is None else np.maximum(a, b)
    for j, K in enumerate('LR'):
        c = V(K + 'E1'); e = FA.d_eye(P, c, V(K + 'E2'), V(K + 'E3'), V(K + 'E4'), gz, bl[j]); D = lo(D, e); off = (c[0] + gz[0] * .6, c[1] + gz[1] * .6); l3 = V(K + 'L3')
        D = lo(D, FA.d_stroke(P, V(K + 'L1'), V(K + 'L2'), l3, off, FA.blink_t(l3[0], bl[j]))); D = lo(D, FA.d_stroke(P, V(K + 'B1'), V(K + 'B2'), V(K + 'B3'), steps=1))
        for k in ('G1', 'G2'): q = V(K + k); G = lo(G, np.maximum(np.hypot(P[0] - c[0] - gz[0] * 1.25 - q[0], P[1] - c[1] - gz[1] * 1.25 - q[1]) - q[2], e + .012))
        k = V(K + 'K3'); C = hi(C, k[2] * np.clip(.5 - FA.d_stroke(P, V(K + 'K1'), V(K + 'K2'), k, steps=1) * (1 / .014), 0, 1))
    D = lo(D, FA.d_eye(P, V('O1'), V('O2'), V('O3'), V('O4'))); one = (1.0, 1.0, 0.0); p = vec(g, 'MULTIPLY', i.outputs['P'], one)                                   # the mouth, 24 short lines, with vectors (cheaper); a point's third number is its half thickness
    for a, b in zip(range(FA.NM - 1), range(1, FA.NM)):
        A, B = i.outputs[f'M{a:02d}'], i.outputs[f'M{b:02d}']; pa = vec(g, 'SUBTRACT', p, A); ba = vec(g, 'SUBTRACT', B, A); b2 = vec(g, 'MULTIPLY_ADD', ba, one, (1e-6, 0, 0)); h = S(g, vec(g, 'DOT_PRODUCT', pa, b2, out=1)).m('DIVIDE', S(g, vec(g, 'DOT_PRODUCT', pa, b2, out=1)), S(g, vec(g, 'DOT_PRODUCT', b2, b2, out=1)), clamp=True)
        q = vec(g, 'SUBTRACT', pa, vec(g, 'SCALE', ba, scale=h.o)); n = g.nodes.new('ShaderNodeSeparateXYZ'); g.links.new(q, n.inputs[0]); D = np.minimum(D, S(g, vec(g, 'LENGTH', vec(g, 'MULTIPLY', q, one), out=1)) + S(g, n.outputs[2]))
    db, ds = V('DB'), V('DS'); dx, dy = P[0] - db[0], P[1] - db[1]; ca, sa = np.cos(ds[1]), np.sin(ds[1]); ex, ey = np.abs(ca * dx + sa * dy) - db[2] * ds[2], np.abs(ca * dy - sa * dx) - db[2]; dab = np.clip(np.maximum(ex, ey) * (-1 / .012) + .5, 0, 1) * ds[0]                      # where somebody has just been over it: a strip of white tape, which against the light is a little darker and colder
    w = FA.d_tear(P, V('T1'), V('T2')); tw = V('T2')[0]; D = D + FA.thin(gz[2])
    for k, v in zip(('Dark', 'Glint', 'Crease', 'There', 'Dab', 'Tear', 'TearIn'), (D, G, C, gz[2], dab, np.clip(1 - np.abs(w + .004) * 100, 0, 1) * tw, np.clip(w * -50, 0, 1) * tw)): g.links.new(v.o, o.inputs[k])
    return g

R = .0765; WIN = (lambda w: (w, *(lambda a: (a, (w[1] * a[2] - w[2] * a[1], w[2] * a[0] - w[0] * a[2], w[0] * a[1] - w[1] * a[0])))((lambda q: tuple(float(x) for x in q / np.linalg.norm(q)))(np.cross((0, 1, 0), w)))))(tuple(float(x) for x in np.array((-.52, .44, .73)) / np.linalg.norm((-.52, .44, .73))))      # where the shine comes from, seen from the lamp's own head, and its two directions across
DEPTH = .0022                                  # radius of the glass; how far the drawing lies behind its surface
WARM = (1.0, .845, .530)                                  # colour of the full light
BRIGHT = 1.25                                              # brightness of the screen in the middle: 84 % of white at the exposure of the film (+.30, 5700 K; build/curve.py), its rim 63 %
def material(name='lamp_glass'):
    """the screen: opal glass lit from behind, the face as something dark behind it, dust and the marks of fingers on it; dark mirroring glass when it is out"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; N.clear(); new = lambda k, **a: _set(N.new(k), a)
    out, bs = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeBsdfPrincipled'); L.new(bs.outputs[0], out.inputs[0]); f = N.new('ShaderNodeGroup'); f.node_tree = face_group(); f.name = f.label = 'FACE'
    for k, v in FA.state('one').items(): f.inputs[k].default_value = v
    lv = N.new('ShaderNodeValue'); lv.name = lv.label = 'LEVEL'; lv.outputs[0].default_value = 1.0; lv = S(t, lv.outputs[0])
    tc = N.new('ShaderNodeTexCoord'); ge = N.new('ShaderNodeNewGeometry'); vt = N.new('ShaderNodeVectorTransform'); vt.vector_type = 'VECTOR'; vt.convert_from, vt.convert_to = 'WORLD', 'OBJECT'; L.new(ge.outputs['Incoming'], vt.inputs[0]); v = vec(t, 'NORMALIZE', vt.outputs[0]); sx = N.new('ShaderNodeSeparateXYZ'); L.new(v, sx.inputs[0]); vx, vy = S(t, sx.outputs[0]), S(t, sx.outputs[1])
    s2 = (vx * vx + vy * vy) * (1 / 2.25); k = np.clip(1 - s2, .05, 1); k = 1 / np.sqrt(k) * (-1 / 1.5)                                       # the ray bent into the glass, down to the drawing
    P0 = vec(t, 'SCALE', tc.outputs['Object'], scale=1 / R); cx = N.new('ShaderNodeCombineXYZ'); L.new(vx.o, cx.inputs[0]); L.new(vy.o, cx.inputs[1]); at = lambda d: vec(t, 'ADD', P0, vec(t, 'SCALE', cx.outputs[0], scale=(k * (d / R)).o)); P1 = at(DEPTH); L.new(P1, f.inputs['P']); D, Gl, Cr, th, Db, Te, Ti = (S(t, f.outputs[q]) for q in ('Dark', 'Glint', 'Crease', 'There', 'Dab', 'Tear', 'TearIn'))
    P = N.new('ShaderNodeSeparateXYZ'); L.new(P1, P.inputs[0]); x, y = S(t, P.outputs[0]), S(t, P.outputs[1]); r2 = x * x + y * y
    ns = lambda sc, det, d=0.0, w=0.0: (lambda n: (L.new(vec(t, 'ADD', P1, (w, w * .7, 0)), n.inputs['Vector']), setattr(n.inputs['Scale'], 'default_value', sc), setattr(n.inputs['Detail'], 'default_value', det), setattr(n.inputs['Distortion'], 'default_value', d), S(t, n.outputs[0]))[-1])(N.new('ShaderNodeTexNoise'))
    cloud = ns(1.7, 2) * .7 + ns(6.0, 3, .3, 3.1) * .3; hx, hy = x + .06, y - .16; hot = np.exp((hx * hx + hy * hy) * -1.75)                 # opal glass is never quite even; it is brightest a little above the middle
    dr = r2 * r2; lum = (hot * .60 + .40 + (cloud - .5) * .17) * (1 - np.clip(dr * .30, 0, 1)) * (1 - np.clip((r2 - .86) * 7, 0, 1) * .42) * (1 - Db * .17)
    sm = lambda d, o, w: np.clip((d + o) * (1 / w) + .5, 0, 1); ink = lambda o, w: np.maximum(sm(D, o, w), sm(Gl * -1, 0, .020))
    soft = lambda q: q * q * (3 - 2 * q); T3 = [soft(ink(o, w)) for o, w in ((.0040, .0215), (.0012, .0175), (-.0004, .0150))]                         # red light goes further in the glass than blue: every edge is warm
    halo = np.exp(np.maximum(D, 0) * -17) * .13; low = 1 - np.sqrt(lv); tint = [(1.0, 0.0), (WARM[1], -.30), (WARM[2], -.36)]; ch = []
    for q0, (q, (c0, c1)) in enumerate(zip(T3, tint)):
        dark = q; ch.append(lum * (dark * .986 + .014) * (1 - Te * (.50, .58, .66)[q0]) * (1 + Ti * .13) * (1 - Cr * th * .5) * (1 + halo * th) * np.clip(low * low * c1 + c0 - (r2 * (.075, .200)[q0 - 1] if q0 else 0) + (Db * (.035, .12)[q0 - 1] if q0 else 0), .02, 1))
    col = N.new('ShaderNodeCombineColor')
    for q, c in enumerate(ch): L.new(c.o, col.inputs[q])
    # what lies ON the glass: a little dust, and the thin shine of a window that slides over the dome when one moves
    vd = N.new('ShaderNodeTexVoronoi'); L.new(P0, vd.inputs['Vector']); vd.inputs['Scale'].default_value = 21; vc = N.new('ShaderNodeSeparateColor'); L.new(vd.outputs['Color'], vc.inputs[0]); c0_, c1_ = S(t, vc.outputs[0]), S(t, vc.outputs[1]); speck = np.clip((c0_ * .135 - S(t, vd.outputs['Distance'])) * 24, 0, 1) * np.clip((c1_ - .62) * 40, 0, 1)
    ps = N.new('ShaderNodeSeparateXYZ'); L.new(P0, ps.inputs[0]); nx, ny = S(t, ps.outputs[0]) * .327, S(t, ps.outputs[1]) * .327; il = 1 / np.sqrt(nx * nx + ny * ny + 1); vz = S(t, sx.outputs[2]); dn = (vx * nx + vy * ny + vz) * il * il * 2; rx, ry, rz = dn * nx - vx, dn * ny - vy, dn - vz
    fw = np.maximum(rx * WIN[0][0] + ry * WIN[0][1] + rz * WIN[0][2], .05); wu = (rx * WIN[1][0] + ry * WIN[1][1] + rz * WIN[1][2]) / fw; wv = (rx * WIN[2][0] + ry * WIN[2][1] + rz * WIN[2][2]) / fw; bx = lambda q, h, e_: np.clip((h - np.abs(q)) * (1 / e_) + .5, 0, 1); shine = bx(wu + wv * wv * .10, .046, .045) * bx(wv, .33, .16) * (1 - bx(wv - .02, .008, .022) * .7)
    pl = N.new('ShaderNodeValue'); pl.name = pl.label = 'PLATE'; pl.outputs[0].default_value = 0.0; pl = S(t, pl.outputs[0])                                     # 1: read and empty: no dark mirror any more, only a pale grey plate
    wn = N.new('ShaderNodeValue'); wn.name = wn.label = 'WINDOW'; wn.outputs[0].default_value = .20; sh = shine * S(t, wn.outputs[0]) * (1 - speck * .5); gl = lv * BRIGHT; tot = N.new('ShaderNodeCombineColor')
    for q, (c, w_) in enumerate(zip(ch, (.72, .86, 1.0))): L.new((c * gl * (1 - speck * .20) + sh * w_ * (1 - pl * .7) + pl * (1 - lv) * lum * (.020, .0215, .024)[q]).o, tot.inputs[q])
    L.new(tot.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1.0
    dust = N.new('ShaderNodeTexNoise'); L.new(tc.outputs['Object'], dust.inputs['Vector']); dust.inputs['Scale'].default_value = 420; dust.inputs['Detail'].default_value = 4; du = np.clip((S(t, dust.outputs[0]) - .60) * 6, 0, 1); sm2 = ns(3.1, 5, 1.2, 7.7)
    bc = N.new('ShaderNodeMix'); bc.data_type = 'RGBA'; L.new(np.clip(speck * .8 + du * .12 + np.clip((sm2 - .50) * 1.2, 0, 1) * .05, 0, 1).o, bc.inputs[0]); bc.inputs[6].default_value = (.030, .026, .021, 1); bc.inputs[7].default_value = (.36, .33, .28, 1); b2 = N.new('ShaderNodeMix'); b2.data_type = 'RGBA'; L.new((pl * .96).o, b2.inputs[0]); L.new(bc.outputs[2], b2.inputs[6]); b2.inputs[7].default_value = (.43, .435, .44, 1); L.new(b2.outputs[2], bs.inputs['Base Color']); wp = N.new('ShaderNodeTexWave'); wp.wave_type = 'RINGS'; wp.rings_direction = 'Z'; L.new(vec(t, 'ADD', P0, (.62, -.35, 0)), wp.inputs['Vector']); wp.inputs['Scale'].default_value = 19; wp.inputs['Distortion'].default_value = 9; wp.inputs['Detail'].default_value = 4; wp.inputs['Detail Scale'].default_value = 2.5; wipe = np.clip((S(t, wp.outputs['Fac']) - .55) * 2.2, 0, 1) * np.clip((sm2 - .36) * 3, 0, 1)                      # somebody once wiped it with a sleeve
    L.new((np.clip((sm2 - .42) * 1.4, 0, 1) * .14 + .040 + du * .20 + wipe * .085).o, bs.inputs['Roughness']); bs.inputs['IOR'].default_value = 1.52; bs.inputs['Coat Weight'].default_value = 0
    return m
def _set(n, a):
    for k, v in a.items(): setattr(n, k, v)
    return n
