"""Blender: parts/grass.blend, collection hill_grass: last summer's grass standing through the snow (tufts and seed stalks, straw and frost)"""
import bpy, sys, os, math, numpy as np
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import hk, bk, kit
from bk import E, group
bk.reset(); rng = np.random.RandomState(31); ND = np.load(os.path.join(hk.DATA, 'near.npz')); LV = []
for L in (1, 2, 3): d = np.load(os.path.join(hk.DATA, 'snow_L%d.npz' % L)); g = np.full((int(d['ny']) + 1, int(d['nx']) + 1), np.nan, np.float32); g[d['iy'], d['ix']] = d['z']; LV.append((g, float(d['ox']), float(d['oy']), float(d['cell'])))
def zat(x, y):
    for g, ox, oy, c in LV:
        i, j = int((y - oy) / c), int((x - ox) / c)
        if 0 <= i < g.shape[0] and 0 <= j < g.shape[1] and np.isfinite(g[i, j]): return float(g[i, j])
    return None
m, N, o = bk.material('hill_dry_grass'); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); t = N.attr('t'); r_ = N.attr('tone'); c = N.mix((0.30, 0.205, 0.095), (0.56, 0.43, 0.235), N.sat(r_ * 0.5 + 0.5)); c = N.mix(c, c * (0.62, 0.56, 0.50), N.ss(0.35, 0.0, t)); c = N.mix(c, (0.80, 0.84, 0.88), N.ss(0.56, 0.72, N.noise(P, 130.0, 2.0)) * N.ss(0.2, 0.9, t) * 0.65)
b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], 0.6); N.put(b.inputs['Specular IOR Level'], 0.3); tl = N.node('ShaderNodeBsdfTranslucent'); N.put(tl.inputs[0], c * 1.15); mx = N.node('ShaderNodeMixShader'); mx.inputs[0].default_value = 0.38; N.t.links.new(b.outputs[0], mx.inputs[1]); N.t.links.new(tl.outputs[0], mx.inputs[2]); bk.finish(N, o, mx.outputs[0], None, thick=0.0)
C = bk.collection('hill_grass'); src = bk.collection('hill_sources'); G = bk.collection('src_grass', src); nv = 9
def blade(P_, base, h, lean, az, w, tone, stalk=False):
    n = 9; s = np.linspace(0, 1, n); d = np.array([math.cos(az), math.sin(az)]); arc = lean * s ** (1.7 if not stalk else 2.4); c = np.stack([base[0] + d[0] * h * arc, base[1] + d[1] * h * arc, -0.06 + (h + 0.06) * s * (1 - 0.35 * lean * s ** 2)], 1); side = np.array([-d[1], d[0], 0.0]); tw = rng.uniform(-0.8, 0.8); wd = w * (1 - s ** 2.2 * (0.92 if not stalk else 0.55)) ; R = []
    if stalk: V, F = kit.tube(c, wd * 0.5, 4, True); P_.add(V, F, None, t=np.r_[np.repeat(s, 4), 0, 1], tone=tone)
    else:
        for i in range(n): a = tw * s[i]; sd = side * math.cos(a) + np.array([d[0], d[1], 0]) * math.sin(a); R.append([c[i] - sd * wd[i] / 2, c[i] + np.array([0, 0, -wd[i] * 0.18]), c[i] + sd * wd[i] / 2])
        V, F = kit.loft(np.array(R), False, False); P_.add(V, F, None, t=np.repeat(s, 3), tone=tone)
    return c
for v in range(nv):
    P_ = kit.Part(); big = v % 3
    for _ in range((9, 16, 5)[big]): a = rng.uniform(0, 6.283); r = abs(rng.normal()) * 0.035; blade(P_, (r * math.cos(a), r * math.sin(a)), rng.uniform(0.07, 0.24), rng.uniform(0.15, 1.05), a + rng.normal() * 0.6, rng.uniform(0.0022, 0.0042), rng.uniform(-1, 1))
    for _ in range((2, 3, 1)[big]):
        a = rng.uniform(0, 6.283); r = abs(rng.normal()) * 0.03; tn = rng.uniform(-0.4, 1); c = blade(P_, (r * math.cos(a), r * math.sin(a)), rng.uniform(0.26, 0.46), rng.uniform(0.08, 0.40), a, 0.0021, tn, True)
        for k in range(rng.randint(9, 17)): s_ = rng.uniform(0.70, 1.0); q = np.array([np.interp(s_, np.linspace(0, 1, 9), c[:, i]) for i in range(3)]); V, F = kit.stone((0.0026, 0.0026, rng.uniform(0.006, 0.010)), rng, 3, 2.2, 0.0, 0); b_ = rng.uniform(0, 6.283); P_.add(kit.place(V, kit.rot('z', b_) @ kit.rot('y', 0.5)) + q + np.array([math.cos(b_), math.sin(b_), 0]) * 0.0032, F, None, t=1.0, tone=tn)
    V, F, U, A = P_.get(); bk.mesh_np('src_grass_%d' % v, V, F, A, mat=m, col=G)
pts, yaw, size, pick = [], [], [], []
def put(x, y, s, lone=False):
    if math.hypot(x, y) < 1.9 or np.min(np.hypot(hk.PATHC[:, 0] - x, hk.PATHC[:, 1] - y)) < 0.62: return
    if -1.5 < x < 1.5 and -6 < y < 1.0: return                                     # the bench's own foreground stays clean snow
    z = zat(x, y)
    if z is None: return
    pts.append((x, y, z)); yaw.append(rng.uniform(0, 6.283)); size.append(s); pick.append(float(rng.randint(nv)))
for W_ in (ND['wallA'], ND['wallB']):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(W_[:, :2], axis=0), axis=1))]; T = np.gradient(W_[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; k = 0.2
    while k < 24:
        i = int(np.searchsorted(s, k)); n = np.array([-T[i, 1], T[i, 0]]) * rng.choice([-1, 1]); dens = 0.5 + 1.2 * float(hk.noise(np.array([k / 2.1]), np.array([s[-1]]))[0])
        if rng.rand() < dens: p = W_[i, :2] + n * rng.uniform(0.25, 0.75); put(*p, rng.uniform(0.7, 1.35))
        k += rng.uniform(0.10, 0.45)
for c, n, r0, r1 in ((hk.OAK, 26, 0.5, 2.6), (hk.GATE + hk.WALL_DIR * 0.8, 8, 0.2, 0.6), (hk.GATE - hk.WALL_DIR * 0.8, 8, 0.2, 0.6)):
    for _ in range(n): a = rng.uniform(0, 6.283); r = rng.uniform(r0, r1); put(c[0] + r * math.cos(a), c[1] + r * math.sin(a), rng.uniform(0.6, 1.2))
u = np.linspace(-2.9, 2.9, 34)
for q in u: (rng.rand() < 0.7 and abs(q - hk.DOOR_U) > 0.9) and put(*hk.shed_local(q, -2.2 - rng.uniform(0.12, 0.5)), rng.uniform(0.6, 1.2)); (rng.rand() < 0.6) and put(*hk.shed_local(-2.8 - rng.uniform(0.12, 0.5), q * 0.76), rng.uniform(0.6, 1.2))
k = 0
while k < 120:                                                                      # the crest and the banks: scattered, in loose colonies
    x, y = rng.uniform(-16, 20), rng.uniform(-12, 24); f = float(hk.noise(np.array([x / 3.3]), np.array([y / 3.3]), 111)[0])
    if rng.rand() < 0.10 + 1.6 * max(0, f - 0.05): put(x, y, rng.uniform(0.5, 1.05))
    k += 1
me = bpy.data.meshes.new('dry_grass'); me.from_pydata(pts, [], []); ob = bpy.data.objects.new('dry_grass', me); C.objects.link(ob)
for n_, v in (('size', size), ('yaw', yaw), ('pick', pick)): me.attributes.new(n_, 'FLOAT', 'POINT').data.foreach_set('value', np.array(v, np.float32))
N, I, out = group('HILL Grass', [('Geometry', 'g'), ('Sources', 'C')], [('Geometry', 'g')], 'GeometryNodeTree'); ci = N.node('GeometryNodeCollectionInfo'); ci.inputs['Separate Children'].default_value = True; ci.inputs['Reset Children'].default_value = True; N.t.links.new(I['Sources'].s, ci.inputs[0]); ip = N.node('GeometryNodeInstanceOnPoints'); N.t.links.new(I['Geometry'].s, ip.inputs['Points']); N.t.links.new(ci.outputs[0], ip.inputs['Instance']); ip.inputs['Pick Instance'].default_value = True
def named(name): n = N.node('GeometryNodeInputNamedAttribute', data_type='FLOAT'); n.inputs[0].default_value = name; return E(N, n.outputs[0])
N.t.links.new(named('pick').s, ip.inputs['Instance Index']); er = N.node('FunctionNodeEulerToRotation'); N.t.links.new(N.xyz(0.0, 0.0, named('yaw')).s, er.inputs[0]); N.t.links.new(er.outputs[0], ip.inputs['Rotation']); s = named('size'); N.t.links.new(N.xyz(s, s, s).s, ip.inputs['Scale']); out('Geometry', E(N, ip.outputs[0])); md = ob.modifiers.new('Grass', 'NODES'); md.node_group = N.t
for it in N.t.interface.items_tree:
    if it.item_type == 'SOCKET' and it.in_out == 'INPUT' and it.name == 'Sources': getattr(md.properties.inputs, it.identifier).value = G
print('grass tufts', len(pts)); bk.save('grass.blend'); print('GRASS OK')
