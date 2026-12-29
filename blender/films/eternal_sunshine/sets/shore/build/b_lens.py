"""THE LENS of the lighthouse, near: two great eyes of glass (one to each side, bull's eye, rings round it, prisms round the rings), closed at the sides by straight prisms, in a frame of brass, on an iron table -> parts/lens.blend, collection `lens`
Origin in the lamp, 2.4 m tall and 1.8 m wide, looks to -y. Every prism is real geometry; what one sees THROUGH it is worked out in the shader: the line of sight is bent at the first face, bent or thrown back at the second, bent at the third
(their normals are stored on the mesh), and then meets the lamp, the far side of the drum (tex/lens_inside.png) or the sky. So the bright place wanders over the rings when the thing turns, as in a real one."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import ground as G
RS = np.random.RandomState(31); IOR = 1.52; WX = .90; BACK = -.800; THIN = .011; SEG = 168
EDGES = [0, .160, .206, .247, .285, .320, .353, .384, .413, .441, .468, .494, .519, .543]                # the rings of the bull's eye
CATA = np.linspace(.612, 1.196, 20)                                                                       # and of the prisms that throw the light back
def shell(r): return -.90 * np.sqrt(np.maximum(0, 1 - (np.asarray(r, float) / 1.32) ** 2))               # where the outer faces stand
def bend(r):
    """how far the face of a ring must lean (tangent) so that light from the lamp leaves it straight"""
    s = np.sin(np.arctan2(r, -BACK)); return s / (np.sqrt(IOR * IOR - s * s) - 1)
class Skin:
    """strips of glass: places, normals, the normals of the faces behind (n2, n3), kind (0 through, 1 thrown back), tone, edge"""
    def __init__(s): s.V, s.F, s.N, s.A, s.n = [], [], [], {k: [] for k in ('n2', 'n3', 'kind', 'tone', 'edge')}, 0
    def add(s, V, N, n2, n3, kind, tone, edge):
        """V, N, n2, n3: (rows, columns, 3)"""
        a, b = V.shape[:2]; i = np.arange(b - 1)[None] + np.arange(a - 1)[:, None] * b; F = np.stack([i, i + 1, i + b + 1, i + b], -1).reshape(-1, 4); P = V.reshape(-1, 3); q = F[len(F) // 2]; g = np.cross(P[q[1]] - P[q[0]], P[q[3]] - P[q[0]])
        if np.dot(g, N.reshape(-1, 3)[q[0]]) < 0: F = F[:, ::-1]
        s.V.append(P); s.N.append(N.reshape(-1, 3)); s.F.append(F + s.n); s.n += a * b
        for k, v in (('n2', np.broadcast_to(n2, V.shape).reshape(-1, 3)), ('n3', np.broadcast_to(n3, V.shape).reshape(-1, 3)), ('kind', np.full(a * b, kind)), ('tone', np.full(a * b, tone)), ('edge', np.repeat(np.asarray(edge, float), b))): s.A[k].append(v)
    def mesh(s, name, mat, col):
        ob = mesh_np(name, np.concatenate(s.V), np.concatenate(s.F), {k: np.concatenate(v) for k, v in s.A.items()}, mat=mat, col=col); n = np.concatenate(s.N); n = n / np.linalg.norm(n, axis=1)[:, None]; ob.data.normals_split_custom_set_from_vertices(n.astype(np.float32)); print('BUILT', name, len(ob.data.polygons), 'faces'); return ob
def turned(S, r, y, nr, ny, n2, n3, kind, tone, edge, back):
    """a strip turned about the y axis; what would stand out beyond the sides is cut off"""
    r, y, nr, ny = (np.asarray(q, float) for q in (r, y, nr, ny)); arcs = [None] if r.max() < WX - .004 else [0.0, math.pi]
    for a0 in arcs:
        if a0 is None: ph = np.linspace(0, 2 * math.pi, SEG + 1)[None].repeat(len(r), 0)
        else: w = np.arcsin(np.clip((WX - .012) / r, -1, 1))[:, None]; ph = a0 + np.linspace(-1, 1, SEG // 2 + 1)[None] * w
        s, c = np.sin(ph), np.cos(ph); m = -1.0 if back else 1.0; t3 = lambda a, b: np.stack([a * s, np.broadcast_to(b * m, s.shape), a * c], -1); S.add(t3(r[:, None], y[:, None]), t3(nr[:, None], ny[:, None]), t3(n2[0], n2[1]), t3(n3[0], n3[1]), kind, tone, edge)
def prism(rm, ym, w):
    """a prism that throws light back: corners A B (outer face) and C, the normals of its other two faces, in (r, y)"""
    e = -np.array([rm, ym]) / math.hypot(rm, ym); n2 = e - np.array([0, 1.0]); n2 /= np.hypot(*n2); A = np.array([rm - w / 2, ym]); B = np.array([rm + w / 2, ym]); t3 = np.array([-e[1], e[0]]); t3 = t3 if t3[1] > 0 else -t3; t2 = np.array([-n2[1], n2[0]]); t2 = t2 if t2[1] > 0 else -t2; k = np.linalg.solve(np.array([t3, -t2]).T, B - A); return A, B, A + t3 * k[0], n2, e
def glass(S, back):
    for i, (r0, r1) in enumerate(zip(EDGES, EDGES[1:])):                                                 # through the middle
        k = 14 if i == 0 else 6; r = np.linspace(max(r0, 1e-4), r1 - .0008, k); t = bend(r); y = np.concatenate([[0], np.cumsum(np.diff(r) * .5 * (t[1:] + t[:-1]))]); y = BACK - THIN - y[-1] + y; n = np.stack([t, -np.ones(k)]) / np.sqrt(1 + t * t); tone = RS.uniform(-1, 1); wob = RS.normal(0, .004)
        turned(S, r, y, n[0] + wob, n[1], (0, 1.0), (0, 1.0), 0, tone, np.minimum(np.linspace(0, 1, k), 1 - np.linspace(0, 1, k)) * 2 if i else np.minimum(1, 2 * (1 - np.linspace(0, 1, k))), back); turned(S, [max(r0, 1e-4), r1], [BACK, BACK], [0, 0], [1, 1], (0, -1.0), (0, -1.0), 0, tone, [1, 1], back)
        if i: turned(S, [r0 - .0008, r0], [BACK - THIN, y[0]], [-1, -1], [-.05, -.05], (0, 1.0), (0, 1.0), 0, tone, [0, 0], back)
    for r in CATA:                                                                                     # round it
        w = .0272; y = float(shell(r)); A, B, C, n2, e = prism(r, y, w); tone = RS.uniform(-1, 1); a = RS.normal(0, .006); o = np.array([a, -1.0]); f = lambda P, Q, n, m2, m3, kind, k=3: turned(S, np.linspace(P[0], Q[0], k), np.linspace(P[1], Q[1], k), np.full(k, n[0]) + np.linspace(-.02, .02, k) * (n[1] < -.9), np.full(k, n[1]), m2, m3, kind, tone, [0, 1, 0][:k] if k == 3 else [0, 0], back)
        f(A, B, o, n2, e, 1); f(B, C, n2, e, o, 0); f(A, C, e, n2, o, 1)
def sides(S):
    """straight prisms, one over the other, that close the drum to the east and the west: fine ones in the middle, thrown-back ones above and below"""
    f = .86; L = []; z = 0.0; k = 0
    while z < .43: h = [.090, .052, .046, .042, .039, .036, .034, .032, .031, .030, .029][min(k, 10)]; L.append((z if k else -h, z + h, 0)); z += h; k += 1
    zc = np.arange(z + .034, .80, .0340)
    for sx in (-1, 1):
        def bar(Z, X, nx, nz, m2, m3, kind, tone, edge):
            """profile (z, x), pulled along y as far as the great rings leave room, bulging a little"""
            Z, X = np.asarray(Z, float), np.asarray(X, float); half = -shell(np.hypot(WX, np.abs(Z))) - .020; q = np.linspace(-1, 1, 25)[None]; y = q * half[:, None]; bul = .060 * (1 - (y / .60) ** 2); dx = -.120 * y / .36; w = lambda a, b: (lambda v: v / np.linalg.norm(v, axis=-1)[..., None])(np.stack([np.broadcast_to(a, y.shape) * sx, -np.broadcast_to(a, y.shape) * dx, np.broadcast_to(b, y.shape)], -1))
            V = np.stack([(X[:, None] + bul) * sx, y, np.broadcast_to(Z[:, None], y.shape)], -1); S.add(V, w(np.asarray(nx, float)[:, None], np.asarray(nz, float)[:, None]), w(*m2), w(*m3), kind, tone, edge)
        for up in (1, -1):
            for z0, z1, _ in L:
                if up < 0 and z0 < 0: continue
                a = np.linspace(z0, z1 - .0008, 9 if z0 < 0 else 6); t = np.sign(a) * np.array([float(bend(abs(q) * -BACK / f)) for q in a]); d = np.concatenate([[0], np.cumsum(np.diff(a) * .5 * (t[1:] + t[:-1]))]); d = d - d[-1]; nn = np.sqrt(1 + t * t); tone = RS.uniform(-1, 1); u = np.linspace(0, 1, len(a)); bar(a * up, f + THIN - d, 1 / nn, t / nn * up, (-1.0, 0.0), (-1.0, 0.0), 0, tone, np.minimum(u, 1 - u) * 2)
                if z0 > 0: bar([(z0 - .0008) * up, z0 * up], [f + THIN, f + THIN - d[0]], [.05, .05], [-up, -up], (-1.0, 0.0), (-1.0, 0.0), 0, tone, [0, 0])
            for z_ in zc: A, B, C, n2, e = prism(z_, -.905, .0285); tone = RS.uniform(-1, 1); g = lambda P, Q, n, m2, m3, kind: bar(np.array([P[0], (P[0] + Q[0]) / 2, Q[0]]) * up, -np.array([P[1], (P[1] + Q[1]) / 2, Q[1]]), [-n[1]] * 3, [n[0] * up] * 3, (-m2[1], m2[0] * up), (-m3[1], m3[0] * up), kind, tone, [0, 1, 0]); o = (0, -1.0); g(A, B, o, n2, e, 1); g(B, C, n2, e, o, 0); g(A, C, e, n2, o, 1)
def inside_picture():
    """tex/lens_inside.png: what a line of sight meets on the far side of the drum, seen from its middle: red = how it shines when the lamp burns, green = how much of the outside comes through, blue = brass"""
    import cv2
    W, H = 2048, 1024; u, v = np.meshgrid((np.arange(W) + .5) / W, 1 - (np.arange(H) + .5) / H); az = -(u - .5) * 2 * np.pi; el = (v - .5) * np.pi; x, y, z = np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el); s = np.sqrt(np.maximum(1 - y * y, 1e-9)); t = 1 / np.sqrt((s / 1.32) ** 2 + (y / .90) ** 2); r = t * s; X = t * x; ph = np.arctan2(x, z); side = np.abs(X) > .885; r_ = np.random.RandomState(5); lit = np.zeros((H, W)); op = np.zeros((H, W)); br = np.zeros((H, W))
    def ring(m, q, w, k, seed):
        """one prism of the far side: dark, a thin bright line or two along it where it throws the lamp's light over, broken off here and there; w = where across it (0..1)"""
        q, w = q[m], w[m]; n = lambda f, o, c=3: G.fbm(q * f + seed * 3.1, 0 * q + seed * 7.7, seed + o, c); a_ = r_.uniform(.25, .75); wide = r_.uniform(.05, .13); on = np.clip((n(1.3, 0) + r_.uniform(-.25, .35)) * 5, 0, 1); l = on * np.exp(-((w - a_) / wide) ** 2) * r_.uniform(.35, 1.0) + .5 * np.clip(n(2.1, 9) * 4 - .6, 0, 1) * np.exp(-((w - r_.uniform(.08, .92)) / .05) ** 2); lit[m] = (.035 + .13 * np.clip(.4 + n(.8, 20), 0, 1) ** 2 + l) * k; op[m] = np.clip(.10 + .85 * np.clip((n(1.7, 30) + r_.uniform(-.2, .3)) * 4, 0, 1) * np.clip(1.2 - 2.0 * np.abs(w - r_.uniform(.3, .7)), 0, 1), .02, 1)
    for i, (a, b) in enumerate(zip(EDGES, EDGES[1:])): m = (r >= a) & (r < b) & ~side; ring(m, ph, (r - a) / (b - a), .8, 11 + i); e = m & ((r - a < .0035)); lit[e] = .75; op[e] = .1
    for i, a in enumerate(CATA): m = (np.abs(r - a) < .0155) & ~side; ring(m, ph, (r - a) / .031 + .5, 1.0, 41 + i); e = m & (np.abs(r - a) > .0128); lit[e] = .01; op[e] = .45
    zz = z * .9 / np.maximum(np.abs(x), 1e-6); yy = y * .9 / np.maximum(np.abs(x), 1e-6)
    for i, a in enumerate(np.arange(-1.0, 1.0, .034)): m = side & (zz >= a) & (zz < a + .034); ring(m, yy * 2, (zz - a) / .034, .9, 81 + i); e = m & (zz - a < .0045); lit[e] = .02; op[e] = .4
    bar = ((np.abs(r - .575) < .026) & ~side) | ((r > .575) & ~side & (np.abs((ph / (np.pi / 6) + .5) % 1 - .5) * (np.pi / 6) * r < .013)) | (np.abs(np.abs(X) - .885) < .020) & (np.abs(zz) < 1.0); br[bar] = .55 + .45 * G.fbm(ph[bar] * 6, r[bar] * 9, 301, 3); lit[bar] = .0; op[bar] = 0; cap = np.abs(z) > .90; ro = np.hypot(x, y) / np.maximum(np.abs(z), 1e-6); br[cap] = (.10 * np.exp(-((ro - .40) / .012) ** 2) + .16 * np.exp(-((ro - .22) / .02) ** 2))[cap]; lit[cap] = (.05 + .06 * np.sin(ro * 90) ** 8 + .10 * np.exp(-((ro - .31) / .03) ** 2))[cap]; op[cap] = .02
    im = np.stack([br, op, lit], -1); im = np.clip(cv2.GaussianBlur(im.astype(np.float32), (0, 0), 1.1), 0, 1); os.makedirs(TEX, exist_ok=True); cv2.imwrite(os.path.join(TEX, 'lens_inside.png'), (im * 255 + .5).astype(np.uint8)); print('BUILT tex/lens_inside.png')
def m_glass():
    """old crown glass: green-white, chipped along its edges, salt and wet on it"""
    from b_ground import finish
    m, N, o = material('lens_glass'); tc = N.node('ShaderNodeTexCoord'); P = E(N, tc.outputs['Object'], True); g = N.node('ShaderNodeNewGeometry'); L = N.attr('level', 'OBJECT')
    def tr(v, kind='VECTOR', a='WORLD', b='OBJECT'): n = N.node('ShaderNodeVectorTransform', vector_type=kind, convert_from=a, convert_to=b); N.put(n.inputs[0], v); return N.norm(E(N, n.outputs[0], True))
    def fwd(n_, d): q = N.node('ShaderNodeVectorMath', operation='FACEFORWARD'); N.put(q.inputs[0], n_); N.put(q.inputs[1], d); N.put(q.inputs[2], n_); return E(N, q.outputs[0], True)
    d0 = tr(E(N, g.outputs['Incoming'], True) * -1.0); n0 = tr(E(N, g.outputs['Normal'], True), 'NORMAL'); n2 = N.norm(N.attr('n2', vec=True)); n3 = N.norm(N.attr('n3', vec=True)); kind = N.attr('kind'); tone = N.attr('tone'); edge = N.attr('edge')
    # the surface: hand-ground, a little wavy; drops of water on it
    wav = (N.noise(P, 9.0, 2.0, .5, color=True) - (.5, .5, .5)) * .026 + (N.noise(P, 40.0, 1.0, .5, color=True) - (.5, .5, .5)) * .007; dn = N.vor(P, 95.0); cell = E(N, dn.outputs['Position'], True); rnd = N.white(cell)[0]; off = P * 95.0 - cell; wet = N.ss(.50, .66, N.noise(P * (1.0, 1.0, .55), 3.1, 3.0, .6)); size = (rnd * .30 + .06) * wet; dd = E(N, dn.outputs['Distance']); drop = N.ss(size, size * .82, dd) * N.ss(.62, .70, N.m('FRACT', rnd * 13.0)) ; n1 = N.norm(n0 + wav); nd = N.norm(n0 + wav + off * (drop * 1.5))
    a = N.vm('REFRACT', d0, n1, scale=1 / IOR); thr = N.vm('REFRACT', a, fwd(n2, a), scale=IOR); free = N.ss(.4, .6, N.length(thr)); back = N.vm('REFLECT', a, n2); out3 = N.vm('REFRACT', back, fwd(n3, back), scale=IOR); ok3 = N.ss(.4, .6, N.length(out3)); d2 = N.norm(N.mix(N.mix(back, out3, ok3), thr, free * N.mix(1.0, .92, kind) + .0001)); gaze = N.attr('gaze', 'OBJECT', True); q0 = P + a * .030 - gaze
    # the lamp: how near the bent line of sight passes it; the brighter it burns the wider the bright place; blue is bent more than red
    big = .034 + L * .030 + L * L * L * .330; sc_ = N.xyz(1.0 / big, 1.0 / big, .62 / big); p_ = q0 * sc_; e_ = d2 * sc_; t = N.dot(p_, e_) / N.dot(e_, e_) * -1.0; near = p_ + e_ * t; dis = (d2 - d0) * sc_ * (t * .013); ahead = N.ss(.0, .15, t)
    c = [N.length(near + dis * k) for k in (1.0, 0.0, -1.0)]; core = N.xyz(*[N.ss(1.12, .62, q) for q in c]); glow = N.exp(c[1] * -.80) * .22 + N.exp(c[1] * -.26) * .040
    bx = N.length(N.xyz(*(N.sep(q0 + d2 * t)[:2]), 0.0)); bz = N.sep(q0 + d2 * t)[2]; burner = N.ss(.052, .040, bx) * N.ss(-.11, -.14, bz) * ahead
    # the far side of the drum, the sky behind it
    q1 = q0 + gaze; b = N.dot(q1, d2); cc = N.dot(q1, q1) - .95 * .95; tf = b * -1.0 + N.sqrt(N.mx(b * b - cc, 0.0)); qf = q1 + d2 * tf; en = N.node('ShaderNodeTexEnvironment'); en.image = img('lens_inside.png'); N.put(en.inputs[0], N.norm(qf)); lit, opn, brass = N.sep(E(N, en.outputs[0], True)); dw = tr(d2, 'VECTOR', 'OBJECT', 'WORLD'); up = N.sep(dw)[2]; amb = N.attr('amb', 'OBJECT'); sky = E(N, N.grp('SHORE Sky', Dir=dw).outputs[0], True) + N.xyz(.62, .80, 1.0) * (amb * N.ss(-.5, .7, up, .25, 1.0)); sky = N.mix(sky * .25, sky, N.ss(-.15, .02, up))
    tint = N.mix(N.mix((.80, .93, .84), (.92, .96, .88), N.ss(-1, 1, tone)), N.mix((.58, .84, .70), (.76, .92, .80), N.ss(-1, 1, tone)), kind); far = tint * tint * (N.xyz(1.0, .84, .60) * (lit * lit * L * 5.5 + lit * L * .38) + sky * (opn * 1.0 + .06)) + N.xyz(.55, .30, .10) * (brass * (L * .55 + .010)); far = N.mix(far, N.xyz(.42, .26, .11) * (L * N.ss(.052, .0, bx) * .9 + .006), burner); flash = (N.xyz(1.0, .93, .78) * core * (L * 34.0) * ahead + N.xyz(1.0, .80, .52) * (glow * L * 7.0 * ahead)) * (1.0 - drop * .35)
    # what lies on it: salt, dust, chips at the edges; all of it glows when the lamp is strong
    f1 = N.noise(P, 5.0, 4.0, .65); f2 = N.noise(P, 90.0, 3.0, .7); run = N.noise(P * (30.0, 30.0, 1.6), 1.0, 3.0, .6); salt = N.sat(N.ss(.48, .78, f1) * N.ss(.35, .75, f2) * .55 + N.ss(.58, .80, run) * .22 + N.ss(.14, .0, edge) * .10) * (1.0 - drop); chip = N.ss(.80, .86, N.noise(P, 21.0, 2.0, .55) + N.ss(.30, .0, edge) * .14) * N.ss(.45, .0, edge); lay = N.sat(salt + chip * .75)
    fr = N.node('ShaderNodeFresnel'); fr.inputs[0].default_value = IOR; nw = N.node('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD'); N.put(nw.inputs[0], nd); nw = N.norm(E(N, nw.outputs[0], True)); N.put(fr.inputs['Normal'], nw); F = E(N, fr.outputs[0])
    veil = N.xyz(1.0, .92, .76) * (L * L * (lay * 1.5 + .05 + N.ss(.6, 1.0, L) * 1.1) * N.exp(N.length(P * (1.0, .0, 1.0)) * -1.1) + L * lay * .06); em = N.node('ShaderNodeEmission'); N.put(em.inputs[0], (far + flash * tint) * ((1.0 - F) * (1.0 - lay * .72)) + veil + flash * (lay * .05)); gl = N.node('ShaderNodeBsdfGlossy'); N.put(gl.inputs['Roughness'], N.mix(.03, .32, lay)); N.put(gl.inputs['Normal'], nw); N.put(gl.inputs[0], N.xyz(F, F, F)); df = N.node('ShaderNodeBsdfDiffuse'); N.put(df.inputs[0], N.xyz(.52, .56, .54) * lay); N.put(df.inputs['Normal'], nw)
    s1 = N.node('ShaderNodeAddShader'); N.t.links.new(em.outputs[0], s1.inputs[0]); N.t.links.new(gl.outputs[0], s1.inputs[1]); s2 = N.node('ShaderNodeAddShader'); N.t.links.new(s1.outputs[0], s2.inputs[0]); N.t.links.new(df.outputs[0], s2.inputs[1]); finish(N, o, s2.outputs[0]); return m
def m_brass():
    """a hundred years of salt air: brown, green where water stands, yellow where hands and cloths have rubbed the edges"""
    from b_house import geo, bump, principled
    m, N, o = material('lens_brass'); tc = N.node('ShaderNodeTexCoord'); P = E(N, tc.outputs['Object'], True); Nn = geo(N)[1]; e = N.attr('edge'); tone = N.attr('tone'); a = N.noise(P, 6.0, 5.0, .65); b = N.noise(P, 55.0, 3.0, .65); run = N.noise(P * (26.0, 26.0, 1.8), 1.0, 4.0, .6); rub = N.ss(.35, .95, e * .75 + (b - .5) * .9 + tone * .10); old = N.mix((.20, .115, .050), (.46, .275, .110), a); col = N.mix(old, (.86, .60, .26), rub); green = N.sat(N.ss(.55, .70, a * .6 + run * .45 + (b - .5) * .25 - e * .10)) * (1.0 - rub * .8); col = N.mix(col, N.mix((.10, .27, .20), (.27, .44, .35), b), green * .85)
    principled(N, o, col, N.mix(N.mix(.46, .24, rub), .82, green) + (a - .5) * .16, bump(N, b * .5 + green * .6 + a * .3, .0014), metal=1.0 - green * .92, spec=.5); return m
def m_iron():
    from b_house import geo, bump, principled
    m, N, o = material('lens_iron'); tc = N.node('ShaderNodeTexCoord'); P = E(N, tc.outputs['Object'], True); e = N.attr('edge'); a = N.noise(P, 5.0, 5.0, .65); b = N.noise(P, 48.0, 3.0, .65); off = N.ss(.60, .68, a * .55 + b * .40 + e * .12); col = N.mix(N.xyz(.020, .040, .034) * (a * .7 + .7), N.mix((.10, .040, .018), (.24, .10, .040), b), off); principled(N, o, col, N.mix(.34, .85, off) + (a - .5) * .15, bump(N, b * .25 - off * .7, .0016), spec=.5); return m
def profile_rect(w, h, b=.004):
    """a bar's section, edges worn round: points (across, out), their normals, how much they are an edge"""
    P, N_, E_ = [], [], []
    for cx, cy, a0 in ((w / 2 - b, h / 2 - b, 0), (-w / 2 + b, h / 2 - b, 90), (-w / 2 + b, -h / 2 + b, 180), (w / 2 - b, -h / 2 + b, 270)):
        for a in (0, 45, 90): q = math.radians(a0 + a); P.append((cx + b * math.cos(q), cy + b * math.sin(q))); N_.append((math.cos(q), math.sin(q))); E_.append(1.0 if a == 45 else .55)
    return np.array(P), np.array(N_), np.array(E_)
class Metal:
    def __init__(s): s.V, s.F, s.N, s.E, s.T, s.n = [], [], [], [], [], 0
    def add(s, V, F, N, E_, tone): s.V.append(np.asarray(V, float).reshape(-1, 3)); s.N.append(np.asarray(N, float).reshape(-1, 3)); s.F.append(np.asarray(F) + s.n); s.E.append(np.asarray(E_, float).ravel()); k = len(s.V[-1]); s.T.append(np.full(k, tone)); s.n += k
    def bar(s, path, out, w, h, b=.004, tone=None, closed=False):
        """a bar w across, h out, pulled along a path; out = its outward direction at every point"""
        P = np.asarray(path, float); O = np.asarray(out, float); T = np.gradient(P, axis=0) if not closed else (np.roll(P, -1, 0) - np.roll(P, 1, 0)); T /= np.linalg.norm(T, axis=1)[:, None]; O = O - T * (O * T).sum(1)[:, None]; O /= np.linalg.norm(O, axis=1)[:, None]; A = np.cross(T, O); p, n, e = profile_rect(w, h, b); k = len(p); V = P[:, None] + A[:, None] * p[None, :, :1] + O[:, None] * p[None, :, 1:]; N = A[:, None] * n[None, :, :1] + O[:, None] * n[None, :, 1:]; m = len(P); F = [[i * k + j, i * k + (j + 1) % k, ((i + 1) % m) * k + (j + 1) % k, ((i + 1) % m) * k + j] for i in range(m if closed else m - 1) for j in range(k)]; F = np.array(F); g = np.cross(V.reshape(-1, 3)[F[0][1]] - V.reshape(-1, 3)[F[0][0]], V.reshape(-1, 3)[F[0][3]] - V.reshape(-1, 3)[F[0][0]]); F = F if np.dot(g, N.reshape(-1, 3)[F[0][0]]) > 0 else F[:, ::-1]; t = RS.uniform(-1, 1) if tone is None else tone; s.add(V, F, N, np.tile(e, m), t)
        if not closed:
            for i, d in ((0, -1), (m - 1, 1)): c = np.array([[j, (j + 1) % k, k, k] for j in range(k)]); q = np.vstack([V[i], P[i]]); g = np.cross(q[1] - q[0], q[k] - q[0]); s.add(q, c if np.dot(g, T[i] * d) > 0 else c[:, ::-1], np.tile(T[i] * d, (k + 1, 1)), np.full(k + 1, .4), t)
    def lathe(s, prof, k=96, axis='z', c=(0, 0, 0), tone=0.0, edge=None):
        """prof = [(radius, height), ...], sharp where it turns by more than 35 degrees"""
        p = np.asarray(prof, float); a = np.linspace(0, 2 * math.pi, k + 1); co, si = np.cos(a), np.sin(a)
        for i in range(len(p) - 1):
            d = p[i + 1] - p[i]; n = np.array([d[1], -d[0]]) / (np.hypot(*d) + 1e-12); V, N = [], []
            for q in (p[i], p[i + 1]): V.append(np.stack([q[0] * co, q[0] * si, np.full(k + 1, q[1])], -1)); N.append(np.stack([n[0] * co, n[0] * si, np.full(k + 1, n[1])], -1))
            V, N = np.array(V), np.array(N)
            if axis == 'y': V, N = V[..., [0, 2, 1]], N[..., [0, 2, 1]]
            j = np.arange(k); F = np.stack([j, j + 1, j + k + 2, j + k + 1], -1); Q = V.reshape(-1, 3); g = np.cross(Q[F[0][1]] - Q[F[0][0]], Q[F[0][3]] - Q[F[0][0]]); F = F if np.dot(g, N.reshape(-1, 3)[0]) > 0 else F[:, ::-1]; s.add(V + np.asarray(c), F, N, np.full(2 * (k + 1), .25 if edge is None else edge), tone)
    def rivet(s, p, n, r=.0075):
        n = np.asarray(n, float); n /= np.linalg.norm(n); a = np.cross(n, (0, 0, 1) if abs(n[2]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(n, a); V, N = [], []; k = 9
        for t in (0, 35, 65): q = math.radians(t); d = [a * math.cos(q) * math.cos(f) + b * math.cos(q) * math.sin(f) + n * math.sin(q) for f in np.arange(k) / k * 2 * math.pi]; V += [np.asarray(p) + v * r * np.array([1, 1, 1]) - n * r * .15 for v in d]; N += d
        V.append(np.asarray(p) + n * r * .85); N.append(n); F = [[i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j] for i in range(2) for j in range(k)] + [[2 * k + j, 2 * k + (j + 1) % k, 3 * k, 3 * k] for j in range(k)]; s.add(V, F, N, np.full(len(V), .85), RS.uniform(-1, 1))
    def mesh(s, name, mat, col):
        F = np.concatenate(s.F); F = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]                     # triangles: a face that names a corner twice brings Blender down
        ob = mesh_np(name, np.concatenate(s.V), F, dict(edge=np.concatenate(s.E), tone=np.concatenate(s.T)), mat=mat, col=col); n = np.concatenate(s.N); ob.data.normals_split_custom_set_from_vertices((n / np.linalg.norm(n, axis=1)[:, None]).astype(np.float32)); print('BUILT', name, len(ob.data.polygons), 'faces'); return ob
def frame(B, T):
    """the brass that holds the glass (B), the iron table it stands on (T)"""
    nor = lambda r: (lambda d: np.array([-d, 1.0]) / math.hypot(d, 1))(float((shell(r + .01) - shell(r - .01)) / .02))                                   # (out, y) of the shell, pointing inward (+y)
    zc = math.sqrt(1.2 ** 2 - WX ** 2)
    for m in (1, -1):                                                                          # front and back
        y0 = BACK - .058; B.lathe([(.546, m * -.79), (.546, m * (y0 - .010)), (.551, m * (y0 - .016)), (.585, m * (y0 - .016)), (.594, m * (y0 - .008)), (.594, m * -.79)], SEG, 'y', edge=.45)
        for k in range(24): a = (k + .5) / 24 * 2 * math.pi; B.rivet((.570 * math.sin(a), m * (y0 - .016), .570 * math.cos(a)), (0, -m, 0), .0068)
        for k in range(12):                                                                    # twelve arms from the ring to the rim
            a = k * math.pi / 6; r1 = min(1.205, (WX - .004) / max(abs(math.sin(a)), 1e-6)); r = np.linspace(.588, r1, 22); y = shell(r) - .006; O = np.array([(lambda n: (-n[0] * math.sin(a), -n[1] * m, -n[0] * math.cos(a)))(nor(q)) for q in r]); B.bar(np.stack([r * math.sin(a), y * m, r * math.cos(a)], 1), O, .013, .034, .003)
            for q in r[2:-1:5]: n = nor(q); O = (-n[0] * math.sin(a), -n[1] * m, -n[0] * math.cos(a)); B.rivet(np.array([q * math.sin(a), (shell(q) - .006) * m, q * math.cos(a)]) + np.array(O) * .017, O, .0048)
        for up in (1, -1):                                                                     # rims over and under it
            w = math.asin(WX / 1.206); a = np.linspace(-w, w, 60) + (0 if up > 0 else math.pi); y = float(shell(1.206)); B.bar(np.stack([1.206 * np.sin(a), np.full(60, (y - .004) * m), 1.206 * np.cos(a)], 1), np.stack([np.sin(a), 0 * a, np.cos(a)], 1), .046, .030, .004)
        for sx in (1, -1):                                                                     # ribs down the sides, where the great rings are cut
            z = np.linspace(-zc - .01, zc + .01, 60); r = np.hypot(WX, z); y = shell(r); O = np.stack([np.full(60, .55 * sx), np.full(60, -.8 * m), 0 * z], 1); B.bar(np.stack([np.full(60, (WX - .012) * sx), (y + .004) * m, z], 1), O, .046, .060, .005)
            for q in range(3, 58, 5): n = np.array([.55 * sx, -.8 * m, 0]); n /= np.linalg.norm(n); B.rivet(np.array([(WX - .004) * sx, (y[q] + .006) * m, z[q]]) + n * .029, n, .0062)
    for up in (1, -1):                                                                         # the tyre between the two eyes, over the top and under the foot
        w = math.asin(WX / 1.206); a = np.linspace(-w, w, 60) + (0 if up > 0 else math.pi); y = -float(shell(1.206)); s, c = np.sin(a), np.cos(a); B.bar(np.stack([1.194 * s, 0 * a, 1.194 * c], 1), np.stack([s, 0 * a, c], 1), 2 * y - .03, .012, .003)
        for yy in (-.12, .12): [B.rivet((1.200 * math.sin(q), yy, 1.200 * math.cos(q)), (math.sin(q), 0, math.cos(q)), .0066) for q in a[3::6]]
    for sx in (1, -1):                                                                         # uprights on the narrow sides
        for y in (-.20, .20): z = np.linspace(-zc + .02, zc - .02, 40); x = (.918 + .060 * (1 - (y / .6) ** 2) - .055 * (np.abs(z) / zc) ** 6) * sx; B.bar(np.stack([x, np.full(40, y), z], 1), np.tile([sx, 0, 0], (40, 1)), .016, .022, .003)
        for up in (1, -1): half = -float(shell(1.206)); B.bar(np.stack([np.full(12, .905 * sx), np.linspace(-half, half, 12), np.full(12, zc * up)], 1), np.tile([sx, 0, 0], (12, 1)), .030, .040, .004)
    B.lathe([(.001, 1.352), (.030, 1.345), (.044, 1.318), (.030, 1.290), (.022, 1.280), (.060, 1.262), (.115, 1.235), (.125, 1.205), (.125, 1.185)], 40, edge=.5)
    # the burner: a brass column, a chimney's foot
    B.lathe([(.060, -.105), (.078, -.112), (.078, -.150), (.050, -.170), (.050, -.300), (.092, -.320), (.092, -.350), (.046, -.380), (.046, -.900), (.120, -.960), (.120, -1.19)], 32, edge=.35)
    # the iron: a moulded ring in which the glass stands, twelve cast arms down to a fluted drum, a toothed ring, brass rollers, a round foot
    T.lathe([(.800, -.950), (.935, -.950), (.950, -.957), (.950, -.972), (.938, -.980), (.930, -1.000), (.915, -1.008), (.815, -1.008), (.800, -1.000), (.800, -.950)], 132, edge=.4)
    T.lathe([(.001, -1.215), (.40, -1.215), (.455, -1.222), (.470, -1.232), (.470, -1.246), (.452, -1.254), (.436, -1.262), (.436, -1.312), (.452, -1.318), (.52, -1.324), (.600, -1.330), (.600, -1.350), (.45, -1.350)], 120, edge=.4)
    for k in range(36): a = k / 36 * 2 * math.pi; u = np.array([math.cos(a), math.sin(a), 0]); T.bar(np.array([u * .440 + (0, 0, -1.264), u * .440 + (0, 0, -1.311)]), np.tile(u, (2, 1)), .034, .016, .006)
    for k in range(64): a = k / 64 * 2 * math.pi; u = np.array([math.cos(a), math.sin(a), 0]); T.bar(np.array([u * .604 + (0, 0, -1.3325), u * .604 + (0, 0, -1.3485)]), np.tile(u, (2, 1)), .026, .024, .003)
    T.lathe([(.30, -1.350), (.30, -1.408), (.66, -1.416), (.690, -1.422), (.700, -1.432), (.700, -1.462), (.69, -1.470)], 108, edge=.4)
    for k in range(12):                                                                       # an arm: out of the ring, down and in, a swan's neck
        a = (k + .5) / 12 * 2 * math.pi; u = np.array([math.cos(a), math.sin(a), 0]); q = np.linspace(0, 1, 19); r = .875 - .430 * (3 * q ** 2 - 2 * q ** 3); z = -.990 - .235 * q ** .8 + .020 * np.sin(q * math.pi); T.bar(np.stack([u[0] * r, u[1] * r, z], 1), np.stack([u[0] * .5 + 0 * q, u[1] * .5 + 0 * q, .85 + 0 * q], 1), .024, .052, .005); ro = .030 * (1 - q[::-1] * .7); c = np.array([u * .800 + (0, 0, -1.052)]); w = q * 4.6 + 1.2; T.bar(c + np.stack([u[0] * ro * np.cos(w), u[1] * ro * np.cos(w), ro * np.sin(w)], 1), np.stack([u[0] * np.cos(w), u[1] * np.cos(w), np.sin(w)], 1), .018, .010, .003); B.rivet(u * .951 + (0, 0, -.965), u, .009)
        M = u * .56 + np.array([0, 0, -1.379]); pr = [(.001, .062), (.012, .062), (.026, .054), (.029, .046), (.029, .0), (.026, -.004)]; turn = np.array([[-u[1], 0, u[0]], [u[0], 0, u[1]], [0, 1, 0]]); B.lathe(pr, 20, edge=.6)
        for j in range(len(B.V) - len(pr) + 1, len(B.V)): B.V[j] = B.V[j] @ turn.T + M; B.N[j] = B.N[j] @ turn.T
def build():
    import b_ground
    sc = reset(); b_ground.air_group(); col = collection('lens'); inside_picture(); root = bpy.data.objects.new('lens', None); root.empty_display_size = 1.2; col.objects.link(root); S = Skin(); glass(S, False); glass(S, True); sides(S); g = S.mesh('lens_glass', m_glass(), col); B, T = Metal(), Metal(); frame(B, T); b = B.mesh('lens_frame', m_brass(), col); t = T.mesh('lens_stand', m_iron(), col)
    m, N, o = material('lens_flame'); em = N.node('ShaderNodeEmission'); em.inputs[0].default_value = (1.0, .90, .70, 1); N.put(em.inputs[1], N.attr('level', 'OBJECT') * 40.0 + .01); N.t.links.new(em.outputs[0], o.inputs['Surface']); a = np.linspace(-math.pi / 2, math.pi / 2, 13); F = Metal(); F.lathe([(.050 * math.cos(q) + 1e-4, .085 * math.sin(q)) for q in a], 24); fl = F.mesh('lens_flame', m, col)
    # the damp air round it: brightest where the line of sight passes nearest to the lamp
    m, N, o = material('lens_halo'); tc = N.node('ShaderNodeTexCoord'); P = E(N, tc.outputs['Object'], True); q = N.node('ShaderNodeNewGeometry'); vt = N.node('ShaderNodeVectorTransform', vector_type='VECTOR', convert_from='WORLD', convert_to='OBJECT'); N.t.links.new(q.outputs['Incoming'], vt.inputs[0]); v = N.norm(E(N, vt.outputs[0], True)); al = N.dot(P, v); h = N.sqrt(N.mx(N.dot(P, P) - al * al, 0.0)); em = N.node('ShaderNodeEmission'); em.inputs[0].default_value = (1.0, .93, .80, 1); L = N.attr('level', 'OBJECT'); f = N.ss(1.0, .0, h); N.put(em.inputs[1], f * f / (h * 3.0 + .30) * (L * L * .55 + L * .05) * (1.0 - E(N, q.outputs['Backfacing']))); tr = N.node('ShaderNodeBsdfTransparent'); ad = N.node('ShaderNodeAddShader'); N.t.links.new(em.outputs[0], ad.inputs[0]); N.t.links.new(tr.outputs[0], ad.inputs[1]); N.t.links.new(ad.outputs[0], o.inputs['Surface']); m.surface_render_method = 'BLENDED'; m.use_transparent_shadow = False; H = Metal(); a = np.linspace(-math.pi / 2, math.pi / 2, 21); H.lathe([(math.cos(q_) + 1e-4, math.sin(q_)) for q_ in a], 40); ha = H.mesh('lens_halo', m, col)
    for ob in (g, fl, ha): ob['level'] = .5; ob['amb'] = 0.0; ob['gaze'] = [0.0, 0.0, 0.0]; ob.visible_shadow = False
    b.visible_shadow = t.visible_shadow = True; ha.visible_diffuse = ha.visible_glossy = False; fl.visible_diffuse = False
    def light(name, kind, loc, rot, energy, col_, **k): l = bpy.data.lights.new(name, kind); l.energy = energy; l.color = col_; [setattr(l, a, b) for a, b in k.items()]; ob = bpy.data.objects.new(name, l); ob.location = loc; ob.rotation_euler = rot; col.objects.link(ob); ob['full'] = energy; return ob
    beam = light('lens_beam', 'SPOT', (0, -1.02, 0), (math.radians(-90), 0, 0), 1500.0, (1.0, .94, .82), spot_size=math.radians(74), spot_blend=1.0, shadow_soft_size=.30, specular_factor=.08); core = light('lens_core', 'POINT', (0, 0, 0), (0, 0, 0), 260.0, (1.0, .86, .62), shadow_soft_size=.05, specular_factor=.08)
    inner = light('lens_inner', 'POINT', (0, 0, 0), (0, 0, 0), 9.0, (1.0, .82, .55), shadow_soft_size=.05, use_shadow=False)
    for l, name, state in ((core, 'lens_core_not', 'EXCLUDE'), (beam, 'lens_core_not', 'EXCLUDE'), (inner, 'lens_inner_only', 'INCLUDE')):          # the strong lamps pass the thing itself by; a weak one lights its brass
        c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
        for ob in (g, b, t):
            if ob.name not in c.objects: c.objects.link(ob)
        for q in c.collection_objects: q.light_linking.link_state = state
        l.light_linking.receiver_collection = c
    for ob in (g, b, t, fl, ha, beam, core, inner): ob.parent = root
    save('lens.blend'); print('SAVED parts/lens.blend', sum(len(q.data.polygons) for q in col.objects if q.type == 'MESH'), 'faces')
if __name__ == '__main__': build()
