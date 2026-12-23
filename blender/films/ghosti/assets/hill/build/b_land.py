"""Blender: the ground. parts/land.blend: collections hill_snow (snow_path with SnowPrints, snow_near, snow_mid, snow_far), hill_valley"""
import bpy, sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hk, bk
from bk import E, NT, group
def grid_from(L):
    d = np.load(os.path.join(hk.DATA, 'snow_L%d.npz' % L)); ix, iy, z = d['ix'], d['iy'], d['z']; nx, ny, c = int(d['nx']), int(d['ny']), float(d['cell']); idx = np.full((ny + 1, nx + 1), -1, np.int32); idx[iy, ix] = np.arange(len(ix)); a, b, e, f = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]; ok = (a >= 0) & (b >= 0) & (e >= 0) & (f >= 0)
    return np.stack([float(d['ox']) + ix * c, float(d['oy']) + iy * c, z], 1), np.stack([a[ok], b[ok], e[ok], f[ok]], 1), dict(trod=d['trod'], dirt=d['dirt'])
def prints_group():
    """boot hollows pressed into the snow under every point whose frame has come"""
    N, I, out = group('SnowPrints', [('Geometry', 'g'), ('Prints', 'o'), ('Depth', 'f', 0.088), ('Rim', 'f', 0.016), ('Size', 'f', 1.0), ('Detail', 'i', 1)], [('Geometry', 'g')], 'GeometryNodeTree'); t = N.t; L = t.links.new
    oi = N.node('GeometryNodeObjectInfo', transform_space='RELATIVE'); L(I['Prints'].s, oi.inputs['Object']); fr = E(N, N.node('GeometryNodeInputSceneTime').outputs['Frame'])
    def named(name, ty='FLOAT'): n = N.node('GeometryNodeInputNamedAttribute', data_type=ty); n.inputs[0].default_value = name; return E(N, n.outputs[0])
    st = N.node('GeometryNodeStoreNamedAttribute', data_type='FLOAT', domain='POINT'); st.inputs['Name'].default_value = 'pk'; L(oi.outputs['Geometry'], st.inputs['Geometry']); ix = N.node('GeometryNodeInputIndex'); N.put(st.inputs['Value'], N.m('FLOORED_MODULO', E(N, ix.outputs[0]), 4.0))
    flat = N.node('GeometryNodeSetPosition'); L(st.outputs[0], flat.inputs[0]); pos = E(N, N.node('GeometryNodeInputPosition').outputs[0], True); L((pos * (1.0, 1.0, 0.0)).s, flat.inputs['Position']); x, y, z = N.sep(pos); here = N.xyz(x, y, 0.0)
    far = N.node('GeometryNodePoints'); far.inputs['Count'].default_value = 1; far.inputs['Position'].default_value = (0, 0, -9999.0)
    # only the snow about a print is refined and worked; the rest passes through
    c2 = N.m('LESS_THAN', named('frame'), fr + 0.5); sg = N.node('GeometryNodeSeparateGeometry', domain='POINT'); L(flat.outputs[0], sg.inputs[0]); L(c2.s, sg.inputs['Selection']); jn = N.node('GeometryNodeJoinGeometry'); L(far.outputs[0], jn.inputs[0]); L(sg.outputs[0], jn.inputs[0]); px = N.node('GeometryNodeProximity', target_element='POINTS'); L(jn.outputs[0], px.inputs[0]); L(here.s, [i for i in px.inputs if 'Position' in i.name][0]); dist = E(N, px.outputs['Distance']) / I['Size']
    nf = N.node('GeometryNodeSeparateGeometry', domain='FACE'); L(I['Geometry'].s, nf.inputs[0]); L(N.m('LESS_THAN', dist, 0.235).s, nf.inputs['Selection']); sd_ = N.node('GeometryNodeSubdivideMesh'); L(nf.outputs[0], sd_.inputs[0]); L(I['Detail'].s, sd_.inputs['Level'])
    dig = None; rim = None; wo2 = N.noise(pos, 11.0, 2.0, 0.5) - 0.5; edge_ = (N.noise(pos, 19.0, 2.0, 0.5) - 0.5) * 0.0075 + (N.noise(pos, 70.0, 1.0, 0.5) - 0.5) * 0.0011; bed_ = (N.noise(pos, 60.0, 2.0, 0.6) - 0.5) * 0.09; crumb = N.ss(0.55, 0.72, N.noise(pos, 48.0, 2.0, 0.5)) * 0.42
    for k in range(4):
        sg = N.node('GeometryNodeSeparateGeometry', domain='POINT'); L(flat.outputs[0], sg.inputs[0]); c1 = N.m('COMPARE', named('pk'), float(k), 0.1); c2 = N.m('LESS_THAN', named('frame'), fr + 0.5); L((c1 * c2).s, sg.inputs['Selection'])
        jn = N.node('GeometryNodeJoinGeometry'); L(far.outputs[0], jn.inputs[0]); L(sg.outputs[0], jn.inputs[0]); nr = N.node('GeometryNodeSampleNearest', domain='POINT'); L(jn.outputs[0], nr.inputs[0]); L(here.s, nr.inputs[1])
        def at(e, ty): s = N.node('GeometryNodeSampleIndex', data_type=ty, domain='POINT'); L(jn.outputs[0], s.inputs[0]); L(e.s, [i for i in s.inputs if i.name == 'Value' and i.enabled][0]); L(nr.outputs[0], s.inputs['Index']); return E(N, [o for o in s.outputs if o.enabled][0], ty != 'FLOAT')
        c, yaw, sd = at(pos, 'FLOAT_VECTOR'), at(named('yaw'), 'FLOAT'), at(named('side'), 'FLOAT'); d = here - c; dx, dy, dz = N.sep(d); cs, sn = N.m('COSINE', yaw), N.m('SINE', yaw); far_ = N.mn(N.length(d), 9.0)
        u = (dx * sn - dy * cs) / I['Size']; v = (dx * cs + dy * sn) * N.mx(N.mn(sd * 9.0, 1.0), -1.0) / I['Size']                       # u toward the toe (yaw 0 faces -Y), v outward
        def cap(u0, v0, u1, v1, r0, r1):                                                                                                   # a round-ended bar, its radius changing along it
            L2 = (u1 - u0) ** 2 + (v1 - v0) ** 2; h = N.sat(((u - u0) * (u1 - u0) + (v - v0) * (v1 - v0)) / L2); a, b = u - (h * (u1 - u0) + u0), v - (h * (v1 - v0) + v0); return N.sqrt(a * a + b * b) - (h * (r1 - r0) + r0)
        heel = cap(-0.093, 0.0, -0.070, 0.001, 0.0335, 0.0345); sole = cap(0.012, 0.004, 0.082, 0.001, 0.0385, 0.0445); kk = 0.052; h = N.mx(kk - N.m('ABSOLUTE', heel - sole), 0.0) / kk; s = N.mn(heel, sole) - h * h * kk * 0.25 + edge_
        deep = N.ss(-0.02, -0.075, u) * 0.24 + 0.86 + N.ss(0.085, 0.125, u) * 0.10; wall = N.ss(0.0035, -0.0075, s); floor = 1.0 + bed_ + N.m('SINE', u * 300.0) * 0.030 * N.ss(-0.004, -0.014, s)
        near = N.ss(0.225, 0.20, far_); q = wall * deep * floor * near; r = N.ss(0.0, 0.007, s) * N.ss(0.055, 0.012, s) * (0.60 + crumb + wo2 * 1.9 + N.ss(0.05, 0.13, u) * 0.55 + N.ss(0.0, -0.13, u) * 0.3) * near; dig = q if dig is None else N.mx(dig, q); rim = r if rim is None else N.mx(rim, r)
    dz = N.mx(rim, 0.0) * I['Rim'] * (1.0 - N.sat(dig * 2.0)) - dig * I['Depth']; sp = N.node('GeometryNodeSetPosition'); L(sd_.outputs[0], sp.inputs[0]); L(N.xyz(0.0, 0.0, dz).s, sp.inputs['Offset'])
    sa = N.node('GeometryNodeStoreNamedAttribute', data_type='FLOAT', domain='POINT'); sa.inputs['Name'].default_value = 'press'; L(sp.outputs[0], sa.inputs['Geometry']); N.put(sa.inputs['Value'], dig); jo = N.node('GeometryNodeJoinGeometry'); L(nf.outputs[1], jo.inputs[0]); L(sa.outputs[0], jo.inputs[0]); mg = N.node('GeometryNodeMergeByDistance'); L(jo.outputs[0], mg.inputs[0]); L((N.m('GREATER_THAN', dist, 0.20) * N.m('LESS_THAN', dist, 0.27)).s, mg.inputs['Selection']); [setattr(i, 'default_value', 0.0004) for i in mg.inputs if i.name == 'Distance']; ss_ = N.node('GeometryNodeSetShadeSmooth'); L(mg.outputs[0], ss_.inputs[0]); out('Geometry', E(N, ss_.outputs[0])); return t
def land_material():
    m, N, o = bk.material('hill_land'); uv = E(N, N.node('ShaderNodeUVMap', uv_map='UVMap').outputs[0], True); c, a = N.tex(bk.img('land_map.png', 'sRGB'), uv, alpha=True); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); D = E(N, N.node('ShaderNodeCameraData').outputs['View Distance'])
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c * (1.0 + (N.noise(P, 0.35, 3.0, 0.6) - 0.5) * 0.10)); N.put(b.inputs['Roughness'], 0.75); N.put(b.inputs['Specular IOR Level'], 0.3); bp = N.node('ShaderNodeBump'); N.put(bp.inputs['Height'], N.noise(P, 0.18, 4.0, 0.6) * 0.5 * N.ss(2600.0, 600.0, D)); N.put(bp.inputs['Strength'], 0.6); N.t.links.new(bp.outputs[0], b.inputs['Normal']); bk.finish(N, o, b.outputs[0], 1.0 + N.attr('bank') * 9.0); return m
def plain(name, col, rough=0.8, snow=None, haze=1.0, noise=0.0, nscale=1.0, spec=0.3):
    """far things: a flat colour, snow on what faces up"""
    m, N, o = bk.material(name); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); nz = N.sep(E(N, g.outputs['Normal'], True))[2]; c = N.mix(tuple(x * (1 - noise) for x in col), tuple(x * (1 + noise) for x in col), N.noise(P, nscale, 3.0, 0.6))
    if snow is not None: c = N.mix(c, (0.80, 0.835, 0.89), N.ss(snow, snow + 0.22, nz + (N.noise(P, 1.6, 2.0) - 0.5) * 0.9))
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], rough); N.put(b.inputs['Specular IOR Level'], spec); bk.finish(N, o, b.outputs[0], haze); return m
def ice_material():
    m, N, o = bk.material('hill_ice'); g = N.node('ShaderNodeNewGeometry'); P = E(N, g.outputs['Position'], True); e = N.attr('edge'); n = N.noise(P * (1.0, 1.0, 0.0), 0.045, 4.0, 0.6) + e * 0.20 - 0.08; s = N.ss(0.50, 0.60, n); c = N.mix((0.20, 0.27, 0.32), (0.80, 0.83, 0.88), s)
    b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], c); N.put(b.inputs['Roughness'], N.mix(0.16, 0.7, s)); N.put(b.inputs['IOR'], 1.31); bk.finish(N, o, b.outputs[0]); return m
def window_material():
    m, N, o = bk.material('hill_village_window'); ix = N.attr('win'); hue = N.attr('hue'); on = N.sat(N.prm('village') - ix); b = N.node('ShaderNodeBsdfPrincipled'); N.put(b.inputs['Base Color'], (0.02, 0.022, 0.03)); N.put(b.inputs['Roughness'], 0.12)
    N.put(b.inputs['Emission Color'], N.mix((1.0, 0.36, 0.075), (1.0, 0.52, 0.17), hue)); N.put(b.inputs['Emission Strength'], on * (N.ss(0.0, 1.0, hue) * 5.0 + 6.0)); bk.finish(N, o, b.outputs[0], 0.5); return m
class Mesher:
    def __init__(s): s.v, s.f, s.m, s.w, s.h = [], [], [], [], []
    def quad(s, a, b, c, d, mat, win=99.0, hue=0.0): k = len(s.v); s.v += [a, b, c, d]; s.f.append((k, k + 1, k + 2, k + 3)); s.m.append(mat); s.w += [win] * 4; s.h += [hue] * 4
def village(F, col):
    from random import Random; rnd = Random(12); M = Mesher(); U = lambda a: np.array([math.cos(a), math.sin(a), 0.0]); Z = np.array([0, 0, 1.0]); lit = []
    def block(c, a, L, W, H, pitch, kind, over=0.35, chim=True, gable_snow=True, wall=0):
        ux, uy = U(a), U(a + math.pi / 2); c = np.array(c, float); P = lambda x, y, z: c + ux * x + uy * y + Z * z; l, w = L / 2, W / 2; R = H + w * math.tan(pitch) if pitch else H; b = -1.2
        for s in (-1, 1): q = [P(-l, s * w, b), P(l, s * w, b), P(l, s * w, H), P(-l, s * w, H)]; M.quad(*(q if s < 0 else q[::-1]), wall)
        for s in (-1, 1): q = [P(s * l, -w, b), P(s * l, w, b), P(s * l, w, H), P(s * l, -w, H)]; M.quad(*(q if s > 0 else q[::-1]), wall); q = [P(s * l, -w, H), P(s * l, w, H), P(s * l, 0, R), P(s * l, 0, R)]; M.quad(*(q if s > 0 else q[::-1]), wall)
        t, o = 0.32, over; tn = math.tan(pitch)
        for s in (-1, 1):                                                                                          # the roof, and the snow on it as one thick quilt
            e, r = (w + o), 0.0; ze, zr = H - o * tn, R
            for (dz0, dz1, mt) in ((0.0, 0.10, 2), (0.10, 0.10 + t, 1)):
                A = [P(-l - o, s * e, ze + dz1), P(l + o, s * e, ze + dz1), P(l + o, 0, zr + dz1), P(-l - o, 0, zr + dz1)]; M.quad(*(A if s < 0 else A[::-1]), mt); B = [P(-l - o, s * e, ze + dz0), P(l + o, s * e, ze + dz0), P(l + o, s * e, ze + dz1), P(-l - o, s * e, ze + dz1)]; M.quad(*(B if s < 0 else B[::-1]), mt)
                for k in (-1, 1): C = [P(k * (l + o), s * e, ze + dz0), P(k * (l + o), 0, zr + dz0), P(k * (l + o), 0, zr + dz1), P(k * (l + o), s * e, ze + dz1)]; M.quad(*(C if s * k < 0 else C[::-1]), mt)
        if chim:
            for k in ((-1,) if rnd.random() < 0.5 else (-1, 1)):
                x = k * (l - 0.5); h0, h1 = R - 0.5, R + 1.1; pts = [(x - 0.45, -0.35), (x + 0.45, -0.35), (x + 0.45, 0.35), (x - 0.45, 0.35)]
                for i in range(4): p, q = pts[i], pts[(i + 1) % 4]; M.quad(P(*p, h0), P(*q, h0), P(*q, h1), P(*p, h1), wall); M.quad(P(*p, h1), P(*q, h1), P(*q, h1 + 0.22), P(*p, h1 + 0.22), 1)
                M.quad(*[P(*p, h1 + 0.22) for p in pts], 1); chims.append(tuple(P(x, 0, h1 + 0.3)))
        if kind == 0:
            for s in (-1, 1):
                n = uy * s; face = float(n @ (-c / np.linalg.norm(c))); cols = max(2, int(L / 3.2)); fl = [1.0, 3.35] if H > 4.4 else [1.0]
                for z0 in fl:
                    for i in range(cols):
                        x = (i + 0.5) / cols * L - l + rnd.uniform(-0.2, 0.2); q = [P(x - 0.5, s * (w + 0.05), z0), P(x + 0.5, s * (w + 0.05), z0), P(x + 0.5, s * (w + 0.05), z0 + 1.15), P(x - 0.5, s * (w + 0.05), z0 + 1.15)]; q = q if s < 0 else q[::-1]; lit.append((face, rnd.random(), len(M.v), id(c))); M.quad(*q, 3, 99.0, rnd.random())
    chims = []
    for x, y, a, L, W, H, pt, kind, z in F['houses']: block((x, y, z), a, L, W, H, pt, int(kind), chim=kind == 0, wall=0 if rnd.random() < 0.65 else 4)
    cx, cy, cz = F['church']; a = 0.35; block((cx, cy, cz), a, 19, 8.5, 7.0, 0.95, 1, chim=False); d = U(a); block((cx + d[0] * 13.0, cy + d[1] * 13.0, cz), a, 8, 6.2, 5.4, 0.95, 1, chim=False)
    tx, ty = cx - d[0] * 11.8, cy - d[1] * 11.8; ux, uy = U(a), U(a + math.pi / 2); P = lambda x, y, z: np.array([tx, ty, cz]) + ux * x + uy * y + Z * z; s = 2.9; ring = [(-s, -s), (s, -s), (s, s), (-s, s)]
    for i in range(4):
        p, q = ring[i], ring[(i + 1) % 4]; M.quad(P(*p, -1), P(*q, -1), P(*q, 15.5), P(*p, 15.5), 0); m = ((p[0] + q[0]) / 2 * 1.02, (p[1] + q[1]) / 2 * 1.02); e = np.array([q[0] - p[0], q[1] - p[1]]) / (2 * s); M.quad(P(m[0] - e[0] * .6, m[1] - e[1] * .6, 11.2), P(m[0] + e[0] * .6, m[1] + e[1] * .6, 11.2), P(m[0] + e[0] * .6, m[1] + e[1] * .6, 13.6), P(m[0] - e[0] * .6, m[1] - e[1] * .6, 13.6), 3)
    k = 8; o = [(2.75 * math.cos(math.pi / k + 2 * math.pi * i / k), 2.75 * math.sin(math.pi / k + 2 * math.pi * i / k)) for i in range(k)]
    for i in range(k): p, q = o[i], o[(i + 1) % k]; M.quad(P(*p, 15.5), P(*q, 15.5), P(0, 0, 33.0), P(0, 0, 33.0), 2 if i % 8 in (2, 3, 4) else 5)
    M.quad(*[P(x * 1.04, y * 1.04, 15.55) for x, y in ring], 1)
    # thirty lit windows: the ones that look at the hill, no more than three a house
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    bvh = BVHTree.FromPolygons([tuple(map(float, v)) for v in M.v], M.f); eye = Vector((0.0, 3.4, 1.35))
    def seen(i): c = Vector(tuple(sum(M.v[i + k] for k in range(4)) / 4)); d = c - eye; hit = bvh.ray_cast(eye, d.normalized(), d.length - 0.25); return hit[0] is None
    lit.sort(key=lambda t: -t[0] * 0.5 - 1.0 * t[1]); per = {}; chosen = []
    for f_, r_, i, h in lit:
        if per.get(h, 0) < 4 and f_ > 0.10 and seen(i): per[h] = per.get(h, 0) + 1; chosen.append((i, h))
        if len(chosen) == 30: break
    rnd.shuffle(chosen); order = sorted(range(len(chosen)), key=lambda j: rnd.random())
    for j, o_ in enumerate(order):
        for k_ in range(4): M.w[chosen[o_][0] + k_] = float(j)
    ob = bk.mesh_np('village', M.v, M.f, dict(win=M.w, hue=M.h), smooth=False, col=col)
    for m in (plain('hill_v_stone', (0.30, 0.265, 0.21), noise=0.25, nscale=0.6), plain('hill_v_snow', (0.80, 0.835, 0.89), 0.7), plain('hill_v_roof', (0.10, 0.085, 0.075), noise=0.2), window_material(), plain('hill_v_render', (0.50, 0.46, 0.38), noise=0.15), plain('hill_v_spire', (0.42, 0.44, 0.47), 0.6, noise=0.3, nscale=0.35)): ob.data.materials.append(m)
    ob.data.polygons.foreach_set('material_index', np.array(M.m, np.int32)); print('village', len(M.f), 'lit', len(chosen)); np.save(os.path.join(hk.DATA, 'chimneys.npy'), np.array(chims)); return ob
if __name__ == '__main__':
    sc = bk.reset(); bk.sky_groups(); S = bk.collection('hill_snow'); SP = bk.collection('hill_path'); mat = bk.snow_material('hill_snow', haze=None); matp = bk.snow_material('hill_snow_path', prints=True, haze=None); matf = bk.snow_material('hill_snow_far'); names = ['snow_path', 'snow_near', 'snow_mid', 'snow_far']
    for L in range(4): V, F, A = grid_from(L); ob = bk.mesh_np(names[L], V, F, A, mat=matp, col=SP) if L == 0 else bk.sectors(names[L], V, F, A, mat=(mat, mat, matf)[L - 1], col=S, turn=-0.5236); print(names[L], len(V), len(F))
    # a dozen test steps
    pp = np.load(os.path.join(hk.DATA, 'near.npz'))['path']; pts, yaw, side, fr = [], [], [], []; s0 = int(20.4 / 0.05)
    for k in range(12): i = min(s0 + int(k * 0.62 / 0.05), len(pp) - 3); d = pp[i + 2, :2] - pp[i, :2]; d /= np.linalg.norm(d); sd = 1 if k % 2 else -1; n = np.array([-d[1], d[0]]); pts.append((*(pp[i, :2] + n * 0.085 * sd), pp[i, 2])); yaw.append(math.atan2(d[0], -d[1]) + 0.10 * sd); side.append(sd); fr.append(1.0)
    me = bpy.data.meshes.new('prints'); me.from_pydata(pts, [], []); pr = bpy.data.objects.new('prints', me); SP.objects.link(pr)
    for n_, v in (('yaw', yaw), ('side', side), ('frame', fr)): a = me.attributes.new(n_, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.array(v, np.float32))
    g = prints_group(); ob = bpy.data.objects['snow_path']; md = ob.modifiers.new('SnowPrints', 'NODES'); md.node_group = g
    for it in g.interface.items_tree:
        if it.item_type == 'SOCKET' and it.in_out == 'INPUT' and it.name == 'Prints': getattr(md.properties.inputs, it.identifier).value = pr
    # the valley
    C = bk.collection('hill_valley'); F = np.load(os.path.join(hk.DATA, 'far.npz')); rows, ang, Z = F['rows'], F['ang'], F['Z']; nr, na = Z.shape; RR, AA = np.meshgrid(rows, ang, indexing='ij'); V = np.stack([RR * np.sin(AA), -RR * np.cos(AA), Z], -1); V = np.concatenate([V, V[:, :1]], 1); na1 = na + 1
    i, j = np.meshgrid(np.arange(nr - 1), np.arange(na), indexing='ij'); k = i * na1 + j; Q = np.stack([k, k + na1, k + na1 + 1, k + 1], -1).reshape(-1, 4); uu = np.concatenate([(ang + math.pi) / (2 * math.pi), [1.0]]); UV = np.stack(np.broadcast_arrays(uu[None, :], ((np.arange(nr) + 0.5 * 0) / (nr - 1))[:, None]), -1).reshape(-1, 2); UV[:, 1] = 1 - UV[:, 1]
    bankv = np.concatenate([F['mist'], F['mist'][:, :1]], 1).ravel(); land = bk.sectors('valley_land', V.reshape(-1, 3), Q, dict(bank=bankv), uv=UV, mat=land_material(), col=C, k=8, turn=-0.3927); print('land up', land[0].data.polygons[1000].normal.z, len(Q))
    r = F['river']; r = r[np.hypot(r[:, 0], r[:, 1]) < 9000]; T = np.gradient(r[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; Nn = np.stack([-T[:, 1], T[:, 0]], 1); cols = np.linspace(-1, 1, 7); wd = 13.5 + 2.0 * hk.noise(np.arange(len(r)) / 19.0, np.zeros(len(r)), 5); V = np.stack([np.concatenate([r[:, :2] + Nn * (wd * c)[:, None], (r[:, 2] + 1.15)[:, None]], 1) for c in cols], 1); m = len(cols)
    i, j = np.meshgrid(np.arange(len(r) - 1), np.arange(m - 1), indexing='ij'); k = i * m + j; Q = np.stack([k, k + m, k + m + 1, k + 1], -1).reshape(-1, 4)[:, ::-1]; riv = bk.mesh_np("river_ice", V.reshape(-1, 3), Q[:, ::-1], dict(edge=np.tile(np.abs(cols), len(r))), mat=ice_material(), col=C); print('river up', riv.data.polygons[10].normal.z)
    village(F, C)
    # hedges: laid, grown out, snow along their tops; each a continuous strip of uneven sections
    hm = plain('hill_hedge', (0.060, 0.048, 0.040), 0.9, snow=0.42, noise=0.4, nscale=2.0); B = F['bush']; r_ = np.hypot(B[:, 0], B[:, 1]); d = np.hypot(np.diff(B[:, 0]), np.diff(B[:, 1])); lim = np.where(r_[1:] < 1700, 5.2, np.where(r_[1:] < 2700, 8.0, 15.0)); brk = np.r_[True, d > lim]; ids = np.cumsum(brk) - 1; rn = np.random.RandomState(4); prof = np.array([(-0.55, -0.35), (-0.66, 0.25), (-0.50, 0.70), (-0.16, 0.96), (0.18, 0.98), (0.52, 0.68), (0.66, 0.22), (0.55, -0.35)]); VV, FF, n0 = [], [], 0
    order = np.argsort(ids, kind='stable'); starts = np.nonzero(brk)[0]; ends = np.r_[starts[1:], len(B)]
    for a_, b_ in zip(starts, ends):
        P = B[a_:b_]
        if len(P) < 2: c = P[0]; P = np.array([c - [0.9, 0.3, 0, 0], c + [0.9, 0.3, 0, 0]])
        sub = 3 if r_[a_] < 1300 else 2 if r_[a_] < 2200 else 1
        if sub > 1: t = np.arange(0, len(P) - 1 + 1e-6, 1 / sub); P = np.stack([np.interp(t, np.arange(len(P)), P[:, i]) for i in range(4)], 1)
        n = len(P); T = np.gradient(P[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; Nn = np.stack([-T[:, 1], T[:, 0]], 1); h = P[:, 2] * (0.80 + 0.42 * rn.rand(n)); w = np.clip(P[:, 2] * 0.42, 0.45, 1.1) * (0.85 + 0.4 * rn.rand(n)); e = np.ones(n); e[0] = e[-1] = 0.55; j = 1 + 0.26 * rn.normal(size=(n, 8)); R = np.stack([np.column_stack([P[:, :2] + Nn * (prof[k, 0] * 1.7 * w * e * j[:, k])[:, None], P[:, 3] - 0.12 + prof[k, 1] * h * e * (0.9 + 0.1 * j[:, k])]) for k in range(8)], 1)
        i, q = np.meshgrid(np.arange(n - 1), np.arange(7), indexing='ij'); k = n0 + i * 8 + q; FF.append(np.stack([k, k + 1, k + 9, k + 8], -1).reshape(-1, 4)); VV.append(R.reshape(-1, 3)); n0 += n * 8
    VV, FF = np.vstack(VV), np.vstack(FF); t = FF[3::7]; up = float(np.cross(VV[t[:, 2]] - VV[t[:, 0]], VV[t[:, 3]] - VV[t[:, 1]])[:, 2].mean()); FF = FF[:, ::-1] if up < 0 else FF; bk.sectors('hedges', VV, FF, mat=hm, col=C, k=8, turn=-0.3927)
    print('hedges', len(starts), 'quads', len(FF), 'up', up); bk.save('land.blend'); print('LAND OK')
