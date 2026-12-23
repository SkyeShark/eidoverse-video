"""Blender (CPU): the impostor material worked out node by node in numpy, to see that the wiring is right before it costs the GPU: the quad it makes for a camera and for a lamp, and the picture on it"""
import bpy, sys, os, math, numpy as np
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
A = sys.argv[sys.argv.index('--') + 1:]; name = A[0]; bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'woods.blend')); sc = bpy.context.scene
M = bpy.data.materials['woods_' + name]; ob = [o for o in bpy.data.objects if o.name.startswith('woods_%s_' % name)][int(A[1]) if len(A) > 1 else 0]
PX = {}
def pixels(im):
    if im.name not in PX: w, h = im.size; p = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(p); PX[im.name] = p.reshape(h, w, 4)
    return PX[im.name]
def sample(im, uv):
    A_ = pixels(im); h, w = A_.shape[:2]; x = uv[:, 0] * w - .5; y = uv[:, 1] * h - .5; i, j = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - i)[:, None], (y - j)[:, None]; g = lambda a, b: A_[np.clip(b, 0, h - 1), np.clip(a, 0, w - 1)]; return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy
class Ev:
    """evaluates sockets of a tree for n points; ctx: P V D shadow attrs scene"""
    def __init__(s, tree, ctx, outer=None, node=None): s.t, s.c, s.o, s.nd, s.memo = tree, ctx, outer, node, {}
    def inp(s, sock):
        if sock.is_linked: return s.out(sock.links[0].from_socket)
        v = sock.default_value; n = s.c['n']; return np.full(n, float(v)) if isinstance(v, (int, float)) else np.tile(np.array(v[:3], float), (n, 1))
    def f(s, sock): v = s.inp(sock); return v if v.ndim == 1 else v.mean(1)
    def v(s, sock): v = s.inp(sock); return v if v.ndim == 2 else np.repeat(v[:, None], 3, 1)
    def out(s, sock):
        k = (sock.node.name, sock.identifier)
        if k not in s.memo: s.memo[k] = s._out(sock)
        return s.memo[k]
    def _out(s, so):
        n = so.node; t = n.type; c = s.c
        if t == 'GROUP':
            e = s.memo.setdefault(('ev', n.name), Ev(n.node_tree, c, s, n)); go = [q for q in n.node_tree.nodes if q.type == 'GROUP_OUTPUT'][0]; i = [q for q in go.inputs if q.identifier == so.identifier][0]; return e.inp(i)
        if t == 'GROUP_INPUT': return s.o.inp([q for q in s.nd.inputs if q.identifier == so.identifier][0])
        if t == 'MATH':
            a = [s.f(i) for i in n.inputs]; o = n.operation; r = dict(ADD=lambda: a[0] + a[1], SUBTRACT=lambda: a[0] - a[1], MULTIPLY=lambda: a[0] * a[1], DIVIDE=lambda: np.where(a[1] == 0, 0, a[0] / np.where(a[1] == 0, 1, a[1])), POWER=lambda: np.where(a[0] >= 0, np.abs(a[0]) ** a[1], 0), MINIMUM=lambda: np.minimum(a[0], a[1]), MAXIMUM=lambda: np.maximum(a[0], a[1]), ABSOLUTE=lambda: np.abs(a[0]), FLOOR=lambda: np.floor(a[0]), SQRT=lambda: np.sqrt(np.maximum(a[0], 0)), EXPONENT=lambda: np.exp(a[0]), GREATER_THAN=lambda: (a[0] > a[1]) * 1.0, LESS_THAN=lambda: (a[0] < a[1]) * 1.0, COSINE=lambda: np.cos(a[0]), SINE=lambda: np.sin(a[0]), ARCSINE=lambda: np.arcsin(np.clip(a[0], -1, 1)), ARCCOSINE=lambda: np.arccos(np.clip(a[0], -1, 1)), ARCTAN2=lambda: np.arctan2(a[0], a[1]))[o](); return np.clip(r, 0, 1) if n.use_clamp else r
        if t == 'VECT_MATH':
            a = [s.v(i) for i in n.inputs if i.name != 'Scale']; sc_ = s.f([i for i in n.inputs if i.name == 'Scale'][0]) if n.operation == 'SCALE' else None; o = n.operation; return dict(ADD=lambda: a[0] + a[1], SUBTRACT=lambda: a[0] - a[1], MULTIPLY=lambda: a[0] * a[1], DIVIDE=lambda: a[0] / np.where(a[1] == 0, 1, a[1]), SCALE=lambda: a[0] * sc_[:, None], DOT_PRODUCT=lambda: (a[0] * a[1]).sum(1), LENGTH=lambda: np.linalg.norm(a[0], axis=1), NORMALIZE=lambda: a[0] / np.maximum(np.linalg.norm(a[0], axis=1), 1e-12)[:, None], CROSS_PRODUCT=lambda: np.cross(a[0], a[1]), FLOOR=lambda: np.floor(a[0]))[o]()
        if t == 'COMBXYZ': return np.stack([s.f(i) for i in n.inputs], 1)
        if t == 'SEPXYZ': return s.v(n.inputs[0])[:, 'XYZ'.index(so.name)]
        if t == 'MIX':
            ii = [i for i in n.inputs if i.enabled]; f = np.clip(s.f(ii[0]), 0, 1) if n.clamp_factor else s.f(ii[0]); g = s.v if n.data_type == 'VECTOR' else s.f; a, b = g([i for i in ii if i.name == 'A'][0]), g([i for i in ii if i.name == 'B'][0]); f = f[:, None] if a.ndim == 2 else f; return a * (1 - f) + b * f
        if t == 'MAP_RANGE':
            x, a, b, lo, hi = [s.f(n.inputs[i]) for i in range(5)]; q = np.clip((x - a) / (b - a), 0, 1); q = q * q * (3 - 2 * q) if n.interpolation_type == 'SMOOTHSTEP' else q; return lo + (hi - lo) * q
        if t == 'TEX_IMAGE': r = sample(n.image, s.v(n.inputs[0])); return r[:, 3] if so.name == 'Alpha' else r[:, :3]
        if t == 'ATTRIBUTE':
            if n.attribute_type == 'VIEW_LAYER': v = c['scene'][n.attribute_name]; v = np.full((c['n'], 3), v) if isinstance(v, float) else np.tile(np.array(list(v), float)[:3], (c['n'], 1))
            else: v = c['attrs'][n.attribute_name]
            return v[:, 0] * 0 + v.mean(1) if so.name == 'Fac' else v
        if t == 'NEW_GEOMETRY': return dict(Position=c['P'], Incoming=c['V'])[so.name]
        if t == 'CAMERA': return c['D']
        if t == 'LIGHT_PATH': return np.full(c['n'], 1.0 if (c['shadow'] and so.name == 'Is Shadow Ray') else 0.0)
        raise RuntimeError('node ' + t + ' ' + so.name)
sys.path[:0] = [ROOT, os.path.join(os.path.dirname(ROOT), 'hill')]
import hill
S = {k: v for k, v in hill.props(hill.LOOKS['night']).items()}; me = ob.data; get = lambda a, d=3: (lambda b: (me.attributes[a].data.foreach_get('vector', b), b.reshape(-1, 3))[1])(np.empty(len(me.vertices) * 3, np.float32)).astype(float); P0 = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', P0); P0 = P0.reshape(-1, 3).astype(float); at = {k: get(k) for k in ('foot', 'stand', 'mix')}; uv = np.tile(np.array([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], float), (len(P0) // 4, 1)); at['UVMap'] = uv; k = int(A[2]) if len(A) > 2 else 0; q = slice(4 * k, 4 * k + 4); out = [n for n in M.node_tree.nodes if n.type == 'OUTPUT_MATERIAL'][0]; cam = np.array([0, 3.4, 1.35]); L = np.array(S['key_dir']); res = []
for shadow in (False, True):
    P = P0[q]; V = np.tile(L / np.linalg.norm(L), (4, 1)) if shadow else (cam - P) / np.linalg.norm(cam - P, axis=1)[:, None]; D = np.linalg.norm(cam - P, axis=1); c = dict(n=4, P=P, V=V, D=D, shadow=shadow, attrs={n: v[q] for n, v in at.items()}, scene=S); d = Ev(M.node_tree, c).v(out.inputs['Displacement']); Q = P + d; print('NODES', 'lamp' if shadow else 'camera', 'foot', at['foot'][4 * k].round(1), 'stand', at['stand'][4 * k].round(2)); print('   corners', Q.round(2).tolist()); e1, e2 = Q[1] - Q[0], Q[3] - Q[0]; n_ = np.cross(e1, e2); n_ /= np.linalg.norm(n_); view = V[0] if shadow else (cam - Q.mean(0)) / np.linalg.norm(cam - Q.mean(0)); print('   size %.2f x %.2f, faces the viewer to %.3f degrees, centre from the middle %s' % (np.linalg.norm(e1), np.linalg.norm(e2), math.degrees(math.acos(min(1, n_ @ view))), (Q.mean(0) - at['foot'][4 * k]).round(2)))
    N = 260; g = (np.arange(N) + .5) / N; X, Y = np.meshgrid(g, g); X, Y = X.ravel()[:, None], Y.ravel()[:, None]; P = Q[0] + e1 * X + e2 * Y; n = N * N; V = np.tile(L / np.linalg.norm(L), (n, 1)) if shadow else (cam - P) / np.linalg.norm(cam - P, axis=1)[:, None]; c = dict(n=n, P=P, V=V, D=np.linalg.norm(cam - P, axis=1), shadow=shadow, attrs={a: np.tile(v[4 * k], (n, 1)) for a, v in at.items()}, scene=S); ev = Ev(M.node_tree, c); mix = out.inputs['Surface'].links[0].from_node; al = ev.f(mix.inputs[0]); nd = {t.type: t for t in M.node_tree.nodes if t.type in ('BSDF_DIFFUSE', 'BSDF_TRANSLUCENT', 'EMISSION')}
    if shadow: res.append(np.repeat(al.reshape(N, N, 1), 3, 2)); continue
    df = ev.v(nd['BSDF_DIFFUSE'].inputs['Color']); nw = ev.v(nd['BSDF_DIFFUSE'].inputs['Normal']); em = ev.v(nd['EMISSION'].inputs[0]); print('   alpha %.2f..%.2f diffuse %s normal length %.3f emission %s' % (al.min(), al.max(), (df * al[:, None]).sum(0) / al.sum(), np.linalg.norm(nw, axis=1).mean(), (em * al[:, None]).sum(0) / al.sum())); bg = np.array((.10, .13, .17)); lit = df * np.maximum(nw @ L, 0)[:, None] * np.array(S['key_col']) + em; res += [np.repeat(al.reshape(N, N, 1), 3, 2), (df * al[:, None]).reshape(N, N, 3), ((nw * .5 + .5) * al[:, None]).reshape(N, N, 3), (lit * 2.2 * al[:, None] + bg * (1 - al[:, None])).reshape(N, N, 3) ** (1 / 2.2)]
im = np.concatenate(res, 1); h, w = im.shape[:2]; I = bpy.data.images.new('o', w, h); I.pixels.foreach_set(np.concatenate([np.clip(im, 0, 1), np.ones((h, w, 1))], 2).astype(np.float32).ravel()); I.filepath_raw = os.path.join(ROOT, 'tmp', 'nodes_%s.png' % name); I.file_format = 'PNG'; I.save(); print('NODES OK')
