"""the house from outside, round the room of PLAN.md -> parts/house.blend: collections `house`, `doorstep`, `house_gone`"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import ground as G, json
from b_ground import finish, air_group, CC
R = np.random.RandomState(7); HX, HY = G.HOUSE; EAVE = 2.72; PITCH = math.radians(38); TAN = math.tan(PITCH); RIDGE = EAVE + HY * TAN; OV = .26; RK = .20
class Bag:
    """pieces of one material, one mesh: vertices, quads, uv (metres along and across the piece), tone (-1..1 per piece), sv (0 at the lower edge, 1 at the top)"""
    def __init__(s): s.V, s.F, s.U, s.T, s.S, s.n = [], [], [], [], [], 0
    def add(s, V, F, U, tone=0.0, sv=None): V = np.asarray(V, float); s.V.append(V); s.F.append(np.asarray(F) + s.n); s.U.append(np.asarray(U, float)); s.T.append(np.full(len(V), tone)); s.S.append(np.zeros(len(V)) if sv is None else np.asarray(sv, float)); s.n += len(V)
    def mesh(s, name, mat, col, smooth=False):
        ob = mesh_np(name, np.concatenate(s.V), np.concatenate(s.F), dict(tone=np.concatenate(s.T), sv=np.concatenate(s.S)), uv=np.concatenate(s.U), smooth=smooth, mat=mat, col=col); print('BUILT', name, len(ob.data.polygons), 'faces'); return ob
    def box(s, lo, hi, b=.004, tone=None, M=None, rough=0.0):
        """a board: a box with worn (bevelled) edges; uv runs along its longest side"""
        lo, hi = np.minimum(lo, hi), np.maximum(lo, hi); d = hi - lo; b = min(b, d.min() * .45); ax = np.argsort(-d); c = (lo + hi) / 2; V = []; idx = {}
        for sx in (0, 1):
            for sy in (0, 1):
                for sz in (0, 1):
                    for k in range(3): p = np.array([hi[0] if sx else lo[0], hi[1] if sy else lo[1], hi[2] if sz else lo[2]]); q = p.copy(); q += np.where(np.arange(3) == k, 0, 1) * b * np.where(np.array([sx, sy, sz]) == 1, -1, 1); idx[(sx, sy, sz, k)] = len(V); V.append(q)
        V = np.array(V); F = []
        for k in range(3):
            a, e = [(1, 2), (2, 0), (0, 1)][k]
            for sg in (0, 1):
                def g(u, v): t = [0, 0, 0]; t[k] = sg; t[a] = u; t[e] = v; return idx[(*t, k)]
                f = [g(0, 0), g(1, 0), g(1, 1), g(0, 1)]; F.append(f if sg else f[::-1])
        for k in range(3):                                                                   # the twelve edges
            a, e = [(1, 2), (2, 0), (0, 1)][k]
            for u in (0, 1):
                for v in (0, 1):
                    def g(w, face): t = [0, 0, 0]; t[k] = w; t[a] = u; t[e] = v; return idx[(*t, face)]
                    f = [g(0, a), g(1, a), g(1, e), g(0, e)]; F.append(f if (u + v) % 2 == 0 else f[::-1])
        for sx in (0, 1):
            for sy in (0, 1):
                for sz in (0, 1): f = [idx[(sx, sy, sz, k)] for k in (0, 1, 2)]; f = f if (sx + sy + sz) % 2 == 1 else f[::-1]; F.append(f + [f[2]])
        off = R.rand(2) * 7; U = np.stack([V[:, ax[0]] + off[0], V[:, ax[1]] + V[:, ax[2]] + off[1]], 1)
        if rough: V = V + R.normal(0, rough, V.shape)
        if M is not None: V = V @ np.asarray(M)[:3, :3].T + np.asarray(M)[:3, 3]
        s.add(V, F, U, R.uniform(-1, 1) if tone is None else tone)
def shingles(bag, o, ud, vd, nd, width, rows, e, holes=(), top=None, wmin=.075, wmax=.19, seed=1, t=.012):
    """courses of split shingles on a wall or roof: o = corner, ud along, vd up, nd out; holes = (u0, u1, v0, v1); top(u) = where the wall ends"""
    r = np.random.RandomState(seed); o, ud, vd, nd = (np.asarray(q, float) for q in (o, ud, vd, nd))
    for j in range(rows):
        u = -r.uniform(0, .1); v0 = j * e
        while u < width:
            w = r.uniform(wmin, wmax); a, b = max(u, 0), min(u + w - .0035, width); u += w
            if b - a < .02: continue
            lo = v0 + r.normal(0, .0016) - (r.random() < .05) * r.uniform(.003, .010); hi = v0 + e + .016; skip = False
            for (h0, h1, k0, k1) in holes:
                if b > h0 and a < h1 and hi > k0 and lo < k1:
                    if a < h0 - .02: b = h0
                    elif b > h1 + .02: a = h1
                    elif lo < k0 - .02: hi = k0
                    elif hi > k1 + .02: lo = k1
                    else: skip = True
            if skip or b - a < .012 or hi - lo < .02: continue
            ta = tb = hi
            if top is not None:
                ta, tb = min(hi, top(a)), min(hi, top(b))
                if max(ta, tb) < lo + .02: continue
                ta, tb = max(ta, lo + .004), max(tb, lo + .004)
            cup = r.normal(0, .0016); lift = abs(r.normal(0, .0022)) + (r.random() < .02) * .008; th = t * r.uniform(.8, 1.25); sk = r.normal(0, .0022); m = (a + b) / 2; on = lambda uu, vv, nn: o + ud * uu + vd * vv + nd * nn
            n0 = .006 + th + lift; n1 = .004; V = [on(a, lo - sk, n0), on(m, lo, n0 + cup), on(b, lo + sk, n0), on(a, ta, n1), on(m, (ta + tb) / 2, n1 + cup * .4), on(b, tb, n1), on(a, lo - sk, 0), on(m, lo, 0), on(b, lo + sk, 0), on(a, ta, -.004), on(b, tb, -.004)]
            F = [[0, 1, 4, 3], [1, 2, 5, 4], [6, 7, 1, 0], [7, 8, 2, 1], [6, 0, 3, 9], [2, 8, 10, 5]]; q = r.rand(2) * 9; U = [(uu + q[0], vv + q[1]) for uu, vv in ((a, lo), (m, lo), (b, lo), (a, hi), (m, hi), (b, hi), (a, lo - .012), (m, lo - .012), (b, lo - .012), (a, hi), (b, hi))]
            bag.add(V, F, U, r.uniform(-1, 1), [0, 0, 0, 1, 1, 1, -.3, -.3, -.3, 1, 1])
def lathe(bag, c, prof, k=24, tone=0.0, axis=2, M=None):
    """prof = [(radius, height), ...] turned round c"""
    a = np.arange(k) / k * 2 * math.pi; V = []; U = []
    for r, h in prof:
        for q in a: p = [r * math.cos(q), r * math.sin(q), h]; V.append(np.roll(p, axis - 2) if axis != 2 else p); U.append((q * .1 + h, r + h))
    F = [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j] for i in range(len(prof) - 1) for j in range(k)]; bag.add(np.array(V) + np.asarray(c), F, U, tone)
# ---------------------------------------------------------------- materials
def uvn(N, sc=1.0, rot=False): t = N.node('ShaderNodeUVMap'); a, b, _ = N.sep(E(N, t.outputs[0], True)); return (N.xyz(b * sc, a * sc, 0.0) if rot else N.xyz(a * sc, b * sc, 0.0))
def bump(N, h, dist, strength=1.0, normal=None):
    n = N.node('ShaderNodeBump'); N.put(n.inputs['Height'], h); N.put(n.inputs['Distance'], dist); N.put(n.inputs['Strength'], strength)
    if normal is not None: N.put(n.inputs['Normal'], normal)
    return E(N, n.outputs[0], True)
def principled(N, o, col, rough, nrm=None, metal=0.0, spec=.45, air=1.0, emit=None):
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], col); N.put(b.inputs['Roughness'], rough); N.put(b.inputs['Metallic'], metal); N.put(b.inputs['Specular IOR Level'], spec)
    if nrm is not None: N.put(b.inputs['Normal'], nrm)
    if emit is not None: N.put(b.inputs['Emission Color'], emit); b.inputs['Emission Strength'].default_value = 1.0
    finish(N, o, b.outputs[0], air); return b
def geo(N): g = N.node('ShaderNodeNewGeometry'); return E(N, g.outputs['Position'], True), E(N, g.outputs['Normal'], True)
def m_shingle(roof=False):
    m, N, o = material('house_shingle_roof' if roof else 'house_shingle'); P, Nn = geo(N); tone = N.attr('tone'); sv = N.attr('sv'); uv = uvn(N, 1 / 1.05); x, y, z = N.sep(P)
    c = N.tex(CC('wood_planks_grey', 'diff'), uv, ext='REPEAT'); h = N.sep(N.tex(CC('wood_planks_grey', 'disp'), uv, ext='REPEAT'))[0]; L = N.lum(c); col = N.mix(N.xyz(L, L, L), c, .22) * (2.35, 2.32, 2.26)
    fib = N.noise(uv * (150.0, 6.0, 1.0), 1.0, 3.0, .6); tint = N.mix((.88, .92, .96), (1.04, .93, .80), N.ss(.1, 1.0, tone)); col = col * tint * (tone * .20 + .92) * (fib * .5 + .75)
    wash = N.noise(P * (1.2, 1.2, .5), 1.0, 4.0, .6); col = col * N.mix(.62, 1.12, N.ss(.35, .66, wash)); col = col * N.ss(1.02, .60, sv, .42, 1.0); col = N.mix(col, col * (.55, .53, .52), N.ss(.05, -.02, sv))
    if not roof: low = N.ss(.75, .12, z + (wash - .5) * .5); col = N.mix(col, (.055, .062, .050), low * .55)
    dust = N.ss(.60, .72, N.noise(P, 7.0, 4.0, .65)) * N.ss(.16, .02, sv) * (.8 if not roof else 1.0) * N.ss(-.1, .2, N.sep(Nn)[1] + N.sep(Nn)[2] * 2.0); col = N.mix(col, (.72, .77, .84), dust * .75)
    principled(N, o, col, N.mix(.86, .62, fib), bump(N, h * .6 + fib * .4, .0022), spec=.3); return m
def m_paint(name, base, wear=.5, wood=(.25, .24, .225), gloss=.42):
    """old paint on wood: yellowed and washed out in places, off to the grey wood along the grain and at the edges"""
    m, N, o = material(name); P, Nn = geo(N); uv = uvn(N); tone = N.attr('tone'); a = N.noise(uv * (3.0, 34.0, 1.0), 1.0, 5.0, .62); b = N.noise(P, 2.2, 3.0, .6); c = N.noise(P, 38.0, 3.0, .6); e = N.node('ShaderNodeNewGeometry'); point = E(N, e.outputs['Pointiness'])
    off = N.ss(.60, .66, a * .72 + b * .30 + wear * .06 - .02 + (c - .5) * .10); dirt = N.ss(.35, .75, N.noise(P * (3.0, 3.0, .7), 1.0, 4.0, .65)); col = N.mix(base, tuple(k * f for k, f in zip(base, (.74, .70, .60))), dirt * .55); col = col * (tone * .035 + 1.0)
    g = N.noise(uv * (4.0, 160.0, 1.0), 1.0, 3.0, .6); w = N.xyz(*wood) * (g * .9 + .5); col = N.mix(col, w, off * wear * 1.4); principled(N, o, col, N.mix(gloss, .8, off) + dirt * .15, bump(N, N.mix(a * .25, g * .5 - .6, off), .0012)); return m
def m_snow(name='shore_snow'):
    m, N, o = material(name); P, Nn = geo(N); n = N.noise(P, 3.0, 4.0, .6); k = N.noise(P, 60.0, 3.0, .6); principled(N, o, N.mix((.74, .79, .86), (.82, .86, .91), n), .62, bump(N, n * .7 + k * .12, .020), spec=.3); return m
def m_metal(name, col, rough, rust=0.0, metal=1.0):
    m, N, o = material(name); P, Nn = geo(N); a = N.noise(P, 9.0, 5.0, .65); r = N.ss(.55, .68, a) * rust; c = N.mix(col, (.16, .062, .026), r); principled(N, o, c * (N.noise(P, 34.0, 3.0, .6) * .5 + .75), N.mix(rough, .85, r) + (a - .5) * .25, bump(N, a, .001), metal=metal * (1.0 - r) if rust else metal); return m
def m_glass():
    """old panes: mostly clear, a cold mirror at a slant, salt at the edges"""
    m, N, o = material('house_glass'); P, Nn = geo(N); w = N.norm(Nn + (N.noise(P, 2.6, 2.0, .5, color=True) - (.5, .5, .5)) * .05); t = N.node('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (.90, .92, .90, 1); g = N.node('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .06; N.put(g.inputs['Normal'], w); f = N.node('ShaderNodeFresnel'); f.inputs[0].default_value = 1.5
    salt = N.node('ShaderNodeBsdfDiffuse'); salt.inputs[0].default_value = (.7, .72, .74, 1); mx = N.node('ShaderNodeMixShader'); N.put(mx.inputs[0], N.mx(E(N, f.outputs[0]) * 1.5, .05)); N.t.links.new(t.outputs[0], mx.inputs[1]); N.t.links.new(g.outputs[0], mx.inputs[2]); m2 = N.node('ShaderNodeMixShader'); N.put(m2.inputs[0], (N.ss(.50, .85, N.noise(P, 5.0, 5.0, .7)) * .10 + .012)); N.t.links.new(mx.outputs[0], m2.inputs[1]); N.t.links.new(salt.outputs[0], m2.inputs[2]); N.t.links.new(m2.outputs[0], o.inputs['Surface']); m.surface_render_method = 'BLENDED'; m.use_transparent_shadow = False; return m
LAMPS = [((0.0, 0.0, 1.95), .55), ((-1.05, 1.62, 1.18), .16), ((-2.3, -1.5, 1.05), .10)]
def m_inside():
    """what one sees through the panes: the room's boards and papers in the light of its three lamps (worked out here, no lamps needed); scene property sh_win = how bright"""
    m, N, o = material('house_inside'); P, Nn = geo(N); x, y, z = N.sep(P); e = None
    for (q, s) in LAMPS: d = N.vm('SUBTRACT', q, P); r2 = N.dot(d, d) + .02; k = N.mx(N.dot(N.norm(d), Nn), 0.0) * .85 + .15; v = k / r2 * s; e = v if e is None else e + v
    board = N.ss(.0, .06, N.m('ABSOLUTE', N.m('FRACT', (x + y) / .104) - .5)); col = N.xyz(.78, .70, .56) * (board * .22 + .78) * (N.noise(P, 1.5, 3.0, .6) * .5 + .75); pap = N.attr('tone'); col = N.mix(col, (.98, .93, .82), N.ss(.5, .9, pap)); col = N.mix(col, (.16, .11, .07), N.ss(-.5, -.9, pap))
    day = (N.ss(1.9, -1.9, y) * .5 + .5) * N.ss(2.6, .6, z) + .25; em = N.node('ShaderNodeEmission'); N.put(em.inputs[0], col * (1.0, .64, .32) * ((e + .05) * N.prm('sh_win') * 5.2) + col * (.82, .95, 1.0) * (day * N.prm('sh_day') * .26)); em.inputs[1].default_value = 1.0; N.t.links.new(em.outputs[0], o.inputs['Surface']); return m
def m_glow(name, col, k):
    m, N, o = material(name); em = N.node('ShaderNodeEmission'); N.put(em.inputs[0], col); N.put(em.inputs[1], N.prm('sh_win') * k); N.t.links.new(em.outputs[0], o.inputs['Surface']); return m
# ---------------------------------------------------------------- building
def build():
    sc = reset(); air_group(); H = collection('house'); ST = collection('doorstep'); GO = collection('house_gone'); W = [(-1.95, -.65, .86, 2.12), (.65, 1.95, .86, 2.12)]; DY = (-.73, .13); DZ = 2.03; AT = (-.26, .26, 3.05, 3.62)
    white = m_paint('house_white', (.70, .70, .66), .55); dark = m_paint('house_door_paint', (.050, .092, .098), .5, gloss=.36); sh = m_shingle(); shr = m_shingle(True); snow = m_snow()
    B = Bag()                                                                                # sheathing: the walls themselves
    for sy in (-1, 1):
        y0, y1 = sorted((sy * HY, sy * (HY - .15))); xs = [-HX, HX] if sy < 0 else [-HX, -1.95, -.65, .65, 1.95, HX]
        for i, (a, b) in enumerate(zip(xs, xs[1:])):
            if sy > 0 and i in (1, 3): B.box((a, y0, 0), (b, y1, .86), .001); B.box((a, y0, 2.12), (b, y1, EAVE), .001)
            else: B.box((a, y0, 0), (b, y1, EAVE), .001)
    for sx in (-1, 1):
        x0, x1 = sorted((sx * HX, sx * (HX - .15))); B.box((x0, -HY, 0), (x1, DY[0], EAVE), .001); B.box((x0, DY[1], 0), (x1, HY, EAVE), .001); B.box((x0, DY[0], DZ), (x1, DY[1], EAVE), .001)
        g = lambda y: EAVE + (HY - abs(y)) * TAN - .03; ys = [-HY, -.26, .26, HY]
        for y0, y1, z0, z1 in ((-HY, -.26, EAVE, None), (.26, HY, EAVE, None), (-.26, .26, EAVE, AT[2]), (-.26, .26, AT[3], None)):
            V = [(x, y, z) for x in (x0, x1) for y, z in ((y0, z0), (y1, z0), (y1, z1 if z1 else g(y1)), (0 if (y0 < 0 < y1) else y1, z1 if z1 else g(0) if y0 < 0 < y1 else g(y1)), (y0, z1 if z1 else g(y0)))]; B.add(V, [[0, 1, 2, 3], [0, 3, 4, 4], [5, 8, 7, 6], [5, 9, 9, 8]], [(0, 0)] * 10)
    B.mesh('house_sheathing', m_paint('house_sheath', (.05, .045, .04), 0), H)
    S = Bag(); e = .135; n = 20; off = .10; hN = [(h0 + HX - .10, h1 + HX + .10, z0 - .14 - .02, z1 - .14 + .10) for h0, h1, z0, z1 in W]
    shingles(S, (-HX, HY, .14), (1, 0, 0), (0, 0, 1), (0, 1, 0), 2 * HX, 19, e, hN, seed=2); shingles(S, (HX, -HY, .14), (-1, 0, 0), (0, 0, 1), (0, -1, 0), 2 * HX, 19, e, seed=3)
    for sx in (1, -1):
        dh = (HY + DY[0] - .10, HY + DY[1] + .10) if sx > 0 else (HY - DY[1] - .10, HY - DY[0] + .10); ah = (HY + AT[0] - .08, HY + AT[1] + .08); tp = lambda u: EAVE - .14 + (HY - abs(u - HY)) * TAN - .02
        shingles(S, (sx * HX, -sx * HY, .14), (0, sx, 0), (0, 0, 1), (sx, 0, 0), 2 * HY, 32, e, [(dh[0], dh[1], -1, DZ - .14 + .11), (ah[0], ah[1], AT[2] - .14 - .08, AT[3] - .14 + .08)], tp, seed=5 + sx)
    S.mesh('house_shingles', sh, H)
    # roof: two slopes of shingles, boards at the edges
    Q = Bag(); L = (HY + OV) / math.cos(PITCH)
    for sy in (-1, 1): shingles(Q, (-sy * (-HX - RK) if sy < 0 else (HX + RK), sy * (HY + OV), EAVE - OV * TAN + .13), (-sy, 0, 0) if sy > 0 else (-1, 0, 0) if False else (1 if sy < 0 else -1, 0, 0), (0, -sy * math.cos(PITCH), math.sin(PITCH)), (0, sy * math.sin(PITCH), math.cos(PITCH)), 2 * (HX + RK), int(L / .13), .13, seed=11 + sy) if False else shingles(Q, ((-HX - RK) if sy < 0 else (HX + RK), sy * (HY + OV), EAVE - OV * TAN + .13), (1 if sy < 0 else -1, 0, 0), (0, -sy * math.cos(PITCH), math.sin(PITCH)), (0, sy * math.sin(PITCH), math.cos(PITCH)), 2 * (HX + RK), int(L / .13) + 1, .13, seed=11 + sy)
    Q.mesh('house_roof', shr, H); T = Bag()
    for sy in (-1, 1):
        a = np.array([0, sy * (HY + OV), EAVE - OV * TAN]); b = np.array([0, 0, EAVE + HY * TAN]); X0, X1 = -HX - RK, HX + RK
        V = [(x, *p) for x in (X0, X1) for p in ((a[1], a[2] + .02), (0, b[2] + .02), (0, b[2] + .128), (a[1], a[2] + .128))]; T.add(V, [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [3, 2, 6, 7], [0, 3, 7, 4]] if sy > 0 else [[3, 2, 1, 0], [4, 5, 6, 7], [1, 5, 4, 0], [7, 6, 2, 3], [4, 7, 3, 0]], [(p[0], p[1] + p[2]) for p in V], -.5)
        T.box((X0, sy * (HY + OV) - .012, EAVE - OV * TAN - .06), (X1, sy * (HY + OV) + .012, EAVE - OV * TAN + .125), .004)                          # fascia
        T.box((X0 + .1, sy * HY, EAVE - .19), (X1 - .1, sy * (HY + .024), EAVE - .02), .004); T.box((X0 + .02, sy * HY, EAVE - .035), (X1 - .02, sy * (HY + OV), EAVE - .012), .003)
        for sx in (-1, 1):                                                                    # rakes
            A = math.atan2(TAN, 1); M = np.eye(4); c, s = math.cos(PITCH), math.sin(PITCH); M[:3, :3] = np.array([[1, 0, 0], [0, -sy * c, -sy * -s * -1], [0, s, c]]); M[:3, 1] = (0, -sy * c, s); M[:3, 2] = (0, sy * s, c); M[:3, 0] = (1, 0, 0); M[:3, 3] = (sx * (HX + RK), sy * (HY + OV), EAVE - OV * TAN + .02); T.box((-.013, -.01, -.075), (.013, L + .01, .108), .004, M=M)
    c = .10
    for sx in (-1, 1):
        for sy in (-1, 1): T.box((sx * (HX - c), sy * HY, .0), (sx * (HX + .026), sy * (HY + .026), EAVE - .02), .005); T.box((sx * HX, sy * (HY - c), .0), (sx * (HX + .0262), sy * (HY + .0262), EAVE - .02), .005)
        T.box((sx * HX, -HY, 0), (sx * (HX + .030), DY[0] - .10, .15), .005); T.box((sx * HX, DY[1] + .10, 0), (sx * (HX + .030), HY, .15), .005)
    for sy in (-1, 1): T.box((-HX, sy * HY, 0), (HX, sy * (HY + .030), .15), .005)
    GL = Bag(); IN = Bag()
    def casing(put, a, b, z0, z1, w=.095):
        put(a - w, a, z0 - .01, z1 + w, 0, .024); put(b, b + w, z0 - .01, z1 + w, 0, .024); put(a - w - .015, b + w + .015, z1, z1 + w, 0, .028); put(a - w - .03, b + w + .03, z1 + w, z1 + w + .025, 0, .05)
    for a, b, z0, z1 in W:                                                                    # the two windows to the sea
        put = lambda x0, x1, u0, u1, d0, d1, k=.004: T.box((x0, HY + d0, u0), (x1, HY + d1, u1), k); casing(put, a, b, z0, z1); put(a - .12, b + .12, z0 - .045, z0, -.13, .062, .006)
        for x0, x1 in ((a, a + .02), (b - .02, b)): put(x0, x1, z0, z1, -.15, 0, .002)
        put(a, b, z1 - .02, z1, -.15, 0, .002); mid = (z0 + z1) / 2
        for lo, hi, d in ((z0, mid + .018, -.105), (mid - .018, z1 - .02, -.065)):
            a_, b_ = a + .02, b - .02; put(a_, a_ + .042, lo, hi, d - .018, d + .018, .003); put(b_ - .042, b_, lo, hi, d - .018, d + .018, .003); put(a_, b_, lo, lo + (.062 if lo == z0 else .036), d - .018, d + .018, .003); put(a_, b_, hi - .036, hi, d - .018, d + .018, .003)
            for k in (1, 2): xx = a_ + (b_ - a_) * k / 3; put(xx - .009, xx + .009, lo, hi, d - .012, d + .012, .002)
            GL.add([(a_, HY + d, lo), (b_, HY + d, lo), (b_, HY + d, hi), (a_, HY + d, hi)], [[1, 0, 3, 2]], [(0, 0), (1, 0), (1, 1), (0, 1)])
    for sx in (-1, 1):                                                                        # attic windows and doors
        put = lambda y0, y1, u0, u1, d0, d1, k=.004: T.box((sx * (HX + d0), y0, u0), (sx * (HX + d1), y1, u1), k); a, b, z0, z1 = AT; casing(put, a, b, z0, z1, .075); put(a - .1, b + .1, z0 - .035, z0, -.1, .05)
        put(a, a + .035, z0, z1, -.07, -.03); put(b - .035, b, z0, z1, -.07, -.03); put(a, b, z0, z0 + .04, -.07, -.03); put(a, b, z1 - .035, z1, -.07, -.03); put(-.010, .010, z0, z1, -.065, -.035, .002); put(a, b, (z0 + z1) / 2 - .01, (z0 + z1) / 2 + .01, -.065, -.035, .002)
        V = [(sx * (HX - .05), y, z) for y, z in ((a, z0), (b, z0), (b, z1), (a, z1))]; GL.add(V, [[0, 1, 2, 3] if sx > 0 else [3, 2, 1, 0]], [(0, 0), (1, 0), (1, 1), (0, 1)])
        casing(put, DY[0], DY[1], .06, DZ, .10); put(DY[0], DY[1], .0, .065, -.15, .05, .008); [put(p, q, .06, DZ, -.15, .0, .002) for p, q in ((DY[0], DY[0] + .012), (DY[1] - .012, DY[1]))]
    T.mesh('house_trim', white, H); GL.mesh('house_glass', m_glass(), H)
    D = Bag(); BR = Bag()                                                                     # doors: frame of stiles and rails, sunk panels; letter slot and knob
    for sx in (-1, 1):
        y0, y1 = DY[0] + .014, DY[1] - .014; f = -.045; bx = lambda a, b, u, v, d0, d1, k=.004: D.box((sx * (HX + d0), a, u), (sx * (HX + d1), b, v), k); z0, z1 = .072, DZ - .006; st = .105; my = (y0 + y1) / 2; rails = [z0, z0 + .20, .84, 1.06, 1.60 + .0, 1.60 + .10, z1 - .11, z1]
        bx(y0 + .02, y1 - .02, z0 + .02, z1 - .02, f - .030, f - .014); [bx(p, q, z0, z1, f - .04, f) for p, q in ((y0, y0 + st), (y1 - st, y1), (my - .05, my + .05))]; [bx(y0 + st - .002, y1 - st + .002, p, q, f - .038, f - .0015) for p, q in zip(rails[::2], rails[1::2])]
        for p, q in ((y0 + st + .03, my - .08), (my + .08, y1 - st - .03)): [bx(p, q, u + .03, v - .03, f - .03, f - .006, .012) for u, v in zip(rails[1::2], rails[2::2])]
        k = lambda a, b, u, v, d0, d1, w=.002: BR.box((sx * (HX + d0), a, u), (sx * (HX + d1), b, v), w)
        if sx > 0: k(my - .135, my + .135, .915, .985, f, f + .005); k(my - .110, my + .110, .930, .970, f + .004, f + .010, .003)
        kx = sx * (HX + f); ky = y0 + .055 if sx > 0 else y1 - .055; lathe(BR, (0, 0, 0), [(.028, 0), (.028, .004), (.010, .008), (.010, .030), (.024, .038), (.029, .052), (.024, .066), (.008, .072), (0.0005, .073)], 20); BR.V[-1] = BR.V[-1][:, [2, 1, 0]] * (sx, 1, 1) + (kx, ky, 1.02)
    D.mesh('house_doors', dark, H); BR.mesh('house_brass', m_metal('house_brass', (.62, .42, .16), .38, .25), H, True)
    I = Bag(); x, y = 2.585, 1.985; q = lambda V, t=0.0: I.add(V, [[0, 1, 2, 3]], [(0, 0)] * 4, t)                                    # the room seen through the panes
    q([(-x, -y, 0), (x, -y, 0), (x, -y, 2.55), (-x, -y, 2.55)][::-1]); q([(-x, -y, 0), (-x, y, 0), (-x, y, 2.55), (-x, -y, 2.55)]); q([(x, -y, 0), (x, y, 0), (x, y, 2.55), (x, -y, 2.55)][::-1]); q([(-x, -y, 2.55), (x, -y, 2.55), (x, y, 2.55), (-x, y, 2.55)][::-1]); q([(-x, -y, .0), (x, -y, .0), (x, y, .0), (-x, y, .0)], -.3)
    for s in json.load(open(os.path.join(SHORE, '..', '..', 'papers', 'layout.json'))): w, h = s['w'] / 2, s['h'] / 2; a = math.radians(s['rot']); q([(s['x'] + u * math.cos(a) - v * math.sin(a), -y + .006, s['z'] + u * math.sin(a) + v * math.cos(a)) for u, v in ((-w, -h), (-w, h), (w, h), (w, -h))], 1.0)
    I.box((1.0, -1.98, 0), (2.5, -1.72, 2.10), tone=-1); I.box((-1.95, 1.3, .70), (-.65, 1.94, .74), tone=-1); I.box((-1.47, 1.40, .74), (-1.13, 1.70, .90), tone=-1); [I.box((a, -.01, 2.0), (a + .008, .01, 2.55), tone=-1) for a in (0,)]
    o = I.mesh('house_inside', m_inside(), H); o.visible_shadow = False
    SHD = Bag(); lathe(SHD, (0, 0, 1.86), [(.21, 0), (.06, .16), (.02, .18)], 28); lathe(SHD, (-1.05, 1.62, 1.08), [(.095, 0), (.04, .13), (.01, .14)], 24); o = SHD.mesh('house_lampshades', m_glow('house_shade', (1.0, .56, .22), 9.0), H, True); o.visible_shadow = False
    A = Bag(); [A.add([(sx * (HX - .14), y, z) for y, z in ((-.3, 3.0), (.3, 3.0), (.3, 3.7), (-.3, 3.7))], [[0, 1, 2, 3]], [(0, 0)] * 4) for sx in (-1, 1)]; o = A.mesh('house_attic_glow', m_glow('house_attic', (1.0, .50, .19), 2.6), H); o.visible_shadow = False
    # gutters, pipe down, stove pipe, the lamp by the door, ice
    MT = Bag(); r = .055
    for sy in (-1, 1):
        a = np.linspace(math.pi, 2 * math.pi, 9); yy = sy * (HY + OV + .068); zz = EAVE - OV * TAN + .055; xs = np.linspace(-HX - RK, HX + RK, 13); sag = lambda x: -.012 * math.sin((x + 3) * 1.7); V = [(x, yy + rr * math.cos(k), zz + sag(x) + rr * math.sin(k)) for rr in (r, r - .004) for x in xs for k in a]; n = len(a); F = []
        for side in (0, 1): F += [[f if side == 0 else f[::-1]][0] for f in ([side * n * 13 + i * n + j, side * n * 13 + (i + 1) * n + j, side * n * 13 + (i + 1) * n + j + 1, side * n * 13 + i * n + j + 1] for i in range(12) for j in range(n - 1))]
        MT.add(V, F, [(p[0], p[2]) for p in V]); lathe(MT, (sy * -(HX - .06), sy * (HY + .075), .22), [(.034, 0), (.034, zz - .46)], 14)
    MT.mesh('house_gutters', m_metal('house_zinc', (.42, .44, .46), .55, .35), H, True); PI = Bag(); px, py = 1.15, -.85; z0 = EAVE + (HY - abs(py)) * TAN + .08; lathe(PI, (px, py, 0), [(.078, z0 - .15), (.078, z0 + .55), (.084, z0 + .55), (.084, z0 + .57), (.078, z0 + .57), (.078, z0 + 1.10), (.070, z0 + 1.10), (.070, z0 + 1.0)], 24); lathe(PI, (px, py, 0), [(.16, z0 + 1.16), (.15, z0 + 1.17), (.02, z0 + 1.26), (.001, z0 + 1.265)], 24); lathe(PI, (px, py, 0), [(.17, z0 + .02), (.085, z0 + .12)], 24)
    for a in (0, 2.1, 4.2): PI.box((px + .076 * math.cos(a) - .006, py + .076 * math.sin(a) - .006, z0 + 1.05), (px + .076 * math.cos(a) + .006, py + .076 * math.sin(a) + .006, z0 + 1.18), .001)
    PI.mesh('house_stovepipe', m_metal('house_iron', (.045, .045, .048), .6, .5, .6), H, True); LP = Bag(); lx, ly, lz = HX, .42, 2.02                       # an enamel lamp on a bent arm
    arm = [(lx + .02, lz + .16), (lx + .10, lz + .25), (lx + .20, lz + .27), (lx + .27, lz + .22), (lx + .285, lz + .12)]
    for (a, b), (c_, d) in zip(arm, arm[1:]): LP.box((min(a, c_) - .008, ly - .008, min(b, d) - .008), (max(a, c_) + .008, ly + .008, max(b, d) + .008), .003)
    lathe(LP, (lx + .025, ly, lz + .16), [(.045, -.02), (.045, .0), (.01, .012)], 16); lathe(LP, (lx + .285, ly, lz), [(.150, .0), (.153, .003), (.135, .030), (.060, .085), (.035, .115), (.030, .15), (.0005, .155)], 28); lathe(LP, (lx + .285, ly, lz), [(.150, .0), (.132, .027), (.058, .080), (.03, .10)], 28); LP.mesh('house_porch_lamp', m_metal('house_enamel', (.055, .075, .070), .35, .3, 0.0), H, True)
    BU = Bag(); lathe(BU, (lx + .285, ly, lz + .035), [(.0005, -.052), (.022, -.045), (.031, -.022), (.026, .0), (.014, .02)], 18); o = BU.mesh('house_porch_bulb', m_glow('house_bulb', (1.0, .66, .34), 60.0), H, True); o.visible_shadow = False
    IC = Bag()
    for k in range(120):
        sy = R.choice([-1, 1]); x = R.uniform(-HX - .1, HX + .1); l = abs(R.normal(0, .10)) * (.4 + .6 * abs(math.sin(x * 2.3 + sy))) + .02; r0 = .004 + l * .045; z = EAVE - OV * TAN + .004 + .055 - .055; lathe(IC, (x, sy * (HY + OV + .068 + R.normal(0, .018)), z), [(r0, 0), (r0 * .8, -l * .25), (r0 * .5, -l * .6), (.0006, -l)], 8)
    m, N, o = material('house_ice'); P, Nn = geo(N); b = principled(N, o, (.62, .70, .76), .12, bump(N, N.noise(P, 60.0, 2.0, .5), .002), spec=.6); IC.mesh('house_icicles', m, H, True)
    # snow on the roof, on ledges and sills
    s_ = np.linspace(0, L + .05, 66); xs = np.linspace(-HX - RK - .03, HX + RK + .03, 126); SN = Bag()
    for sy in (-1, 1):
        X, Q_ = np.meshgrid(xs, s_); wy = sy * ((HY + OV + .04) - Q_ * math.cos(PITCH)); t = .135 + .06 * G.fbm(X / 1.4, Q_ / .8 + sy * 9, 501, 4) + .03 * G.fbm(X / .35, Q_ / .3, 505, 3); bare = G.ss(.20, .55, G.fbm(X / 1.1, Q_ / 1.5 + 3 * sy, 511, 4) + .55 * G.ss(L - .9, L, Q_) * (1.0 if sy > 0 else .6) + .5 * G.ss(HX - .5, HX + .2, np.abs(X))); t = t * (1 - bare) - .05 * bare
        d = np.hypot(X - px, wy - py) if sy < 0 else 9 + 0 * X; t = t * G.ss(.15, .34, d) - .06 * (d < .15); ed = np.minimum(np.abs(np.abs(X) - (HX + RK + .03)), Q_); rr = np.clip(ed / .11, 0, 1); t = np.where(t > 0, t * np.sqrt(rr * (2 - rr)), t); lip = .05 * G.ss(.25, 0, Q_) * (1 + .8 * G.noise(X / .5, 0 * X, 521))
        n = np.array([0, sy * math.sin(PITCH), math.cos(PITCH)]); b0 = np.stack([X, sy * (HY + OV + .04 + lip) - sy * Q_ * math.cos(PITCH), EAVE - (OV + .04) * TAN + .152 + Q_ * math.sin(PITCH) - .02 * G.ss(.2, 0, Q_)], -1); V = b0 + n * t[..., None] - np.array([0, 0, .06]) * (Q_ < .001)[..., None]; i = np.arange(125)[None] + np.arange(65)[:, None] * 126; F = np.stack([i, i + 1, i + 127, i + 126], -1).reshape(-1, 4); SN.add(V.reshape(-1, 3), F if sy < 0 else F[:, ::-1], np.stack([X, Q_], -1).reshape(-1, 2))
    def ledge(x0, x1, y0, y1, z, h, seed, nx=40, ny=9):
        X, Y = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)); ex = np.minimum(X - x0, x1 - X); ey = np.minimum(Y - y0, y1 - Y); t = np.sqrt(np.clip(ex / .04, 0, 1)) * np.sqrt(np.clip(ey / (.45 * (y1 - y0)), 0, 1)) * h * (.75 + .7 * G.fbm(X / .3, Y / .3, seed, 3)) - .004; i = np.arange(nx - 1)[None] + np.arange(ny - 1)[:, None] * nx; SN.add(np.stack([X, Y, z + t], -1).reshape(-1, 3), np.stack([i, i + 1, i + nx + 1, i + nx], -1).reshape(-1, 4), np.stack([X, Y], -1).reshape(-1, 2))
    for k, (a, b, z0, z1) in enumerate(W): ledge(a - .11, b + .11, HY - .04, HY + .060, z0 + .001, .045, 530 + k); ledge(a - .12, b + .12, HY, HY + .050, z1 + .12, .035, 540 + k)
    for sx in (-1, 1): q0, q1 = sorted((sx * HX, sx * (HX + .05))); ledge(q0, q1, DY[0] - .12, DY[1] + .12, DZ + .125, .03, 550 + sx, 9, 40); ledge(q0, q1, AT[0] - .1, AT[1] + .1, AT[3] + .10, .03, 552 + sx, 9, 24); ledge(q0, q1, AT[0] - .1, AT[1] + .1, AT[2] + .001, .03, 556 + sx, 9, 24)
    ledge(px - .14, px + .14, py - .14, py + .14, z0 + 1.0, .0, 560) if False else None; X, Y = np.meshgrid(np.linspace(-1, 1, 15), np.linspace(-1, 1, 15)); SN.mesh('house_snow', snow, H, True)
    # lamps: the light that falls out of the windows, the lamp over the step
    def lamp(name, kind, loc, rot, energy, col=(1.0, .60, .29), **k):
        l = bpy.data.lights.new(name, kind); l.energy = energy; l.color = col; [setattr(l, a, b) for a, b in k.items()]; o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = rot; H.objects.link(o); o['full'] = energy; return o
    for i, xx in enumerate((-1.3, 1.3)): lamp('house_window_light_%d' % i, 'AREA', (xx, HY + .035, 1.50), (math.radians(74), 0, 0), 34.0, shape='RECTANGLE', size=1.2, size_y=1.15)
    lamp('house_porch_light', 'SPOT', (lx + .285, ly, lz + .03), (0, 0, 0), 150.0, spot_size=math.radians(158), spot_blend=.6, shadow_soft_size=.03)
    # the step stays when the house is gone
    s = Bag(); s.box((HX + .035, -.86, -.30), (HX + .50, .26, .088), .022, tone=0.0); s.box((-HX - .42, -.80, -.36), (-HX - .035, .20, -.02), .022, tone=0.0); m, N, o = material('house_step'); P, Nn = geo(N); a = N.noise(P, 5.0, 5.0, .62); b = N.noise(P, 60.0, 3.0, .6); x, y, z = N.sep(P); worn = N.ss(.50, .12, N.length(N.vm('SUBTRACT', P, (HX + .24, -.30, .088)))); lie = N.ss(.50, .58, a + (b - .5) * .1 - worn * .35) * N.ss(.6, .95, N.sep(Nn)[2]); spk = N.noise(P, 210.0, 2.0, .7); gr = N.mix(N.xyz(.34, .335, .325), N.xyz(.52, .51, .49), N.ss(.44, .60, spk)); gr = N.mix(gr, N.xyz(.12, .12, .125), N.ss(.60, .66, N.noise(P, 170.0, 2.0, .6))); damp = N.ss(.08, -.06, z + (a - .5) * .10); col = N.mix(gr * (a * .5 + .70) * N.mix(1.0, .62, damp) * N.mix(1.0, .86, worn), (.76, .81, .87), lie * .92); principled(N, o, col, N.mix(N.mix(.86, .55, worn * .5 + damp * .4), .62, lie), bump(N, a * .7 + b * .25 + spk * .10, .005), spec=.3); s.mesh('doorstep', m, ST)
    # what is left: the outline pressed into the sand, a ridge where the boards stood, a few blades bent the way the wall pressed them
    g = Bag(); 
    for k in range(260):
        side = R.randint(4); w = R.uniform(-1, 1); p = np.array([(HX + .03) * (1 if side == 0 else -1), w * HY] if side < 2 else [w * HX, (HY + .03) * (1 if side == 2 else -1)]); p = p + R.normal(0, .035, 2); inn = -np.sign(p) * (np.array([1, 0]) if side < 2 else np.array([0, 1])); l = R.uniform(.14, .42); a = R.uniform(.5, 1.25); d = inn * -1 + R.normal(0, .45, 2); d /= np.hypot(*d); wd = np.array([-d[1], d[0]]) * R.uniform(.0012, .0026); V = []
        for i in range(6): t = i / 5; h = l * (math.sin(a) * t * (1 - .55 * t)); r_ = l * (math.cos(a) * t + .45 * t * t); c = p + d * r_; V += [(*(c + wd * (1 - t * .9)), h - .01), (*(c - wd * (1 - t * .9)), h - .01)]
        g.add(V, [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(5)], [(i // 2 / 5, i % 2) for i in range(12)], R.uniform(-1, 1), [i // 2 / 5 for i in range(12)])
    NL = Bag()                                                                               # nails and a few splinters of board
    for k in range(34):
        x, y = R.uniform(-HX + .1, HX - .1), (round(R.uniform(-1.9, 1.9) / .148) + .5) * .148 + R.normal(0, .012); a = R.uniform(0, 6.28); l = R.uniform(.045, .075); z = float(G.land(x, y)); el = R.choice([0.0, 0.0, 1.1]) + R.uniform(0, .12); M = np.eye(4); d = np.array([math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)]); s_ = np.array([-math.sin(a), math.cos(a), 0]); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = d, s_, np.cross(d, s_), (x, y, z + .0028); NL.box((0, -.0018, -.0018), (l, .0018, .0018), .0006, M=M); NL.box((l - .0015, -.0045, -.0045), (l, .0045, .0045), .0005, M=M)
    NL.mesh('gone_nails', m_metal('house_nail', (.10, .055, .035), .7, .8), GO); SP = Bag()
    for k in range(16): x, y = R.uniform(-HX + .2, HX - .2), R.uniform(-HY + .2, HY - .2); a = R.normal(0, .5); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 3] = (math.cos(a), math.sin(a), 0), (-math.sin(a), math.cos(a), 0), (x, y, float(G.land(x, y)) + .004); l = R.uniform(.05, .32); SP.box((-l / 2, -R.uniform(.004, .014), -.004), (l / 2, R.uniform(.004, .014), R.uniform(.002, .008)), .0015, M=M)
    SP.mesh('gone_splinters', bpy.data.materials['house_shingle'], GO)
    from b_things import m_grass
    g.mesh('gone_blades', m_grass(), GO, True); save('house.blend'); print('SAVED parts/house.blend')
if __name__ == '__main__': build()
