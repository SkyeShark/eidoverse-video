"""nine carved letters, the flower of the seven days on its wire, a balance beam with a mortise for the g's tail, a brass ball, a little arched door, three red wedges -> assets/letters/letters.blend
(the letters' outlines: letters_cut.py)"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import json, bmesh, numpy as np
sys.path.insert(0, os.path.join(ASSETS, 'wood')); import woodlib as WL
sc = fresh(); A = os.path.join(ASSETS, 'letters'); D = json.load(open(os.path.join(A, 'outlines.json'))); X = .060; TH = .018; col = bpy.data.collections.new('LETTERS'); sc.collection.children.link(col)
INKED = {}
def inked(nb, W, ctx):
    """printer's ink on the face, dry and matt (the low sun of the last shot must not turn it into bare wood); worn off where hands and shelves rub: in spots, more of them near the arris, its
    border never quite on the edge. The pattern goes by each letter's own place in the plank ('log'), so no two letters wear alike"""
    geo = nb.new('ShaderNodeNewGeometry'); vt = nb.new('ShaderNodeVectorTransform', vector_type='NORMAL', convert_from='WORLD', convert_to='OBJECT'); nb.L.new(geo.outputs['Normal'], vt.inputs[0]); sx, sy, sz = nb.sep(vt.outputs[0]); up = nb.mul(sy, -1.0); own = nb.attr('log').outputs['Vector']; rim = nb.attr('rim').outputs['Fac']
    e1 = nb.noise(nb.v('SCALE', own, scale=260.0), 3.0, .6); face = nb.sm(nb.add(up, nb.mul(nb.mul(nb.inv(up), 2.4), nb.sub(e1, .5))), .80, .97); wear = nb.noise(nb.v('SCALE', own, scale=140.0), 4.0, .65); fine = nb.noise(nb.v('SCALE', own, scale=900.0), 2.0, .5); rub = nb.mul(nb.sm(nb.noise(nb.v('SCALE', own, scale=48.0), 2.0, .5), .46, .66), nb.inv(rim))
    k = nb.mul(face, nb.sm(nb.sub(nb.add(nb.mul(wear, .75), nb.mul(fine, .25)), nb.mul(rub, .080)), .285, .405)); k = nb.mul(k, .955); INKED['k'] = nb.inv(nb.mul(k, .62)); INKED['nb'] = nb
    ctx['col'] = nb.mixc(k, ctx['col'], (.0205, .0165, .0150)); ctx['rough'] = nb.mix(k, ctx['rough'], .82); ctx['coat'] = nb.mul(ctx['coat'], nb.inv(k))
INK = WL.wood_material('letter_wood', 'ash', oil=1.0, extra=inked); q_ = next(n for n in INK.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); INKED['nb'].put(q_.inputs['Specular IOR Level'], INKED['nb'].mul(INKED['k'], .5))
WAL = WL.wood_material('beam_wood', 'walnut', oil=1.0); ASH = WL.wood_material('arch_wood', 'ash', oil=1.0)
def principled(n, rgb, rough, metal=0.0, coat=0.0, noise=0.0, bump=0.0):
    m = mat(n, rgb, rough, metal); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; nt = m.node_tree
    if noise:
        t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 160; t.inputs['Detail'].default_value = 6; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], t.inputs['Vector']); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = max(.02, rough - noise); r.inputs['To Max'].default_value = rough + noise; nt.links.new(t.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Roughness'])
        if bump: bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = bump; bp.inputs['Strength'].default_value = .5; nt.links.new(t.outputs[0], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
        ew = nt.nodes.new('ShaderNodeNewGeometry'); er = nt.nodes.new('ShaderNodeMapRange'); er.inputs['From Min'].default_value = .52; er.inputs['From Max'].default_value = .60; nt.links.new(ew.outputs['Pointiness'], er.inputs[0]); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (*rgb, 1); mx.inputs[7].default_value = (*[min(1, c * 1.5 + .05) for c in rgb], 1); nt.links.new(er.outputs[0], mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return m
BR, RED, EN, WIRE = principled('brass', (.78, .50, .19), .24, 1.0, noise=.10, bump=.00006), principled('red_paint', (.62, .055, .022), .42, 0.0, .25, .12, .00010), principled('enamel', (.70, .050, .020), .16, 0.0, .9, .05), principled('wire', (.72, .46, .20), .30, 1.0)
def carve(name, contours, th, bev, m, grain=(0, 0, 1), scale=1.0, res=5, org=(0, 0)):
    """an outline (x, z) carved out of a solid board of thickness th (y), every edge truly rounded"""
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = th / 2 - bev; c.bevel_depth = bev; c.bevel_resolution = res; c.offset = -bev
    for k in contours: s = c.splines.new('POLY'); s.points.add(len(k) - 1); s.use_cyclic_u = True; [setattr(p, 'co', ((q[0] - org[0]) * scale, (q[1] - org[1]) * scale, 0, 1)) for p, q in zip(s.points, k)]
    o = bpy.data.objects.new(name + '_c', c); sc.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me_ = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me_.name = name; bm = bmesh.new(); bm.from_mesh(me_); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); [setattr(v, 'co', Vector((v.co.x, -v.co.z, v.co.y))) for v in bm.verts]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me_); bm.free()
    return dress(name, me_, m, grain)
def dress(name, me_, m, grain=(0, 0, 1)):
    o = bpy.data.objects.new(name, me_); col.objects.link(o); [setattr(p, 'use_smooth', True) for p in me_.polygons]; me_.materials.append(m); P = np.array([v.co for v in me_.vertices]); N = np.array([v.normal for v in me_.vertices]); r = np.random.default_rng(sum(map(ord, name))); off = np.array([r.uniform(-1, 1), r.uniform(-.02, .02), r.uniform(.05, .11)]); g = np.array(grain, float); o['dry'] = 0.0; o['wipe'] = 9.0
    L = np.stack([P[:, 2], P[:, 0], P[:, 1]], 1) if g[2] else np.stack([P[:, 0], P[:, 2], P[:, 1]], 1); WL.put_attr(me_, 'log', (L + off).astype(np.float32), 'POINT'); WL.put_attr(me_, 'grain', np.tile(g, (len(P), 1)).astype(np.float32), 'POINT'); lv = np.empty(len(me_.loops), np.int32); me_.loops.foreach_get('vertex_index', lv); big = np.abs(N).max(1); e = np.clip((.97 - big) / .2, 0, 1); mk = np.zeros((len(lv), 4), np.float32); mk[:, 0] = e[lv]; WL.put_attr(me_, 'mask', mk, 'CORNER')
    w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = False; w.weight = 60; return o
def cut(name, contours, th, bev, m, scale=1.0, org=(0, 0), R=7, grid=.0021):
    """a letter out of a board: the outline, its arris truly round (R rings), both faces flat with points inside, every normal known. 'rim': 0 at the arris ... 1 four millimetres inside"""
    from mathutils.geometry import delaunay_2d_cdt; V, N, F, rimd, cap = [], [], [], [], {-1: [], 1: []}; n0 = 0; area = lambda c: .5 * np.sum(c[:, 0] * np.roll(c[:, 1], -1) - np.roll(c[:, 0], -1) * c[:, 1]); C_ = [np.array([((x - org[0]) * scale, (z - org[1]) * scale) for x, z in c]) for c in contours]; big = max(range(len(C_)), key=lambda i: abs(area(C_[i]))); C_ = [c if (area(c) > 0) == (i == big) else c[::-1] for i, c in enumerate(C_)]
    for c in C_:
        e = np.roll(c, -1, 0) - c; en = np.stack([e[:, 1], -e[:, 0]], 1); en /= np.linalg.norm(en, axis=1, keepdims=True); sn = en + np.roll(en, 1, 0); sn /= np.linalg.norm(sn, axis=1, keepdims=True); k = len(c); rings = []
        for side in (-1, 1):                                                                                  # -1 the front (towards -y)
            rr = []
            for j in range(R + 1): a = math.pi / 2 * j / R; q = c - sn * bev * (1 - math.cos(a)); y = side * (th / 2 - bev + bev * math.sin(a)); V.append(np.stack([q[:, 0], np.full(k, y), q[:, 1]], 1)); N.append(np.stack([sn[:, 0] * math.cos(a), np.full(k, side * math.sin(a)), sn[:, 1] * math.cos(a)], 1)); rimd.append(np.zeros(k)); rr.append(n0 + np.arange(k)); n0 += k
            rings.append(rr); cap[side].append((c - sn * bev, rr[-1]))
        L = rings[0][::-1] + rings[1]                                                                          # from the front's last ring round the back
        for p_, q in zip(L, L[1:]): F += [tuple(int(v) for v in f) for f in np.stack([p_, q, np.roll(q, -1), np.roll(p_, -1)], 1)]
    for side in (-1, 1):
        P = np.concatenate([p_ for p_, i in cap[side]]); ids = np.concatenate([i for p_, i in cap[side]]); E, o_ = [], 0
        for p_, i in cap[side]: E += [(o_ + j, o_ + (j + 1) % len(p_)) for j in range(len(p_))]; o_ += len(p_)
        lo, hi = P.min(0), P.max(0); g = np.stack(np.meshgrid(np.arange(lo[0] + grid / 2, hi[0], grid), np.arange(lo[1] + grid / 2, hi[1], grid)), -1).reshape(-1, 2); dist = lambda q: np.sqrt(((q[:, None] - P[None]) ** 2).sum(2)).min(1); inside = np.zeros(len(g), bool)
        for p_, i in cap[side]: a, b = p_, np.roll(p_, -1, 0); hit = ((a[None, :, 1] > g[:, None, 1]) != (b[None, :, 1] > g[:, None, 1])) & (g[:, None, 0] < (b - a)[None, :, 0] * (g[:, None, 1] - a[None, :, 1]) / ((b - a)[None, :, 1] + 1e-30) + a[None, :, 0]); inside ^= (hit.sum(1) % 2).astype(bool)
        g = g[inside]; g = g[dist(g) > .0009]; d_ = dist(g); v, ed, fc, ov, oe, of = delaunay_2d_cdt([Vector(q) for q in np.concatenate([P, g])], E, [], 0, 1e-9)
        idx = np.concatenate([ids, n0 + np.arange(len(g))]); V.append(np.stack([g[:, 0], np.full(len(g), side * th / 2), g[:, 1]], 1)); N.append(np.tile([0., side, 0.], (len(g), 1))); rimd.append(d_); n0 += len(g); Q = np.array([list(q) for q in v]); back = {}
        for i, o1 in enumerate(ov): back[i] = int(idx[o1[0]])
        T = [f for f in fc if len(f) == 3]; mid = np.array([Q[list(f)].mean(0) for f in T]); ok = np.zeros(len(T), bool)
        for p_, i in cap[side]: a, b = p_, np.roll(p_, -1, 0); hit = ((a[None, :, 1] > mid[:, None, 1]) != (b[None, :, 1] > mid[:, None, 1])) & (mid[:, None, 0] < (b - a)[None, :, 0] * (mid[:, None, 1] - a[None, :, 1]) / ((b - a)[None, :, 1] + 1e-30) + a[None, :, 0]); ok ^= (hit.sum(1) % 2).astype(bool)
        ok &= np.array([abs((Q[f[1]][0] - Q[f[0]][0]) * (Q[f[2]][1] - Q[f[0]][1]) - (Q[f[2]][0] - Q[f[0]][0]) * (Q[f[1]][1] - Q[f[0]][1])) for f in T]) > 4e-10                 # (three points of a straight edge make no face)
        F += [tuple(back[i] for i in (f if side < 0 else f[::-1])) for f, o1 in zip(T, ok) if o1]
    V, N, rimd = np.concatenate(V), np.concatenate(N), np.concatenate(rimd); me_ = bpy.data.meshes.new(name); me_.from_pydata(V.tolist(), [], F); bm = bmesh.new(); bm.from_mesh(me_); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me_); bm.free(); o = dress(name, me_, m); o.modifiers.clear(); me_.normals_split_custom_set_from_vertices(N.tolist()); me_.attributes.new('rim', 'FLOAT', 'POINT').data.foreach_set('value', np.clip(rimd / .004, 0, 1).astype(np.float32))
    n2 = np.array([p_.normal[:] for p_ in me_.polygons]); c2 = np.array([p_.vertices[0] for p_ in me_.polygons]); print('NOTE cut', name, len(V), 'points', len(F), 'faces; turned the wrong way', int(((n2 * N[c2]).sum(1) < 0).sum()), 'open edges', sum(1 for q in __import__('collections').Counter(tuple(sorted((p_.vertices[i], p_.vertices[i - 1]))) for p_ in me_.polygons for i in range(len(p_.vertices))).values() if q != 2)); return o
for ch, d in D.items():
    if ch == 'star': continue
    cs = d['c']; w = d['w']
    if ch == 'i': dot = max(cs, key=lambda c: min(q[1] for q in c)); body = [c for c in cs if c is not dot]; dc = np.mean(dot, 0); cut('L_i_dot', [dot], TH, .0024, INK, scale=X, org=(dc[0], dc[1])); bpy.data.objects['L_i_dot'].location = ((dc[0] - w / 2) * X, 0, dc[1] * X); cs = body
    cut('L_' + ch, cs, TH, .0024, INK, scale=X, org=(w / 2, 0))
bpy.data.objects['L_i_dot'].parent = bpy.data.objects['L_i']
# the flower is the seventh day's: twelve petals of enamel in their copper cells. Flower and wire are one thing: origin where the wire stands in the beam
with bpy.data.libraries.load(os.path.join(ASSETS, 'toys_wedding', 'toys_wedding.blend')) as (s_, d_): d_.objects = ['day_7_star']
q_ = d_.objects[0]; me_ = q_.data; me_.transform(Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Scale(1.5, 4)); me_.name = 'star'; s = bpy.data.objects.new('star', me_); col.objects.link(s); bpy.data.objects.remove(q_); s['note'] = 'faces -Y; turns about its middle'
w_ = bpy.data.curves.new('starwire', 'CURVE'); w_.dimensions = '3D'; w_.bevel_depth = .0008; w_.bevel_resolution = 4; sp = w_.splines.new('NURBS'); sp.points.add(4); [setattr(p, 'co', (*c, 1)) for p, c in zip(sp.points, ((0, .020, -.009), (0, .020, .012), (-.001, .017, .040), (-.005, .008, .066), (-.004, .0010, .0815)))]; sp.use_endpoint_u = True; sp.order_u = 4; sp.resolution_u = 14; o_ = bpy.data.objects.new('w', w_); sc.collection.objects.link(o_); mw = bpy.data.meshes.new_from_object(o_.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o_); mw.name = 'starwire'; [setattr(p, 'use_smooth', True) for p in mw.polygons]; mw.materials.clear(); mw.materials.append(WIRE); o_ = bpy.data.objects.new('starwire', mw); col.objects.link(o_)
def solid(name, fn, m, grain=(1, 0, 0), sub=0): bm = bmesh.new(); fn(bm); me_ = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me_); bm.free(); return dress(name, me_, m, grain)
def extr(name, outline, y0, y1, bev, m, grain, res=5): o = carve(name, [outline], y1 - y0, bev, m, grain, res=res); o.data.transform(Matrix.Translation((0, (y0 + y1) / 2, 0))); return o
BL, BT, MX0, MX1 = .47, .038, -.2320, -.1650                                                                  # the beam's half length and thickness; the mortise for the g's tail
tail = X * .56; b = extr('beam_back', [(-BL, -BT), (BL, -BT), (BL, 0), (-BL, 0)], .0105, .036, .003, WAL, (1, 0, 0)); f = extr('beam_front', [(-BL, -BT), (MX0, -BT), (MX0, 0), (-BL, 0)], -.0125, .0105, .0022, WAL, (1, 0, 0)); extr('beam_front_r', [(MX1, -BT), (BL, -BT), (BL, 0), (MX1, 0)], -.0125, .0105, .0022, WAL, (1, 0, 0))
TL, TR_, TM0, TM1 = -.752, .125, -.3485, -.2815; extr('tb_back', [(TL, -BT), (TR_, -BT), (TR_, 0), (TL, 0)], .0105, .036, .003, WAL, (1, 0, 0)); extr('tb_front', [(TL, -BT), (TM0, -BT), (TM0, 0), (TL, 0)], -.0125, .0105, .0022, WAL, (1, 0, 0)); extr('tb_front_r', [(TM1, -BT), (TR_, -BT), (TR_, 0), (TM1, 0)], -.0125, .0105, .0022, WAL, (1, 0, 0))   # the same beam, cut to lie on the bench
extr('fulcrum', [(-.030, 0), (.030, 0), (.0035, .0315), (-.0035, .0315)], -.022, .046, .0016, ASH, (0, 1, 0) if 0 else (1, 0, 0))
t = np.linspace(0, math.pi, 28); W2, H2, R2 = .031, .088, .022; out = [(-W2, 0), (W2, 0)] + [(W2 * math.cos(q), H2 + W2 * math.sin(q)) for q in t]; inn = [(-R2, .0003), (R2, .0003)] + [(R2 * math.cos(q), H2 + R2 * math.sin(q)) for q in t]; ringp = [(R2, 0), (W2, 0)] + [(W2 * math.cos(q), H2 + W2 * math.sin(q)) for q in t] + [(-W2, 0), (-R2, 0)] + [(R2 * math.cos(q), H2 + R2 * math.sin(q)) for q in t[::-1]]; extr('arch', ringp, .0135, .0335, .0018, ASH, (0, 0, 1))
gl = mat('arch_light', (1, .62, .28), .8, emit=(1, .60, .26), strength=2.6); g = extr('arch_glow', inn, .0290, .0305, .0004, gl, (0, 0, 1), 1); g.data.materials.clear(); g.data.materials.append(gl)
def ballf(bm): bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=.0225)
solid('ball', ballf, BR)
def tri(name, L, H_): return extr(name, [(0, 0), (L, H_ / 2), (L, -H_ / 2)], -.016, .016, .0022, RED, (1, 0, 0))
tri('wedge_a', .23, .135); tri('wedge_b', .19, .105); tri('wedge_c', .16, .085); extr('wedge_small', [(-.026, 0), (.026, 0), (0, .046)], -.016, .016, .0020, RED, (1, 0, 0))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(A, 'letters.blend')); print('STILL letters', [(o.name, tuple(round(x, 3) for x in o.dimensions), len(o.data.polygons)) for o in col.objects])
