"""build/*.npz -> tea.blend: collection TEA (teapot > teapot_lid; cup_1 > tea_1; cup_2 > tea_2)"""
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, ROOT)
import bpy, numpy as np, math
from mathutils import Vector
import snowon as SO
from snowon import Kit, Q, material, mesh, group, modify, once
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.unit_settings.system = 'METRIC'; col = bpy.data.collections.new('TEA'); sc.collection.children.link(col)

def glaze():
    """stoneware: toasted clay, over it a cream glaze that runs: thin on every edge, where the iron shows through, thick in the hollows and in the roll above the foot"""
    m, K, o = material('tea_glaze'); P = Q(K, K.n('ShaderNodeTexCoord').outputs['Object'], True); A = K.attr; mm = P * 1000.0; pick = lambda s, seed=0.0: K.noise(P + (seed, 0.0, 0.0), s, 3.0, .55)
    curv, curvb, ao = A('curv'), A('curvb'), A('ao'); big, mid = pick(17.0), pick(70.0, 3.0)
    # how thick the glaze lies, about 0 (bare) .. 1 (pooled)
    t = .80 + (big - .5) * .42 + (mid - .5) * .16 - K.mx(curv - .10, 0.0) * 1.75 - K.mn(curv - .06, 0.0) * 1.3 + (1.0 - ao) * .25; t = t + K.ss(9.0, 1.5, A('line')) * .35
    t = t + (pick(330.0, 7.0) - .5) * .13
    iron, honey, cream, pool = (.050, .017, .008), (.310, .150, .056), (.700, .590, .430), (.590, .510, .350)
    c = K.mix(iron, honey, K.ss(.04, .27, t)); c = K.mix(c, cream, K.ss(.22, .46, t)); c = K.mix(c, pool, K.ss(.80, 1.25, t) * .85); c = K.mix(c, c * (1.05, .985, .90), K.ss(.4, .75, pick(28.0, 11.0)))
    # the rings his fingers left on the turning wall: just seen, where the light rakes, a breath darker where the glaze lay in them
    rx, ry, rz = K.sep(mm); rr = K.length(K.xyz(rx, ry, 0.0)); wall_ = (1.0 - A('ins')) * K.ss(73.5, 72.0, rr) * K.ss(9.0, 15.0, rz) * K.ss(85.0, 79.0, rz) * K.ss(20.0, 27.0, rr); ph = (rz / 5.1 + K.noise(K.xyz(0.0, 0.0, rz), .06, 1.0) * 3.2 - K.m('ARCTAN2', ry, rx) / (2 * math.pi)) * (2 * math.pi)
    wave = K.m('SINE', ph) + K.m('SINE', ph * 2.0 + .8) * .35; ring = wave * wall_ * (.35 + pick(30.0, 41.0) * 1.3); c = K.mix(c, c * (.90, .86, .79), K.ss(.15, 1.1, ring * -1.0) * .55)
    # iron specks that bled into it while it was molten
    sp = None
    for cell, lo, hi, thr, seed in ((3.4, .10, .23, .60, .3), (1.9, .10, .25, .74, 1.7), (9.0, .08, .17, .66, 5.1)):
        v = K.vor(mm + (seed * 31, seed * 17, 0.0), 1 / cell); q, w = Q(K, v.outputs['Distance']), K.sep(Q(K, v.outputs['Color'], True)); r = lo + (hi - lo) * w[1]; e = q + (pick(900.0) - .5) * .16; s = K.ss(r, r * .45, e) * K.ss(thr, thr + .03, w[0]) * (.55 + .45 * w[2]); halo = K.ss(r * 2.3, r * .8, e) * K.ss(thr, thr + .03, w[0]) * .30; s = K.mx(s, halo); sp = s if sp is None else K.mx(sp, s)
    c = K.mix(c, (.045, .020, .010), sp * K.ss(.10, .5, t) * .92)
    # the tea that has run back under the lip, evening after evening
    x, y, z = K.sep(mm); tip = A('tipd'); wob = (pick(120.0, 2.0) - .5) * 5.0; lane = K.m('ABSOLUTE', y + wob * .5) + K.ss(6.0, 0.0, tip) * -3.0; run = K.ss(2.7, 1.9, lane + tip * .018) * K.ss(46.0, 30.0, tip + wob * 2.0); rim = K.ss(1.2, 2.0, lane + tip * .018) * run; stain = A('under') * (run * .42 + rim * .40); lipst = K.ss(9.0, 3.0, tip + wob) * .45
    c = K.mix(c, c * (.40, .20, .085), K.sat(K.mx(stain, lipst)))
    # hairlines the tea has found
    cr = K.vor(mm + K.noise(P, 160.0, 2.0, color=True) * 5.0, 1 / 7.5, 'DISTANCE_TO_EDGE'); hair = K.ss(.010, .003, Q(K, cr.outputs['Distance'])) * K.ss(.52, .66, pick(24.0, 19.0)); c = K.mix(c, c * (.55, .40, .27), hair * .55)
    # bare clay: the foot he wiped, the chip
    clay = K.mix((.245, .135, .075), (.375, .235, .140), pick(160.0, 23.0)); grog = K.ss(.72, .80, pick(1300.0, 29.0)); clay = K.mix(clay, (.62, .50, .37), grog * .6); clay = K.mix(clay, clay * (.55, .42, .35), K.ss(1.6, .2, K.m('ABSOLUTE', A('line') + .5)) * .8)
    chip = K.ss(.16, .04, A('chip')) * K.ss(-6.0, -5.0, A('chip')) * K.ss(200.0, 199.0, A('chip')) * A('chipped'); bare = K.mx(K.ss(.25, -.25, A('line') + (pick(500.0) - .5) * .7), chip); cc = K.mix(clay, (.47, .34, .235), chip); c = K.mix(c, cc, bare)
    grime = (1.0 - ao) * .5 * K.ss(.3, .7, big); c = K.mix(c, c * (.50, .40, .30), grime * .7)
    b = K.n('ShaderNodeBsdfPrincipled'); K.put(b.inputs['Base Color'], c); rg = K.mix(.150, .285, K.ss(.35, .7, pick(55.0, 31.0))) + K.ss(.3, .0, t) * .10 + sp * .06; K.put(b.inputs['Roughness'], K.mix(rg, .86, bare)); K.put(b.inputs['IOR'], 1.52); K.put(b.inputs['Specular IOR Level'], K.mix(.5, .25, bare))
    h = (K.noise(P, 210.0, 2.0, .5) - .5) * .000055 + (K.noise(P, 75.0, 1.0) - .5) * .00010 - sp * .000020; pin = K.vor(mm, 1 / 4.6); pq = K.ss(.075, .02, Q(K, pin.outputs['Distance'])) * K.ss(.80, .84, K.sep(Q(K, pin.outputs['Color'], True))[1]); h = h - pq * .00010 + ring * .000075
    hc = (K.noise(P, 1500.0, 3.0, .7) - .5) * .00022 + (K.noise(P, 420.0, 2.0) - .5) * .00016; bp = K.n('ShaderNodeBump'); K.put(bp.inputs['Height'], K.mix(h, hc - .00012, bare)); K.put(bp.inputs['Strength'], 1.0); K.put(bp.inputs['Distance'], 1.0); K.t.links.new(bp.outputs[0], b.inputs['Normal']); K.t.links.new(b.outputs[0], o.inputs['Surface']); m['flat'] = (.72, .62, .47, 0.); return m
G = glaze()
def ware(name, loc=(0, 0, 0), parent=None):
    D = np.load(os.path.join(ROOT, 'build', name + '.npz')); at = {k: D[k] for k in D.files if k not in ('V', 'F', 'N')}; n = len(D['V']); at['chipped'] = np.full(n, 1.0 if 'chip' in at else 0.0, np.float32)
    for k in ('chip', 'tipd'): at.setdefault(k, np.full(n, 900.0, np.float32))
    [at.pop(k, None) for k in ('spout', 'handle')]
    ob = mesh(name, D['V'], D['F'], at, (G,), col); ob.data.normals_split_custom_set_from_vertices(D['N']); ob.location = loc
    if parent: ob.parent = parent
    print('NOTE', name, n, 'verts'); return ob
pot = ware('teapot'); lid = ware('teapot_lid', (0, 0, .0852), pot); c1 = ware('cup_1', (.17, -.10, 0)); c2 = ware('cup_2', (.26, -.07, 0))

def liquor():
    """black tea: amber where the wall is near, red brown where it is deep: the light's way in and out through it, worked out from the cup's own inside"""
    m, K, o = material('tea_liquor'); P = Q(K, K.n('ShaderNodeTexCoord').outputs['Object'], True); g = K.n('ShaderNodeNewGeometry'); vt = lambda v, ty='VECTOR': (lambda nd: (K.put(nd.inputs[0], v), Q(K, nd.outputs[0], True))[1])(K.n('ShaderNodeVectorTransform', vector_type=ty, convert_from='WORLD', convert_to='OBJECT')); V = K.norm(vt(Q(K, g.outputs['Incoming'], True)))
    x, y, z = K.sep(P); vx, vy, vz = K.sep(V); eta = 1 / 1.33; s2 = K.mx(1.0 - vz * vz, 1e-5); sz = K.m('SQRT', K.mx(1.0 - s2 * eta * eta, .01)); dx, dy = vx * -eta, vy * -eta                                   # the ray bent down into the tea
    R = K.attr('rin'); a = K.mx(dx * dx + dy * dy, 1e-6); b_ = (x * dx + y * dy); c_ = x * x + y * y - R * R; t1 = (K.m('SQRT', K.mx(b_ * b_ - a * c_, 0.0)) - b_) / a; deep = K.mx(z - .0088, .0004); t2 = deep / sz; k = K.sat(.5 + .5 * (t2 - t1) / .012); s = t2 + (t1 - t2) * k - .012 * k * (1.0 - k); s = K.mx(s, .0004); hit = s * sz
    way = s + hit * 1.15 + .0015; T = K.xyz(*[K.exp(way * -c) for c in (9.0, 43.0, 150.0)]); col_ = T * (.80, .74, .62)
    b = K.n('ShaderNodeBsdfPrincipled'); K.put(b.inputs['Base Color'], col_); K.put(b.inputs['Roughness'], .025); K.put(b.inputs['IOR'], 1.333); K.t.links.new(b.outputs[0], o.inputs['Surface']); m['flat'] = (.38, .13, .03, 0.); return m
LQ = liquor()
def level_tree(k):
    prof = np.load(os.path.join(ROOT, 'build', f'cup_{k}_in.npy')); z0, z1 = .0088, .0625
    K, I, out = group(f'tea_level_{k}', [('Geometry', 'g'), ('Level', 'f', .85), ('Ripple', 'f', 0.0), ('Drop X', 'f', 0.0), ('Drop Y', 'f', 0.0), ('Slosh', 'f', .00025)], [('Geometry', 'g')])
    fc = K.n('ShaderNodeFloatCurve'); K.put(fc.inputs['Value'], K.sat(I['Level'])); cu = fc.mapping.curves[0]; ls = np.linspace(0, 1, 15); rs = np.interp(z0 + ls * (z1 - z0), prof[:, 0], prof[:, 1]); [cu.points.new(float(l), float(r / .05)) for l, r in list(zip(ls, rs))[1:-1]]; pts = sorted(cu.points, key=lambda p: p.location[0]); pts[0].location = (0.0, float(rs[0] / .05)); pts[-1].location = (1.0, float(rs[-1] / .05)); [setattr(p, 'handle_type', 'AUTO_CLAMPED') for p in cu.points]; fc.mapping.update()
    R = Q(K, fc.outputs[0]) * .05; p = K.pos(); px, py, _ = K.sep(p); rho = K.length(K.xyz(px, py, 0.0)); q = p * (R + .0009); x, y, _ = K.sep(q); zz = z0 + K.sat(I['Level']) * (z1 - z0)
    so = K.n('GeometryNodeSelfObject'); oi = K.n('GeometryNodeObjectInfo', transform_space='ORIGINAL'); K.t.links.new(so.outputs[0], oi.inputs['Object']); up = K.do('FunctionNodeRotateVector', None, None, True, Vector=(0.0, 0.0, 1.0), Rotation=K.do('FunctionNodeInvertRotation', None, None, Rotation=Q(K, oi.outputs['Rotation']))); ux, uy, uz = K.sep(up); tilt = (x * ux + y * uy) * -1.0 / K.mx(uz, .3)
    men = K.exp((1.0 - rho) * R / -.0016) * .0017; t = K.frame() / 24.0; d = K.length(K.xyz(x - I['Drop X'], y - I['Drop Y'], 0.0)); wave = K.m('SINE', d * 620.0 - t * 52.0) * K.exp(d / -.016) + K.m('SINE', d * 980.0 - t * 71.0 + 1.0) * K.exp(d / -.009) * .5; dent = K.exp(d * d / -.0000060) * -1.6
    sl = K.m('SINE', x * 75.0 + t * 9.1) * .5 + K.m('SINE', y * 88.0 - t * 7.3 + 1.1) * .5 + K.m('SINE', (x + y) * 130.0 + t * 12.7) * .22; w = I['Ripple'] * (wave + dent) + I['Slosh'] * sl * K.sat(I['Ripple'] * 900.0 + .12)
    ge = K.setpos(I['Geometry'], K.xyz(x, y, zz + tilt + men + w)); ge = K.store(ge, 'rin', R); ge = K.do('GeometryNodeDeleteGeometry', None, 'Geometry', Geometry=ge, Selection=K.do('FunctionNodeCompare', dict(data_type='FLOAT', operation='LESS_THAN'), 'Result', A=I['Level'], B=.004)); out('Geometry', K.do('GeometryNodeSetShadeSmooth', None, None, Geometry=ge)); return K.t
def tea(k, cup):
    n, s = 56, 128; r = 1 - (1 - np.linspace(0, 1, n + 1)[1:]) ** 1.5; th = np.arange(s) * 2 * np.pi / s; V = np.concatenate([[(0, 0, 0)], np.stack([np.outer(r, np.cos(th)), np.outer(r, np.sin(th)), np.zeros((n, s))], -1).reshape(-1, 3)]); i = np.arange(n - 1)[:, None]; j = np.arange(s)[None]; a, b = 1 + i * s + j, 1 + i * s + (j + 1) % s; F = np.concatenate([np.stack([a, a + s, b], -1).reshape(-1, 3), np.stack([b, a + s, b + s], -1).reshape(-1, 3), np.stack([np.zeros(s, int), 1 + np.arange(s), 1 + (np.arange(s) + 1) % s], 1)])
    ob = mesh(f'tea_{k}', V, F, None, (LQ,), col); ob.parent = cup; modify(ob, level_tree(k), 'Tea', Level=.85); return ob
tea(1, c1); tea(2, c2)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tea.blend'), compress=True); print('FILM tea.blend', round(os.path.getsize(os.path.join(ROOT, 'tea.blend')) / 1e6, 1), 'MB')
